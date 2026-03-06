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

  const { lead_id, sig1_name, sig1_date, sig1_img, sig2_name, sig2_date, sig2_img } = data;

  if (!sig1_name || !sig1_date || !sig1_img) {
    return { statusCode: 400, body: JSON.stringify({ error: 'Missing required fields' }) };
  }

  const supabase = createClient(
    process.env.SUPABASE_URL,
    process.env.SUPABASE_SERVICE_KEY
  );

  // Save receipt to Supabase
  const { error: dbError } = await supabase
    .from('fdd_receipts')
    .insert({
      lead_id:   lead_id || null,
      sig1_name,
      sig1_date,
      sig1_img,
      sig2_name: sig2_name || null,
      sig2_date: sig2_date || null,
      sig2_img:  sig2_img  || null,
    });

  if (dbError) {
    console.error('Supabase insert error:', dbError.message);
  }

  // Update lead status to receipt_received
  if (lead_id) {
    const { error: updateErr } = await supabase
      .from('leads')
      .update({ status: 'receipt_received', receipt_received_at: new Date().toISOString() })
      .eq('id', lead_id);
    if (updateErr) console.error('Status update error:', updateErr.message);
  }

  // Notify admin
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
        subject: `FDD Receipt Received — ${sig1_name}`,
        html: buildAdminEmail({ sig1_name, sig1_date, sig2_name, lead_id }),
      }),
    });
    if (!res.ok) console.error('Admin email error:', await res.text());
  } catch (err) {
    console.error('Admin email failed:', err.message);
  }

  return {
    statusCode: 200,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ ok: true }),
  };
};

function buildAdminEmail({ sig1_name, sig1_date, sig2_name, lead_id }) {
  return `<!DOCTYPE html><html><body style="font-family:Arial,sans-serif;background:#f4f4f8;margin:0;padding:24px">
  <div style="background:#fff;border-radius:12px;padding:32px;max-width:560px;margin:0 auto;box-shadow:0 2px 12px rgba(0,0,0,0.08)">
    <div style="display:inline-block;background:linear-gradient(135deg,#01c1c8,#01abff);color:#fff;padding:4px 14px;border-radius:100px;font-size:11px;font-weight:700;margin-bottom:20px;letter-spacing:0.05em">FDD RECEIPT RECEIVED</div>
    <h2 style="margin:0 0 20px;color:#1a1a2e;font-size:20px">FDD Receipt Submitted</h2>
    <table style="width:100%;border-collapse:collapse">
      <tr><td style="padding:8px 0;border-bottom:1px solid #eee;font-weight:600;font-size:13px;color:#222;width:160px">Applicant Name</td><td style="padding:8px 0;border-bottom:1px solid #eee;font-size:13px;color:#555">${esc(sig1_name)}</td></tr>
      <tr><td style="padding:8px 0;border-bottom:1px solid #eee;font-weight:600;font-size:13px;color:#222">Date Signed</td><td style="padding:8px 0;border-bottom:1px solid #eee;font-size:13px;color:#555">${esc(sig1_date)}</td></tr>
      ${sig2_name ? `<tr><td style="padding:8px 0;border-bottom:1px solid #eee;font-weight:600;font-size:13px;color:#222">Co-Applicant</td><td style="padding:8px 0;border-bottom:1px solid #eee;font-size:13px;color:#555">${esc(sig2_name)}</td></tr>` : ''}
    </table>
    <p style="margin-top:20px;font-size:13px;color:#4b5563;line-height:1.6">Per FDD regulations, you may proceed with the franchise agreement <strong>no earlier than 14 calendar days</strong> from the date the receipt was signed.</p>
    <div style="margin-top:28px;font-size:12px;color:#aaa;text-align:center">Sent via Magikid Franchise Website · magikid.com</div>
  </div></body></html>`;
}

function esc(str) {
  return String(str || '')
    .replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}
