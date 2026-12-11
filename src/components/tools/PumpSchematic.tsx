const PIPE = '#c5ced6';
const PIPE_DARK = '#8b97a3';
const ORANGE = '#f3793d';
const FONT = 'ui-sans-serif, system-ui, sans-serif';

function HPipe({ x1, x2, y, w = 10 }: { x1: number; x2: number; y: number; w?: number }) {
  const left = Math.min(x1, x2);
  return <rect x={left} y={y - w / 2} width={Math.abs(x2 - x1)} height={w} rx="2" fill="#2a3340" stroke={PIPE} strokeWidth="1.6" />;
}

function VPipe({ x, y1, y2, w = 10, dashed = false }: { x: number; y1: number; y2: number; w?: number; dashed?: boolean }) {
  const top = Math.min(y1, y2);
  return <rect x={x - w / 2} y={top} width={w} height={Math.abs(y2 - y1)} rx="2" fill={dashed ? 'none' : '#2a3340'} stroke={dashed ? PIPE_DARK : PIPE} strokeWidth="1.6" strokeDasharray={dashed ? '7 5' : undefined} />;
}

function Flange({ x, y, vertical = false }: { x: number; y: number; vertical?: boolean }) {
  return vertical
    ? <rect x={x - 9} y={y - 3} width="18" height="6" rx="1" fill="#1b232d" stroke={PIPE} strokeWidth="1.4" />
    : <rect x={x - 3} y={y - 9} width="6" height="18" rx="1" fill="#1b232d" stroke={PIPE} strokeWidth="1.4" />;
}

function Arrow({ x, y, dir }: { x: number; y: number; dir: 'left' | 'right' | 'up' | 'down' }) {
  const d = dir === 'right' ? `M ${x - 8} ${y - 5} L ${x + 6} ${y} L ${x - 8} ${y + 5}`
    : dir === 'left' ? `M ${x + 8} ${y - 5} L ${x - 6} ${y} L ${x + 8} ${y + 5}`
    : dir === 'up' ? `M ${x - 5} ${y + 8} L ${x} ${y - 6} L ${x + 5} ${y + 8}`
    : `M ${x - 5} ${y - 8} L ${x} ${y + 6} L ${x + 5} ${y - 8}`;
  return <path d={d} fill="none" stroke={ORANGE} strokeWidth="1.7" strokeLinejoin="round" />;
}

function Label({ x, y, text, anchor = 'middle', size = 15 }: { x: number; y: number; text: string; anchor?: 'start' | 'middle' | 'end'; size?: number }) {
  return <text x={x} y={y} textAnchor={anchor} fill={ORANGE} fontSize={size} fontWeight="700" fontFamily={FONT}>{text}</text>;
}

function Osy({ x, y }: { x: number; y: number }) {
  return (
    <g>
      <rect x={x - 13} y={y - 14} width="26" height="28" rx="2" fill="#24303c" stroke={PIPE} strokeWidth="1.7" />
      <line x1={x} y1={y - 14} x2={x} y2={y - 46} stroke={PIPE} strokeWidth="2" />
      <ellipse cx={x} cy={y - 52} rx="18" ry="6" fill="#1b232d" stroke={PIPE} strokeWidth="1.8" />
      <line x1={x - 18} y1={y - 52} x2={x + 18} y2={y - 52} stroke={PIPE} strokeWidth="1.6" />
    </g>
  );
}

function SwingCheck({ x, y }: { x: number; y: number }) {
  return (
    <g>
      <circle cx={x} cy={y} r="14" fill="#24303c" stroke={PIPE} strokeWidth="1.7" />
      <path d={`M ${x - 8} ${y + 6} L ${x + 7} ${y - 2}`} stroke={PIPE} strokeWidth="1.6" />
    </g>
  );
}

function Gate({ x, y }: { x: number; y: number }) {
  return (
    <g>
      <path d={`M ${x - 12} ${y - 12} L ${x + 12} ${y} L ${x - 12} ${y + 12} Z`} fill="#24303c" stroke={PIPE} strokeWidth="1.6" />
      <line x1={x} y1={y} x2={x} y2={y - 28} stroke={PIPE} strokeWidth="1.6" />
      <circle cx={x} cy={y - 32} r="5" fill="#1b232d" stroke={PIPE} strokeWidth="1.4" />
    </g>
  );
}

function Gauge({ x, y }: { x: number; y: number }) {
  return (
    <g>
      <line x1={x} y1={y - 6} x2={x} y2={y - 20} stroke={PIPE} strokeWidth="1.6" />
      <circle cx={x} cy={y - 32} r="11" fill="#151b24" stroke={PIPE} strokeWidth="1.5" />
      <path d={`M ${x - 4} ${y - 32} L ${x + 3} ${y - 38}`} stroke={ORANGE} strokeWidth="1.4" />
    </g>
  );
}

function Pump({ x, y }: { x: number; y: number }) {
  return (
    <g>
      <rect x={x - 62} y={y + 26} width="124" height="9" rx="2" fill="#5c6774" />
      <rect x={x - 22} y={y + 10} width="44" height="16" fill="#3c4652" stroke={PIPE} strokeWidth="1.3" />
      <path d={`M ${x - 28} ${y} 
        A 28 28 0 1 0 ${x + 18} ${y - 16}
        L ${x + 36} ${y - 16}
        L ${x + 36} ${y + 8}
        L ${x + 16} ${y + 8}
        A 28 28 0 0 0 ${x - 28} ${y} Z`} fill="#2c3644" stroke={PIPE} strokeWidth="1.8" />
      <circle cx={x - 6} cy={y + 2} r="8" fill="#121820" stroke={PIPE} strokeWidth="1.4" />
    </g>
  );
}

