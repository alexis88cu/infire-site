export default function Footer() {
  return (
    <footer className="site-footer">
      <div className="container footer-grid">
        <div>
          <a href="/" className="nav-brand">
            <img src="/images/infire-logo.png" alt="" width={28} height={40} />
            <span className="nav-name">Infire</span>
          </a>
          <p><strong>Infire Inc.</strong> — Fire Protection Engineering</p>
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
          <a href="/#services">System Design</a>
          <a href="/#services">Standpipe &amp; Hose</a>
          <a href="/#services">Fire Pumps</a>
          <a href="/#services">ITM &amp; Inspection</a>
        </div>
        <div>
          <p className="footer-label">Practice</p>
          <p>NFPA 13, 14, 20 &amp; 25</p>
          <p>Miami · South Florida · Nationwide</p>
        </div>
      </div>
      <p className="footer-copy">© {new Date().getFullYear()} Infire Inc. All rights reserved.</p>
    </footer>
  );
}
