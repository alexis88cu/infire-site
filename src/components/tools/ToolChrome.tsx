'use client';

import { DISCLAIMER } from '@/lib/tools/citations';
import { TOOLS } from '@/lib/tools/catalog';

export default function ToolChrome({
  path,
  kicker,
  title,
  subtitle,
  lede,
  citation,
  children,
}: {
  path: string;
  kicker: string;
  title: string;
  subtitle?: string;
  lede?: string;
  citation: string;
  children: React.ReactNode;
}) {
  return (
    <div className="tool-page">
      <a href="/tools" className="back-link">← All tools</a>
      <nav className="tool-switcher" aria-label="Switch tool">
        {TOOLS.map(tool => (
          <a key={tool.href} href={tool.href} className={tool.href === path ? 'active' : undefined} aria-current={tool.href === path ? 'page' : undefined}>
            {tool.short}
          </a>
        ))}
      </nav>
      {kicker ? <p className="section-label">{kicker}</p> : null}
      <h1 style={{ fontSize: 'clamp(1.8rem, 4vw, 2.5rem)', fontWeight: 900, lineHeight: 1.15, margin: '0.25rem 0 0.35rem' }}>{title}</h1>
      {subtitle ? <p className="tool-sub th-code">{subtitle}</p> : null}
      {lede ? <p className="tool-lede">{lede}</p> : null}
      {children}
      <footer className="tool-foot">
        <p className="tool-cite">{citation}</p>
        <p className="tool-disclaimer">{DISCLAIMER}</p>
      </footer>
    </div>
  );
}

export function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="tool-field">
      <span>{label}</span>
      {children}
    </label>
  );
}
