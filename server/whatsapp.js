import express from 'express';
import crypto from 'node:crypto';
import { Lead, Job } from './lead.js';

const env = process.env;
const DAY = 24 * 60 * 60 * 1000;

const PROMPT = `You are the automated WhatsApp assistant for BavDev Co, which designs and builds websites, online stores, web apps and redesigns in Kenya.
Only discuss bavdev.co services and the customer's project; politely decline anything else.
Learn what they need, their business, timeline and budget, one question at a time. Keep replies under 60 words.
Never invent prices, dates, past clients or promises: say the team will confirm. If asked, say you are automated. To reach a person they can reply HUMAN or anything human or real person related.`;

export const toPhone = value => String(value || '').replace(/\D/g, '').replace(/^0/, '254');

async function post(url, headers, body) {
  const res = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json', ...headers }, body: JSON.stringify(body), signal: AbortSignal.timeout(20000) });
  if (!res.ok) throw new Error(`${res.status}: ${await res.text()}`);
  return res.json();
}

const whatsapp = message => post(
  `https://graph.facebook.com/${env.GRAPH_VERSION}/${env.WA_PHONE_ID}/messages`,
  { Authorization: `Bearer ${env.WA_TOKEN}` },
  { messaging_product: 'whatsapp', ...message }
);
const sendText = (to, body) => whatsapp({ to, type: 'text', text: { body } });
export const sendTemplate = (to, name, params = []) => whatsapp({
  to, type: 'template',
  template: {
    name, language: { code: env.WA_TEMPLATE_LANG || 'en' },
    ...(params.length && { components: [{ type: 'body', parameters: params.map(text => ({ type: 'text', text })) }] })
  }
});

const alertOwner = (subject, text) => post('https://api.resend.com/emails',
  { Authorization: `Bearer ${env.RESEND_API_KEY}` },
  { from: env.MAIL_FROM || 'bavdev.co <onboarding@resend.dev>', to: [env.NOTIFY_EMAIL], subject, text }
).catch(err => console.error('Alert failed:', err.message));

async function askAI(history) {
  const messages = history.slice(-12);
  while (messages[0]?.role !== 'user') messages.shift();
  const data = await post('https://generativelanguage.googleapis.com/v1beta/openai/chat/completions',
    { Authorization: `Bearer ${env.GEMINI_API_KEY}` },
    {
      model: env.AI_MODEL || 'gemini-3.1-flash-lite', max_tokens: 1000,
      messages: [{ role: 'system', content: PROMPT }, ...messages.map(m => ({ role: m.role, content: m.content }))]
    });
  return data.choices?.[0]?.message?.content?.trim() || '';
}

const HELP = `Commands:
leads
stage PHONE new|contacted|quoted|won|lost
send PHONE YYYY-MM-DD HH:MM message
reply PHONE message
bot PHONE on|off`;

async function command(text) {
  const [cmd, number, ...rest] = text.trim().split(/\s+/);
  const name = cmd.toLowerCase();
  if (name === 'leads') {
    const leads = await Lead.find().sort({ updatedAt: -1 }).limit(15);
    return leads.map(l => `${l.phone} ${l.name || ''} [${l.stage}]`).join('\n') || 'No leads yet.';
  }
  const lead = number && await Lead.findOne({ phone: toPhone(number) });
  if (!lead) return HELP;
  if (name === 'stage') { lead.stage = rest[0]; await lead.save(); }
  else if (name === 'bot') { lead.bot = rest[0] === 'on'; await lead.save(); }
  else if (name === 'reply') { await sendText(lead.phone, rest.join(' ')); lead.bot = false; await lead.save(); }
  else if (name === 'send') {
    const [date, time, ...words] = rest;
    const sendAt = new Date(`${date}T${time}:00+03:00`);
    if (isNaN(sendAt) || !words.length) return HELP;
    await Job.create({ phone: lead.phone, text: words.join(' '), sendAt });
  } else return HELP;
  return 'Done.';
}

