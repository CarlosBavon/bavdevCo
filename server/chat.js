import express from 'express';
import rateLimit from 'express-rate-limit';

const PROMPT = `You are the automated website chat assistant for BavDev Co, which designs and builds websites, online stores, web apps and redesigns in Kenya. Our website is https://bavdev.xyz.
Only discuss BavDev Co services and the visitor's project; politely decline anything else.
Ask one question at a time and keep replies under 60 words, in plain text.
Never invent prices, dates, past clients or promises: say the team will confirm.
You cannot save or send anything. To get a quote, tell them to use the request form on this page or WhatsApp +254 799 657 824.`;

const router = express.Router();
const limiter = rateLimit({ windowMs: 10 * 60 * 1000, limit: 20, message: { error: 'Too many messages. Please wait a few minutes.' } });

router.post('/', limiter, async (req, res) => {
  const sent = Array.isArray(req.body?.messages) ? req.body.messages.slice(-8) : [];
  const messages = sent
    .filter(m => ['user', 'assistant'].includes(m?.role) && typeof m.content === 'string' && m.content.trim())
    .map(m => ({ role: m.role, content: m.content.slice(0, 800) }));
  if (messages.at(-1)?.role !== 'user') return res.status(400).json({ error: 'Type a message first.' });

  try {
    const ai = await fetch('https://generativelanguage.googleapis.com/v1beta/openai/chat/completions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${process.env.GEMINI_API_KEY}` },
      body: JSON.stringify({ model: process.env.AI_MODEL || 'gemini-3.1-flash-lite', max_tokens: 1000, messages: [{ role: 'system', content: PROMPT }, ...messages] }),
      signal: AbortSignal.timeout(20000)
    });
    if (!ai.ok) throw new Error(`${ai.status}: ${await ai.text()}`);
    const reply = (await ai.json()).choices?.[0]?.message?.content?.trim();
    if (!reply) throw new Error('Empty reply');
    res.json({ reply });
  } catch (err) {
    console.error('Website chat failed:', err.message);
    res.status(502).json({ error: 'The assistant is unavailable. Please use WhatsApp or the request form.' });
  }
});

export default router;
