import 'dotenv/config';
import express from 'express';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import mongoose from 'mongoose';
import crypto from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import Request from './Request.js';
import chat from './chat.js';
import { Lead } from './lead.js';
import { router as whatsapp, startScheduler, sendTemplate, toPhone } from './whatsapp.js';
import { sendEmails } from './email.js';

const app = express();
const dist = path.join(path.dirname(fileURLToPath(import.meta.url)), '../client/dist');

app.set('trust proxy', 1);
app.use(helmet());
app.use('/api/whatsapp', whatsapp); // before express.json, it needs the raw body
app.use(express.json({ limit: '20kb' }));
app.use('/api/chat', chat);

const limiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 5, message: { error: 'Too many requests. Try again in 15 minutes.' } });

app.get('/api/health', (req, res) => res.json({ ok: mongoose.connection.readyState === 1 }));

// Public and write-only: there is deliberately no route that reads requests back.
app.post('/api/requests', limiter, async (req, res) => {
  const body = req.body || {};
  if (body.website) return res.status(201).json({ reference: 'BV-000000' }); // bot trap

  const data = {};
  for (const key of ['name', 'email', 'phone', 'type', 'budget', 'timeline', 'details']) {
    if (typeof body[key] === 'string') data[key] = body[key];
  }
  data.reference = 'BV-' + crypto.randomBytes(4).toString('hex').toUpperCase();

  try {
    const saved = await Request.create(data);
    await sendEmails(saved); // logs its own failures, the request is already saved
    const phone = toPhone(saved.phone);
    if (body.whatsappOk === true && phone.length >= 11) {
      await Lead.updateOne({ phone }, { $setOnInsert: { phone, name: saved.name } }, { upsert: true })
        .then(() => process.env.WA_REQUEST_TEMPLATE && sendTemplate(phone, process.env.WA_REQUEST_TEMPLATE, [saved.reference]))
        .catch(err => console.error('WhatsApp confirmation failed:', err.message));
    }
    res.status(201).json({ reference: saved.reference });
  } catch (err) {
    if (err.name === 'ValidationError') {
      return res.status(400).json({ error: 'Check these fields: ' + Object.keys(err.errors).join(', ') + '.' });
    }
    console.error(err);
    res.status(500).json({ error: 'Your request was not saved. Please try again.' });
  }
});

app.use(express.static(dist));
app.get('*', (req, res) => res.sendFile(path.join(dist, 'index.html')));

mongoose.connect(process.env.MONGODB_URI)
  .then(() => {
    startScheduler();
    app.listen(process.env.PORT || 5000, () => console.log('bavdev.co server running'));
  })
  .catch(err => { console.error('MongoDB connection failed:', err.message); process.exit(1); });
