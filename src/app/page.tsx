import { getFeaturedProjects, getArticles, getSiteMetrics, fmtDate } from '@/lib/data';
import HeroStage from '@/components/site/HeroStage';
import Reveal from '@/components/motion/Reveal';
import CountUp from '@/components/motion/CountUp';

export const dynamic = 'force-dynamic';

const SERVICES = [
  { icon: '📐', title: 'System Design', desc: 'NFPA 13 wet, dry, and pre-action sprinkler systems. Hydraulic calculations included.' },
  { icon: '🏗️', title: 'Standpipe & Hose', desc: 'NFPA 14 Class I, II, and III standpipe systems for mid-rise and high-rise buildings.' },
  { icon: '💧', title: 'Fire Pumps', desc: 'NFPA 20 fire pump sizing, churn pressure analysis, and pump room layout.' },
  { icon: '🔍', title: 'ITM & Inspection', desc: 'NFPA 25 inspection, testing, and maintenance programs. Deficiency reports included.' },
];

export default function HomePage() {
  const featured = getFeaturedProjects();
  const articles = getArticles().slice(0, 3);
  const m = getSiteMetrics();

  return (
    <>
      <section className="hero" aria-label="Introduction">
        <HeroStage>
          <div className="hero-copy">
            <div className="badge badge-orange hero-kicker">Miami · South Florida · Nationwide</div>
            <h1 className="hero-title">
              Fire Protection<br />
              <span className="ember-text">Engineering</span> That Gets Built
            </h1>
            <p className="hero-lead">
              Full-service fire protection design, inspection, and permitting. NFPA 13, 14, 20 &amp; 25. From luxury high-rises to affordable housing.
            </p>
            <div className="hero-actions">
              <a href="/portfolio" className="btn-primary">View Our Work</a>
              <a href="/contact" className="btn-ghost">Get a Quote</a>
            </div>
            <a className="scroll-cue" href="#metrics">
              <span className="sr-only">Scroll</span>
              <span aria-hidden="true" />
            </a>
          </div>
        </HeroStage>
        <div className="metrics" id="metrics" aria-label="Firm metrics">
        <div className="container">
          <div className="stats-bar">
            <div className="stat">
              <div className="stat-value"><CountUp value={m.totalSprinklers} /></div>
              <div className="stat-label">Sprinkler Heads Designed</div>
            </div>
            <div className="stat">
              <div className="stat-value"><CountUp value={m.totalProjects} suffix="+" /></div>
              <div className="stat-label">Projects Completed</div>
            </div>
            <div className="stat">
              <div className="stat-value"><CountUp value={m.cities} suffix="+" /></div>
              <div className="stat-label">Cities Served</div>
            </div>
            <div className="stat">
              <div className="stat-value"><CountUp value={m.yearsActive} suffix=" yrs" /></div>
              <div className="stat-label">In Business</div>
            </div>
          </div>
        </div>
        </div>
      </section>

      <section className="section" id="work">
        <div className="container">
          <Reveal>
            <div className="section-head">
              <div>
                <p className="section-label">Featured Work</p>
                <h2 className="section-title">Notable Projects</h2>
              </div>
              <a href="/portfolio" className="section-link">View all {m.totalProjects} projects →</a>
            </div>
          </Reveal>
          <div className="project-grid">
            {featured.map((p, index) => (
              <Reveal key={p.slug} delay={index * 0.05}>
                <a href={`/portfolio/${p.slug}`} className="project-card">
                  <div className="media">
                    {p.featuredImage ? (
                      <img src={p.featuredImage} alt={p.projectName} loading="lazy" decoding="async" />
                    ) : (
                      <div className="media-fallback" aria-hidden="true">🏗</div>
                    )}
                    <div className="scrim" />
                    <div className="chip-row right"><span className="float-chip">{p.sector}</span></div>
                  </div>
                  <div className="body">
                    <h3 className="line-clamp-1">{p.projectName}</h3>
                    <p className="meta">{p.city}, FL</p>
                    <p className="desc line-clamp-2">{p.description}</p>
                    <div className="card-foot">
                      <span>~{(p.estimatedSprinklers || 0).toLocaleString()} heads</span>
                      <span className={p.deliveryStatus === 'Completed' ? 'status-ok' : 'status-hot'}>{p.deliveryStatus}</span>
                    </div>
                  </div>
                </a>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section className="section band" id="services">
        <div className="container">
          <Reveal>
            <h2 className="section-title" style={{ textAlign: 'center', marginBottom: '2.2rem' }}>What We Do</h2>
          </Reveal>
          <div className="service-grid">
            {SERVICES.map((service, index) => (
              <Reveal key={service.title} delay={index * 0.05}>
                <article className="service-card">
                  <span className="service-index">0{index + 1}</span>
                  <div className="icon" aria-hidden="true">{service.icon}</div>
                  <h3>{service.title}</h3>
                  <p>{service.desc}</p>
                </article>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <Reveal>
            <div className="section-head">
              <div>
                <p className="section-label">From the Field</p>
                <h2 className="section-title">Latest on the Blog</h2>
              </div>
              <a href="/blog" className="section-link">All articles →</a>
            </div>
          </Reveal>
          <div className="card-grid">
            {articles.map((article, index) => (
              <Reveal key={article.slug} delay={index * 0.05}>
                <a href={`/blog/${article.slug}`} className="card-flat">
                  <span className="badge badge-orange">{article.category}</span>
                  <h3>{article.title}</h3>
                  <p className="desc line-clamp-2">{article.hook}</p>
                  <div className="meta" style={{ display: 'flex', gap: '1rem', marginTop: '0.85rem' }}>
                    <span>{fmtDate(article.publishDate)}</span>
                    <span>{article.readTime || 5} min read</span>
                  </div>
                </a>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section className="cta-section" aria-label="Contact">
        <Reveal className="cta-panel">
          <h2>Ready to start your project?</h2>
          <p>We design permit-ready fire protection systems.</p>
          <a href="/contact" className="btn-primary">Get in Touch</a>
        </Reveal>
      </section>
    </>
  );
}
