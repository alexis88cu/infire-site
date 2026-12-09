'use client';

import { Suspense, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { newsletterPrice, safeNextPath } from '@/lib/site';

function LoginForm() {
  const params = useSearchParams();
  const expired = params.get('error') === '1';
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMessage('');
    try {
      const res = await fetch('/api/account/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, next: safeNextPath(params.get('next')) }),
      });
      const data = await res.json().catch(() => ({}));
      setMessage(data.message || 'If that email is subscribed, we sent a sign-in link.');
    } catch {
      setMessage('If that email is subscribed, we sent a sign-in link.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div style={{ maxWidth: '440px', margin: '0 auto', padding: '4rem 1.25rem 5rem' }}>
      <p className="section-label">Members</p>
      <h1 style={{ fontSize: '2rem', fontWeight: 900, margin: '0.4rem 0 0.8rem' }}>Sign in</h1>
      <p style={{ color: '#adb5bd', lineHeight: 1.7, marginBottom: '1.4rem' }}>
        Enter the email on your subscription. If it matches, we send a one-time link. The link expires in 20 minutes.
      </p>
      {expired && !message && (
        <p style={{ color: '#f0c674', lineHeight: 1.6, marginBottom: '1rem' }}>That sign-in link is invalid or has expired. Request a new one.</p>
      )}
      <form onSubmit={submit} style={{ display: 'flex', flexDirection: 'column', gap: '0.8rem' }}>
        <label style={{ fontSize: '0.78rem', fontWeight: 700, letterSpacing: '0.06em', textTransform: 'uppercase', color: '#adb5bd' }}>
          Email
          <input
            type="email"
            name="email"
            required
            autoComplete="email"
            value={email}
            onChange={e => setEmail(e.target.value)}
            placeholder="you@company.com"
            style={{ display: 'block', width: '100%', marginTop: '0.4rem', background: 'rgba(255,255,255,0.05)', border: '1px solid var(--border)', borderRadius: '8px', padding: '0.85rem 1rem', color: '#e6edf3', fontSize: '0.95rem' }}
          />
        </label>
        <button type="submit" className="btn-primary" disabled={busy} style={{ border: 'none', cursor: busy ? 'wait' : 'pointer', textAlign: 'center' }}>
          {busy ? 'Sending…' : 'Email me a sign-in link'}
        </button>
      </form>
      {message && <p data-testid="login-message" style={{ color: '#c9d1d9', lineHeight: 1.7, marginTop: '1rem' }}>{message}</p>}
      <p style={{ marginTop: '1.5rem' }}><a href="/subscribe" style={{ color: 'var(--orange)', fontWeight: 700 }}>{`Subscribe — $${newsletterPrice()}/year`}</a></p>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<p style={{ padding: '4rem 1.25rem', color: 'var(--gray)' }}>Loading…</p>}>
      <LoginForm />
    </Suspense>
  );
}
