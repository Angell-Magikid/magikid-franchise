const { createClient } = require('@supabase/supabase-js');

exports.handler = async (event) => {
  // Simple secret key check to prevent unauthorized calls
  const key = event.queryStringParameters?.key || '';
  if (key !== process.env.CRON_SECRET) {
    return { statusCode: 401, body: 'Unauthorized' };
  }

  const supabase = createClient(
    process.env.SUPABASE_URL,
    process.env.SUPABASE_SERVICE_KEY
  );

  // Find leads with fdd_sent_at > 48 hours ago, no reminder sent yet
  const cutoff = new Date(Date.now() - 48 * 60 * 60 * 1000).toISOString();

  const { data: leads, error } = await supabase
    .from('leads')
    .select('id, name, email')
    .eq('status', 'fdd_sent')
    .lt('fdd_sent_at', cutoff)
    .is('reminder_sent_at', null);

  if (error) {
    console.error('Query error:', error.message);
    return { statusCode: 500, body: JSON.stringify({ error: error.message }) };
  }

  if (!leads || leads.length === 0) {
    return { statusCode: 200, body: JSON.stringify({ sent: 0 }) };
  }

  const siteUrl = process.env.SITE_URL || 'https://magikid-franchise.netlify.app';
  let sent = 0;

  for (const lead of leads) {
    const receiptUrl = `${siteUrl}/fdd-receipt.html?lid=${lead.id}`;
    try {
      const res = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: process.env.FROM_EMAIL || 'Magikid Franchise <noreply@magikid.com>',
          to: [lead.email],
          subject: 'Reminder: Please Sign Your FDD Receipt — Magikid Franchise',
          html: buildReminderEmail({ name: lead.name, receipt_url: receiptUrl }),
        }),
      });
      if (res.ok) {
        await supabase
          .from('leads')
          .update({ reminder_sent_at: new Date().toISOString() })
          .eq('id', lead.id);
        sent++;
      } else {
        console.error('Email failed for', lead.email, await res.text());
      }
    } catch (err) {
      console.error('Email error for', lead.email, err.message);
    }
  }

  return {
    statusCode: 200,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ sent, total: leads.length }),
  };
};

function buildReminderEmail({ name, receipt_url }) {
  return `<!DOCTYPE html>
<html>
<head><meta charset="UTF-8"></head>
<body style="font-family:Arial,sans-serif;background:#f4f4f8;margin:0;padding:24px">
  <div style="background:#fff;border-radius:12px;padding:40px;max-width:560px;margin:0 auto;box-shadow:0 2px 12px rgba(0,0,0,0.08)">
    <div style="text-align:center;margin-bottom:28px">
      <div style="font-size:22px;font-weight:900;color:#01abff">Magikid AI Robotics Lab</div>
    </div>
    <h2 style="color:#1a1a2e;font-size:20px;margin:0 0 12px">Hi ${esc(name)}, a quick reminder!</h2>
    <p style="color:#4b5563;font-size:14px;line-height:1.7;margin:0 0 16px">
      We noticed you haven't yet signed and returned the <strong>FDD Receipt</strong> that was sent to you.
      This is a required step before we can proceed with your franchise agreement.
    </p>
    <div style="background:#fffbeb;border:1px solid #fde68a;border-radius:10px;padding:18px 20px;margin:20px 0">
      <p style="color:#92400e;font-size:14px;font-weight:700;margin:0 0 6px">⚠ Action Required</p>
      <p style="color:#92400e;font-size:13px;line-height:1.6;margin:0">
        Please sign the FDD Receipt at your earliest convenience. The 14-day waiting period begins
        from the date of your signature — signing sooner means you can move forward sooner!
      </p>
    </div>
    <div style="text-align:center;margin:28px 0">
      <a href="${receipt_url}" style="display:inline-block;background:linear-gradient(135deg,#01c1c8,#01abff);color:#fff;text-decoration:none;padding:14px 36px;border-radius:100px;font-weight:700;font-size:15px">✍ Sign FDD Receipt Now</a>
    </div>
    <p style="color:#6b7280;font-size:13px;line-height:1.7;margin:0 0 8px">
      If you have any questions or concerns, please don't hesitate to reach out. We're here to help.
    </p>
    <p style="color:#1a1a2e;font-size:13px;font-weight:600;margin-top:16px">— The Magikid Franchise Team</p>
    <div style="margin-top:32px;padding-top:20px;border-top:1px solid #e5e7eb;font-size:11px;color:#aaa;text-align:center">
      Magikid AI Robotics Lab · magikid.com
    </div>
  </div>
</body>
</html>`;
}

function esc(str) {
  return String(str || '')
    .replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}
