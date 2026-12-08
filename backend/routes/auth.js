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

// Temporary in-memory OTP store: email -> { otp, expiresAt, lastSentAt, attempts, userData }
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

function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

// 1. Real Email Validation (Format + Reserved/Disposable Block + DNS MX Lookup)
async function isValidRealEmail(email) {
  const regex = /^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$/;
  if (!regex.test(email)) {
    return { valid: false, reason: 'Please enter a valid email address.' };
  }

  const [prefix, domain] = email.split('@');
  if (BLOCKED_PREFIXES.includes(prefix)) {
    return { valid: false, reason: 'This email address is reserved and cannot be used for registration.' };
  }
  if (BLOCKED_DOMAINS.includes(domain)) {
    return { valid: false, reason: 'Disposable or temporary email addresses are not permitted.' };
  }

  try {
    const mxRecords = await dns.resolveMx(domain);
    if (!mxRecords || mxRecords.length === 0) {
      return { valid: false, reason: 'The email domain does not appear to accept mail.' };
    }
    return { valid: true };
  } catch {
    return { valid: false, reason: 'Unable to verify email domain. Please check for typos.' };
  }
}

// 2. Auto-fetch verified sender email using BREVO_API_KEY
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

  throw new Error('No active verified sender email found on the Brevo account.');
}

// 3. Send professional corporate OTP email via Brevo API
async function sendOtpViaBrevo(toEmail, toName, otp, backendBaseUrl) {
  if (!process.env.BREVO_API_KEY) {
    throw new Error('BREVO_API_KEY is not configured in the server environment.');
  }

  const senderEmail = await getBrevoSenderEmail();
  const safeName = escapeHtml(toName || 'Valued User');
  const year = new Date().getFullYear();
  const copyUrl = `${backendBaseUrl}/api/auth/copy-otp?code=${encodeURIComponent(otp)}`;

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
      subject: `${otp} is your Adtech Corp verification code`,
      htmlContent: `
        <!DOCTYPE html>
        <html lang="en">
        <body style="margin: 0; padding: 32px 16px; background-color: #0a0b10; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #e5e7eb;">
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width: 520px; margin: 0 auto; background-color: #12131a; border: 1px solid #262730; border-radius: 16px; overflow: hidden;">
            <tr>
              <td style="height: 4px; background: linear-gradient(90deg, #e5322d, #ff6b6b);"></td>
            </tr>
            <tr>
              <td style="padding: 32px 32px 24px;">
                <p style="margin: 0 0 6px; font-size: 11px; font-weight: 700; letter-spacing: 2px; text-transform: uppercase; color: #e5322d;">
                  ADTECH CORP SECURITY
                </p>
                <h1 style="margin: 0 0 18px; font-size: 22px; font-weight: 700; color: #ffffff; letter-spacing: -0.3px;">
                  Verify Your Email Address
                </h1>
                <p style="margin: 0 0 14px; font-size: 14px; line-height: 1.6; color: #d1d5db;">
                  Hello <strong style="color: #ffffff;">${safeName}</strong>,
                </p>
                <p style="margin: 0 0 22px; font-size: 14px; line-height: 1.6; color: #d1d5db;">
                  Thank you for registering with <strong>Adtech Corp</strong>. Please enter the following One-Time Password (OTP) to verify your email address and complete your account setup:
                </p>

                <!-- OTP Box + Copy Code Button Directly Below -->
                <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
                  <tr>
                    <td align="center" style="padding: 24px 20px; background-color: #181a24; border: 1px solid #2e303d; border-radius: 12px;">
                      <div style="font-family: 'Courier New', Courier, monospace; font-size: 34px; font-weight: 800; letter-spacing: 10px; color: #ffffff; padding-left: 10px; user-select: all; -webkit-user-select: all; -moz-user-select: all; cursor: pointer;">
                        ${otp}
                      </div>

                      <div style="margin-top: 18px;">
                        <a href="${copyUrl}" target="_blank" rel="noopener noreferrer" style="display: inline-block; padding: 10px 26px; background-color: #e5322d; color: #ffffff; text-decoration: none; font-size: 13px; font-weight: 700; border-radius: 8px; letter-spacing: 0.3px;">
                          Copy Code
                        </a>
                      </div>

                      <p style="margin: 12px 0 0; font-size: 11px; color: #9ca3af;">
                        Double-click the code above to copy manually, or click Copy Code.
                      </p>
                    </td>
                  </tr>
                </table>

                <p style="margin: 22px 0 8px; font-size: 13px; line-height: 1.6; color: #9ca3af;">
                  This verification code will expire in <strong style="color: #ffffff;">5 minutes</strong>. For your security, please do not share this code with anyone.
                </p>
                <p style="margin: 0; font-size: 13px; line-height: 1.6; color: #9ca3af;">
                  If you did not request this verification, you may safely ignore this email.
                </p>
              </td>
            </tr>
            <tr>
              <td style="padding: 18px 32px; background-color: #0e0f15; border-top: 1px solid #22232c; text-align: center;">
                <p style="margin: 0; font-size: 11px; color: #6b7280;">
                  &copy; ${year} Adtech Corp. All rights reserved.<br />
                  This is an automated security message. Please do not reply.
                </p>
              </td>
            </tr>
          </table>
        </body>
        </html>
      `,
    }),
  });

  if (!res.ok) {
    const errBody = await res.text();
    throw new Error(`Brevo Error (${res.status}): ${errBody}`);
  }
}

