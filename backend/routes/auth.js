const express = require('express');
const crypto = require('crypto');
const dns = require('dns').promises;
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { OAuth2Client } = require('google-auth-library');
const { queries } = require('../database');

const router = express.Router();
const googleClient = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);

const sign = (u) =>
  jwt.sign(
    { id: Number(u.id), name: u.name, email: u.email },
    process.env.JWT_SECRET,
    { expiresIn: '7d' }
  );

// Temporary OTP memory store: email -> { otp, expiresAt, lastSentAt, attempts, userData }
const otpStore = new Map();
let cachedBrevoSender = null;

const BLOCKED_PREFIXES = [
  'admin', 'administrator', 'root', 'test', 'fake', 'demo',
  'noreply', 'no-reply', 'support', 'info', 'user', 'guest',
];

const BLOCKED_DOMAINS = [
  'tempmail.com', 'temp-mail.org', 'mailinator.com', '10minutemail.com',
  'guerrillamail.com', 'yopmail.com', 'sharklasers.com', 'trashmail.com',
  'example.com', 'test.com',
];

// 1. Real Email Validation (Format + Fake/Admin Block + DNS MX Record Check)
async function isValidRealEmail(email) {
  const regex = /^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$/;
  if (!regex.test(email)) {
    return { valid: false, reason: 'Please enter a valid email address.' };
  }

  const [prefix, domain] = email.split('@');
  if (BLOCKED_PREFIXES.includes(prefix)) {
    return { valid: false, reason: `"${email}" jaisa reserved/fake email allowed nahi hai.` };
  }
  if (BLOCKED_DOMAINS.includes(domain)) {
    return { valid: false, reason: 'Temporary ya fake email allowed nahi hai. Asli Gmail use karein.' };
  }

  try {
    const mxRecords = await dns.resolveMx(domain);
    if (!mxRecords || mxRecords.length === 0) {
      return { valid: false, reason: 'Ye email domain exist nahi karta.' };
    }
    return { valid: true };
  } catch {
    return { valid: false, reason: 'Ye email domain exist nahi karta.' };
  }
}

// 2. Sirf BREVO_API_KEY se verified sender auto-fetch karega
async function getBrevoSenderEmail() {
  if (cachedBrevoSender) return cachedBrevoSender;

  const headers = {
    accept: 'application/json',
    'api-key': process.env.BREVO_API_KEY,
  };

  const res = await fetch('https://api.brevo.com/v3/senders', { headers });
  if (res.ok) {
    const data = await res.json();
    const active = data.senders?.find((s) => s.active) || data.senders?.[0];
    if (active?.email) {
      cachedBrevoSender = active.email;
      return cachedBrevoSender;
    }
  }

  const accRes = await fetch('https://api.brevo.com/v3/account', { headers });
  if (accRes.ok) {
    const acc = await accRes.json();
    if (acc?.email) {
      cachedBrevoSender = acc.email;
      return cachedBrevoSender;
    }
  }

  throw new Error('Brevo account mein koi active sender email nahi mila.');
}

// 3. Brevo API se 6-digit OTP email bhejna
async function sendOtpViaBrevo(toEmail, toName, otp) {
  if (!process.env.BREVO_API_KEY) {
    throw new Error('BREVO_API_KEY server environment mein set nahi hai.');
  }

  const senderEmail = await getBrevoSenderEmail();

  const res = await fetch('https://api.brevo.com/v3/smtp/email', {
    method: 'POST',
    headers: {
      accept: 'application/json',
      'content-type': 'application/json',
      'api-key': process.env.BREVO_API_KEY,
    },
    body: JSON.stringify({
      sender: { name: 'Adtech Corp', email: senderEmail },
      to: [{ email: toEmail, name: toName || 'User' }],
      subject: `${otp} - Adtech Corp Email Verification OTP`,
      htmlContent: `
        <div style="font-family: Arial, sans-serif; max-width: 480px; margin: auto; padding: 28px; background: #0d0e13; color: #ffffff; border-radius: 16px; border: 1px solid #262626;">
          <h2 style="color: #e5322d; margin: 0 0 12px;">Adtech Corp</h2>
          <p style="color: #e5e7eb; font-size: 14px;">Namaste <strong>${toName || 'User'}</strong>,</p>
          <p style="color: #d1d5db; font-size: 14px;">Apna account verify aur register karne ke liye ye 6-digit OTP daalein:</p>
          <div style="margin: 22px 0; text-align: center;">
            <span style="display: inline-block; font-size: 30px; font-weight: 800; letter-spacing: 8px; background: #18181b; color: #ffffff; padding: 14px 26px; border-radius: 10px; border: 1px solid #e5322d;">
              ${otp}
            </span>
          </div>
          <p style="color: #9ca3af; font-size: 12px; margin-bottom: 0;">
            Ye OTP sirf <strong>5 minute</strong> tak valid hai. Agar aapne register nahi kiya hai to is email ko ignore karein.
          </p>
        </div>
      `,
    }),
  });

  if (!res.ok) {
    const errBody = await res.text();
    throw new Error(`Brevo Error (${res.status}): ${errBody}`);
  }
}

