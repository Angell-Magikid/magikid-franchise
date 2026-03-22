import { createClient } from '@supabase/supabase-js';

export async function onRequestPost(context) {
  const { request, env } = context;

  let formData;
  try {
    formData = await request.formData();
  } catch {
    return json({ error: 'Invalid form data' }, 400);
  }

  const lead_id       = formData.get('lead_id') || null;
  const company_name  = formData.get('company_name') || '';
  const company_addr  = formData.get('company_address') || '';
  const lab_city      = formData.get('lab_city') || '';
  const manager_name  = formData.get('manager_name') || '';
  const signer_name   = formData.get('signer_name') || '';
  const signer_title  = formData.get('signer_title') || '';
  const signer_email  = formData.get('signer_email') || '';
  const shareholdersRaw = formData.get('shareholders') || '[]';

  let shareholders = [];
  try { shareholders = JSON.parse(shareholdersRaw); } catch {}

  if (!company_name || !signer_name || !signer_email) {
    return json({ error: 'Missing required fields' }, 400);
  }

  const supabase = createClient(env.SUPABASE_URL, env.SUPABASE_SERVICE_KEY);
  const siteUrl  = env.SITE_URL || 'https://franchise.magikid.com';

  // ── Upload files to Supabase Storage ──────────────────────────────────────
  const docsFiles     = formData.getAll('docs');
  const licenseFiles  = formData.getAll('licenses');
  const folderPrefix  = lead_id ? lead_id : `anon_${Date.now()}`;

  const docs_urls     = [];
  const license_urls  = [];

  for (const file of docsFiles) {
    if (!file || !file.size) continue;
    const ext = file.name.split('.').pop();
    const path = `${folderPrefix}/docs/${Date.now()}_${file.name}`;
    const buffer = await file.arrayBuffer();
    const { data, error } = await supabase.storage
      .from('signing-documents')
      .upload(path, buffer, { contentType: file.type, upsert: false });
    if (!error && data) {
      const { data: urlData } = supabase.storage.from('signing-documents').getPublicUrl(path);
      docs_urls.push({ name: file.name, url: urlData.publicUrl });
    } else {
      console.error('Docs upload error:', error?.message);
    }
  }

  for (const file of licenseFiles) {
    if (!file || !file.size) continue;
    const path = `${folderPrefix}/licenses/${Date.now()}_${file.name}`;
    const buffer = await file.arrayBuffer();
    const { data, error } = await supabase.storage
      .from('signing-documents')
      .upload(path, buffer, { contentType: file.type, upsert: false });
    if (!error && data) {
      const { data: urlData } = supabase.storage.from('signing-documents').getPublicUrl(path);
      license_urls.push({ name: file.name, url: urlData.publicUrl });
    } else {
      console.error('License upload error:', error?.message);
    }
  }

  // ── Insert into signing_info table ─────────────────────────────────────────
  const { data: inserted, error: dbError } = await supabase.from('signing_info').insert({
    lead_id:         lead_id || null,
    company_name,
    company_address: company_addr,
    lab_city,
    manager_name,
    shareholders,
    signer_name,
    signer_email,
    signer_title,
    docs_urls,
    license_urls,
  }).select('id').single();

  if (dbError) {
    console.error('DB insert error:', dbError.message);
    return json({ error: 'Database error: ' + dbError.message }, 500);
  }

  // ── Notify admins ──────────────────────────────────────────────────────────
  const notifyEmails = (env.NOTIFY_EMAIL || 'echo@magikid.com').split(',').map(e => e.trim());

  // Read lawyer emails from Supabase settings (fallback to env var)
  let lawyerEmails = ['leo@magikid.com', 'echo@magikid.com'];
  const { data: settingRow } = await supabase.from('settings').select('value').eq('key', 'lawyer_email').single();
  if (settingRow?.value) {
    lawyerEmails = settingRow.value.split(',').map(e => e.trim()).filter(Boolean);
  } else if (env.LAWYER_EMAIL) {
    lawyerEmails = env.LAWYER_EMAIL.split(',').map(e => e.trim());
  }

  const adminHtml = buildAdminEmail({ company_name, signer_name, signer_email, signer_title, shareholders, manager_name, lab_city, docs_urls, license_urls });
  const lawyerHtml = buildLawyerEmail({ company_name, company_addr, lab_city, manager_name, shareholders, signer_name, signer_email, signer_title, docs_urls, license_urls });

  // Email to admins (non-critical, log only)
  try {
    const adminRes = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from: env.FROM_EMAIL || 'Magikid Franchise <franchise@magikid.com>',
        to: notifyEmails,
        subject: `Signing Info Submitted — ${company_name} (${signer_name})`,
        html: adminHtml,
      }),
    });
    if (!adminRes.ok) console.error('Admin notify failed:', await adminRes.text());
  } catch (err) { console.error('Admin notify failed:', err.message); }

  // Email to lawyers (CRITICAL — must succeed)
  try {
    const lawyerRes = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from: env.FROM_EMAIL || 'Magikid Franchise <franchise@magikid.com>',
        to: lawyerEmails,
        subject: `Franchise Signing Information — ${company_name}`,
        html: lawyerHtml,
      }),
    });
    if (!lawyerRes.ok) {
      const errText = await lawyerRes.text();
      console.error('Lawyer email failed:', errText);
      return json({ ok: false, error: 'Lawyer email failed: ' + errText }, 500);
    }
  } catch (err) {
    console.error('Lawyer email failed:', err.message);
    return json({ ok: false, error: 'Lawyer email failed: ' + err.message }, 500);
  }

  return json({ ok: true });
}

