'use client';

import { useState } from 'react';

export default function AccountCancel() {
  const [step, setStep] = useState<'idle' | 'confirm'>('idle');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function cancel() {
    setBusy(true);
    setError('');
    try {
      const res = await fetch('/api/account/cancel', { method: 'POST' });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || 'PayPal could not cancel the subscription. Your access is unchanged.');
        return;
      }
      window.location.assign(data.pending ? '/account?cancelled=pending' : '/account?cancelled=1');
      return;
    } catch {
      setError('PayPal could not cancel the subscription. Your access is unchanged.');
    } finally {
      setBusy(false);
    }
  }

  if (step === 'confirm') {
    return (
      <div style={{ marginTop: '1.25rem' }}>
        <p style={{ color: '#adb5bd', lineHeight: 1.7, marginBottom: '0.9rem' }}>
          Cancel the yearly subscription? You will not be charged again. Training and the weekly email end immediately.
        </p>
        {error && <p style={{ color: '#f08080', marginBottom: '0.8rem' }}>{error}</p>}
        <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
          <button type="button" className="btn-primary" data-testid="cancel-confirm" disabled={busy} onClick={cancel} style={{ border: 'none', cursor: busy ? 'wait' : 'pointer' }}>
            {busy ? 'Cancelling…' : 'Yes, cancel subscription'}
          </button>
          <button type="button" className="btn-ghost" disabled={busy} onClick={() => { setStep('idle'); setError(''); }} style={{ cursor: 'pointer' }}>
            Keep subscription
          </button>
        </div>
      </div>
    );
  }

  return (
    <div style={{ marginTop: '1.25rem' }}>
      {error && <p style={{ color: '#f08080', marginBottom: '0.8rem' }}>{error}</p>}
      <button type="button" className="btn-ghost" data-testid="cancel-subscription" onClick={() => setStep('confirm')} style={{ cursor: 'pointer', borderColor: 'rgba(240,128,128,0.5)', color: '#f08080' }}>
        Cancel subscription
      </button>
    </div>
  );
}
