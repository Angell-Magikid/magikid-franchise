import { createClient } from '@supabase/supabase-js';

export async function onRequestPost(context) {
  const { request, env } = context;

  let data;
  try {
    data = await request.json();
  } catch {
    return new Response(JSON.stringify({ error: 'Invalid JSON' }), { status: 400, headers: { 'Content-Type': 'application/json' } });
  }

  const { first_name, last_name, email, city, state } = data;

  if (!first_name || !last_name || !email) {
    return new Response(JSON.stringify({ error: 'Missing required fields' }), { status: 400, headers: { 'Content-Type': 'application/json' } });
  }

  const supabase = createClient(env.SUPABASE_URL, env.SUPABASE_SERVICE_KEY);

  const { error: dbError } = await supabase.from('rfc_submissions').insert({ ...data });
  if (dbError) console.error('Supabase insert error:', dbError.message);

  // Auto-update lead status to rfc_submitted by email match
  const { data: matchedLeads } = await supabase
    .from('leads')
    .select('id')
    .eq('email', email)
    .order('created_at', { ascending: false })
    .limit(1);
  if (matchedLeads && matchedLeads.length > 0) {
    await supabase.from('leads').update({ status: 'rfc_submitted' }).eq('id', matchedLeads[0].id);
  }

  // Admin notification
  try {
    const adminRes = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from: env.FROM_EMAIL || 'Magikid Franchise <noreply@magikid.com>',
        to: (env.NOTIFY_EMAIL || 'echo@magikid.com').split(',').map(e => e.trim()),
        subject: `New RFC Submission — ${first_name} ${last_name} (${city || ''}, ${state || ''})`,
        html: buildAdminEmail(data),
      }),
    });
    if (!adminRes.ok) console.error('Admin email error:', await adminRes.text());
  } catch (err) { console.error('Admin email failed:', err.message); }

  // Scheduling email to applicant
  const calendlyUrl = `https://calendly.com/echojiayou6/magikid-franchise-business?utm_source=magikid&utm_content=${encodeURIComponent(email)}`;
  try {
    const schedRes = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from: env.FROM_EMAIL || 'Magikid Franchise <noreply@magikid.com>',
        to: [email],
        subject: 'Schedule Your Magikid Franchise Discovery Call',
        html: buildSchedulingEmail({ first_name, calendlyUrl }),
      }),
    });
    if (!schedRes.ok) console.error('Scheduling email error:', await schedRes.text());
  } catch (err) { console.error('Scheduling email failed:', err.message); }

  return new Response(JSON.stringify({ ok: true }), { status: 200, headers: { 'Content-Type': 'application/json' } });
}

function buildAdminEmail(d) {
  const row = (label, val) => val
    ? `<tr><td style="padding:8px 0;border-bottom:1px solid #eee;font-weight:600;font-size:13px;color:#222;width:200px">${esc(label)}</td><td style="padding:8px 0;border-bottom:1px solid #eee;font-size:13px;color:#555">${esc(val)}</td></tr>`
    : '';
  return `<!DOCTYPE html><html><body style="font-family:Arial,sans-serif;background:#f4f4f8;margin:0;padding:24px">
  <div style="background:#fff;border-radius:12px;padding:32px;max-width:600px;margin:0 auto;box-shadow:0 2px 12px rgba(0,0,0,0.08)">
    <div style="display:inline-block;background:linear-gradient(135deg,#01c1c8,#01abff);color:#fff;padding:4px 14px;border-radius:100px;font-size:11px;font-weight:700;margin-bottom:20px">MAGIKID RFC SUBMISSION</div>
    <h2 style="margin:0 0 24px;color:#1a1a2e;font-size:20px">New RFC Application Received</h2>
    <table style="width:100%;border-collapse:collapse">
      ${row('Name', `${d.first_name} ${d.last_name}`)}
      ${row('Email', d.email)}
      ${row('Phone', d.cell_phone || d.work_phone)}
      ${row('Location', [d.city, d.state, d.country].filter(Boolean).join(', '))}
      ${row('Target Area 1', d.geo_interest_1)}
      ${row('Target Area 2', d.geo_interest_2)}
      ${row('Timeframe', d.timeframe)}
      ${row('Liquid Assets', d.liquid_assets)}
      ${row('Full-time commitment', d.full_time)}
    </table>
    <div style="margin-top:28px;font-size:12px;color:#aaa;text-align:center">Sent via Magikid Franchise Website · magikid.com</div>
  </div></body></html>`;
}

function buildSchedulingEmail({ first_name, calendlyUrl }) {
  return `<!DOCTYPE html><html><head><meta charset="UTF-8"></head>
<body style="font-family:Arial,sans-serif;background:#f4f4f8;margin:0;padding:24px">
  <div style="background:#fff;border-radius:12px;padding:40px;max-width:560px;margin:0 auto;box-shadow:0 2px 12px rgba(0,0,0,0.08)">
    <div style="text-align:center;margin-bottom:28px"><div style="font-size:22px;font-weight:900;color:#01abff">Magikid AI Robotics Lab</div></div>
    <h2 style="color:#1a1a2e;font-size:20px;margin:0 0 12px">Hi ${esc(first_name)}, your application is received!</h2>
    <p style="color:#4b5563;font-size:14px;line-height:1.7;margin:0 0 28px">Thank you for completing the RFC form. Please schedule a <strong>Discovery Call</strong> to discuss the opportunity:</p>
    <div style="text-align:center;margin:28px 0"><a href="${calendlyUrl}" style="display:inline-block;background:linear-gradient(135deg,#01c1c8,#01abff);color:#fff;text-decoration:none;padding:14px 36px;border-radius:100px;font-weight:700;font-size:15px">Schedule My Discovery Call →</a></div>
    <p style="color:#1a1a2e;font-size:13px;font-weight:600;margin-top:16px">— The Magikid Franchise Team</p>
    <div style="margin-top:32px;padding-top:20px;border-top:1px solid #e5e7eb;font-size:11px;color:#aaa;text-align:center">Magikid AI Robotics Lab · magikid.com</div>
  </div>
</body></html>`;
}

function esc(str) {
  return String(str || '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}
