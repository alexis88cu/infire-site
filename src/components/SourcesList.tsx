import type { SourceRef } from '@/lib/types';

export default function SourcesList({ sources }: { sources?: SourceRef[] }) {
  if (!sources?.length) return null;
  return (
    <section style={{ margin: '2rem 0 1rem' }}>
      <h2 style={{ fontSize: '1rem', fontWeight: 800, letterSpacing: '0.06em', textTransform: 'uppercase', color: 'var(--orange)', marginBottom: '0.85rem' }}>
        Fuentes
      </h2>
      <ol style={{ margin: 0, paddingLeft: '1.2rem', display: 'flex', flexDirection: 'column', gap: '0.55rem' }}>
        {sources.map(source => (
          <li key={source.url} style={{ color: '#5c534c', lineHeight: 1.5 }}>
            <a href={source.url} target="_blank" rel="noopener noreferrer" style={{ color: '#1c1410', textDecoration: 'underline', textUnderlineOffset: '3px' }}>
              {source.title}
            </a>
          </li>
        ))}
      </ol>
    </section>
  );
}
