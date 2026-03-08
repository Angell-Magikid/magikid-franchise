export async function onRequestPost(context) {
  const { request, env } = context;

  let data;
  try {
    data = await request.json();
  } catch {
    return new Response(JSON.stringify({ error: 'Invalid JSON' }), { status: 400, headers: { 'Content-Type': 'application/json' } });
  }

  const { lead_id, name, email } = data;
  if (!email || !name) {
    return new Response(JSON.stringify({ error: 'Missing name or email' }), { status: 400, headers: { 'Content-Type': 'application/json' } });
  }

  const calendlyUrl = 'https://calendly.com/echojiayou6/magikid-franchise-business';
  const siteUrl = env.SITE_URL || 'https://franchise.magikid.com';

  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from: env.FROM_EMAIL || 'Magikid Franchise <franchise@magikid.com>',
        to: [email],
        subject: 'Schedule Your Q&A Meeting — Magikid Franchise',
        html: buildQaMeetingEmail({ name, calendlyUrl }),
      }),
    });
    if (!res.ok) {
      const txt = await res.text();
      console.error('Q&A email error:', txt);
      return new Response(JSON.stringify({ error: 'Email send failed' }), { status: 500, headers: { 'Content-Type': 'application/json' } });
    }
  } catch (err) {
    console.error('Q&A email exception:', err.message);
    return new Response(JSON.stringify({ error: err.message }), { status: 500, headers: { 'Content-Type': 'application/json' } });
  }

  return new Response(JSON.stringify({ ok: true }), { status: 200, headers: { 'Content-Type': 'application/json' } });
}

function buildQaMeetingEmail({ name, calendlyUrl }) {
  return `<!DOCTYPE html><html><head><meta charset="UTF-8"></head>
<body style="font-family:Arial,sans-serif;background:#f4f4f8;margin:0;padding:24px">
  <div style="background:#fff;border-radius:12px;padding:40px;max-width:560px;margin:0 auto;box-shadow:0 2px 12px rgba(0,0,0,0.08)">
    <div style="text-align:center;margin-bottom:28px">
      <div style="font-size:22px;font-weight:900;background:linear-gradient(135deg,#01c1c8,#01abff);-webkit-background-clip:text;-webkit-text-fill-color:transparent;background-clip:text">Magikid AI Robotics Lab</div>
    </div>
    <h2 style="color:#1a1a2e;font-size:20px;margin:0 0 12px">Hi ${esc(name)}, let's answer your questions!</h2>
    <p style="color:#4b5563;font-size:14px;line-height:1.7;margin:0 0 16px">
      We'd love to schedule a <strong>Q&A Meeting</strong> to walk through any questions you have about the FDD, the franchise agreement, or the process.
    </p>
    <p style="color:#4b5563;font-size:14px;line-height:1.7;margin:0 0 28px">
      Please use the link below to select a time that works best for you:
    </p>
    <div style="text-align:center;margin:28px 0">
      <a href="${calendlyUrl}" style="display:inline-block;background:linear-gradient(135deg,#01c1c8,#01abff);color:#fff;text-decoration:none;padding:14px 36px;border-radius:100px;font-weight:700;font-size:15px">
        Schedule Q&A Meeting →
      </a>
    </div>
    <p style="color:#6b7280;font-size:13px;line-height:1.6;margin-top:24px">
      If you have any immediate questions, you can also reply to this email and we'll get back to you shortly.
    </p>
    <p style="color:#1a1a2e;font-size:13px;font-weight:600;margin-top:16px">— The Magikid Franchise Team</p>
    <div style="margin-top:32px;padding-top:20px;border-top:1px solid #e5e7eb;font-size:11px;color:#aaa;text-align:center">Magikid AI Robotics Lab · magikid.com</div>
  </div>
</body></html>`;
}

function esc(str) {
  return String(str || '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}
