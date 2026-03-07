import { createClient } from '@supabase/supabase-js';

export async function onRequestPost(context) {
  const { request, env } = context;

  let payload;
  try {
    payload = await request.json();
  } catch {
    return new Response('Invalid JSON', { status: 400 });
  }

  const { name, email, phone, city } = payload;

  if (!name || !email || !city) {
    return new Response(JSON.stringify({ error: 'Missing required fields: name, email, city' }), {
      status: 400, headers: { 'Content-Type': 'application/json' },
    });
  }

  const supabase = createClient(env.SUPABASE_URL, env.SUPABASE_SERVICE_KEY);

  const { error: dbError } = await supabase
    .from('leads')
    .insert({ name, email, phone: phone || null, city });

  if (dbError) console.error('Supabase insert error:', dbError.message);

  const siteUrl = env.SITE_URL || 'https://magikid-franchise.pages.dev';

  // Admin notification
  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from: env.FROM_EMAIL || 'Magikid Franchise <noreply@magikid.com>',
        to: (env.NOTIFY_EMAIL || 'echo@magikid.com').split(',').map(e => e.trim()),
        subject: `New Franchise Inquiry — ${name} (${city})`,
        html: buildAdminEmail({ name, email, phone, city }),
      }),
    });
    if (!res.ok) console.error('Admin email error:', await res.text());
  } catch (err) { console.error('Admin email failed:', err.message); }

  // Welcome email to applicant
  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from: env.FROM_EMAIL || 'Magikid Franchise <noreply@magikid.com>',
        to: [email],
        subject: 'Next Step: Your Magikid Franchise Application',
        html: buildWelcomeEmail({ name, siteUrl }),
      }),
    });
    if (!res.ok) console.error('Welcome email error:', await res.text());
  } catch (err) { console.error('Welcome email failed:', err.message); }

  return new Response(JSON.stringify({ ok: true }), {
    status: 200, headers: { 'Content-Type': 'application/json' },
  });
}

function buildAdminEmail({ name, email, phone, city }) {
  return `<!DOCTYPE html><html><head><meta charset="UTF-8"></head>
<body style="font-family:Arial,sans-serif;background:#f4f4f8;margin:0;padding:24px">
  <div style="background:#fff;border-radius:12px;padding:32px;max-width:520px;margin:0 auto;box-shadow:0 2px 12px rgba(0,0,0,0.08)">
    <div style="display:inline-block;background:linear-gradient(135deg,#01c1c8,#01abff);color:#fff;padding:4px 14px;border-radius:100px;font-size:11px;font-weight:700;margin-bottom:20px">MAGIKID FRANCHISE</div>
    <h2 style="margin:0 0 24px;color:#1a1a2e;font-size:20px">New Inquiry Received</h2>
    <table style="width:100%;border-collapse:collapse">
      <tr><td style="padding:10px 0;border-bottom:1px solid #eee;font-weight:700;font-size:14px;color:#222;width:110px">Name</td><td style="padding:10px 0;border-bottom:1px solid #eee;font-size:14px;color:#555">${esc(name)}</td></tr>
      <tr><td style="padding:10px 0;border-bottom:1px solid #eee;font-weight:700;font-size:14px;color:#222">Email</td><td style="padding:10px 0;border-bottom:1px solid #eee;font-size:14px;color:#555"><a href="mailto:${esc(email)}">${esc(email)}</a></td></tr>
      <tr><td style="padding:10px 0;border-bottom:1px solid #eee;font-weight:700;font-size:14px;color:#222">Phone</td><td style="padding:10px 0;border-bottom:1px solid #eee;font-size:14px;color:#555">${phone ? esc(phone) : '—'}</td></tr>
      <tr><td style="padding:10px 0;font-weight:700;font-size:14px;color:#222">City</td><td style="padding:10px 0;font-size:14px;color:#555">${esc(city)}</td></tr>
    </table>
    <div style="margin-top:28px;font-size:12px;color:#aaa;text-align:center">Sent via Magikid Franchise Website · magikid.com</div>
  </div>
</body></html>`;
}

function buildWelcomeEmail({ name, siteUrl }) {
  const formUrl = `${siteUrl}/consideration-form.html`;
  const brochureUrl = `${siteUrl}/assets/Franchise%20Brochure-MAGIKID%20ROBOTICS%20LAB%20.pdf`;
  return `<!DOCTYPE html><html><head><meta charset="UTF-8"></head>
<body style="font-family:Arial,sans-serif;background:#f4f4f8;margin:0;padding:24px">
  <div style="background:#fff;border-radius:12px;padding:40px;max-width:560px;margin:0 auto;box-shadow:0 2px 12px rgba(0,0,0,0.08)">
    <div style="text-align:center;margin-bottom:28px"><div style="font-size:22px;font-weight:900;color:#01abff">Magikid AI Robotics Lab</div></div>
    <h2 style="color:#1a1a2e;font-size:20px;margin:0 0 12px">Hi ${esc(name)}, thank you for your interest!</h2>
    <p style="color:#4b5563;font-size:14px;line-height:1.7;margin:0 0 24px">We've received your inquiry! As a next step, please complete our <strong>Request for Consideration (RFC)</strong> form.</p>
    <div style="text-align:center;margin:28px 0"><a href="${formUrl}" style="display:inline-block;background:linear-gradient(135deg,#01c1c8,#01abff);color:#fff;text-decoration:none;padding:14px 36px;border-radius:100px;font-weight:700;font-size:15px">Complete My Application →</a></div>
    <div style="text-align:center;margin-bottom:32px"><a href="${brochureUrl}" style="display:inline-block;border:2px solid #01abff;color:#01abff;text-decoration:none;padding:11px 28px;border-radius:100px;font-weight:700;font-size:14px">⬇ Download Franchise Brochure</a></div>
    <p style="color:#1a1a2e;font-size:13px;font-weight:600;margin-top:16px">— The Magikid Franchise Team</p>
    <div style="margin-top:32px;padding-top:20px;border-top:1px solid #e5e7eb;font-size:11px;color:#aaa;text-align:center">Magikid AI Robotics Lab · magikid.com</div>
  </div>
</body></html>`;
}

function esc(str) {
  return String(str || '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}
