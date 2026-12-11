import { pageMetadata } from '@/lib/metadata';
import { TOOLS } from '@/lib/tools/catalog';

export const metadata = pageMetadata({
  title: 'Tools | Infire Inc.',
  description: 'Free fire-protection calculators: tank and pipe volume, fire pump sizing, test header calculation, affinity laws, pitotless nozzle flow, motor amps, N^1.85 flow tests, and trapeze hangers.',
  path: '/tools',
});

function Icon({ href }: { href: string }) {
  const props = { width: 22, height: 22, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.7, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };
  if (href.endsWith('tank-volume')) return <svg {...props}><ellipse cx="12" cy="7" rx="7" ry="3" /><path d="M5 7v10c0 1.7 3.1 3 7 3s7-1.3 7-3V7" /></svg>;
  if (href.endsWith('pipe-volume')) return <svg {...props}><path d="M4 8h10a4 4 0 0 1 0 8H4" /><path d="M4 8v8" /></svg>;
  if (href.endsWith('scientific-calculator')) return <svg {...props}><rect x="5" y="3" width="14" height="18" rx="2" /><path d="M8 7h8M8 12h2M12 12h2M16 12h0M8 16h2M12 16h2M16 16h0" /></svg>;
  if (href.endsWith('fire-pump-sizing')) return <svg {...props}><circle cx="12" cy="12" r="4" /><path d="M4 12h4M16 12h4M12 4v4M12 16v4" /></svg>;
  if (href.endsWith('test-header-calculation')) return <svg {...props}><path d="M4 8h16M8 8v5M12 8v5M16 8v5M6 16h4M14 16h4" /></svg>;
  if (href.endsWith('affinity-calculator')) return <svg {...props}><path d="M4 16c4-8 12-8 16 0" /><path d="M4 16h16" /><circle cx="15" cy="11" r="1.4" fill="currentColor" /></svg>;
  if (href.endsWith('hose-monster')) return <svg {...props}><path d="M5 19c2-7 5-11 7-11s5 4 7 11" /><path d="M12 8V4" /><path d="M9 19h6" /></svg>;
  if (href.endsWith('amps-calculator')) return <svg {...props}><path d="M13 3L6 13h5l-1 8 8-12h-5l0-6z" /></svg>;
  if (href.endsWith('flow-test-graph')) return <svg {...props}><path d="M4 19V5M4 19h16" /><path d="M4 8l14 8" /></svg>;
  return <svg {...props}><path d="M4 16h16M7 16V8h10v8M9 8V5h6v3" /></svg>;
}

export default function ToolsPage() {
  return (
    <div className="tool-page">
      <p className="section-label">Engineering</p>
      <h1 style={{ fontSize: 'clamp(2rem, 5vw, 2.8rem)', fontWeight: 900, margin: '0.3rem 0 0.6rem' }}>Tools</h1>
      <p className="tool-lede">
        Ten calculators for fire-pump and sprinkler work. They run in your browser. Results are estimates — check them against the adopted code and the authority having jurisdiction.
      </p>
      <div className="tools-grid">
        {TOOLS.map(tool => (
          <a key={tool.href} href={tool.href} className="card-flat" style={{ padding: '1.15rem 1.15rem 1.25rem' }}>
            <div className="tool-icon" aria-hidden="true"><Icon href={tool.href} /></div>
            <h2 style={{ fontSize: '1.12rem', fontWeight: 800, marginBottom: '0.35rem' }}>{tool.title}</h2>
            <p style={{ color: '#adb5bd', fontSize: '0.9rem', lineHeight: 1.55, marginBottom: '0.75rem' }}>{tool.summary}</p>
            <div style={{ display: 'flex', gap: '0.35rem', flexWrap: 'wrap' }}>
              {tool.badges.map(badge => (
                <span key={badge} className="badge badge-orange">{badge}</span>
              ))}
            </div>
          </a>
        ))}
      </div>
    </div>
  );
}
