export default function NotFound() {
  return (
    <div style={{
      minHeight: '70vh',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      textAlign: 'center',
      padding: '4rem 1.5rem',
      background: '#0d1117',
    }}>
      <p style={{
        color: '#f3793d',
        fontWeight: 800,
        letterSpacing: '0.14em',
        fontSize: '0.8rem',
        textTransform: 'uppercase',
        marginBottom: '0.75rem',
      }}>404</p>
      <h1 style={{ fontSize: 'clamp(2rem, 5vw, 3rem)', fontWeight: 900, marginBottom: '0.75rem', lineHeight: 1.15 }}>
        Page not found
      </h1>
      <p style={{ color: '#8a94a6', maxWidth: '440px', marginBottom: '2rem', lineHeight: 1.7 }}>
        That address is not on this site. Head back home or browse the project portfolio.
      </p>
      <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', justifyContent: 'center' }}>
        <a href="/" className="btn-primary">Back to home</a>
        <a href="/portfolio" className="btn-ghost">View portfolio</a>
      </div>
    </div>
  );
}
