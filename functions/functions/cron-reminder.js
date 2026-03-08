import { createClient } from '@supabase/supabase-js';

export async function onRequestGet(context) {
  const { request, env } = context;
  const url = new URL(request.url);
  const key = url.searchParams.get('key') || '';

  if (key !== env.CRON_SECRET) {
    return new Response('Unauthorized', { status: 401 });
  }

  const supabase = createClient(env.SUPABASE_URL, env.SUPABASE_SERVICE_KEY);

  // ── 14 business-day follow-up reminder ──────────────────────────────────
  const { data: signedLeads } = await supabase
    .from('leads')
    .select('id, name, email, signed_at')
    .eq('status', 'signed')
    .not('signed_at', 'is', null)
    .is('followup_reminder_sent_at', null);

  if (signedLeads && signedLeads.length > 0) {
    const notifyEmails = (env.NOTIFY_EMAIL || 'echo@magikid.com').split(',').map(e => e.trim());
    for (const lead of signedLeads) {
      if (countBusinessDays(new Date(lead.signed_at), new Date()) >= 14) {
        try {
          const res = await fetch('https://api.resend.com/emails', {
            method: 'POST',
            headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
            body: JSON.stringify({
              from: env.FROM_EMAIL || 'Magikid Franchise <franchise@magikid.com>',
              to: notifyEmails,
              subject: `✅ 14 Business Days Completed — Follow Up with ${lead.name}`,
              html: buildFollowupReminderEmail({ name: lead.name, email: lead.email }),
            }),
          });
          if (res.ok) {
            await supabase.from('leads').update({ followup_reminder_sent_at: new Date().toISOString() }).eq('id', lead.id);
            console.log(`Follow-up reminder sent for ${lead.name}`);
          }
        } catch (err) { console.error('Follow-up reminder error:', err.message); }
      }
    }
  }

  // ── 48h FDD receipt reminder ─────────────────────────────────────────────
  const cutoff = new Date(Date.now() - 48 * 60 * 60 * 1000).toISOString();

  const { data: leads, error } = await supabase
    .from('leads')
    .select('id, name, email')
    .eq('status', 'fdd_sent')
    .lt('fdd_sent_at', cutoff)
    .is('reminder_sent_at', null);

  if (error) {
    return new Response(JSON.stringify({ error: error.message }), { status: 500, headers: { 'Content-Type': 'application/json' } });
  }

  if (!leads || leads.length === 0) {
    return new Response(JSON.stringify({ sent: 0 }), { status: 200, headers: { 'Content-Type': 'application/json' } });
  }

  const siteUrl = env.SITE_URL || 'https://magikid-franchise.pages.dev';
  let sent = 0;

  for (const lead of leads) {
    const receiptUrl = `${siteUrl}/fdd-receipt.html?lid=${lead.id}`;
    try {
      const res = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          from: env.FROM_EMAIL || 'Magikid Franchise <noreply@magikid.com>',
          to: [lead.email],
          subject: 'Reminder: Please Sign Your FDD Receipt — Magikid Franchise',
          html: buildReminderEmail({ name: lead.name, receipt_url: receiptUrl }),
        }),
      });
      if (res.ok) {
        await supabase.from('leads').update({ reminder_sent_at: new Date().toISOString() }).eq('id', lead.id);
        sent++;
      } else {
        console.error('Email failed for', lead.email, await res.text());
      }
    } catch (err) { console.error('Email error for', lead.email, err.message); }
  }

  return new Response(JSON.stringify({ sent, total: leads.length }), { status: 200, headers: { 'Content-Type': 'application/json' } });
}

function countBusinessDays(start, end) {
  let count = 0;
  let d = new Date(start);
  d.setHours(0, 0, 0, 0);
  const e = new Date(end);
  e.setHours(0, 0, 0, 0);
  while (d < e) {
    d.setDate(d.getDate() + 1);
    const dow = d.getDay();
    if (dow !== 0 && dow !== 6) count++;
  }
  return count;
}

function buildFollowupReminderEmail({ name, email }) {
  return `<!DOCTYPE html><html><head><meta charset="UTF-8"></head>
<body style="font-family:Arial,sans-serif;background:#f4f4f8;margin:0;padding:24px">
  <div style="background:#fff;border-radius:12px;padding:40px;max-width:560px;margin:0 auto;box-shadow:0 2px 12px rgba(0,0,0,0.08)">
    <div style="display:inline-block;background:linear-gradient(135deg,#01c1c8,#01abff);color:#fff;padding:4px 14px;border-radius:100px;font-size:11px;font-weight:700;margin-bottom:20px">ACTION REQUIRED</div>
    <h2 style="color:#1a1a2e;font-size:20px;margin:0 0 12px">✅ 14 Business Days Completed</h2>
    <p style="color:#4b5563;font-size:14px;line-height:1.7;margin:0 0 16px">
      The 14-day legal waiting period has been completed for <strong>${esc(name)}</strong> (${esc(email)}).
    </p>
    <p style="color:#4b5563;font-size:14px;line-height:1.7;margin:0 0 24px">
      You can now follow up with this prospect to move toward signing the franchise agreement.
    </p>
    <p style="color:#1a1a2e;font-size:13px;font-weight:600;margin-top:16px">— Magikid Franchise System</p>
    <div style="margin-top:32px;padding-top:20px;border-top:1px solid #e5e7eb;font-size:11px;color:#aaa;text-align:center">Magikid AI Robotics Lab · magikid.com</div>
  </div>
</body></html>`;
}

function buildReminderEmail({ name, receipt_url }) {
  return `<!DOCTYPE html><html><head><meta charset="UTF-8"></head>
<body style="font-family:Arial,sans-serif;background:#f4f4f8;margin:0;padding:24px">
  <div style="background:#fff;border-radius:12px;padding:40px;max-width:560px;margin:0 auto;box-shadow:0 2px 12px rgba(0,0,0,0.08)">
    <div style="text-align:center;margin-bottom:28px"><div style="font-size:22px;font-weight:900;color:#01abff">Magikid AI Robotics Lab</div></div>
    <h2 style="color:#1a1a2e;font-size:20px;margin:0 0 12px">Hi ${esc(name)}, a quick reminder!</h2>
    <p style="color:#4b5563;font-size:14px;line-height:1.7;margin:0 0 16px">We noticed you haven't yet signed your <strong>FDD Receipt</strong>. The 14-day waiting period begins from the date of your signature.</p>
    <div style="text-align:center;margin:28px 0"><a href="${receipt_url}" style="display:inline-block;background:linear-gradient(135deg,#01c1c8,#01abff);color:#fff;text-decoration:none;padding:14px 36px;border-radius:100px;font-weight:700;font-size:15px">✍ Sign FDD Receipt Now</a></div>
    <p style="color:#1a1a2e;font-size:13px;font-weight:600;margin-top:16px">— The Magikid Franchise Team</p>
    <div style="margin-top:32px;padding-top:20px;border-top:1px solid #e5e7eb;font-size:11px;color:#aaa;text-align:center">Magikid AI Robotics Lab · magikid.com</div>
  </div>
</body></html>`;
}

function esc(str) {
  return String(str || '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}
