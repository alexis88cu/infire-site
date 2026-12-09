import type { Metadata } from 'next';
import TrainingQuiz from '@/components/TrainingQuiz';
import bank from '@/lib/training-questions.json';
import type { TrainingQuestion } from '@/lib/types';
import { NFPA_STANDARDS, NFPA_VERIFIED_ON, nfpaUrl } from '@/lib/nfpa';
import { PASS_PERCENT, QUIZ_LENGTH, TRAINING_STANDARDS } from '@/lib/training';

export const metadata: Metadata = {
  title: 'Training | NFPA Fire Protection Quiz | Infire Inc.',
  description: 'Free monthly NFPA quiz: 10 questions from NFPA 13, 13R, 13D, 14, 20, 25, 22, 409, 88A and 1, with answers and explanations.',
};

export default function TrainingPage() {
  return (
    <div style={{ maxWidth: '820px', margin: '0 auto', padding: '4rem 1.25rem' }}>
      <div style={{ marginBottom: '2rem' }}>
        <p className="section-label">Free for everyone</p>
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
      <TrainingQuiz bank={bank as TrainingQuestion[]} />
    </div>
  );
}
