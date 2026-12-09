const SERVICES = ['System Design', 'Standpipe & Hose', 'Fire Pumps', 'ITM & Inspection'];

export default function Footer() {
  return (
    <footer className="site-footer">
      <div className="container footer-grid">
        <div className="footer-brand">
          <a href="/" className="nav-brand">
            <img src="/images/infire-logo.png" alt="" width={28} height={40} />
            <span className="nav-name">Infire</span>
          </a>
          <p>
            <strong>Infire Inc.</strong> — Fire Protection Engineering
          </p>
          <p>Miami, FL · infireinc.com · Licensed &amp; Insured</p>
        </div>

        <nav aria-label="Footer">
          <p className="footer-label">Explore</p>
          <a href="/portfolio">Portfolio</a>
          <a href="/blog">Blog</a>
          <a href="/subscribe">Subscribe</a>
          <a href="/contact">Contact</a>
        </nav>

        <div>
          <p className="footer-label">Services</p>
          {SERVICES.map(name => (
            <a key={name} href="/#services">
              {name}
            </a>
          ))}
        </div>

        <div>
          <p className="footer-label">Practice</p>
          <p>NFPA 13, 14, 20 &amp; 25</p>
          <p>Miami · South Florida · Nationwide</p>
          <p>Licensed &amp; Insured</p>
        </div>
      </div>

      <p className="footer-wordmark" aria-hidden="true">
        INFIRE
      </p>

      <div className="container footer-bottom">
        <p className="footer-copy">© {new Date().getFullYear()} Infire Inc. All rights reserved.</p>
        <a href="/contact" className="footer-bottom-link">
          Get a Quote
        </a>
      </div>
    </footer>
  );
}
