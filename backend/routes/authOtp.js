let cachedSenderEmail = null;

// Sirf BREVO_API_KEY se verified sender email auto-fetch karega (ek hi baar)
async function getBrevoSenderEmail() {
  if (cachedSenderEmail) return cachedSenderEmail;

  const headers = {
    accept: 'application/json',
    'api-key': process.env.BREVO_API_KEY,
  };

  // 1. Verified senders list se active email uthayega
  const res = await fetch('https://api.brevo.com/v3/senders', { headers });
  if (res.ok) {
    const data = await res.json();
    const activeSender = data.senders?.find((s) => s.active) || data.senders?.[0];
    if (activeSender?.email) {
      cachedSenderEmail = activeSender.email;
      return cachedSenderEmail;
    }
  }

  // 2. Fallback: Brevo account ka primary email uthayega
  const accRes = await fetch('https://api.brevo.com/v3/account', { headers });
  if (accRes.ok) {
    const acc = await accRes.json();
    if (acc?.email) {
      cachedSenderEmail = acc.email;
      return cachedSenderEmail;
    }
  }

  throw new Error('Brevo account mein koi active sender email nahi mila.');
}

// Sirf API key ke through OTP email bhejne ka function
async function sendOtpViaBrevo(toEmail, toName, otp) {
  if (!process.env.BREVO_API_KEY) {
    throw new Error('BREVO_API_KEY environment mein set nahi hai.');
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
      sender: {
        name: 'Adtech Corp',
        email: senderEmail,
      },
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