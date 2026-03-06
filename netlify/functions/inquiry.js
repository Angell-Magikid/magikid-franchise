const { createClient } = require('@supabase/supabase-js');

exports.handler = async (event) => {
  if (event.httpMethod !== 'POST') {
    return { statusCode: 405, body: 'Method Not Allowed' };
  }

  let payload;
  try {
    payload = JSON.parse(event.body);
  } catch {
    return { statusCode: 400, body: 'Invalid JSON' };
  }

  const { name, email, phone, city } = payload;

  if (!name || !email || !city) {
    return {
      statusCode: 400,
      body: JSON.stringify({ error: 'Missing required fields: name, email, city' }),
    };
  }

  // ── 1. Save lead to Supabase ──────────────────────────────────────────────
  const supabase = createClient(
    process.env.SUPABASE_URL,
    process.env.SUPABASE_SERVICE_KEY
  );

  const { error: dbError } = await supabase
    .from('leads')
    .insert({ name, email, phone: phone || null, city });

  if (dbError) {
    console.error('Supabase insert error:', dbError.message);
    // Don't block the response — still send the notification email
  }

  // ── 2. Send email notification via Resend ─────────────────────────────────
  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: process.env.FROM_EMAIL || 'Magikid Franchise <noreply@magikid.com>',
        to: (process.env.NOTIFY_EMAIL || 'echo@magikid.com').split(',').map(e => e.trim()),
        subject: `New Franchise Inquiry — ${name} (${city})`,
        html: buildEmailHtml({ name, email, phone, city }),
      }),
    });

    if (!res.ok) {
      const errText = await res.text();
      console.error('Resend API error:', errText);
    }
  } catch (emailErr) {
    console.error('Email send failed:', emailErr.message);
  }

  // ── 3. Send welcome email to applicant ───────────────────────────────────
  const siteUrl = process.env.SITE_URL || 'https://magikid-franchise.netlify.app';
  try {
    const welcomeRes = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: process.env.FROM_EMAIL || 'Magikid Franchise <noreply@magikid.com>',
        to: [email],
        subject: 'Next Step: Your Magikid Franchise Application',
        html: buildWelcomeEmail({ name, siteUrl }),
      }),
    });
    if (!welcomeRes.ok) console.error('Welcome email error:', await welcomeRes.text());
  } catch (err) {
    console.error('Welcome email failed:', err.message);
  }

  return {
    statusCode: 200,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ ok: true }),
  };
};

function buildEmailHtml({ name, email, phone, city }) {
  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <style>
    body { font-family: Arial, sans-serif; background: #f4f4f8; margin: 0; padding: 24px; }
    .card { background: #fff; border-radius: 12px; padding: 32px; max-width: 520px; margin: 0 auto; box-shadow: 0 2px 12px rgba(0,0,0,0.08); }
    .badge { display: inline-block; background: #6c63ff; color: #fff; padding: 4px 12px; border-radius: 100px; font-size: 12px; font-weight: 700; margin-bottom: 20px; letter-spacing: 0.05em; }
    h2 { margin: 0 0 24px; color: #1a1a2e; font-size: 20px; }
    table { width: 100%; border-collapse: collapse; }
    td { padding: 10px 0; border-bottom: 1px solid #eee; font-size: 14px; color: #444; vertical-align: top; }
    td:first-child { font-weight: 700; color: #222; width: 110px; }
    td:last-child { color: #555; }
    .footer { margin-top: 28px; font-size: 12px; color: #aaa; text-align: center; }
  </style>
</head>
<body>
  <div class="card">
    <div class="badge">MAGIKID FRANCHISE</div>
    <h2>New Inquiry Received</h2>
    <table>
      <tr><td>Name</td><td>${esc(name)}</td></tr>
      <tr><td>Email</td><td><a href="mailto:${esc(email)}">${esc(email)}</a></td></tr>
      <tr><td>Phone</td><td>${phone ? esc(phone) : '—'}</td></tr>
      <tr><td>City / State</td><td>${esc(city)}</td></tr>
    </table>
    <div class="footer">Sent via Magikid Franchise Website · magikid.com</div>
  </div>
</body>
</html>`;
}

function esc(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function buildWelcomeEmail({ name, siteUrl }) {
  const formUrl    = `${siteUrl}/consideration-form.html`;
  const brochureUrl = `${siteUrl}/assets/Franchise%20Brochure-MAGIKID%20ROBOTICS%20LAB%20.pdf`;
  return `<!DOCTYPE html>
<html>
<head><meta charset="UTF-8"></head>
<body style="font-family:Arial,sans-serif;background:#f4f4f8;margin:0;padding:24px">
  <div style="background:#fff;border-radius:12px;padding:40px;max-width:560px;margin:0 auto;box-shadow:0 2px 12px rgba(0,0,0,0.08)">
    <div style="text-align:center;margin-bottom:28px">
      <div style="display:inline-block;background:linear-gradient(135deg,#01c1c8,#01abff);-webkit-background-clip:text;-webkit-text-fill-color:transparent;font-size:22px;font-weight:900;letter-spacing:-0.5px">Magikid AI Robotics Lab</div>
    </div>
    <h2 style="color:#1a1a2e;font-size:20px;margin:0 0 12px">Hi ${esc(name)}, thank you for your interest!</h2>
    <p style="color:#4b5563;font-size:14px;line-height:1.7;margin:0 0 24px">
      We've received your inquiry and are excited to connect with you about the Magikid franchise opportunity.
      As a next step, we'd love to learn more about you. Please take a few minutes to complete our
      <strong>Request for Consideration (RFC)</strong> form — it helps us better understand your background
      and goals so we can have a more meaningful conversation.
    </p>
    <div style="text-align:center;margin:28px 0">
      <a href="${formUrl}" style="display:inline-block;background:linear-gradient(135deg,#01c1c8,#01abff);color:#fff;text-decoration:none;padding:14px 36px;border-radius:100px;font-weight:700;font-size:15px">Complete My Application →</a>
    </div>
    <p style="color:#4b5563;font-size:14px;line-height:1.7;margin:0 0 16px">
      In the meantime, feel free to download our franchise brochure to learn more about what makes Magikid special:
    </p>
    <div style="text-align:center;margin-bottom:32px">
      <a href="${brochureUrl}" style="display:inline-block;border:2px solid #01abff;color:#01abff;text-decoration:none;padding:11px 28px;border-radius:100px;font-weight:700;font-size:14px">⬇ Download Franchise Brochure</a>
    </div>
    <p style="color:#4b5563;font-size:13px;line-height:1.7;margin:0 0 8px">
      If you have any questions, simply reply to this email or reach out to us directly.
    </p>
    <p style="color:#4b5563;font-size:13px">We look forward to speaking with you!</p>
    <p style="color:#1a1a2e;font-size:13px;font-weight:600;margin-top:16px">— The Magikid Franchise Team</p>
    <div style="margin-top:32px;padding-top:20px;border-top:1px solid #e5e7eb;font-size:11px;color:#aaa;text-align:center">
      Magikid AI Robotics Lab · magikid.com
    </div>
  </div>
</body>
</html>`;
}
