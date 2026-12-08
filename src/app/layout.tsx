import type { Metadata } from 'next';
import './globals.css';
import MotionRoot from '@/components/motion/MotionRoot';
import Header from '@/components/site/Header';
import Footer from '@/components/site/Footer';

export const metadata: Metadata = {
  title: 'Infire Inc. | Fire Protection Engineers — Miami, FL',
  description: 'Full-service fire protection engineering firm based in Miami. NFPA 13, 14, 20, 25 design and inspection across South Florida.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <a className="skip-link" href="#main">Skip to content</a>
        <MotionRoot>
          <Header />
          <main id="main">{children}</main>
          <Footer />
        </MotionRoot>
      </body>
    </html>
  );
}
