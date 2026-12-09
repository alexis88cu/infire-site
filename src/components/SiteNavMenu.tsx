'use client';

import { useState } from 'react';

export default function SiteNavMenu({ showTraining, accountLabel }: { showTraining: boolean; accountLabel: string }) {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);
  const links = [
    ['/portfolio', 'Portfolio'],
    ['/blog', 'Blog'],
    ...(showTraining ? [['/training', 'Training']] : []),
    ['/subscribe', 'Subscribe'],
    ['/account', accountLabel],
  ] as const;

  return (
    <>
      <button
        type="button"
        className="nav-toggle"
        aria-label={open ? 'Close menu' : 'Open menu'}
        aria-expanded={open}
        onClick={() => setOpen(value => !value)}
      >
        <span />
        <span />
        <span />
      </button>
      <div className={`nav-links${open ? ' nav-open' : ''}`}>
        {links.map(([href, label]) => (
          <a key={href} href={href} className="nav-link" data-testid={href === '/account' ? 'nav-account' : href === '/training' ? 'nav-training' : undefined} onClick={close}>
            {label}
          </a>
        ))}
        <a href="/contact" className="nav-cta" onClick={close}>Contact</a>
      </div>
    </>
  );
}
