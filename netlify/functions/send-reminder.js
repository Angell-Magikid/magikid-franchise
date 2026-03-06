const { createClient } = require('@supabase/supabase-js');

exports.handler = async (event) => {
  if (event.httpMethod !== 'POST') {
    return { statusCode: 405, body: 'Method Not Allowed' };
  }

  let payload;
  try {
    payload = JSON.parse(event.body);
  } catch {
    return { statusCode: 400, body: JSON.stringify({ error: 'Invalid JSON' }) };
  }

  const { email, name, receipt_url } = payload;

  if (!email || !receipt_url) {
    return { statusCode: 400, body: JSON.stringify({ error: 'Missing email or receipt_url' }) };
  }

  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: process.env.FROM_EMAIL || 'Magikid Franchise <noreply@magikid.com>',
        to: [email],
        subject: 'Reminder: Please Sign Your FDD Receipt — Magikid Franchise',
        html: buildReminderEmail({ name, receipt_url }),
      }),
    });
    if (!res.ok) {
      const errText = await res.text();
      console.error('Reminder email error:', errText);
      return { statusCode: 500, body: JSON.stringify({ error: 'Email send failed' }) };
    }
  } catch (err) {
    console.error('Reminder email failed:', err.message);
    return { statusCode: 500, body: JSON.stringify({ error: 'Email send failed' }) };
  }

  return {
    statusCode: 200,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ ok: true }),
  };
};

function buildReminderEmail({ name, receipt_url }) {
  return `<!DOCTYPE html>
<html>
<head><meta charset="UTF-8"></head>
<body style="font-family:Arial,sans-serif;background:#f4f4f8;margin:0;padding:24px">
  <div style="background:#fff;border-radius:12px;padding:40px;max-width:560px;margin:0 auto;box-shadow:0 2px 12px rgba(0,0,0,0.08)">
    <div style="text-align:center;margin-bottom:28px">
      <div style="font-size:22px;font-weight:900;color:#01abff">Magikid AI Robotics Lab</div>
    </div>
    <h2 style="color:#1a1a2e;font-size:20px;margin:0 0 12px">Hi ${esc(name)}, a quick reminder!</h2>
    <p style="color:#4b5563;font-size:14px;line-height:1.7;margin:0 0 16px">
      We noticed you haven't yet signed and returned the <strong>FDD Receipt</strong> that was sent to you.
      This is a required step before we can proceed with your franchise agreement.
    </p>
    <div style="background:#fffbeb;border:1px solid #fde68a;border-radius:10px;padding:18px 20px;margin:20px 0">
      <p style="color:#92400e;font-size:14px;font-weight:700;margin:0 0 6px">⚠ Action Required</p>
      <p style="color:#92400e;font-size:13px;line-height:1.6;margin:0">
        Please sign the FDD Receipt at your earliest convenience. The 14-day waiting period begins
        from the date of your signature — signing sooner means you can move forward sooner!
      </p>
    </div>
    <div style="text-align:center;margin:28px 0">
      <a href="${receipt_url}" style="display:inline-block;background:linear-gradient(135deg,#01c1c8,#01abff);color:#fff;text-decoration:none;padding:14px 36px;border-radius:100px;font-weight:700;font-size:15px">✍ Sign FDD Receipt Now</a>
    </div>
    <p style="color:#6b7280;font-size:13px;line-height:1.7;margin:0 0 8px">
      If you have any questions or concerns, please don't hesitate to reach out. We're here to help.
    </p>
    <p style="color:#1a1a2e;font-size:13px;font-weight:600;margin-top:16px">— The Magikid Franchise Team</p>
    <div style="margin-top:32px;padding-top:20px;border-top:1px solid #e5e7eb;font-size:11px;color:#aaa;text-align:center">
      Magikid AI Robotics Lab · magikid.com
    </div>
  </div>
</body>
</html>`;
}

function esc(str) {
  return String(str || '')
    .replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}
