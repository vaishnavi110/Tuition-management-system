const nodemailer = require('nodemailer');

const escapeHtml = (str) => String(str || '')
  .replace(/&/g, '&amp;')
  .replace(/</g, '&lt;')
  .replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;')
  .replace(/'/g, '&#39;');

const getSmtpConfig = () => {
  const user = (process.env.SMTP_USER || '').trim();
  const pass = (process.env.SMTP_PASS || '').trim();
  const host = (process.env.SMTP_HOST || (user ? 'smtp.gmail.com' : '')).trim();
  const port = Number(process.env.SMTP_PORT || 587);
  const from = (process.env.SMTP_FROM || (user ? `TuitionHub Academy <${user}>` : '')).trim();

  return { host, port, user, pass, from };
};

const isSmtpConfigured = () => {
  const cfg = getSmtpConfig();
  return Boolean(cfg.host && cfg.user && cfg.pass);
};

/**
 * Sends a 6-digit password reset OTP email via configured SMTP provider
 * (e.g. Gmail App Password or Resend SMTP). In local development without SMTP,
 * logs the OTP cleanly to the server console.
 */
const sendPasswordResetOtp = async ({ toEmail, userName, otp, expiresMinutes = 15 }) => {
  if (!isSmtpConfigured()) {
    if (process.env.NODE_ENV === 'production') {
      console.warn('[EmailService] SMTP_USER/SMTP_PASS not configured in production; OTP email skipped.');
      return { delivered: false, channel: 'UNCONFIGURED' };
    }
    console.info(
      `[DEV OTP] Password reset code for ${toEmail} (${userName || 'User'}): ${otp} (valid ${expiresMinutes} mins)`
    );
    return { delivered: true, channel: 'DEV_CONSOLE' };
  }

  const cfg = getSmtpConfig();
  const transporter = nodemailer.createTransport({
    host: cfg.host,
    port: cfg.port,
    secure: cfg.port === 465,
    auth: {
      user: cfg.user,
      pass: cfg.pass
    }
  });

  const displayName = userName || 'Learner';
  const safeDisplayName = escapeHtml(displayName);
  const subject = 'TuitionHub Password Reset Code (Valid 15 Minutes)';
  const textBody = [
    `Hello ${displayName},`,
    '',
    `Your TuitionHub password reset code is: ${otp}`,
    '',
    `This code expires in ${expiresMinutes} minutes and can only be used once.`,
    'If you did not request a password reset, you can safely ignore this email or inform your Academy Administrator.'
  ].join('\n');

  const htmlBody = `
    <div style="font-family: Arial, sans-serif; max-width: 520px; margin: 0 auto; padding: 24px; border: 1px solid #e2e8f0; border-radius: 16px; color: #0f172a;">
      <h2 style="margin: 0 0 8px; color: #4f46e5;">TuitionHub Password Reset</h2>
      <p style="font-size: 14px; color: #475569; margin: 0 0 16px;">Hello ${safeDisplayName}, use the 6-digit code below to reset your password:</p>
      <div style="background: #f8fafc; border: 1px solid #cbd5e1; border-radius: 12px; padding: 16px; text-align: center; font-size: 28px; font-weight: bold; letter-spacing: 8px; color: #1e293b;">
        ${otp}
      </div>
      <p style="font-size: 12px; color: #64748b; margin: 16px 0 0;">
        This code expires in <strong>${expiresMinutes} minutes</strong>. Never share it with anyone.
      </p>
    </div>
  `;

  await transporter.sendMail({
    from: cfg.from || cfg.user,
    to: toEmail,
    subject,
    text: textBody,
    html: htmlBody
  });

  return { delivered: true, channel: 'SMTP' };
};

module.exports = {
  isSmtpConfigured,
  sendPasswordResetOtp
};