// ── Email builders ─────────────────────────────────────────────────────────────

function buildAdminEmail({ company_name, signer_name, signer_email, signer_title, shareholders, manager_name, lab_city, docs_urls, license_urls }) {
  const shRows = shareholders.map((s, i) => `
    <tr><td colspan="2" style="padding:6px 0 2px;font-weight:700;color:#374151;font-size:12px">Shareholder ${i+1}</td></tr>
    ${row('Name', s.name)}${row('Address', s.address)}${row('Ownership', s.ownership_pct)}${row('Spouse', s.spouse_name || '—')}
  `).join('');

  const fileLinks = (arr) => arr.map(f => `<a href="${esc(f.url)}" style="color:#01abff;text-decoration:none">${esc(f.name)}</a>`).join('<br>') || '—';

  return `<!DOCTYPE html><html><body style="font-family:Arial,sans-serif;background:#f4f4f8;margin:0;padding:24px">
  <div style="background:#fff;border-radius:12px;padding:32px;max-width:640px;margin:0 auto;box-shadow:0 2px 12px rgba(0,0,0,0.08)">
    <div style="display:inline-block;background:linear-gradient(135deg,#01c1c8,#01abff);color:#fff;padding:4px 14px;border-radius:100px;font-size:11px;font-weight:700;margin-bottom:20px">SIGNING INFO RECEIVED</div>
    <h2 style="margin:0 0 24px;color:#1a1a2e;font-size:20px">New Signing Information Submitted</h2>
    <table style="width:100%;border-collapse:collapse">
      ${row('Company', company_name)}${row('Lab City', lab_city)}${row('Manager', manager_name)}
      ${shRows}
      ${row('Signer', signer_name)}${row('Signer Email', signer_email)}${row('Signer Title', signer_title)}
    </table>
    <div style="margin-top:20px"><strong style="font-size:13px">Registration Docs:</strong><br>${fileLinks(docs_urls)}</div>
    <div style="margin-top:12px"><strong style="font-size:13px">Driver's Licenses:</strong><br>${fileLinks(license_urls)}</div>
    <div style="margin-top:28px;font-size:12px;color:#aaa;text-align:center">Magikid Franchise System · magikid.com</div>
  </div></body></html>`;
}

