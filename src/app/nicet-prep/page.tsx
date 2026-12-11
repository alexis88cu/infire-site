import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { showNicetPrep, techLevelPrepUrl } from '@/lib/site';

export const metadata: Metadata = {
  title: 'NICET Prep | Infire Inc.',
  description: 'TechLevelPrep is NICET exam prep for fire sprinkler and fire protection technicians: practice questions, levels and specialties, and study on your phone. Infire members get 5% off.',
};

export default function NicetPrepPage() {
  if (!showNicetPrep()) notFound();

  return (
    <div style={{ maxWidth: '720px', margin: '0 auto', padding: '4rem 2rem 5rem' }}>
      <p className="section-label">Exam prep</p>
      <h1 style={{ fontSize: 'clamp(2rem, 5vw, 2.8rem)', fontWeight: 900, lineHeight: 1.15, margin: '0.4rem 0 1rem' }}>
        NICET Prep
      </h1>
      <p style={{ color: '#adb5bd', fontSize: '1.05rem', lineHeight: 1.75, marginBottom: '1rem' }}>
        TechLevelPrep is NICET exam prep for fire sprinkler and fire protection technicians. Practice questions are organized by level and specialty, and you can study on your phone.
      </p>
      <p style={{ color: '#adb5bd', fontSize: '1.05rem', lineHeight: 1.75, marginBottom: '1.75rem' }}>
        A course is $39.99 for 4 months of access. An annual membership is $69.99 per specialty. Students can try a free demo.
      </p>
      <a href={techLevelPrepUrl} target="_blank" rel="noopener noreferrer" className="btn-primary">
        Try the free demo
      </a>
      <div style={{
        background: 'rgba(243,121,61,0.08)', border: '1px solid rgba(243,121,61,0.2)',
        borderRadius: '8px', padding: '1.1rem', marginTop: '2rem',
      }}>
        <p style={{ color: '#c9d1d9', fontSize: '0.95rem', lineHeight: 1.6 }}>
          <strong style={{ color: '#fff' }}>Infire members get 5% off all TechLevelPrep courses.</strong>{' '}
          <a href="/subscribe" style={{ color: 'var(--orange)', fontWeight: 700 }}>Subscribe</a>
        </p>
      </div>
    </div>
  );
}
