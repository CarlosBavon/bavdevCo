import { useEffect, useRef, useState } from 'react';
import './chat.css';

const greeting = { role: 'assistant', content: 'Hello. I am BavDev Co’s automated assistant. What would you like to build?' };

export default function Chat() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState([greeting]);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const end = useRef(null);

  useEffect(() => end.current?.scrollIntoView({ block: 'nearest' }), [messages, busy, open]);

  async function send(e) {
    e.preventDefault();
    if (!text.trim() || busy) return;
    const next = [...messages, { role: 'user', content: text.trim() }];
    setMessages(next);
    setText('');
    setError('');
    setBusy(true);
    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: next.slice(1) })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.reply) throw new Error(data.error);
      setMessages([...next, { role: 'assistant', content: data.reply }]);
    } catch (err) {
      setError(err.message || 'Message not sent. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      {open && (
        <div className="chat" role="dialog" aria-label="Chat with BavDev Co">
          <header>
            <strong>BavDev Co</strong>
            <a href="https://wa.me/254799657824" target="_blank" rel="noreferrer">Talk to a person</a>
          </header>
          <div className="log" aria-live="polite">
            {messages.map((m, i) => <p key={i} className={m.role}>{m.content}</p>)}
            {busy && <p className="assistant">Typing…</p>}
            {error && <p className="problem">{error}</p>}
            <div ref={end} />
          </div>
          <form onSubmit={send}>
            <input value={text} onChange={e => setText(e.target.value)} maxLength="800" placeholder="Type your message" aria-label="Message" />
            <button disabled={busy}>Send</button>
          </form>
          <small>AI replies. Do not share passwords or sensitive details.</small>
        </div>
      )}
      <button className="chat-toggle" onClick={() => setOpen(!open)} aria-expanded={open}>
        {open ? 'Close' : 'Chat'}
      </button>
    </>
  );
}
