import SiteNavMenu from '@/components/SiteNavMenu';
import { canViewTraining, currentMember } from '@/lib/member';
import { showNicetPrep } from '@/lib/site';

export default async function SiteNav() {
  const member = await currentMember();
  const active = await canViewTraining();
  return (
    <nav className="site-nav">
      <a href="/" className="nav-brand" style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
        <img src="/images/infire-logo.png" alt="Infire" style={{ height: '44px', width: 'auto', display: 'block' }} />
        <span className="nav-name" style={{ fontWeight: 900, fontSize: '1.15rem', letterSpacing: '0.08em', color: '#f3793d', textTransform: 'uppercase' }}>Infire</span>
      </a>
      <SiteNavMenu showTraining={active} showNicetPrep={showNicetPrep()} accountLabel={member ? 'Account' : 'Sign in'} />
    </nav>
  );
}
