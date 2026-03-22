import { createClient } from '@supabase/supabase-js';

export async function onRequestPost(context) {
  const { request, env } = context;

  let payload;
  try {
    payload = await request.json();
  } catch {
    return new Response(JSON.stringify({ error: 'Invalid JSON' }), { status: 400, headers: { 'Content-Type': 'application/json' } });
  }

  const { lead_id, name, email } = payload;

  if (!lead_id || !email) {
    return new Response(JSON.stringify({ error: 'Missing lead_id or email' }), { status: 400, headers: { 'Content-Type': 'application/json' } });
  }

  const supabase = createClient(env.SUPABASE_URL, env.SUPABASE_SERVICE_KEY);

  const { error: updateErr } = await supabase
    .from('leads')
    .update({ status: 'fdd_sent', fdd_sent_at: new Date().toISOString() })
    .eq('id', lead_id);

  if (updateErr) {
    console.error('Status update error:', updateErr.message);
    return new Response(JSON.stringify({ error: 'Database update failed' }), { status: 500, headers: { 'Content-Type': 'application/json' } });
  }

  const siteUrl = env.SITE_URL || 'https://magikid-franchise.pages.dev';
  const fddUrl = `${siteUrl}/assets/MagiKid.%202025%20FDD.%202025.04.14.%20ISSUED%20.pdf`;
  const receiptUrl = `${siteUrl}/fdd-receipt.html?lid=${lead_id}`;

  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from: env.FROM_EMAIL || 'Magikid Franchise <noreply@magikid.com>',
        to: [email],
        subject: 'Your Magikid FDD & Receipt — Action Required',
        html: buildFddEmail({ name, fddUrl, receiptUrl }),
      }),
    });
    if (!res.ok) {
      const errText = await res.text();
      console.error('FDD email error:', errText);
      return new Response(JSON.stringify({ error: 'Email send failed: ' + errText }), { status: 500, headers: { 'Content-Type': 'application/json' } });
    }
  } catch (err) {
    console.error('FDD email failed:', err.message);
    return new Response(JSON.stringify({ error: 'Email send failed: ' + err.message }), { status: 500, headers: { 'Content-Type': 'application/json' } });
  }

  return new Response(JSON.stringify({ ok: true }), { status: 200, headers: { 'Content-Type': 'application/json' } });
}

function buildFddEmail({ name, fddUrl, receiptUrl }) {
  return `<!DOCTYPE html><html><head><meta charset="UTF-8"></head>
<body style="font-family:Arial,sans-serif;background:#f4f4f8;margin:0;padding:24px">
  <div style="background:#fff;border-radius:12px;padding:40px;max-width:560px;margin:0 auto;box-shadow:0 2px 12px rgba(0,0,0,0.08)">
    <div style="text-align:center;margin-bottom:28px"><div style="font-size:22px;font-weight:900;color:#01abff">Magikid AI Robotics Lab</div></div>
    <h2 style="color:#1a1a2e;font-size:20px;margin:0 0 12px">Hi ${esc(name)}, here is your FDD!</h2>
    <p style="color:#4b5563;font-size:14px;line-height:1.7;margin:0 0 20px">Please find the <strong>Franchise Disclosure Document (FDD)</strong> linked below. Review it carefully with your advisors.</p>
    <div style="text-align:center;margin:24px 0"><a href="${fddUrl}" style="display:inline-block;background:linear-gradient(135deg,#01c1c8,#01abff);color:#fff;text-decoration:none;padding:14px 36px;border-radius:100px;font-weight:700;font-size:15px">⬇ Download FDD Document</a></div>
    <div style="background:#fffbeb;border:1px solid #fde68a;border-radius:10px;padding:18px 20px;margin:24px 0">
      <p style="color:#92400e;font-size:14px;font-weight:700;margin:0 0 8px">⚠ Action Required: Sign the FDD Receipt</p>
      <p style="color:#92400e;font-size:13px;line-height:1.6;margin:0">Per FDD regulations, you must sign and return the Receipt. You may proceed with the franchise agreement <strong>no earlier than 14 calendar days</strong> from the date of your signature.</p>
    </div>
    <div style="text-align:center;margin:24px 0"><a href="${receiptUrl}" style="display:inline-block;border:2px solid #01abff;color:#01abff;text-decoration:none;padding:12px 32px;border-radius:100px;font-weight:700;font-size:14px">✍ Sign FDD Receipt Online</a></div>
    <p style="color:#1a1a2e;font-size:13px;font-weight:600;margin-top:16px">— The Magikid Franchise Team</p>
    <div style="margin-top:32px;padding-top:20px;border-top:1px solid #e5e7eb;font-size:11px;color:#aaa;text-align:center">Magikid AI Robotics Lab · magikid.com</div>
  </div>
</body></html>`;
}

function esc(str) {
  return String(str || '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}
