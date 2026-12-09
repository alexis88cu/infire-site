import { getArticles, getArticle, fmtDate } from '@/lib/data';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import BlogInteractions from '@/components/BlogInteractions';
import MarkdownBody from '@/components/MarkdownBody';
import SourcesList from '@/components/SourcesList';
import type { Article } from '@/lib/types';
import { articleSources } from '@/lib/nfpa';

function ImageCredit({ article }: { article: Article }) {
  if (!article.imageCredit) return null;
  const style = { color: '#8b949e', fontSize: '0.72rem', lineHeight: 1.45, margin: '0.15rem 0 1.1rem' } as const;
  if (!article.imageCreditUrl) return <p style={style}>{article.imageCredit}</p>;
  return (
    <p style={style}>
      <a href={article.imageCreditUrl} target="_blank" rel="noopener noreferrer" style={{ color: '#8b949e' }}>{article.imageCredit}</a>
    </p>
  );
}

export async function generateStaticParams() {
  return getArticles().map(a => ({ slug: a.slug }));
}

export async function generateMetadata({ params }: { params: { slug: string } }): Promise<Metadata> {
  const a = getArticle(params.slug);
  if (!a) return {};
  return {
    title: a.seoTitle || `${a.title} | Infire Inc.`,
    description: a.seoDescription || a.hook?.slice(0, 155),
  };
}

// ── Layout A: hero-full ─────────────────────────────────────────────
// Wide full-bleed image at top, caption below
function HeroFull({ img, alt, title, subtitle }: any) {
  return (
    <div style={{ marginBottom: '2.5rem' }}>
      <div style={{
        borderRadius: '12px', overflow: 'hidden',
        boxShadow: '0 4px 32px rgba(0,0,0,0.5)',
        marginLeft: 'calc(-1rem)', marginRight: 'calc(-1rem)',
      }}>
        <img src={img} alt={alt || title} style={{ width: '100%', height: '420px', objectFit: 'cover', display: 'block' }} />
      </div>
    </div>
  );
}

// ── Layout B: hero-split ─────────────────────────────────────────────
// Title left, image right — side by side above body
function HeroSplit({ img, alt, title, subtitle }: any) {
  return (
    <div style={{
      display: 'grid', gridTemplateColumns: '1fr 1fr',
      gap: '2rem', alignItems: 'center',
      marginBottom: '3rem',
      '@media(max-width:600px)': { gridTemplateColumns: '1fr' },
    } as any}>
      <div>
        <div style={{
          width: '40px', height: '3px', background: 'var(--orange)',
          borderRadius: '2px', marginBottom: '1rem',
        }} />
        <p style={{ color: '#adb5bd', fontSize: '0.9rem', lineHeight: 1.7 }}>{subtitle}</p>
      </div>
      <div style={{ borderRadius: '10px', overflow: 'hidden', boxShadow: '0 4px 24px rgba(0,0,0,0.4)' }}>
        <img src={img} alt={alt || title} style={{ width: '100%', height: '280px', objectFit: 'cover', display: 'block' }} />
      </div>
    </div>
  );
}

// ── Layout C: hero-tall ─────────────────────────────────────────────
// Narrow tall image floated right, text wraps left
function HeroTall({ img, alt, title }: any) {
  return (
    <div style={{ marginBottom: '2rem', overflow: 'hidden' }}>
      <div style={{
        float: 'right', width: '42%', marginLeft: '1.75rem', marginBottom: '1rem',
        borderRadius: '10px', overflow: 'hidden',
        boxShadow: '0 4px 24px rgba(0,0,0,0.45)',
        border: '1px solid rgba(255,255,255,0.06)',
      }}>
        <img src={img} alt={alt || title} style={{ width: '100%', height: '340px', objectFit: 'cover', display: 'block' }} />
      </div>
    </div>
  );
}

