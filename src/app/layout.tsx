import type { Metadata } from 'next';
import SiteNav from '@/components/SiteNav';
import { pageMetadata } from '@/lib/metadata';
import { customerServiceEmail } from '@/lib/site';
import './globals.css';

export const dynamic = 'force-dynamic';

const home = pageMetadata({
  title: 'Infire Inc. | Fire Protection Engineers — Miami, FL',
  description: 'Full-service fire protection engineering firm based in Miami. NFPA 13, 14, 20, 25 design and inspection across South Florida.',
  path: '/',
});

export const metadata: Metadata = {
  metadataBase: new URL('https://www.infireinc.com'),
  ...home,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <SiteNav />
        <main>{children}</main>
        <footer className="site-footer">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.75rem', marginBottom: '0.75rem' }}>
            <img src="/images/infire-logo.png" alt="Infire" style={{ height: '38px', width: 'auto', opacity: 0.75 }} />
            <span style={{ fontWeight: 900, fontSize: '1rem', letterSpacing: '0.08em', color: '#f3793d', opacity: 0.85, textTransform: 'uppercase' }}>Infire</span>
          </div>
          <p><strong>Infire Inc.</strong> — Fire Protection Engineering</p>
          <p>Miami, FL · infireinc.com · Licensed &amp; Insured</p>
          <p>Customer service · <a href={`mailto:${customerServiceEmail}`}>{customerServiceEmail}</a></p>
          <p className="footer-copy">© {new Date().getFullYear()} Infire Inc. All rights reserved.</p>
        </footer>
      </body>
    </html>
  );
}