// Step 1 of Registration: Validate real email + Send OTP (DB mein abhi save nahi hoga)
router.post('/send-otp', async (req, res) => {
  try {
    const name = String(req.body?.name || '').trim();
    const mail = String(req.body?.email || '').trim().toLowerCase();
    const password = String(req.body?.password || '');

    if (!name || !mail || !password) {
      return res.status(400).json({ error: 'Name, email, and password are required' });
    }
    if (name.length < 2) {
      return res.status(400).json({ error: 'Please enter your full name' });
    }
    if (password.length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters long' });
    }

    const emailCheck = await isValidRealEmail(mail);
    if (!emailCheck.valid) {
      return res.status(400).json({ error: emailCheck.reason });
    }

    if (queries.findUserByEmail.get(mail)) {
      return res.status(409).json({ error: 'Email is already registered. Please login.' });
    }

    // 45-second resend cooldown
    const prev = otpStore.get(mail);
    if (prev && Date.now() - prev.lastSentAt < 45 * 1000) {
      const waitSec = Math.ceil((45 * 1000 - (Date.now() - prev.lastSentAt)) / 1000);
      return res.status(429).json({ error: `Naya OTP bhejne ke liye ${waitSec}s wait karein.` });
    }

    // Expired entries cleanup
    const now = Date.now();
    for (const [k, v] of otpStore.entries()) {
      if (now > v.expiresAt) otpStore.delete(k);
    }

    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    const passwordHash = await bcrypt.hash(password, 10);

    otpStore.set(mail, {
      otp,
      expiresAt: now + 5 * 60 * 1000, // 5 min valid
      lastSentAt: now,
      attempts: 0,
      userData: { name, email: mail, passwordHash },
    });

    await sendOtpViaBrevo(mail, name, otp);
    res.json({ ok: true, message: 'Verification OTP aapke email par bhej diya gaya hai.' });
  } catch (err) {
    console.error('Send OTP Error:', err);
    res.status(500).json({ error: 'OTP email bhejne mein error aaya. Dobara try karein.' });
  }
});

// Step 2 of Registration: Verify OTP & Create User in SQLite DB
router.post('/verify-otp', async (req, res) => {
  try {
    const mail = String(req.body?.email || '').trim().toLowerCase();
    const enteredOtp = String(req.body?.otp || '').trim();

    const record = otpStore.get(mail);
    if (!record) {
      return res.status(400).json({ error: 'OTP nahi mila. Pehle Send OTP par click karein.' });
    }
    if (Date.now() > record.expiresAt) {
      otpStore.delete(mail);
      return res.status(400).json({ error: 'OTP expire ho gaya hai. Resend OTP karein.' });
    }
    if (record.attempts >= 5) {
      otpStore.delete(mail);
      return res.status(429).json({ error: 'Bahut zyada galat attempts. Naya OTP mangwayein.' });
    }
    if (record.otp !== enteredOtp) {
      record.attempts += 1;
      return res.status(400).json({ error: 'Galat OTP hai. Apna Gmail inbox/spam check karein.' });
    }

    if (queries.findUserByEmail.get(mail)) {
      otpStore.delete(mail);
      return res.status(409).json({ error: 'Email is already registered' });
    }

    const info = queries.createUser.run(
      record.userData.name,
      record.userData.email,
      record.userData.passwordHash
    );
    const user = {
      id: Number(info.lastInsertRowid),
      name: record.userData.name,
      email: record.userData.email,
    };

    otpStore.delete(mail);
    res.status(201).json({ token: sign(user), user });
  } catch (err) {
    console.error('Verify OTP Error:', err);
    res.status(500).json({ error: 'Verification failed. Please try again.' });
  }
});

// Direct /register bypass block (taaki koi bina OTP ke register na kar sake)
router.post('/register', (req, res) => {
  res.status(400).json({ error: 'Email OTP verification zaroori hai. Please register with OTP.' });
});

// Existing Login Route (unchanged)
router.post('/login', async (req, res) => {
  const { email, password } = req.body || {};
  const user = queries.findUserByEmail.get(String(email || '').trim().toLowerCase());
  if (!user || !(await bcrypt.compare(password || '', user.password))) {
    return res.status(401).json({ error: 'Incorrect email or password' });
  }
  const safe = { id: Number(user.id), name: user.name, email: user.email };
  res.json({ token: sign(safe), user: safe });
});

// Open Authentication: Google OAuth 2.0 (1-Click Sign In / Sign Up)
router.post('/google', async (req, res) => {
  try {
    const { credential } = req.body || {};
    if (!credential) {
      return res.status(400).json({ error: 'Google token missing hai.' });
    }
    if (!process.env.GOOGLE_CLIENT_ID) {
      return res.status(500).json({ error: 'Server par GOOGLE_CLIENT_ID set nahi hai.' });
    }

    const ticket = await googleClient.verifyIdToken({
      idToken: credential,
      audience: process.env.GOOGLE_CLIENT_ID,
    });

    const payload = ticket.getPayload();
    if (!payload?.email || !payload.email_verified) {
      return res.status(400).json({ error: 'Google account ka email verified nahi hai.' });
    }

    const mail = payload.email.toLowerCase();
    const name = payload.name || mail.split('@')[0];

    let user = queries.findUserByEmail.get(mail);
    if (!user) {
      const randomHash = await bcrypt.hash(crypto.randomBytes(32).toString('hex'), 10);
      const info = queries.createUser.run(name, mail, randomHash);
      user = { id: Number(info.lastInsertRowid), name, email: mail };
    }

    const safe = { id: Number(user.id), name: user.name, email: user.email };
    res.json({ token: sign(safe), user: safe });
  } catch (err) {
    console.error('Google OAuth Error:', err);
    res.status(401).json({ error: 'Google authentication fail ho gaya.' });
  }
});

module.exports = router;