// ── Layout D: hero-offset ────────────────────────────────────────────
// Full-width image with orange accent bar + category overlay
function HeroOffset({ img, alt, title, category }: any) {
  return (
    <div style={{ position: 'relative', marginBottom: '3rem' }}>
      <div style={{
        position: 'absolute', top: 0, left: '-1rem',
        width: '4px', height: '100%',
        background: 'linear-gradient(to bottom, var(--orange), transparent)',
        borderRadius: '2px',
      }} />
      <div style={{
        borderRadius: '10px', overflow: 'hidden',
        boxShadow: '0 8px 40px rgba(0,0,0,0.55)',
        position: 'relative',
      }}>
        <img src={img} alt={alt || title} style={{ width: '100%', height: '380px', objectFit: 'cover', display: 'block' }} />
        <div style={{
          position: 'absolute', bottom: 0, left: 0, right: 0,
          height: '40%',
          background: 'linear-gradient(to top, rgba(13,17,23,0.85) 0%, transparent 100%)',
        }} />
        <div style={{
          position: 'absolute', bottom: '1.25rem', left: '1.5rem',
          fontSize: '0.72rem', fontWeight: 700, letterSpacing: '0.1em',
          textTransform: 'uppercase', color: 'rgba(255,255,255,0.7)',
        }}>{category}</div>
      </div>
    </div>
  );
}