function Meter({ x, y }: { x: number; y: number }) {
  return (
    <g>
      <rect x={x - 22} y={y - 12} width="44" height="24" rx="3" fill="#24303c" stroke={PIPE} strokeWidth="1.7" />
      <line x1={x} y1={y - 12} x2={x} y2={y - 26} stroke={PIPE} strokeWidth="1.5" />
      <circle cx={x} cy={y - 36} r="10" fill="#151b24" stroke={PIPE} strokeWidth="1.4" />
      <path d={`M ${x - 4} ${y - 36} L ${x + 2} ${y - 42}`} stroke={ORANGE} strokeWidth="1.3" />
    </g>
  );
}

function ReliefStack({ x, y }: { x: number; y: number }) {
  return (
    <g>
      <rect x={x - 12} y={y - 16} width="24" height="32" rx="2" fill="#24303c" stroke={PIPE} strokeWidth="1.7" />
      <path d={`M ${x + 12} ${y - 6} L ${x + 28} ${y - 6} L ${x + 28} ${y + 8} L ${x + 48} ${y + 14} L ${x + 48} ${y - 12} L ${x + 28} ${y - 6}`} fill="#24303c" stroke={PIPE} strokeWidth="1.5" />
      <path d={`M ${x + 48} ${y - 14} L ${x + 70} ${y - 22} L ${x + 70} ${y + 22} L ${x + 48} ${y + 14}`} fill="#1b232d" stroke={PIPE} strokeWidth="1.5" />
    </g>
  );
}

export default function PumpSchematic({
  suction, discharge, relief, reliefDischarge, meter, header, hoseCount, hoseSize, circ,
}: {
  suction: string;
  discharge: string;
  relief: string;
  reliefDischarge: string;
  meter: string;
  header: string;
  hoseCount: number;
  hoseSize: string;
  circ: string;
}) {
  const yMain = 560;
  const yTop = 132;
  return (
    <svg viewBox="0 0 980 760" role="img" aria-label="Centrifugal fire pump piping schematic" data-testid="pump-schematic" style={{ width: '100%', height: 'auto', display: 'block' }}>
      <VPipe x={250} y1={yTop} y2={yMain} dashed />
      <VPipe x={620} y1={312} y2={yMain} dashed />
      <text x="268" y="340" fill={PIPE_DARK} fontSize="13" fontFamily={FONT} fontWeight="700">OPTIONAL</text>
      <text x="268" y="356" fill={PIPE_DARK} fontSize="13" fontFamily={FONT} fontWeight="700">CIRCULATION</text>
      <text x="268" y="372" fill={PIPE_DARK} fontSize="13" fontFamily={FONT} fontWeight="700">TEST LOOP</text>
      <Arrow x={250} y={470} dir="down" />

      <HPipe x1={92} x2={900} y={yTop} />
      <VPipe x={860} y1={yTop} y2={yMain} />
      <Arrow x={860} y={360} dir="up" />
      <Meter x={560} y={yTop} />
      <Label x={560} y={78} text={`${meter}" Meter`} />
      <Arrow x={420} y={yTop} dir="left" />
      <Label x={360} y={168} text={`${header}" Test Header`} />

      <VPipe x={92} y1={yTop} y2={300} />
      {[168, 210, 252].map(y => (
        <g key={y}>
          <HPipe x1={48} x2={92} y={y} w={7} />
          <circle cx={40} cy={y} r="7" fill="#24303c" stroke={PIPE} strokeWidth="1.4" />
        </g>
      ))}
      <HPipe x1={78} x2={106} y={318} w={7} />
      <circle cx={70} cy={318} r="6" fill="#24303c" stroke={PIPE} strokeWidth="1.4" />
      <Label x={40} y={292} text="Drain" size={13} />
      <Label x={118} y={246} text={`(${hoseCount}) ${hoseSize}" Valve(s)`} anchor="start" size={14} />

      <HPipe x1={40} x2={930} y={yMain} />
      <Arrow x={70} y={yMain} dir="right" />
      <Label x={78} y={yMain - 28} text={`${suction}" Suction`} anchor="start" />
      <Flange x={150} y={yMain} />
      <Osy x={175} y={yMain} />
      <Flange x={210} y={yMain} />
      <Flange x={250} y={yMain} vertical />
      <Gauge x={330} y={yMain} />
      <Pump x={430} y={yMain} />
      <Gauge x={530} y={yMain} />
      <VPipe x={468} y1={yMain + 6} y2={650} w={7} />
      <Arrow x={468} y={632} dir="down" />
      <Label x={468} y={690} text={`${circ}" Circulation Relief`} size={14} />
      <Flange x={620} y={yMain} vertical />
      <ReliefStack x={620} y={320} />
      <Label x={708} y={292} text={`${relief}" Relief`} anchor="start" />
      <Label x={708} y={314} text={`${reliefDischarge}" outlet`} anchor="start" />
      <SwingCheck x={730} y={yMain} />
      <Gate x={800} y={yMain} />
      <Arrow x={880} y={yMain} dir="right" />
      <Label x={900} y={yMain - 28} text={`${discharge}" Discharge`} anchor="end" />
      <rect x={368} y={yMain + 36} width="124" height="9" rx="2" fill="#5c6774" />
    </svg>
  );
}
