import { createClient } from '@supabase/supabase-js';

export async function onRequestPost(context) {
  const { request, env } = context;

  let data;
  try {
    data = await request.json();
  } catch {
    return new Response(JSON.stringify({ error: 'Invalid JSON' }), { status: 400, headers: { 'Content-Type': 'application/json' } });
  }

  const { lead_id, sig1_name, sig1_date, sig1_img, sig2_name, sig2_date, sig2_img } = data;

  if (!sig1_name || !sig1_date || !sig1_img) {
    return new Response(JSON.stringify({ error: 'Missing required fields' }), { status: 400, headers: { 'Content-Type': 'application/json' } });
  }

  const supabase = createClient(env.SUPABASE_URL, env.SUPABASE_SERVICE_KEY);

  const { error: dbError } = await supabase.from('fdd_receipts').insert({
    lead_id: lead_id || null, sig1_name, sig1_date, sig1_img,
    sig2_name: sig2_name || null, sig2_date: sig2_date || null, sig2_img: sig2_img || null,
  });
  if (dbError) console.error('Supabase insert error:', dbError.message);

  if (lead_id) {
    const { error: updateErr } = await supabase
      .from('leads')
      .update({ status: 'receipt_received', receipt_received_at: new Date().toISOString() })
      .eq('id', lead_id);
    if (updateErr) console.error('Status update error:', updateErr.message);
  }

  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from: env.FROM_EMAIL || 'Magikid Franchise <noreply@magikid.com>',
        to: (env.NOTIFY_EMAIL || 'echo@magikid.com').split(',').map(e => e.trim()),
        subject: `FDD Receipt Received — ${sig1_name}`,
        html: buildAdminEmail({ sig1_name, sig1_date, sig2_name, lead_id }),
      }),
    });
    if (!res.ok) console.error('Admin email error:', await res.text());
  } catch (err) { console.error('Admin email failed:', err.message); }

  return new Response(JSON.stringify({ ok: true }), { status: 200, headers: { 'Content-Type': 'application/json' } });
}

function buildAdminEmail({ sig1_name, sig1_date, sig1_img, sig2_name, sig2_date, sig2_img, lead_id }) {
  const sigBlock = (name, date, img) => `
    <div style="margin-top:16px">
      <div style="font-size:12px;font-weight:700;color:#374151;margin-bottom:6px">${esc(name)} — ${esc(date)}</div>
      ${img ? `<img src="${img}" style="max-width:100%;max-height:120px;border:1px solid #d1d5db;border-radius:6px;background:#fff;padding:6px;display:block">` : '<div style="color:#aaa;font-size:12px">No image</div>'}
    </div>`;
  return `<!DOCTYPE html><html><body style="font-family:Arial,sans-serif;background:#f4f4f8;margin:0;padding:24px">
  <div style="background:#fff;border-radius:12px;padding:32px;max-width:580px;margin:0 auto;box-shadow:0 2px 12px rgba(0,0,0,0.08)">
    <div style="display:inline-block;background:linear-gradient(135deg,#01c1c8,#01abff);color:#fff;padding:4px 14px;border-radius:100px;font-size:11px;font-weight:700;margin-bottom:20px">FDD RECEIPT RECEIVED</div>
    <h2 style="margin:0 0 20px;color:#1a1a2e;font-size:20px">FDD Receipt Submitted</h2>
    <table style="width:100%;border-collapse:collapse">
      <tr><td style="padding:8px 0;border-bottom:1px solid #eee;font-weight:600;font-size:13px;color:#222;width:160px">Applicant</td><td style="padding:8px 0;border-bottom:1px solid #eee;font-size:13px;color:#555">${esc(sig1_name)}</td></tr>
      <tr><td style="padding:8px 0;border-bottom:1px solid #eee;font-weight:600;font-size:13px;color:#222">Date Signed</td><td style="padding:8px 0;border-bottom:1px solid #eee;font-size:13px;color:#555">${esc(sig1_date)}</td></tr>
      ${sig2_name ? `<tr><td style="padding:8px 0;border-bottom:1px solid #eee;font-weight:600;font-size:13px;color:#222">Co-Applicant</td><td style="padding:8px 0;border-bottom:1px solid #eee;font-size:13px;color:#555">${esc(sig2_name)}</td></tr>` : ''}
    </table>
    <div style="margin-top:20px;padding:16px;background:#f9fafb;border-radius:8px;border:1px solid #e5e7eb">
      <div style="font-size:13px;font-weight:700;color:#111;margin-bottom:4px">✍ Signature(s)</div>
      ${sigBlock(sig1_name, sig1_date, sig1_img)}
      ${sig2_name ? sigBlock(sig2_name, sig2_date, sig2_img) : ''}
    </div>
    <p style="margin-top:20px;font-size:13px;color:#4b5563;line-height:1.6">You may proceed with the franchise agreement <strong>no earlier than 14 calendar days</strong> from the date the receipt was signed.</p>
    <div style="margin-top:28px;font-size:12px;color:#aaa;text-align:center">Sent via Magikid Franchise Website · magikid.com</div>
  </div></body></html>`;
}

function esc(str) {
  return String(str || '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}
