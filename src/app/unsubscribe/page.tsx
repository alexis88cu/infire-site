import { pageMetadata } from '@/lib/metadata';
import { newsletterPrice } from '@/lib/site';

export const dynamic = 'force-dynamic';

export const metadata = pageMetadata({
  title: 'Unsubscribe | Infire Inc.',
  description: 'Stop the Infire Weekly newsletter email.',
  path: '/unsubscribe',
});

export default function UnsubscribePage({ searchParams }: { searchParams: { token?: string; done?: string; error?: string } }) {
  const price = newsletterPrice();
  const done = searchParams.done === '1';
  const failed = searchParams.error === '1';
  const token = searchParams.token || '';

  return (
    <div style={{ maxWidth: '520px', margin: '0 auto', padding: '4rem 1.25rem 5rem' }}>
      <p className="section-label">Newsletter</p>
      <h1 style={{ fontSize: '2rem', fontWeight: 900, margin: '0.4rem 0 1rem' }}>Unsubscribe</h1>
      {done ? (
        <p style={{ color: '#adb5bd', lineHeight: 1.7 }}>
          You are unsubscribed. You will not receive the weekly newsletter. To stop the {`$${price}/year`} PayPal charge, <a href="/account" style={{ color: '#f3793d' }}>sign in to your account</a> and cancel the subscription.
        </p>
      ) : failed || !/^[a-f0-9]{64}$/i.test(token) ? (
        <p style={{ color: '#f08080', lineHeight: 1.7 }}>This unsubscribe link is not valid.</p>
      ) : (
        <>
          <p style={{ color: '#adb5bd', lineHeight: 1.7, marginBottom: '1.25rem' }}>
            This stops the weekly newsletter email. It does not cancel the {`$${price}/year`} PayPal subscription. To stop the charge, <a href="/account" style={{ color: '#f3793d' }}>sign in to your account</a> and cancel there.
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
