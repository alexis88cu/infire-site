import type { ReactNode } from 'react';

function renderInline(text: string): ReactNode[] {
  const pattern = /(\*\*[^*]+\*\*|\[[^\]]+\]\(https?:\/\/[^)\s]+\)|https?:\/\/[^\s<]+)/g;
  const nodes: ReactNode[] = [];
  let last = 0;
  let match: RegExpExecArray | null;
  let key = 0;
  while ((match = pattern.exec(text))) {
    if (match.index > last) nodes.push(text.slice(last, match.index));
    const token = match[0];
    if (token.startsWith('**')) {
      nodes.push(<strong key={key++} style={{ color: '#e6edf3', fontWeight: 700 }}>{token.slice(2, -2)}</strong>);
    } else if (token.startsWith('[')) {
      const link = token.match(/\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/);
      if (link) {
        nodes.push(<a key={key++} href={link[2]} target="_blank" rel="noopener noreferrer" style={{ color: 'var(--orange)' }}>{link[1]}</a>);
      }
    } else {
      nodes.push(<a key={key++} href={token} target="_blank" rel="noopener noreferrer" style={{ color: 'var(--orange)' }}>{token}</a>);
    }
    last = match.index + token.length;
  }
  if (last < text.length) nodes.push(text.slice(last));
  return nodes;
}

function InlineImage({ src, alt, side }: { src: string; alt: string; side: 'left' | 'right' }) {
  return (
    <div className={side === 'left' ? 'float-media left' : 'float-media'} style={{
      float: side, width: '44%',
      marginLeft: side === 'right' ? '1.75rem' : 0,
      marginRight: side === 'left' ? '1.75rem' : 0,
      marginBottom: '1rem', marginTop: '0.25rem',
      borderRadius: '8px', overflow: 'hidden',
      boxShadow: '0 2px 16px rgba(0,0,0,0.4)',
      border: '1px solid rgba(255,255,255,0.06)',
    }}>
      <img src={src} alt={alt} style={{ width: '100%', height: '200px', objectFit: 'cover', display: 'block' }} />
    </div>
  );
}

export default function MarkdownBody({ body, inlineImages = {} }: { body: string; inlineImages?: Record<string, string> }) {
  const blocks = body.replace(/\r\n/g, '\n').split(/\n{2,}/);
  const inline = Object.entries(inlineImages);
  return (
    <div>
      {blocks.map((block, index) => {
        const nodes = [renderBlock(block, index)];
        if (index === 2 && inline[0]) nodes.push(<InlineImage key="inline-0" src={inline[0][1]} alt={inline[0][0]} side="right" />);
        if (index === 6 && inline[1]) nodes.push(<InlineImage key="inline-1" src={inline[1][1]} alt={inline[1][0]} side="left" />);
        return nodes;
      })}
      <div style={{ clear: 'both' }} />
    </div>
  );
}

function renderBlock(block: string, index: number) {
  const trimmed = block.trim();
  const lines = trimmed.split('\n').map(line => line.trim()).filter(Boolean);
  const list = lines.length > 0 && lines.every(line => /^[-*]\s+/.test(line) && !line.startsWith('**'));
  if (list) {
    return (
      <ul key={index} style={{ color: '#adb5bd', lineHeight: 1.7, margin: '0 0 1.25rem', paddingLeft: '1.2rem' }}>
        {lines.map((line, lineIndex) => (
          <li key={lineIndex} style={{ marginBottom: '0.45rem' }}>{renderInline(line.replace(/^[-*]\s+/, ''))}</li>
        ))}
      </ul>
    );
  }
  if (/^#{1,3}\s+/.test(trimmed)) {
    const level = trimmed.match(/^#+/)?.[0].length || 2;
    const text = trimmed.replace(/^#{1,3}\s+/, '');
    const Tag = level <= 2 ? 'h2' : 'h3';
    return <Tag key={index} style={{ fontSize: level <= 2 ? '1.1rem' : '0.95rem', fontWeight: 800, color: level <= 2 ? '#e6edf3' : 'var(--orange)', margin: '1.6rem 0 0.7rem' }}>{text}</Tag>;
  }
  if (/^\*\*[^*]+\*\*$/.test(trimmed) && trimmed.length < 140) {
    return <h2 key={index} style={{ fontSize: '1.1rem', fontWeight: 800, color: '#e6edf3', marginTop: '2.25rem', marginBottom: '0.75rem' }}>{trimmed.slice(2, -2)}</h2>;
  }
  if (/^\*[^*]+\*$/.test(trimmed) && trimmed.length < 120) {
    return <h3 key={index} style={{ fontSize: '0.95rem', fontWeight: 700, color: 'var(--orange)', marginTop: '1.75rem', marginBottom: '0.5rem', textTransform: 'uppercase', letterSpacing: '0.04em' }}>{trimmed.slice(1, -1)}</h3>;
  }
  return (
    <p key={index} style={{ color: '#adb5bd', lineHeight: 1.85, fontSize: '0.95rem', marginBottom: '1.25rem' }}>
      {renderInline(trimmed)}
    </p>
  );
}
