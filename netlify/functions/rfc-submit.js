const { createClient } = require('@supabase/supabase-js');

exports.handler = async (event) => {
  if (event.httpMethod !== 'POST') {
    return { statusCode: 405, body: 'Method Not Allowed' };
  }

  let data;
  try {
    data = JSON.parse(event.body);
  } catch {
    return { statusCode: 400, body: JSON.stringify({ error: 'Invalid JSON' }) };
  }

  const { first_name, last_name, email, city, state, geo_interest_1 } = data;

  if (!first_name || !last_name || !email) {
    return {
      statusCode: 400,
      body: JSON.stringify({ error: 'Missing required fields' }),
    };
  }

  const supabase = createClient(
    process.env.SUPABASE_URL,
    process.env.SUPABASE_SERVICE_KEY
  );

  // Save to Supabase
  const { error: dbError } = await supabase
    .from('rfc_submissions')
    .insert({ ...data });

  if (dbError) {
    console.error('Supabase insert error:', dbError.message);
  }

  // Notify admin
  try {
    const adminRes = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: process.env.FROM_EMAIL || 'Magikid Franchise <noreply@magikid.com>',
        to: (process.env.NOTIFY_EMAIL || 'echo@magikid.com').split(',').map(e => e.trim()),
        subject: `New RFC Submission — ${first_name} ${last_name} (${city || ''}, ${state || ''})`,
        html: buildAdminEmail(data),
      }),
    });
    if (!adminRes.ok) console.error('Admin email error:', await adminRes.text());
  } catch (err) {
    console.error('Admin email failed:', err.message);
  }

  // Send scheduling email to applicant
  const calendlyUrl = 'https://calendly.com/echojiayou6/magikid-franchise-business';
  try {
    const schedRes = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: process.env.FROM_EMAIL || 'Magikid Franchise <noreply@magikid.com>',
        to: [email],
        subject: 'Schedule Your Magikid Franchise Discovery Call',
        html: buildSchedulingEmail({ first_name, calendlyUrl }),
      }),
    });
    if (!schedRes.ok) console.error('Scheduling email error:', await schedRes.text());
  } catch (err) {
    console.error('Scheduling email failed:', err.message);
  }

  return {
    statusCode: 200,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ ok: true }),
  };
};

function buildAdminEmail(d) {
  const row = (label, val) => val
    ? `<tr><td style="padding:8px 0;border-bottom:1px solid #eee;font-weight:600;font-size:13px;color:#222;width:200px">${esc(label)}</td><td style="padding:8px 0;border-bottom:1px solid #eee;font-size:13px;color:#555">${esc(val)}</td></tr>`
    : '';
  return `<!DOCTYPE html><html><body style="font-family:Arial,sans-serif;background:#f4f4f8;margin:0;padding:24px">
  <div style="background:#fff;border-radius:12px;padding:32px;max-width:600px;margin:0 auto;box-shadow:0 2px 12px rgba(0,0,0,0.08)">
    <div style="display:inline-block;background:linear-gradient(135deg,#01c1c8,#01abff);color:#fff;padding:4px 14px;border-radius:100px;font-size:11px;font-weight:700;margin-bottom:20px;letter-spacing:0.05em">MAGIKID RFC SUBMISSION</div>
    <h2 style="margin:0 0 24px;color:#1a1a2e;font-size:20px">New RFC Application Received</h2>
    <table style="width:100%;border-collapse:collapse">
      ${row('Name', `${d.first_name} ${d.last_name}`)}
      ${row('Email', d.email)}
      ${row('Phone', d.cell_phone || d.work_phone)}
      ${row('Location', [d.city, d.state, d.country].filter(Boolean).join(', '))}
      ${row('Target Area 1', d.geo_interest_1)}
      ${row('Target Area 2', d.geo_interest_2)}
      ${row('Timeframe', d.timeframe)}
      ${row('Education', d.education)}
      ${row('Liquid Assets', d.liquid_assets)}
      ${row('Funding Plan', d.funding_plan)}
      ${row('Full-time commitment', d.full_time)}
      ${row('Signed', d.signature)}
      ${row('Date', d.signature_date)}
    </table>
    <div style="margin-top:28px;font-size:12px;color:#aaa;text-align:center">Sent via Magikid Franchise Website · magikid.com</div>
  </div></body></html>`;
}

function esc(str) {
  return String(str || '')
    .replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}

function buildSchedulingEmail({ first_name, calendlyUrl }) {
  return `<!DOCTYPE html>
<html>
<head><meta charset="UTF-8"></head>
<body style="font-family:Arial,sans-serif;background:#f4f4f8;margin:0;padding:24px">
  <div style="background:#fff;border-radius:12px;padding:40px;max-width:560px;margin:0 auto;box-shadow:0 2px 12px rgba(0,0,0,0.08)">
    <div style="text-align:center;margin-bottom:28px">
      <div style="font-size:22px;font-weight:900;color:#01abff">Magikid AI Robotics Lab</div>
    </div>
    <h2 style="color:#1a1a2e;font-size:20px;margin:0 0 12px">Hi ${esc(first_name)}, your application is received!</h2>
    <p style="color:#4b5563;font-size:14px;line-height:1.7;margin:0 0 16px">
      Thank you for completing the Request for Consideration form. Our team has reviewed your submission
      and we'd love to connect with you for a <strong>Discovery Call</strong> to discuss the Magikid
      franchise opportunity in more detail.
    </p>
    <p style="color:#4b5563;font-size:14px;line-height:1.7;margin:0 0 28px">
      Please use the link below to choose a time that works best for you:
    </p>
    <div style="text-align:center;margin:28px 0">
      <a href="${calendlyUrl}" style="display:inline-block;background:linear-gradient(135deg,#01c1c8,#01abff);color:#fff;text-decoration:none;padding:14px 36px;border-radius:100px;font-weight:700;font-size:15px">Schedule My Discovery Call →</a>
    </div>
    <p style="color:#6b7280;font-size:13px;line-height:1.7;margin:0 0 8px">
      If none of the available times work for you, simply reply to this email and we'll find a time that fits your schedule.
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
