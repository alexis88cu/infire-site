import { getArticles, fmtDate } from '@/lib/data';
import BlogIndex, { type BlogCard } from '@/components/BlogIndex';
import { pageMetadata } from '@/lib/metadata';

export const metadata = pageMetadata({
  title: 'Fire Protection Engineering Blog | Infire Inc.',
  description: 'Fire protection engineering insights, NFPA code updates, and field reports from Infire Inc. in South Florida.',
  path: '/blog',
});

export default function BlogPage() {
  const cards: BlogCard[] = getArticles().map(a => ({
    slug: a.slug,
    title: a.title,
    subtitle: a.subtitle,
    hook: a.hook,
    category: a.category,
    publishDate: a.publishDate,
    dateLabel: fmtDate(a.publishDate),
    readTime: a.readTime || 5,
    featuredImage: (a as any).featuredImage,
    imageCredit: a.imageCredit,
    featured: Boolean((a as any).featured),
  }));

  return (
    <div style={{ maxWidth: '900px', margin: '0 auto', padding: '4rem 2rem' }}>
      <div style={{ marginBottom: '2.5rem' }}>
        <p className="section-label">From the Field</p>
        <h1 style={{ fontSize: '2.5rem', fontWeight: 900, marginBottom: '0.75rem', marginTop: '0.5rem' }}>Blog</h1>
        <p style={{ color: 'var(--gray)', fontSize: '1rem' }}>
          Fire protection engineering insights, NFPA code updates, and field observations. A new article every week, newest first. Filter by year and month below.
        </p>
      </div>
      <BlogIndex articles={cards} />
    </div>
  );
}
