import { getProject } from '@/lib/data';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import ProjectGallery from '@/components/ProjectGallery';
import SourcesList from '@/components/SourcesList';
import Reveal from '@/components/motion/Reveal';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }: { params: { slug: string } }): Promise<Metadata> {
  const p = getProject(params.slug);
  if (!p) return {};
  return {
    title: p.seoTitle || `${p.projectName} | Infire Inc.`,
    description: p.seoDescription || p.description?.slice(0, 155),
  };
}

export default function ProjectPage({ params }: { params: { slug: string } }) {
  const p = getProject(params.slug);
  if (!p) notFound();
  const tags = Array.isArray(p.tags) ? p.tags : (p.tags || '').split(',').map(t => t.trim()).filter(Boolean);
  const featuredImage: string = (p as any).featuredImage || '';
  const galleryImages: string[] = (p as any).galleryImages || [];
  const allImages = [featuredImage, ...galleryImages].filter(Boolean);

  const stats = [
    { label: 'Estimated Sprinkler Heads', value: `~${(p.estimatedSprinklers || 0).toLocaleString()}` },
    { label: 'City', value: `${p.city}, FL` },
    { label: 'Sector', value: p.sector },
    { label: 'Project Type', value: p.projectType },
    { label: 'Status', value: p.deliveryStatus || 'Completed' },
    { label: 'Year', value: p.year ? String(p.year) : '' },
  ].filter(s => s.value && s.value !== ', FL');

  const specs = (p as any).systemSpecs || [];
  const highlights = (p as any).highlights || [];

  return (
    <div className="page-wrap page-wash">
      <a href="/portfolio" className="back-link">← Back to Portfolio</a>

      <ProjectGallery images={allImages} projectName={p.projectName} />

      <Reveal>
        <div style={{ marginBottom: '1.6rem' }}>
          <div className="tag-row">
            <span className="badge badge-orange">{p.sector}</span>
            <span className="badge badge-gray">{p.projectType}</span>
            {p.deliveryStatus === 'Completed' && <span className="badge badge-green">✓ Completed</span>}
          </div>
          <h1 className="page-title" style={{ fontSize: 'clamp(1.8rem, 4vw, 3.2rem)' }}>{p.projectName}</h1>
          {p.address && (
            <p className="meta">📍 {p.address}, {p.city}, FL {p.zipCode}</p>
          )}
        </div>

        <div className="stat-grid">
          {stats.map(s => (
            <div key={s.label} className="stat-cell glass-panel">
              <strong>{s.value}</strong>
              <span>{s.label}</span>
            </div>
          ))}
        </div>

        {p.description && (
          <div className="prose-block">
            <h2>Project Overview</h2>
            <p>{p.description}</p>
          </div>
        )}

        {p.narrative && (
          <div className="prose-block">
            <h2>Narrative</h2>
            <p style={{ whiteSpace: 'pre-wrap' }}>{p.narrative}</p>
          </div>
        )}

        <SourcesList sources={p.sources} />

        {specs.length > 0 && (
          <div className="prose-block">
            <h2>System Specifications</h2>
            <div className="spec-grid">
              {specs.map((s: string, i: number) => (
                <div key={i} className="spec-item">
                  <span style={{ color: 'var(--orange)' }} aria-hidden="true">▸</span>
                  <span>{s}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {highlights.length > 0 && (
          <div className="prose-block">
            <h2>Engineering Highlights</h2>
            <ul className="highlight-list">
              {highlights.map((h: string, i: number) => (
                <li key={i} className="highlight-item">
                  <span className="status-ok" aria-hidden="true">✓</span>
                  <span>{h}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {tags.length > 0 && (
          <div className="tag-row">
            {tags.map(tag => <span key={tag} className="tag">{tag}</span>)}
          </div>
        )}

        <div className="divider" />

        <div className="action-row">
          <a href="/portfolio" className="btn-ghost">← All Projects</a>
          <a href="/contact" className="btn-primary">Work With Us →</a>
        </div>
      </Reveal>
    </div>
  );
}
