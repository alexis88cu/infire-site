export const dynamic = 'force-dynamic';

export default function UnsubscribePage({ searchParams }: { searchParams: { token?: string; done?: string; error?: string } }) {
  const done = searchParams.done === '1';
  const failed = searchParams.error === '1';
  const token = searchParams.token || '';

  return (
    <div style={{ maxWidth: '520px', margin: '0 auto', padding: '4rem 1.25rem 5rem' }}>
      <p className="section-label">Newsletter</p>
      <h1 style={{ fontSize: '2rem', fontWeight: 900, margin: '0.4rem 0 1rem' }}>Unsubscribe</h1>
      {done ? (
        <p style={{ color: '#adb5bd', lineHeight: 1.7 }}>
          You are unsubscribed. You will not receive the weekly newsletter. If you also want to stop the yearly PayPal charge, cancel the subscription in your PayPal account.
        </p>
      ) : failed || !/^[a-f0-9]{64}$/i.test(token) ? (
        <p style={{ color: '#f08080', lineHeight: 1.7 }}>This unsubscribe link is not valid.</p>
      ) : (
        <>
          <p style={{ color: '#adb5bd', lineHeight: 1.7, marginBottom: '1.25rem' }}>
            This stops the weekly newsletter email. It does not cancel the $5/year PayPal subscription. Cancel that in PayPal if you want to stop the charge.
          </p>
          <form action="/api/unsubscribe" method="post">
            <input type="hidden" name="token" value={token} />
            <button type="submit" className="btn-primary" style={{ border: 'none', cursor: 'pointer' }}>Unsubscribe</button>
          </form>
        </>
      )}
    </div>
  );
}
