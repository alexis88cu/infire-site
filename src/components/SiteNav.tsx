import { hasMemberAccess } from '@/lib/content-store';
import { currentMember } from '@/lib/member';

export default async function SiteNav() {
  const member = await currentMember();
  const active = Boolean(member && hasMemberAccess(member));
  return (
    <nav className="site-nav">
      <a href="/" className="nav-brand" style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
        <img src="/images/infire-logo.png" alt="Infire" style={{ height: '44px', width: 'auto', display: 'block' }} />
        <span className="nav-name" style={{ fontWeight: 900, fontSize: '1.15rem', letterSpacing: '0.08em', color: '#f3793d', textTransform: 'uppercase' }}>Infire</span>
      </a>
      <div className="nav-links">
        <a href="/portfolio" className="nav-link">Portfolio</a>
        <a href="/blog" className="nav-link">Blog</a>
        {active && <a href="/training" className="nav-link" data-testid="nav-training">Training</a>}
        <a href="/subscribe" className="nav-link">Subscribe</a>
        <a href="/account" className="nav-link" data-testid="nav-account">{member ? 'Account' : 'Sign in'}</a>
        <a href="/contact" className="nav-cta">Contact</a>
      </div>
    </nav>
  );
}