// Step 1 of Registration: Validate real email and send OTP
router.post('/send-otp', async (req, res) => {
  try {
    const name = String(req.body?.name || '').trim();
    const mail = String(req.body?.email || '').trim().toLowerCase();
    const password = String(req.body?.password || '');

    if (!name || !mail || !password) {
      return res.status(400).json({ error: 'Full name, email address, and password are required.' });
    }
    if (name.length < 2) {
      return res.status(400).json({ error: 'Please enter your full name.' });
    }
    if (password.length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters long.' });
    }

    const emailCheck = await isValidRealEmail(mail);
    if (!emailCheck.valid) {
      return res.status(400).json({ error: emailCheck.reason });
    }

    if (queries.findUserByEmail.get(mail)) {
      return res.status(409).json({ error: 'This email address is already registered. Please sign in.' });
    }

    // 45-second resend cooldown
    const prev = otpStore.get(mail);
    if (prev && Date.now() - prev.lastSentAt < 45 * 1000) {
      const waitSec = Math.ceil((45 * 1000 - (Date.now() - prev.lastSentAt)) / 1000);
      return res.status(429).json({ error: `Please wait ${waitSec} seconds before requesting a new code.` });
    }

    // Clean up expired entries
    const now = Date.now();
    for (const [k, v] of otpStore.entries()) {
      if (now > v.expiresAt) otpStore.delete(k);
    }

    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    const passwordHash = await bcrypt.hash(password, 10);

    otpStore.set(mail, {
      otp,
      expiresAt: now + 5 * 60 * 1000, // Valid for 5 minutes
      lastSentAt: now,
      attempts: 0,
      userData: { name, email: mail, passwordHash },
    });

    const proto = (req.headers['x-forwarded-proto'] || req.protocol || 'https').split(',')[0].trim();
    const backendBaseUrl = (process.env.BACKEND_URL || `${proto}://${req.get('host')}`).replace(/\/+$/, '');
    await sendOtpViaBrevo(mail, name, otp, backendBaseUrl);

    res.json({ ok: true, message: 'A 6-digit verification code has been sent to your email address.' });
  } catch (err) {
    console.error('Send OTP Error:', err);
    res.status(500).json({ error: 'Unable to send the verification email. Please try again later.' });
  }
});

