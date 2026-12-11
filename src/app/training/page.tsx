import TrainingQuiz from '@/components/TrainingQuiz';
import { canViewTraining, currentMember } from '@/lib/member';
import { pageMetadata } from '@/lib/metadata';
import { NFPA_STANDARDS, NFPA_VERIFIED_ON, nfpaUrl } from '@/lib/nfpa';
import { PASS_PERCENT, QUIZ_LENGTH, TRAINING_STANDARDS } from '@/lib/training';
import { techLevelPrepBenefit } from '@/lib/site';

export const dynamic = 'force-dynamic';

export const metadata = pageMetadata({
  title: 'Training | NFPA Fire Protection Quiz | Infire Inc.',
  description: 'Monthly NFPA quiz for active Infire Weekly subscribers: 10 questions with answers and explanations.',
  path: '/training',
});

function Paywall({ signedIn }: { signedIn: boolean }) {
  return (
    <div data-testid="training-paywall" style={{ maxWidth: '640px', margin: '0 auto', padding: '4rem 1.25rem 5rem' }}>
      <p className="section-label">Members</p>
      <h1 style={{ fontSize: '2.3rem', fontWeight: 900, margin: '0.5rem 0 0.8rem' }}>Training</h1>
      <p style={{ color: '#adb5bd', fontSize: '1.05rem', lineHeight: 1.7, marginBottom: '1.4rem' }}>
        The monthly NFPA quiz is for active subscribers. Membership includes {techLevelPrepBenefit}. Subscribe for $9.99/year, or sign in if you already have a subscription.
      </p>
      <div style={{ display: 'flex', gap: '0.7rem', flexWrap: 'wrap' }}>
        <a href="/subscribe" className="btn-primary">Subscribe</a>
        <a href={signedIn ? '/account' : '/account/login?next=/training'} className="btn-ghost">Sign in</a>
      </div>
    </div>
  );
}

export default async function TrainingPage() {
  const member = await currentMember();
  if (!(await canViewTraining())) return <Paywall signedIn={Boolean(member)} />;

  return (
    <div style={{ maxWidth: '820px', margin: '0 auto', padding: '4rem 1.25rem' }}>
      <div style={{ marginBottom: '2rem' }}>
        <p className="section-label">Members</p>
        <h1 style={{ fontSize: '2.3rem', fontWeight: 900, marginBottom: '0.75rem', marginTop: '0.5rem' }}>Training</h1>
        <p style={{ color: 'var(--gray)', fontSize: '1rem', lineHeight: 1.7 }}>
          Test yourself on fire protection codes. Answer {QUIZ_LENGTH} questions drawn from NFPA 13, 13R, 13D, 14, 20, 25, 22, 409, 88A and 1, press <strong style={{ color: '#e6edf3' }}>Result</strong>, and see whether you pass ({PASS_PERCENT}% or more) with the correct answer and the reason under every question. The question set changes every month.
        </p>
        <details style={{ marginTop: '1rem', color: '#8a94a6', fontSize: '0.82rem' }}>
          <summary style={{ cursor: 'pointer' }}>Editions used (checked on nfpa.org, {NFPA_VERIFIED_ON})</summary>
          <ul style={{ margin: '0.6rem 0 0', paddingLeft: '1.2rem', lineHeight: 1.7 }}>
            {TRAINING_STANDARDS.map(id => (
              <li key={id}>
                <a href={nfpaUrl(id)} target="_blank" rel="noopener noreferrer" style={{ color: '#adb5bd', textDecoration: 'underline' }}>NFPA {id}</a> — {NFPA_STANDARDS[id].edition} Edition
              </li>
            ))}
          </ul>
        </details>
      </div>
      <TrainingQuiz />
    </div>
  );
}
