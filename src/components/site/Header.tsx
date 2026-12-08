"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";

const LINKS = [
  { href: "/portfolio", label: "Portfolio" },
  { href: "/blog", label: "Blog" },
  { href: "/subscribe", label: "Subscribe" },
];

function current(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(`${href}/`);
}

export default function Header() {
  const pathname = usePathname() || "/";
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      const next = window.scrollY > 12;
      setScrolled(prev => (prev === next ? prev : next));
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [open]);

  return (
    <header className={scrolled ? "site-nav is-scrolled" : "site-nav"}>
      <a href="/" className="nav-brand">
        <img src="/images/infire-logo.png" alt="" width={28} height={40} />
        <span className="nav-name">Infire</span>
      </a>
      <nav className="nav-desktop" aria-label="Primary">
        {LINKS.map(link => (
          <a key={link.href} href={link.href} className="nav-link" aria-current={current(pathname, link.href) ? "page" : undefined}>
            {link.label}
          </a>
        ))}
        <a href="/contact" className="nav-cta">Contact</a>
      </nav>
      <button
        type="button"
        className={open ? "nav-toggle is-open" : "nav-toggle"}
        aria-expanded={open}
        aria-controls="site-menu"
        onClick={() => setOpen(value => !value)}
      >
        <span className="sr-only">{open ? "Close menu" : "Open menu"}</span>
        <span className="burger" aria-hidden="true" />
      </button>
      {open && (
        <nav id="site-menu" className="nav-drawer" aria-label="Mobile">
          {LINKS.map(link => (
            <a key={link.href} href={link.href} onClick={() => setOpen(false)}>{link.label}</a>
          ))}
          <a href="/contact" className="btn-primary" onClick={() => setOpen(false)}>Contact</a>
        </nav>
      )}
    </header>
  );
}
