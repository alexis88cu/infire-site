'use client';

import { useEffect, useMemo, useState } from 'react';

export interface BlogCard {
  slug: string;
  title: string;
  subtitle?: string;
  hook?: string;
  category?: string;
  publishDate?: string;
  dateLabel: string;
  readTime: number;
  featuredImage?: string;
  imageCredit?: string;
  featured?: boolean;
}

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

function ymd(card: BlogCard): { y: number; m: number } | null {
  const t = new Date(card.publishDate || '');
  if (Number.isNaN(t.getTime())) return null;
  return { y: t.getUTCFullYear(), m: t.getUTCMonth() + 1 };
}

const sel: React.CSSProperties = {
  background: 'rgba(255,255,255,0.05)', border: '1px solid var(--border)', borderRadius: '8px',
  padding: '0.55rem 0.8rem', color: '#e6edf3', fontSize: '0.88rem', fontFamily: 'inherit', cursor: 'pointer', minWidth: '130px',
};

export default function BlogIndex({ articles }: { articles: BlogCard[] }) {
  const [year, setYear] = useState('all');
  const [month, setMonth] = useState('all');
  const [order, setOrder] = useState<'newest' | 'oldest'>('newest');

  // Restore a shared link such as /blog?year=2026&month=11&order=oldest
  useEffect(() => {
    const p = new URLSearchParams(window.location.search);
    const y = p.get('year');
    const m = p.get('month');
    if (y && /^\d{4}$/.test(y)) setYear(y);
    if (m && /^(0?[1-9]|1[0-2])$/.test(m)) setMonth(String(parseInt(m, 10)));
    if (p.get('order') === 'oldest') setOrder('oldest');
  }, []);

  useEffect(() => {
    const p = new URLSearchParams();
    if (year !== 'all') p.set('year', year);
    if (month !== 'all') p.set('month', month);
    if (order === 'oldest') p.set('order', 'oldest');
    const qs = p.toString();
    window.history.replaceState(null, '', qs ? `?${qs}` : window.location.pathname);
  }, [year, month, order]);

  const years = useMemo(() => {
    const counts = new Map<number, number>();
    for (const a of articles) { const d = ymd(a); if (d) counts.set(d.y, (counts.get(d.y) || 0) + 1); }
    return Array.from(counts.entries()).sort((a, b) => b[0] - a[0]);
  }, [articles]);

  const months = useMemo(() => {
    const counts = new Map<number, number>();
    for (const a of articles) {
      const d = ymd(a);
      if (d && (year === 'all' || d.y === Number(year))) counts.set(d.m, (counts.get(d.m) || 0) + 1);
    }
    return Array.from(counts.entries()).sort((a, b) => a[0] - b[0]);
  }, [articles, year]);

  const list = useMemo(() => {
    const t = (a: BlogCard) => { const v = new Date(a.publishDate || 0).getTime(); return Number.isNaN(v) ? 0 : v; };
    const filtered = articles.filter(a => {
      const d = ymd(a);
      if (year !== 'all' && d?.y !== Number(year)) return false;
      if (month !== 'all' && d?.m !== Number(month)) return false;
      return true;
    });
    return filtered.sort((a, b) => (order === 'newest' ? t(b) - t(a) : t(a) - t(b)) || a.slug.localeCompare(b.slug));
  }, [articles, year, month, order]);

  const filtering = year !== 'all' || month !== 'all';
  const [featured, ...rest] = list;

  // Group the rest by Year > Month, in the chosen order.
  const groups: { key: string; label: string; items: BlogCard[] }[] = [];
  for (const a of rest) {
    const d = ymd(a);
    const key = d ? `${d.y}-${d.m}` : 'undated';
    const label = d ? `${MONTHS[d.m - 1]} ${d.y}` : 'Undated';
    const last = groups[groups.length - 1];
    if (last && last.key === key) last.items.push(a); else groups.push({ key, label, items: [a] });
  }

  return (
    <div>
      <div className="blog-filters" style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', alignItems: 'flex-end', marginBottom: '1.75rem', padding: '1rem 1.1rem', background: 'rgba(255,255,255,0.02)', border: '1px solid var(--border)', borderRadius: '12px' }}>
        <label style={{ display: 'flex', flexDirection: 'column', gap: '0.3rem', fontSize: '0.7rem', fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', color: '#adb5bd' }}>
          Year
          <select aria-label="Filter by year" value={year} onChange={e => { setYear(e.target.value); setMonth('all'); }} style={sel}>
            <option value="all">All years</option>
            {years.map(([y, n]) => <option key={y} value={y}>{y} ({n})</option>)}
          </select>
        </label>
        <label style={{ display: 'flex', flexDirection: 'column', gap: '0.3rem', fontSize: '0.7rem', fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', color: '#adb5bd' }}>
          Month
          <select aria-label="Filter by month" value={month} onChange={e => setMonth(e.target.value)} style={sel}>
            <option value="all">All months</option>
            {months.map(([m, n]) => <option key={m} value={m}>{MONTHS[m - 1]} ({n})</option>)}
          </select>
        </label>
        <label style={{ display: 'flex', flexDirection: 'column', gap: '0.3rem', fontSize: '0.7rem', fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', color: '#adb5bd' }}>
          Sort
          <select aria-label="Sort order" value={order} onChange={e => setOrder(e.target.value as 'newest' | 'oldest')} style={sel}>
            <option value="newest">Newest first</option>
            <option value="oldest">Oldest first</option>
          </select>
        </label>
        {filtering && (
          <button type="button" className="filter-btn" onClick={() => { setYear('all'); setMonth('all'); }} style={{ marginBottom: '2px' }}>
            Clear filter
          </button>
        )}
        <div data-testid="blog-count" style={{ marginLeft: 'auto', color: 'var(--gray)', fontSize: '0.82rem', alignSelf: 'center' }}>
          Showing {list.length} of {articles.length} articles
        </div>
      </div>

      {list.length === 0 && (
        <p style={{ color: 'var(--gray)', padding: '2rem 0' }}>No articles for that month. Try another month or clear the filter.</p>
      )}

      {featured && (
        <a
          href={`/blog/${featured.slug}`}
          style={{ display: 'block', textDecoration: 'none', borderRadius: '14px', overflow: 'hidden', border: '1px solid var(--border)', marginBottom: '2rem', background: 'rgba(255,255,255,0.02)', transition: 'border-color 0.2s' }}
          className="card-featured"
        >
          {featured.featuredImage && (
            <div className="card-featured-media" style={{ height: '300px', overflow: 'hidden' }}>
              <img src={featured.featuredImage} alt={featured.title} style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
            </div>
          )}
          <div style={{ padding: '1.75rem' }}>
            <div style={{ display: 'flex', gap: '0.6rem', alignItems: 'center', marginBottom: '0.85rem', flexWrap: 'wrap' }}>
              <span className="badge badge-orange">{featured.category}</span>
              <span style={{ color: 'var(--gray)', fontSize: '0.78rem' }}>{featured.dateLabel}</span>
              <span style={{ color: 'var(--gray)', fontSize: '0.78rem' }}>· {featured.readTime} min read</span>
              {featured.featured && <span className="badge badge-blue">Featured</span>}
            </div>
            <h2 style={{ fontSize: '1.35rem', fontWeight: 900, lineHeight: 1.3, marginBottom: '0.65rem' }}>{featured.title}</h2>
            {featured.subtitle && <p style={{ color: '#adb5bd', fontSize: '0.9rem', marginBottom: '0.5rem' }}>{featured.subtitle}</p>}
            <p className="line-clamp-2" style={{ color: 'var(--gray)', fontSize: '0.88rem', lineHeight: 1.6 }}>{featured.hook}</p>
            {featured.imageCredit && <span style={{ display: 'block', color: '#8b949e', fontSize: '0.68rem', lineHeight: 1.35, marginTop: '0.45rem' }}>{featured.imageCredit}</span>}
            <span style={{ display: 'inline-block', marginTop: '1rem', color: 'var(--orange)', fontWeight: 700, fontSize: '0.85rem' }}>Read Article →</span>
          </div>
        </a>
      )}

      {groups.map(g => (
        <section key={g.key} style={{ marginBottom: '1.75rem' }}>
          <h3 style={{ fontSize: '0.8rem', fontWeight: 800, letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--orange)', margin: '0 0 0.9rem', paddingBottom: '0.5rem', borderBottom: '1px solid var(--border)' }}>
            {g.label} <span style={{ color: 'var(--gray)', fontWeight: 600 }}>· {g.items.length}</span>
          </h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
            {g.items.map((a, idx) => {
              const imgSide = idx % 2 === 0 ? 'right' : 'left';
              return (
                <a
                  key={a.slug}
                  href={`/blog/${a.slug}`}
                  className="card-flat blog-card"
                  style={{ display: 'flex', flexDirection: imgSide === 'right' ? 'row' : 'row-reverse', gap: '1.25rem', alignItems: 'stretch', minHeight: '160px', padding: '0', overflow: 'hidden' }}
                >
                  {a.featuredImage && (
                    <div className="blog-card-media" style={{ flexShrink: 0, width: '200px', borderRadius: imgSide === 'right' ? '0 8px 8px 0' : '8px 0 0 8px', overflow: 'hidden' }}>
                      <img src={a.featuredImage} alt={a.title} style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
                    </div>
                  )}
                  <div style={{ padding: '1.25rem', flex: 1 }}>
                    <div style={{ display: 'flex', gap: '0.6rem', alignItems: 'center', marginBottom: '0.65rem', flexWrap: 'wrap' }}>
                      <span className="badge badge-orange">{a.category}</span>
                      <span style={{ color: 'var(--gray)', fontSize: '0.78rem' }}>{a.dateLabel}</span>
                      <span style={{ color: 'var(--gray)', fontSize: '0.78rem' }}>· {a.readTime} min read</span>
                    </div>
                    <h2 style={{ fontSize: '1.05rem', fontWeight: 800, lineHeight: 1.35, marginBottom: '0.5rem' }}>{a.title}</h2>
                    {a.subtitle && <p style={{ color: '#adb5bd', fontSize: '0.85rem', marginBottom: '0.4rem' }}>{a.subtitle}</p>}
                    <p className="line-clamp-2" style={{ color: 'var(--gray)', fontSize: '0.84rem', lineHeight: 1.55 }}>{a.hook}</p>
                    {a.imageCredit && <span style={{ display: 'block', color: '#8b949e', fontSize: '0.68rem', lineHeight: 1.35, marginTop: '0.45rem' }}>{a.imageCredit}</span>}
                  </div>
                </a>
              );
            })}
          </div>
        </section>
      ))}
    </div>
  );
}
