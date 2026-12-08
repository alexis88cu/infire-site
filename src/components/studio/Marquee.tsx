'use client';

const ROW_A = [
  'NFPA 13',
  'NFPA 14',
  'NFPA 20',
  'NFPA 25',
  'Fire Protection',
  'Design',
  'Inspection',
  'Permitting',
];

const ROW_B = [
  'Miami',
  'South Florida',
  'Nationwide',
  'System Design',
  'Standpipe & Hose',
  'Fire Pumps',
  'ITM & Inspection',
];

function Track({ items, reverse }: { items: string[]; reverse?: boolean }) {
  const line = [...items, ...items];
  return (
    <div className={reverse ? 'ribbon ribbon-b' : 'ribbon ribbon-a'}>
      <div className={reverse ? 'ribbon-track is-reverse' : 'ribbon-track'}>
        {line.map((item, i) => (
          <span key={`${item}-${i}`} className="ribbon-item">
            {item}
            <i aria-hidden="true">✦</i>
          </span>
        ))}
      </div>
    </div>
  );
}

export default function Marquee() {
  return (
    <div className="ribbon-cross" aria-hidden="true">
      <Track items={ROW_A} />
      <Track items={ROW_B} reverse />
    </div>
  );
}