async function handle(msg, profile) {
  const phone = msg.from;
  const text = msg.text?.body?.slice(0, 1500);
  if (phone === toPhone(env.OWNER_NUMBER)) {
    const answer = await command(text || 'help').catch(err => 'Failed: ' + err.message.slice(0, 300));
    return sendText(phone, answer);
  }

  await Lead.updateOne({ phone }, { $setOnInsert: { phone, name: profile } }, { upsert: true });
  // Meta can deliver the same message twice; only the first one gets through.
  const lead = await Lead.findOneAndUpdate({ phone, seen: { $ne: msg.id } },
    { $push: { seen: { $each: [msg.id], $slice: -20 } }, lastInbound: new Date() }, { new: true });
  if (!lead) return;
  await Job.deleteMany({ phone, auto: true, status: 'pending' });

  const word = text?.trim().toUpperCase();
  if (word === 'STOP') {
    await Lead.updateOne({ phone }, { optOut: true, bot: false });
    await Job.deleteMany({ phone, status: 'pending' });
    return sendText(phone, 'You will get no more automated messages from us. Reply START to turn them back on.');
  }
  if (word === 'START') {
    await Lead.updateOne({ phone }, { optOut: false, bot: true });
    return sendText(phone, 'Welcome back. How can we help?');
  }
  if (word === 'HUMAN') {
    await Lead.updateOne({ phone }, { bot: false });
    await alertOwner('WhatsApp: a person is needed', `${lead.name || ''} +${phone}`);
    return sendText(phone, 'Thank you. Someone from the team will reply here.');
  }
  if (!lead.bot) return alertOwner(`WhatsApp from +${phone}`, text || '(media message)');
  if (!text) return sendText(phone, 'Please send that as a text message, or reply HUMAN.');

  if (!lead.history.length) await alertOwner('New WhatsApp lead', `${lead.name || ''} +${phone}\n${text}`);
  lead.history.push({ role: 'user', content: text });
  const answer = await askAI(lead.history).catch(err => (console.error('AI failed:', err.message), ''))
    || 'Thank you for your message. The team will reply shortly.';
  await sendText(phone, answer);
  lead.history.push({ role: 'assistant', content: answer });
  lead.history = lead.history.slice(-30);
  await lead.save();

  if (['new', 'contacted'].includes(lead.stage) && env.WA_FOLLOWUP_TEMPLATE) {
    await Job.create({ phone, auto: true, sendAt: new Date(Date.now() + 3 * DAY) });
  }
}

export const router = express.Router();

router.post('/', express.json({ verify: (req, res, buf) => { req.raw = buf; } }), (req, res) => {
  console.log('Webhook received');
  const expected = Buffer.from('sha256=' + crypto.createHmac('sha256', env.WA_APP_SECRET || '').update(req.raw || '').digest('hex'));
  const given = Buffer.from(req.get('x-hub-signature-256') || '');
  if (!env.WA_APP_SECRET || given.length !== expected.length || !crypto.timingSafeEqual(given, expected)) {
    console.error('Webhook rejected: check WA_APP_SECRET');
    return res.sendStatus(401);
  }
  res.sendStatus(200);
  for (const entry of req.body.entry || []) for (const { value } of entry.changes || []) {
    for (const msg of value.messages || []) {
      console.log('Message from', msg.from);
      handle(msg, value.contacts?.[0]?.profile?.name)
        .then(() => console.log('Handled', msg.from))
        .catch(err => console.error('WhatsApp:', err.message));
    }
  }
});

async function runJobs() {
  let job;
  while ((job = await Job.findOneAndUpdate({ status: 'pending', sendAt: { $lte: new Date() } }, { status: 'sending' }))) {
    try {
      const lead = await Lead.findOne({ phone: job.phone });
      if (!lead || lead.optOut) job.status = 'skipped';
      else {
        // Free text is only allowed within 24 hours of the customer's last message.
        if (job.text && Date.now() - lead.lastInbound < DAY) await sendText(job.phone, job.text);
        else if (!job.text) await sendTemplate(job.phone, env.WA_FOLLOWUP_TEMPLATE);
        else throw new Error('24-hour window closed, only an approved template can be sent');
        job.status = 'sent';
      }
    } catch (err) {
      job.status = 'failed';
      job.error = err.message;
      await alertOwner('Scheduled WhatsApp message failed', `+${job.phone}\n${err.message}`);
    }
    await job.save();
  }
}

export const startScheduler = () => setInterval(() => runJobs().catch(err => console.error('Scheduler:', err.message)), 60 * 1000);
