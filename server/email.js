import { readFileSync } from 'node:fs';

const logo = readFileSync(new URL('./email-logo.png', import.meta.url)).toString('base64');

const esc = value => String(value).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// Tables and inline styles, because email apps ignore most modern CSS.
function layout(title, content) {
  return `<!doctype html><html><body style="margin:0;background:#f2f2f2">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="padding:24px 12px"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#fff;font-family:Arial,sans-serif;color:#000">
<tr><td style="background:#000;padding:24px 32px"><img src="cid:logo" width="180" alt="bavdev.co" style="display:block;color:#fff"></td></tr>
<tr><td style="padding:32px;font-size:15px;line-height:1.6">
<h1 style="margin:0 0 20px;font-size:24px;line-height:1.3">${title}</h1>${content}</td></tr>
<tr><td style="border-top:1px solid #ddd;padding:20px 32px;font-size:12px;color:#666">bavdev.xyz, Kenya. Building digital products that people love to use.</td></tr>
</table></td></tr></table></body></html>`;
}

const rows = list => `<table role="presentation" width="100%" cellpadding="0" cellspacing="0">${list.map(([k, v]) =>
  `<tr><td style="padding:10px 0;border-bottom:1px solid #eee;color:#666;width:110px;vertical-align:top">${k}</td><td style="padding:10px 0;border-bottom:1px solid #eee;font-weight:bold">${esc(v || '-')}</td></tr>`).join('')}</table>`;

async function send(message) {
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
    signal: AbortSignal.timeout(8000),
    body: JSON.stringify({
      from: process.env.MAIL_FROM || 'bavdev.co <onboarding@resend.dev>',
      attachments: [{ filename: 'logo.png', content: logo, content_id: 'logo' }],
      ...message
    })
  });
  if (!res.ok) throw new Error(`Resend ${res.status}: ${await res.text()}`);
}

function notifyTeam(r) {
  const details = [['Reference', r.reference], ['Name', r.name], ['Email', r.email], ['Phone', r.phone], ['Type', r.type], ['Budget', r.budget], ['Timeline', r.timeline]];
  return send({
    to: [process.env.NOTIFY_EMAIL],
    reply_to: r.email,
    subject: `New request ${r.reference}: ${r.type}`,
    html: layout('New website request', rows(details) + `<p style="white-space:pre-wrap;background:#f6f6f6;padding:16px">${esc(r.details)}</p>`),
    text: [...details.map(([k, v]) => `${k}: ${v || '-'}`), '', r.details].join('\n')
  });
}

// Echoes no typed text, so the form cannot be used to send someone else's words to a stranger.
function confirmClient(r) {
  return send({
    to: [r.email],
    reply_to: process.env.NOTIFY_EMAIL,
    subject: `We have your request (${r.reference})`,
    html: layout('We have your request', `<p>Thank you for getting in touch. We will read it and reply by email with questions or next steps.</p>${rows([['Reference', r.reference], ['Type', r.type]])}<p>To add anything, just reply to this email.</p>`),
    text: `We have your request. Reference: ${r.reference}. Type: ${r.type}. Reply to this email to add anything.\n\nbavdev.co`
  });
}

export async function sendEmails(r) {
  const { RESEND_API_KEY, NOTIFY_EMAIL, MAIL_FROM } = process.env;
  if (!RESEND_API_KEY || !NOTIFY_EMAIL) return console.warn('Email not configured. Request saved only:', r.reference);

  // The test sender can only reach you, so clients are emailed once MAIL_FROM is set.
  const jobs = MAIL_FROM ? [notifyTeam(r), confirmClient(r)] : [notifyTeam(r)];
  for (const result of await Promise.allSettled(jobs)) {
    if (result.status === 'rejected') console.error('Email failed:', r.reference, result.reason.message);
    else console.log('Email sent for', r.reference);
  }
}
