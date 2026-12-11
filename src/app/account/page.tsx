import { redirect } from 'next/navigation';
import AccountCancel from '@/components/AccountCancel';
import { hasMemberAccess } from '@/lib/content-store';
import { currentMember } from '@/lib/member';
import { pageMetadata } from '@/lib/metadata';
import { fetchSubscriptionBilling } from '@/lib/paypal';
import { newsletterPrice, techLevelPrepBenefit, techLevelPrepUrl } from '@/lib/site';

export const dynamic = 'force-dynamic';

export const metadata = pageMetadata({
  title: 'Your Account | Infire Inc.',
  description: 'View your Infire Weekly membership status and manage your subscription.',
  path: '/account',
});

const STATUS_LABEL: Record<string, string> = {
  active: 'Active',
  pending: 'Pending',
  free: 'Free',
  cancelled: 'Cancelled',
  expired: 'Expired',
  suspended: 'Suspended',
  unsubscribed: 'Unsubscribed',
};

function fmtDate(value?: string): string | null {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return date.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC' });
}

export default async function AccountPage({ searchParams }: { searchParams: { cancelled?: string } }) {
  const member = await currentMember();
  if (!member) redirect('/account/login');
  const access = hasMemberAccess(member);
  const billing = member.paypalSubscriptionId ? await fetchSubscriptionBilling(member.paypalSubscriptionId) : null;
  const price = newsletterPrice();
  const start = fmtDate(billing?.startTime || member.createdAt);
  const nextBill = access ? fmtDate(billing?.nextBillingTime) : null;
  const cancelled = searchParams.cancelled === '1' || searchParams.cancelled === 'pending';

  return (
    <div style={{ maxWidth: '560px', margin: '0 auto', padding: '4rem 1.25rem 5rem' }}>
      <p className="section-label">Members</p>
      <h1 style={{ fontSize: '2rem', fontWeight: 900, margin: '0.4rem 0 1rem' }}>Account</h1>
      {cancelled && (
        <p data-testid="cancel-result" style={{ color: '#c9d1d9', lineHeight: 1.7, marginBottom: '1.25rem', padding: '0.9rem 1rem', border: '1px solid rgba(63,185,80,0.45)', borderRadius: '12px', background: 'rgba(63,185,80,0.08)' }}>
          {searchParams.cancelled === 'pending'
            ? 'PayPal accepted the cancellation, so you will not be charged again. Access to Training and the weekly email ends as soon as the site finishes updating.'
            : 'Your subscription is cancelled. You will not be charged again, and access to Training and the weekly email has ended.'}
        </p>
      )}
      <dl className="account-facts" style={{ display: 'grid', gridTemplateColumns: '9rem 1fr', gap: '0.55rem 1rem', margin: 0 }}>
        <dt style={{ color: '#8a94a6' }}>Email</dt>
        <dd style={{ margin: 0 }}>{member.email}</dd>
        {member.name && member.name !== member.email && (
          <>
            <dt style={{ color: '#8a94a6' }}>Name</dt>
            <dd style={{ margin: 0 }}>{member.name}</dd>
          </>
        )}
        <dt style={{ color: '#8a94a6' }}>Plan</dt>
        <dd style={{ margin: 0 }}>{member.paypalSubscriptionId ? `$${price}/year` : 'Free — no newsletter or Training'}</dd>
        <dt style={{ color: '#8a94a6' }}>Status</dt>
        <dd style={{ margin: 0 }} data-testid="account-status">{STATUS_LABEL[member.status] || member.status}</dd>
        {start && (
          <>
            <dt style={{ color: '#8a94a6' }}>Started</dt>
            <dd style={{ margin: 0 }}>{start}</dd>
          </>
        )}
        {nextBill && (
          <>
            <dt style={{ color: '#8a94a6' }}>Next billing</dt>
            <dd style={{ margin: 0 }}>{nextBill}</dd>
          </>
        )}
      </dl>
      {!access && !cancelled && (
        <p style={{ color: '#adb5bd', lineHeight: 1.7, marginTop: '1.25rem' }}>
          Training, the weekly email, and {techLevelPrepBenefit} are for an active yearly subscription.{' '}
          <a href="/subscribe" style={{ color: 'var(--orange)', fontWeight: 700 }}>Subscribe</a>
        </p>
      )}
      {!access && cancelled && (
        <p style={{ color: '#adb5bd', lineHeight: 1.7, marginTop: '1.25rem' }}>
          An active membership includes {techLevelPrepBenefit}.
        </p>
      )}
      {access && (
        <div data-testid="member-perk" style={{
          background: 'rgba(243,121,61,0.08)', border: '1px solid rgba(243,121,61,0.2)',
          borderRadius: '8px', padding: '1.1rem', marginTop: '1.5rem',
        }}>
          <p style={{ fontWeight: 800, marginBottom: '0.35rem' }}>Your member perk: 5% off TechLevelPrep</p>
          <p style={{ color: '#c9d1d9', fontSize: '0.9rem', lineHeight: 1.6 }}>
            The 5% discount is applied automatically at{' '}
            <a href={techLevelPrepUrl} target="_blank" rel="noopener noreferrer" style={{ color: 'var(--orange)', fontWeight: 700 }}>TechLevelPrep</a>{' '}
            checkout when using the same email as your Infire membership.
          </p>
        </div>
      )}
      {access && <AccountCancel />}
      <form action="/api/account/logout" method="post" style={{ marginTop: '1.5rem' }}>
        <button type="submit" className="btn-ghost" style={{ cursor: 'pointer' }}>Sign out</button>
      </form>
    </div>
  );
}
