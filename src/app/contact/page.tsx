import type { Metadata } from 'next';
import Reveal from '@/components/motion/Reveal';

export const metadata: Metadata = {
  title: 'Contact | Infire Inc. Fire Protection Engineering',
  description: 'Get in touch with Infire Inc. for fire protection engineering, design, and inspection services in Miami and South Florida.',
};

const INFO = [
  { icon: '📍', label: 'Location', value: 'Miami, Florida' },
  { icon: '🌐', label: 'Website', value: 'infireinc.com' },
  { icon: '📋', label: 'License', value: 'Licensed & Insured, State of FL' },
  { icon: '⏱️', label: 'Response Time', value: 'Within 24 hours' },
];

const FIELDS = [
  { id: 'name', label: 'Name', type: 'text', placeholder: 'John Smith' },
  { id: 'email', label: 'Email', type: 'email', placeholder: 'john@company.com' },
  { id: 'company', label: 'Company / Project', type: 'text', placeholder: 'ABC Developers' },
  { id: 'phone', label: 'Phone (optional)', type: 'tel', placeholder: '(305) 000-0000' },
];

export default function ContactPage() {
  return (
    <div className="page-wrap page-wash">
      <Reveal>
        <p className="section-label page-kicker">Get in Touch</p>
        <h1 className="page-title">Contact Infire</h1>
        <p className="page-lead">
          Ready to start your fire protection project? We review every inquiry and respond within 24 hours.
        </p>
      </Reveal>

      <div className="contact-grid">
        <div>
          <h2 className="stack-title">Our Info</h2>
          <div className="info-stack">
            {INFO.map(item => (
              <div key={item.label} className="info-card glass-panel">
                <span aria-hidden="true">{item.icon}</span>
                <div>
                  <span>{item.label}</span>
                  <strong>{item.value}</strong>
                </div>
              </div>
            ))}
          </div>
          <div className="note-card">
            <p>
              <strong style={{ color: 'var(--text)' }}>We specialize in:</strong> NFPA 13 sprinkler systems,
              NFPA 14 standpipe, NFPA 20 fire pumps, NFPA 25 ITM, and permit coordination
              for South Florida AHJs.
            </p>
          </div>
        </div>

        <div className="form-panel glass-panel">
          <h2>Send a Message</h2>
          <form action="https://formspree.io/f/mvzwqbbo" method="POST">
            {FIELDS.map(field => (
              <div key={field.id} className="form-row">
                <label htmlFor={field.id}>{field.label}</label>
                <input id={field.id} name={field.id} type={field.type} placeholder={field.placeholder} className="field" />
              </div>
            ))}
            <div className="form-row">
              <label htmlFor="message">Tell us about your project</label>
              <textarea
                id="message"
                name="message"
                rows={4}
                placeholder="Building type, location, scope of work, timeline..."
                className="field"
              />
            </div>
            <button type="submit" className="btn-primary btn-block">Send Message →</button>
          </form>
        </div>
      </div>
    </div>
  );
}
