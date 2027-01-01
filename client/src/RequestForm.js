import { useState } from 'react';

const types = ['Business website', 'Online store', 'Web application', 'Portfolio', 'Redesign', 'Something else'];
const empty = { name: '', email: '', phone: '', type: types[0], budget: '', timeline: '', details: '', website: '', whatsappOk: false };

export default function RequestForm() {
  const [form, setForm] = useState(empty);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [reference, setReference] = useState('');

  const bind = name => ({ name, value: form[name], onChange: e => setForm({ ...form, [name]: e.target.value }) });

  async function send(e) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const res = await fetch('/api/requests', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form)
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.reference) throw new Error(data.error || 'Your request was not sent. Please try again.');
      setReference(data.reference);
      setForm(empty);
    } catch (err) {
      setError(err.message === 'Failed to fetch' ? 'No connection. Check your internet and try again.' : err.message);
    } finally {
      setBusy(false);
    }
  }

  if (reference) return (
    <div role="status">
      <h3>Request sent</h3>
      <p>Your reference is <strong>{reference}</strong>. Keep it for follow-ups. We will reply by email.</p>
      <button className="button" onClick={() => setReference('')}>Send another request</button>
    </div>
  );

  return (
    <form onSubmit={send}>
      <label>Name<input {...bind('name')} required maxLength="80" autoComplete="name" /></label>
      <label>Email<input {...bind('email')} type="email" required maxLength="120" autoComplete="email" /></label>
      <label>Phone or WhatsApp (optional)<input {...bind('phone')} type="tel" maxLength="30" /></label>
      <label>What do you need?
        <select {...bind('type')}>{types.map(t => <option key={t}>{t}</option>)}</select>
      </label>
      <label>Budget (optional)<input {...bind('budget')} maxLength="60" /></label>
      <label>When do you need it? (optional)<input {...bind('timeline')} maxLength="60" /></label>
      <label className="full">Describe your project
        <textarea {...bind('details')} required minLength="20" maxLength="3000" rows="5" />
      </label>
      <label className="full consent">
        <input type="checkbox" checked={form.whatsappOk} onChange={e => setForm({ ...form, whatsappOk: e.target.checked })} />
        Send me updates about this request on WhatsApp
      </label>
      <input {...bind('website')} className="trap" tabIndex="-1" autoComplete="off" aria-hidden="true" />
      {error && <p className="full error" role="alert">{error}</p>}
      <button className="button full" disabled={busy}>{busy ? 'Sending…' : 'Send request'}</button>
    </form>
  );
}
