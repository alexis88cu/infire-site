'use client';

import { useEffect } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import BuildStage, { type Metrics } from './BuildStage';
import Marquee from './Marquee';

gsap.registerPlugin(ScrollTrigger);

export type CardProject = {
  slug: string;
  projectName: string;
  city?: string;
  sector?: string;
  description?: string;
  featuredImage?: string;
  estimatedSprinklers?: number;
  deliveryStatus?: string;
};

export type CardArticle = {
  slug: string;
  title: string;
  hook?: string;
  category?: string;
  date: string;
  readTime: number;
};

const SERVICES = [
  { title: 'System Design', desc: 'NFPA 13 wet, dry, and pre-action sprinkler systems. Hydraulic calculations included.' },
  { title: 'Standpipe & Hose', desc: 'NFPA 14 Class I, II, and III standpipe systems for mid-rise and high-rise buildings.' },
  { title: 'Fire Pumps', desc: 'NFPA 20 fire pump sizing, churn pressure analysis, and pump room layout.' },
  { title: 'ITM & Inspection', desc: 'NFPA 25 inspection, testing, and maintenance programs. Deficiency reports included.' },
];

export default function HomeExperience({
  metrics,
  projects,
  articles,
  totalProjects,
}: {
  metrics: Metrics;
  projects: CardProject[];
  articles: CardArticle[];
  totalProjects: number;
}) {
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const ctx = gsap.context(() => {
      gsap.utils.toArray<HTMLElement>('.reveal').forEach(el => {
        gsap.from(el, {
          y: 72,
          opacity: 0,
          duration: 0.9,
          ease: 'power3.out',
          scrollTrigger: { trigger: el, start: 'top 88%' },
        });
      });
      gsap.utils.toArray<HTMLElement>('.shot img').forEach(img => {
        gsap.from(img, {
          scale: 1.18,
          duration: 1.2,
          ease: 'power2.out',
          scrollTrigger: { trigger: img, start: 'top 90%' },
        });
      });
    });
    return () => ctx.revert();
  }, []);

  return (
    <>
      <BuildStage metrics={metrics} />
      <Marquee />

      <section className="section" id="work">
        <div className="container">
          <div className="section-head reveal">
            <div>
              <p className="section-label">Featured Work</p>
              <h2 className="section-title">Notable Projects</h2>
            </div>
            <a className="section-link" href="/portfolio">View all {totalProjects} projects →</a>
          </div>
          <div className="project-grid">
            {projects.map(project => (
              <a key={project.slug} href={`/portfolio/${project.slug}`} className="project-card reveal">
                <div className="shot">
                  {project.featuredImage ? (
                    <img src={project.featuredImage} alt={project.projectName} />
                  ) : (
                    <div className="shot-fallback" aria-hidden="true">🏗</div>
                  )}
                  {project.sector && <span className="shot-chip">{project.sector}</span>}
                </div>
                <div className="card-body">
                  <h3>{project.projectName}</h3>
                  <p className="meta">{project.city}, FL</p>
                  <p className="desc line-clamp-2">{project.description}</p>
                  <div className="card-foot">
                    <span>~{(project.estimatedSprinklers || 0).toLocaleString()} heads</span>
                    <span className={project.deliveryStatus === 'Completed' ? 'status-ok' : 'status-hot'}>{project.deliveryStatus}</span>
                  </div>
                </div>
              </a>
            ))}
          </div>
        </div>
      </section>

      <section className="section band" id="services">
        <div className="container">
          <h2 className="section-title reveal" style={{ marginBottom: '1.6rem' }}>What We Do</h2>
          <div className="service-grid">
            {SERVICES.map((service, index) => (
              <article key={service.title} className="service-card reveal">
                <span>0{index + 1}</span>
                <h3>{service.title}</h3>
                <p>{service.desc}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="section-head reveal">
            <div>
              <p className="section-label">From the Field</p>
              <h2 className="section-title">Latest on the Blog</h2>
            </div>
            <a className="section-link" href="/blog">All articles →</a>
          </div>
          <div className="blog-grid">
            {articles.map(article => (
              <a key={article.slug} href={`/blog/${article.slug}`} className="blog-card reveal">
                <span className="badge badge-orange">{article.category}</span>
                <h3>{article.title}</h3>
                <p className="desc line-clamp-2">{article.hook}</p>
                <p className="meta">{article.date} · {article.readTime} min read</p>
              </a>
            ))}
          </div>
        </div>
      </section>

      <section className="cta-section">
        <div className="cta-panel reveal">
          <h2>Ready to start your project?</h2>
          <p>We design permit-ready fire protection systems.</p>
          <a href="/contact" className="btn-primary">Get in Touch</a>
        </div>
      </section>
    </>
  );
}
