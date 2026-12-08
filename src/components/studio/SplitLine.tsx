'use client';

export default function SplitLine({ text, accent = false }: { text: string; accent?: boolean }) {
  return (
    <span className={accent ? 'split split-accent' : 'split'}>
      {Array.from(text).map((ch, i) => (
        <span key={`${ch}-${i}`} style={{ animationDelay: `${i * 28}ms` }}>
          {ch === ' ' ? '\u00A0' : ch}
        </span>
      ))}
    </span>
  );
}
