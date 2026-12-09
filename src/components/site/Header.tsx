'use client';

import { AnimatePresence, m, useScroll, useSpring } from 'framer-motion';
import { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import { useMotionOk } from '@/components/motion/useMotionOk';

const LINKS = [
  { href: '/portfolio', label: 'Portfolio' },
  { href: '/blog', label: 'Blog' },
  { href: '/subscribe', label: 'Subscribe' },
];

function current(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(`${href}/`);
}

export default function Header() {
  const pathname = usePathname() || '/';
  const ok = useMotionOk();
  const [scrolled, setScrolled] = useState(false);
  const onDark = pathname === '/' && !scrolled;
  const [open, setOpen] = useState(false);
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, { stiffness: 120, damping: 30, restDelta: 0.001 });

  useEffect(() => {
    const onScroll = () => {
      const next = window.scrollY > 8;
      setScrolled(prev => (prev === next ? prev : next));
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    document.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
    };
  }, [open]);

  useEffect(() => {
    const onResize = () => {
      if (window.innerWidth > 860) setOpen(false);
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  return (
    <header className={onDark ? 'site-nav on-dark' : 'site-nav is-solid'}>
      <a href="/" className="nav-brand">
        <img src="/images/infire-logo.png" alt="" width={28} height={44} />
        <span className="nav-name">Infire</span>
      </a>

      <nav className="nav-desktop" aria-label="Primary">
        {LINKS.map(link => (
          <a
            key={link.href}
            href={link.href}
            className="nav-link"
            aria-current={current(pathname, link.href) ? 'page' : undefined}
          >
            {link.label}
          </a>
        ))}
        <a href="/contact" className="nav-cta" aria-current={current(pathname, '/contact') ? 'page' : undefined}>
          Contact
        </a>
      </nav>

      <button
        type="button"
        className={open ? 'nav-toggle is-open' : 'nav-toggle'}
        aria-expanded={open}
        aria-controls="site-menu"
        onClick={() => setOpen(value => !value)}
      >
        <span className="sr-only">{open ? 'Close menu' : 'Open menu'}</span>
        <span className="burger" aria-hidden="true" />
      </button>

      {ok && <m.div className="scroll-progress" style={{ scaleX }} aria-hidden="true" />}

      <AnimatePresence>
        {open && (
          <m.nav
            id="site-menu"
            className="nav-drawer"
            aria-label="Mobile"
            initial={ok ? { opacity: 0, y: -10 } : false}
            animate={{ opacity: 1, y: 0 }}
            exit={ok ? { opacity: 0, y: -8 } : undefined}
            transition={{ duration: ok ? 0.28 : 0, ease: [0.22, 1, 0.36, 1] }}
          >
            {LINKS.map(link => (
              <a
                key={link.href}
                href={link.href}
                className="nav-drawer-link"
                aria-current={current(pathname, link.href) ? 'page' : undefined}
                onClick={() => setOpen(false)}
              >
                {link.label}
              </a>
            ))}
            <a href="/contact" className="btn-primary" onClick={() => setOpen(false)}>
              Contact
            </a>
          </m.nav>
        )}
      </AnimatePresence>
    </header>
  );
}
