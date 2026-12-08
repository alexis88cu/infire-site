import type { Metadata } from 'next';
import { Barlow_Condensed, Outfit } from 'next/font/google';
import './globals.css';
import SmoothScroll from '@/components/studio/SmoothScroll';
import Header from '@/components/site/Header';
import Footer from '@/components/site/Footer';

const outfit = Outfit({
  subsets: ['latin'],
  variable: '--font-body',
  display: 'swap',
});

const display = Barlow_Condensed({
  subsets: ['latin'],
  weight: ['500', '600', '700', '800'],
  variable: '--font-display',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'Infire Inc. | Fire Protection Engineers — Miami, FL',
  description: 'Full-service fire protection engineering firm based in Miami. NFPA 13, 14, 20, 25 design and inspection across South Florida.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${outfit.variable} ${display.variable}`}>
      <body>
        <a className="skip-link" href="#main">Skip to content</a>
        <SmoothScroll>
          <Header />
          <main id="main">{children}</main>
          <Footer />
        </SmoothScroll>
      </body>
    </html>
  );
}
