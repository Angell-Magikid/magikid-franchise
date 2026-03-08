export async function onRequestPost(context) {
  const { request, env } = context;

  let data;
  try {
    data = await request.json();
  } catch {
    return new Response(JSON.stringify({ error: 'Invalid JSON' }), { status: 400, headers: { 'Content-Type': 'application/json' } });
  }

  const { lead_id, name, email } = data;
  if (!email || !name || !lead_id) {
    return new Response(JSON.stringify({ error: 'Missing required fields' }), { status: 400, headers: { 'Content-Type': 'application/json' } });
  }

  const siteUrl = env.SITE_URL || 'https://franchise.magikid.com';
  const formUrl = `${siteUrl}/signing-info.html?lid=${lead_id}`;

  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from: env.FROM_EMAIL || 'Magikid Franchise <franchise@magikid.com>',
        to: [email],
        subject: 'Action Required: Please Submit Your Signing Information — Magikid Franchise',
        html: buildSigningRequestEmail({ name, formUrl }),
      }),
    });
    if (!res.ok) {
      const txt = await res.text();
      console.error('Signing request email error:', txt);
      return new Response(JSON.stringify({ error: 'Email send failed' }), { status: 500, headers: { 'Content-Type': 'application/json' } });
    }
  } catch (err) {
    console.error('Signing request email exception:', err.message);
    return new Response(JSON.stringify({ error: err.message }), { status: 500, headers: { 'Content-Type': 'application/json' } });
  }

  return new Response(JSON.stringify({ ok: true }), { status: 200, headers: { 'Content-Type': 'application/json' } });
}

function buildSigningRequestEmail({ name, formUrl }) {
  return `<!DOCTYPE html><html><head><meta charset="UTF-8"></head>
<body style="font-family:Arial,sans-serif;background:#f4f4f8;margin:0;padding:24px">
  <div style="background:#fff;border-radius:12px;padding:40px;max-width:580px;margin:0 auto;box-shadow:0 2px 12px rgba(0,0,0,0.08)">
    <div style="text-align:center;margin-bottom:28px">
      <div style="font-size:22px;font-weight:900;background:linear-gradient(135deg,#01c1c8,#01abff);-webkit-background-clip:text;-webkit-text-fill-color:transparent;background-clip:text">Magikid AI Robotics Lab</div>
    </div>
    <h2 style="color:#1a1a2e;font-size:20px;margin:0 0 12px">Hi ${esc(name)}, congratulations on moving forward!</h2>
    <p style="color:#4b5563;font-size:14px;line-height:1.7;margin:0 0 16px">
      We're excited to move to the next stage of your franchise journey. To prepare your franchise agreement, we need to collect some information from you and your legal entity.
    </p>
    <p style="color:#4b5563;font-size:14px;line-height:1.7;margin:0 0 8px">Please provide the following:</p>
    <ol style="color:#4b5563;font-size:14px;line-height:2;margin:0 0 24px;padding-left:20px">
      <li>Your company name</li>
      <li>Your company address</li>
      <li>City of lab address</li>
      <li>Shareholders' names, personal addresses, and ownership percentages; Manager of the company</li>
      <li>All shareholders' spouses' names</li>
      <li>Signer's name, email address and title</li>
      <li>Copies of company registration documents and shareholders' Driver's Licenses</li>
    </ol>
    <div style="text-align:center;margin:28px 0">
      <a href="${formUrl}" style="display:inline-block;background:linear-gradient(135deg,#01c1c8,#01abff);color:#fff;text-decoration:none;padding:14px 36px;border-radius:100px;font-weight:700;font-size:15px">
        Submit Signing Information →
      </a>
    </div>
    <p style="color:#6b7280;font-size:12px;line-height:1.6;margin-top:20px;padding:12px 16px;background:#f9fafb;border-radius:8px">
      Your information will be securely stored and shared only with our franchise attorneys for the purpose of preparing your franchise agreement. If you have any questions, please reply to this email.
    </p>
    <p style="color:#1a1a2e;font-size:13px;font-weight:600;margin-top:20px">— The Magikid Franchise Team</p>
    <div style="margin-top:32px;padding-top:20px;border-top:1px solid #e5e7eb;font-size:11px;color:#aaa;text-align:center">Magikid AI Robotics Lab · magikid.com</div>
  </div>
</body></html>`;
}

function esc(str) {
  return String(str || '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}
