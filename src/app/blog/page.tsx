import { getArticles, fmtDate } from '@/lib/data';
import type { Metadata } from 'next';
import Reveal from '@/components/motion/Reveal';

export const metadata: Metadata = {
  title: 'Blog | Infire Inc. Fire Protection Engineering',
  description: 'Fire protection engineering insights, NFPA code updates, and field reports from South Florida.',
};

export default function BlogPage() {
  const articles = getArticles();
  const [featured, ...rest] = articles;

  return (
    <div className="page-wrap page-wash">
      <Reveal>
        <p className="section-label page-kicker">From the Field</p>
        <h1 className="page-title">Blog</h1>
        <p className="page-lead">
          Fire protection engineering insights, NFPA code updates, and field observations. A new article every week.
        </p>
      </Reveal>

      {featured && (
        <Reveal>
          <a href={`/blog/${featured.slug}`} className="card-flat feature-article">
            {(featured as { featuredImage?: string }).featuredImage && (
              <div className="feature-media">
                <img src={featured.featuredImage} alt={featured.title} loading="lazy" decoding="async" />
              </div>
            )}
            <div className="feature-copy">
              <div className="meta" style={{ display: 'flex', gap: '0.6rem', alignItems: 'center', flexWrap: 'wrap', marginBottom: '0.7rem' }}>
                <span className="badge badge-orange">{featured.category}</span>
                <span>{fmtDate(featured.publishDate)}</span>
                <span>· {featured.readTime || 5} min read</span>
                {(featured as { featured?: boolean }).featured && <span className="badge badge-blue">Featured</span>}
              </div>
              <h2 style={{ fontSize: 'clamp(1.35rem, 2vw, 1.8rem)', fontWeight: 800, lineHeight: 1.2, marginBottom: '0.55rem' }}>{featured.title}</h2>
              {featured.subtitle && <p className="desc" style={{ marginBottom: '0.4rem' }}>{featured.subtitle}</p>}
              <p className="desc line-clamp-2">{featured.hook}</p>
              <span className="read-more">Read Article →</span>
            </div>
          </a>
        </Reveal>
      )}

      <div className="blog-list">
        {rest.map((article, index) => (
          <Reveal key={article.slug} delay={(index % 3) * 0.04}>
            <a href={`/blog/${article.slug}`} className={index % 2 === 0 ? 'card-flat blog-row' : 'card-flat blog-row flip'}>
              {(article as { featuredImage?: string }).featuredImage && (
                <div className="thumb">
                  <img src={article.featuredImage} alt={article.title} loading="lazy" decoding="async" />
                </div>
              )}
              <div className="blog-copy">
                <div className="meta" style={{ display: 'flex', gap: '0.6rem', alignItems: 'center', flexWrap: 'wrap', marginBottom: '0.55rem' }}>
                  <span className="badge badge-orange">{article.category}</span>
                  <span>{fmtDate(article.publishDate)}</span>
                  <span>· {article.readTime || 5} min read</span>
                </div>
                <h2 style={{ fontSize: '1.12rem', fontWeight: 800, lineHeight: 1.3, marginBottom: '0.4rem' }}>{article.title}</h2>
                {article.subtitle && <p className="desc" style={{ marginBottom: '0.35rem' }}>{article.subtitle}</p>}
                <p className="desc line-clamp-2">{article.hook}</p>
              </div>
            </a>
          </Reveal>
        ))}
      </div>
    </div>
  );
}