function buildLawyerEmail({ company_name, company_addr, lab_city, manager_name, shareholders, signer_name, signer_email, signer_title, docs_urls, license_urls }) {
  const shList = shareholders.map((s, i) => `
    <div style="background:#f9fafb;border:1px solid #e5e7eb;border-radius:8px;padding:14px;margin-bottom:10px">
      <strong>Shareholder ${i+1}: ${esc(s.name)}</strong><br>
      Address: ${esc(s.address)}<br>
      Ownership: ${esc(s.ownership_pct)}<br>
      Spouse: ${esc(s.spouse_name || 'N/A')}
    </div>
  `).join('');

  const fileLinks = (arr) => arr.map(f => `<a href="${esc(f.url)}" style="color:#01abff">${esc(f.name)}</a>`).join('<br>') || 'None';

  return `<!DOCTYPE html><html><head><meta charset="UTF-8"></head>
<body style="font-family:Arial,sans-serif;background:#f4f4f8;margin:0;padding:24px">
  <div style="background:#fff;border-radius:12px;padding:40px;max-width:640px;margin:0 auto;box-shadow:0 2px 12px rgba(0,0,0,0.08)">
    <div style="font-size:20px;font-weight:900;background:linear-gradient(135deg,#01c1c8,#01abff);-webkit-background-clip:text;-webkit-text-fill-color:transparent;background-clip:text;margin-bottom:8px">Magikid AI Robotics Lab</div>
    <h2 style="color:#1a1a2e;font-size:18px;margin:0 0 24px;border-bottom:2px solid #e5e7eb;padding-bottom:16px">Franchise Signing Information</h2>

    <h3 style="color:#374151;font-size:14px;margin:0 0 10px">Company Information</h3>
    <table style="width:100%;border-collapse:collapse;margin-bottom:20px">
      ${row('Company Name', company_name)}
      ${row('Company Address', company_addr)}
      ${row('City of Lab', lab_city)}
      ${row('Manager', manager_name)}
    </table>

    <h3 style="color:#374151;font-size:14px;margin:0 0 10px">Shareholders</h3>
    ${shList}

    <h3 style="color:#374151;font-size:14px;margin:16px 0 10px">Signer Information</h3>
    <table style="width:100%;border-collapse:collapse;margin-bottom:20px">
      ${row('Signer Name', signer_name)}
      ${row('Signer Email', signer_email)}
      ${row('Signer Title', signer_title)}
    </table>

    <h3 style="color:#374151;font-size:14px;margin:0 0 10px">Documents</h3>
    <p style="font-size:13px;color:#374151;margin:0 0 6px"><strong>Company Registration Documents:</strong></p>
    <p style="font-size:13px;color:#374151;margin:0 0 14px;line-height:1.8">${fileLinks(docs_urls)}</p>
    <p style="font-size:13px;color:#374151;margin:0 0 6px"><strong>Shareholders' Driver's Licenses:</strong></p>
    <p style="font-size:13px;color:#374151;margin:0 0 14px;line-height:1.8">${fileLinks(license_urls)}</p>

    <div style="margin-top:28px;padding:16px;background:#f0f9ff;border-radius:8px;font-size:12px;color:#0369a1">
      This information was submitted by the prospective franchisee via the Magikid Franchise Portal and is intended for use in preparing the franchise agreement.
    </div>
    <div style="margin-top:24px;font-size:11px;color:#aaa;text-align:center">Magikid AI Robotics Lab · 9244 Prestmont Place, Suite 304, Frisco, TX · magikid.com</div>
  </div>
</body></html>`;
}

function row(label, val) {
  return val ? `<tr><td style="padding:7px 0;border-bottom:1px solid #eee;font-weight:600;font-size:12px;color:#222;width:180px">${esc(label)}</td><td style="padding:7px 0;border-bottom:1px solid #eee;font-size:12px;color:#555">${esc(val)}</td></tr>` : '';
}

function esc(str) {
  return String(str || '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}

function json(data, status = 200) {
  return new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json' } });
}