// Step 2 of Registration: Verify OTP and create user account in SQLite
router.post('/verify-otp', async (req, res) => {
  try {
    const mail = String(req.body?.email || '').trim().toLowerCase();
    const enteredOtp = String(req.body?.otp || '').trim();

    const record = otpStore.get(mail);
    if (!record) {
      return res.status(400).json({ error: 'No active verification code found. Please request a new code.' });
    }
    if (Date.now() > record.expiresAt) {
      otpStore.delete(mail);
      return res.status(400).json({ error: 'Your verification code has expired. Please request a new one.' });
    }
    if (record.attempts >= 5) {
      otpStore.delete(mail);
      return res.status(429).json({ error: 'Too many failed attempts. Please request a new verification code.' });
    }
    if (record.otp !== enteredOtp) {
      record.attempts += 1;
      return res.status(400).json({ error: 'Incorrect verification code. Please check your inbox or spam folder.' });
    }

    if (queries.findUserByEmail.get(mail)) {
      otpStore.delete(mail);
      return res.status(409).json({ error: 'This email address is already registered.' });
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

// Block direct /register bypass without OTP verification
router.post('/register', (req, res) => {
  res.status(400).json({ error: 'Email OTP verification is required to complete registration.' });
});

// Standard Login Route
router.post('/login', async (req, res) => {
  const { email, password } = req.body || {};
  const user = queries.findUserByEmail.get(String(email || '').trim().toLowerCase());
  if (!user || !(await bcrypt.compare(password || '', user.password))) {
    return res.status(401).json({ error: 'Incorrect email address or password.' });
  }
  const safe = { id: Number(user.id), name: user.name, email: user.email };
  res.json({ token: sign(safe), user: safe });
});

// Open Authentication: Google OAuth 2.0
router.post('/google', async (req, res) => {
  try {
    const { credential } = req.body || {};
    if (!credential) {
      return res.status(400).json({ error: 'Google authentication token is missing.' });
    }
    if (!process.env.GOOGLE_CLIENT_ID) {
      return res.status(500).json({ error: 'Google OAuth is not configured on the server.' });
    }

    const ticket = await googleClient.verifyIdToken({
      idToken: credential,
      audience: process.env.GOOGLE_CLIENT_ID,
    });

    const payload = ticket.getPayload();
    if (!payload?.email || !payload.email_verified) {
      return res.status(400).json({ error: 'Your Google account email is not verified.' });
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
    res.status(401).json({ error: 'Google authentication failed. Please try again.' });
  }
});

// Lightweight Copy OTP Helper Page (does not redirect to /register)
router.get('/copy-otp', (req, res) => {
  const code = String(req.query.code || '').replace(/\D/g, '').slice(0, 6);
  if (code.length !== 6) {
    return res.status(400).send('Invalid verification code.');
  }

  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.send(`<!DOCTYPE html>
  <html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Copy Verification Code - Adtech Corp</title>
    <style>
      body { margin: 0; min-height: 100vh; display: flex; align-items: center; justify-content: center; background: #0a0b10; color: #fff; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; padding: 16px; }
      .card { width: 100%; max-width: 380px; background: #12131a; border: 1px solid #262730; border-radius: 18px; padding: 28px; text-align: center; box-shadow: 0 24px 60px rgba(0,0,0,0.6); }
      .tag { font-size: 11px; font-weight: 700; letter-spacing: 2px; color: #e5322d; text-transform: uppercase; margin: 0 0 10px; }
      .code { font-family: 'Courier New', monospace; font-size: 36px; font-weight: 800; letter-spacing: 10px; padding: 16px 12px 16px 22px; background: #181a24; border: 1px solid #2e303d; border-radius: 12px; margin: 16px 0; user-select: all; }
      button { width: 100%; padding: 12px 20px; border: none; border-radius: 10px; font-size: 14px; font-weight: 700; cursor: pointer; background: #e5322d; color: #fff; transition: background 0.2s; }
      button.done { background: #10b981; color: #052e16; }
      p.hint { font-size: 12px; color: #9ca3af; margin: 14px 0 0; line-height: 1.5; }
    </style>
  </head>
  <body>
    <div class="card">
      <p class="tag">Adtech Corp OTP</p>
      <div class="code" id="otp">${code}</div>
      <button id="btn" onclick="copyOtp()">Copy Code</button>
      <p class="hint" id="msg">Click Copy Code, then return to your Register tab and paste it.</p>
    </div>
    <script>
      const code = "${code}";
      const btn = document.getElementById('btn');
      const msg = document.getElementById('msg');
      async function copyOtp() {
        try {
          await navigator.clipboard.writeText(code);
          btn.textContent = 'Copied!';
          btn.className = 'done';
          msg.textContent = 'Code copied! Switch back to your Register tab and paste it.';
        } catch {
          const range = document.createRange();
          range.selectNodeContents(document.getElementById('otp'));
          const sel = window.getSelection();
          sel.removeAllRanges();
          sel.addRange(range);
          document.execCommand('copy');
          btn.textContent = 'Copied!';
          btn.className = 'done';
          msg.textContent = 'Code copied! Switch back to your Register tab and paste it.';
        }
      }
      copyOtp();
    </script>
  </body>
  </html>`);
});

module.exports = router;