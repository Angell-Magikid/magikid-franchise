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