export default function ArticlePage({ params }: { params: { slug: string } }) {
  const a = getArticle(params.slug);
  if (!a) notFound();
  const tags = typeof a.tags === 'string' ? a.tags.split(',').map(t => t.trim()).filter(Boolean) : (a.tags || []);
  const related = getArticles().filter(x => x.category === a.category && x.slug !== a.slug).slice(0, 2);
  const layout = (a as { imageLayout?: string }).imageLayout || 'hero-full';
  const inlineImgs = (a as { inlineImages?: Record<string, string> }).inlineImages || {};

  return (
    <div style={{ maxWidth: '760px', margin: '0 auto', padding: '4rem 2rem' }}>
      <a href="/blog" className="back-link">← Back to Blog</a>

      {/* Meta row */}
      <div style={{ display: 'flex', gap: '0.6rem', alignItems: 'center', marginBottom: '1.25rem', flexWrap: 'wrap' }}>
        <span className="badge badge-orange">{a.category}</span>
        <span style={{ color: 'var(--gray)', fontSize: '0.82rem' }}>{fmtDate(a.publishDate)}</span>
        <span style={{ color: 'var(--gray)', fontSize: '0.82rem' }}>· {a.readTime || 5} min read</span>
        <span style={{ color: 'var(--gray)', fontSize: '0.82rem' }}>· {a.author || 'Infire Author'}</span>
      </div>

      {/* Title — always before image for split layout */}
      <h1 style={{ fontSize: 'clamp(1.6rem,4vw,2.2rem)', fontWeight: 900, lineHeight: 1.25, marginBottom: '0.75rem' }}>{a.title}</h1>

      {/* ── Layout: hero-split (title+subtitle beside image) ── */}
      {layout === 'hero-split' && a.featuredImage && (
        <>
          <HeroSplit img={a.featuredImage} alt={(a as any).imageAlt} title={a.title} subtitle={a.subtitle} />
          <ImageCredit article={a} />
        </>
      )}

      {/* Subtitle (only if NOT split layout, which already shows it) */}
      {layout !== 'hero-split' && a.subtitle && (
        <p style={{ color: '#adb5bd', fontSize: '1.05rem', marginBottom: '2rem', lineHeight: 1.5 }}>{a.subtitle}</p>
      )}

      {/* ── Layout: hero-full ── */}
      {layout === 'hero-full' && a.featuredImage && (
        <>
          <HeroFull img={a.featuredImage} alt={(a as any).imageAlt} title={a.title} />
          <ImageCredit article={a} />
        </>
      )}

      {/* ── Layout: hero-offset ── */}
      {layout === 'hero-offset' && a.featuredImage && (
        <>
          <HeroOffset img={a.featuredImage} alt={(a as any).imageAlt} title={a.title} category={a.category} />
          <ImageCredit article={a} />
        </>
      )}

      <div style={{ height: '1px', background: 'var(--border)', margin: '1.5rem 0' }} />

      {/* Hook */}
      {a.hook && (
        <p style={{ fontSize: '1.05rem', color: '#c9d1d9', lineHeight: 1.8, marginBottom: '2rem', fontStyle: 'italic', borderLeft: '3px solid var(--orange)', paddingLeft: '1.25rem' }}>{a.hook}</p>
      )}

      {/* ── Layout: hero-tall (floated image within body) ── */}
      {layout === 'hero-tall' && a.featuredImage && (
        <>
          <HeroTall img={a.featuredImage} alt={(a as any).imageAlt} title={a.title} />
          <ImageCredit article={a} />
        </>
      )}

      {a.body && (
        <div style={{ marginBottom: '2.5rem', overflow: 'hidden' }}>
          <MarkdownBody body={a.body} inlineImages={inlineImgs} />
        </div>
      )}

      {/* Takeaway */}
      {a.takeaway && (
        <blockquote style={{ background: 'rgba(243,121,61,0.08)', border: '1px solid rgba(243,121,61,0.2)', borderLeft: '4px solid var(--orange)', borderRadius: '0 8px 8px 0', padding: '1.25rem 1.5rem', margin: '2.5rem 0', color: '#e6edf3', fontSize: '0.95rem', lineHeight: 1.7, fontStyle: 'italic' }}>{a.takeaway}</blockquote>
      )}

      {tags.length > 0 && (
        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '2rem' }}>
          {tags.map(tag => <span key={tag} className="tag">{tag}</span>)}
        </div>
      )}

      <SourcesList sources={articleSources(a)} />

      <div style={{ height: '1px', background: 'var(--border)', margin: '2rem 0' }} />

      {/* Interactions: views, likes, comments */}
      <BlogInteractions slug={a.slug} />

      {/* Related articles */}
      {related.length > 0 && (
        <div style={{ marginBottom: '2.5rem' }}>
          <h3 style={{ fontWeight: 700, marginBottom: '1.25rem', fontSize: '1rem' }}>Related Articles</h3>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(280px,1fr))', gap: '1rem' }}>
            {related.map(r => (
              <a key={r.slug} href={`/blog/${r.slug}`} className="card-flat">
                {(r as any).featuredImage && (
                  <div style={{ borderRadius: '6px', overflow: 'hidden', marginBottom: '0.75rem', height: '120px' }}>
                    <img src={(r as any).featuredImage} alt={r.title} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                  </div>
                )}
                <div style={{ fontSize: '0.72rem', color: 'var(--orange)', marginBottom: '0.4rem' }}>{r.category}</div>
                <h4 style={{ fontSize: '0.9rem', fontWeight: 700, lineHeight: 1.4 }}>{r.title}</h4>
                <p style={{ color: 'var(--gray)', fontSize: '0.78rem', marginTop: '0.4rem' }}>{fmtDate(r.publishDate)} · {r.readTime || 5} min</p>
              </a>
            ))}
          </div>
        </div>
      )}

      {/* Subscribe CTA */}
      <div style={{ background: 'rgba(243,121,61,0.06)', border: '1px solid rgba(243,121,61,0.2)', borderRadius: '12px', padding: '2rem', textAlign: 'center', marginTop: '2rem' }}>
        <div style={{ fontSize: '1.5rem', marginBottom: '0.5rem' }}>🔔</div>
        <h3 style={{ fontWeight: 800, marginBottom: '0.5rem', fontSize: '1rem' }}>Get the Weekly Fire Protection Briefing</h3>
        <p style={{ color: 'var(--gray)', fontSize: '0.88rem', marginBottom: '1.25rem' }}>
          New articles on NFPA code updates, system design, and field practice — every week, straight to your inbox.
        </p>
        <a href="/subscribe" style={{ display: 'inline-block', background: 'var(--orange)', color: '#fff', padding: '0.7rem 1.75rem', borderRadius: '6px', fontWeight: 700, fontSize: '0.88rem', textDecoration: 'none' }}>
          Subscribe to the newsletter →
        </a>
      </div>
    </div>
  );
}
