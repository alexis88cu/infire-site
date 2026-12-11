const PIPE = '#d5dde6';
const PIPE_DARK = '#9aa8b8';
const ORANGE = '#f3793d';
const FONT = 'ui-sans-serif, system-ui, sans-serif';

function HPipe({ x1, x2, y, w = 11 }: { x1: number; x2: number; y: number; w?: number }) {
  const left = Math.min(x1, x2);
  return <rect x={left} y={y - w / 2} width={Math.abs(x2 - x1)} height={w} rx="2" fill="#24303c" stroke={PIPE} strokeWidth="1.7" />;
}

function VPipe({ x, y1, y2, w = 11 }: { x: number; y1: number; y2: number; w?: number }) {
  const top = Math.min(y1, y2);
  return <rect x={x - w / 2} y={top} width={w} height={Math.abs(y2 - y1)} rx="2" fill="#24303c" stroke={PIPE} strokeWidth="1.7" />;
}

function Dash({ x, y1, y2 }: { x: number; y1: number; y2: number }) {
  return <line x1={x} y1={y1} x2={x} y2={y2} stroke={PIPE} strokeWidth="2.4" strokeDasharray="9 6" strokeLinecap="square" />;
}

function Flange({ x, y }: { x: number; y: number }) {
  return <rect x={x - 3} y={y - 11} width="6" height="22" rx="1" fill="#151c26" stroke={PIPE} strokeWidth="1.5" />;
}

function Tee({ x, y }: { x: number; y: number }) {
  return <circle cx={x} cy={y} r="7" fill="#2c3644" stroke={PIPE} strokeWidth="1.7" />;
}

function Arrow({ x, y, dir }: { x: number; y: number; dir: 'left' | 'right' | 'up' | 'down' }) {
  const d = dir === 'right' ? `M ${x - 9} ${y - 6} L ${x + 8} ${y} L ${x - 9} ${y + 6}`
    : dir === 'left' ? `M ${x + 9} ${y - 6} L ${x - 8} ${y} L ${x + 9} ${y + 6}`
    : dir === 'up' ? `M ${x - 6} ${y + 9} L ${x} ${y - 8} L ${x + 6} ${y + 9}`
    : `M ${x - 6} ${y - 9} L ${x} ${y + 8} L ${x + 6} ${y - 9}`;
  return <path d={d} fill="none" stroke={ORANGE} strokeWidth="2" strokeLinejoin="round" />;
}

function Label({ x, y, text, anchor = 'middle', size = 16 }: { x: number; y: number; text: string; anchor?: 'start' | 'middle' | 'end'; size?: number }) {
  return (
    <text x={x} y={y} textAnchor={anchor} fill={ORANGE} fontSize={size} fontWeight="700" fontFamily={FONT} stroke="#10161e" strokeWidth="4" paintOrder="stroke" strokeLinejoin="round">
      {text}
    </text>
  );
}

function Osy({ x, y }: { x: number; y: number }) {
  return (
    <g>
      <Flange x={x - 24} y={y} />
      <path d={`M ${x - 16} ${y - 13} L ${x + 16} ${y} L ${x - 16} ${y + 13} Z`} fill="#24303c" stroke={PIPE} strokeWidth="1.6" />
      <path d={`M ${x + 16} ${y - 13} L ${x - 16} ${y} L ${x + 16} ${y + 13} Z`} fill="#24303c" stroke={PIPE} strokeWidth="1.6" />
      <path d={`M ${x - 9} ${y - 12} L ${x - 12} ${y - 42} L ${x + 12} ${y - 42} L ${x + 9} ${y - 12}`} fill="none" stroke={PIPE} strokeWidth="1.7" />
      <line x1={x} y1={y} x2={x} y2={y - 62} stroke={PIPE} strokeWidth="2.4" />
      <ellipse cx={x} cy={y - 68} rx="22" ry="7.5" fill="#151c26" stroke={PIPE} strokeWidth="1.8" />
      <line x1={x - 18} y1={y - 68} x2={x + 18} y2={y - 68} stroke={PIPE} strokeWidth="1.5" />
      <line x1={x} y1={y - 75} x2={x} y2={y - 61} stroke={PIPE} strokeWidth="1.5" />
      <Flange x={x + 24} y={y} />
    </g>
  );
}

function SwingCheck({ x, y }: { x: number; y: number }) {
  return (
    <g>
      <circle cx={x} cy={y} r="16" fill="#24303c" stroke={PIPE} strokeWidth="1.8" />
      <circle cx={x - 4} cy={y - 8} r="2.2" fill={PIPE} />
      <path d={`M ${x - 4} ${y - 8} L ${x + 9} ${y + 7}`} stroke={PIPE} strokeWidth="2" />
    </g>
  );
}

function Gate({ x, y }: { x: number; y: number }) {
  return (
    <g>
      <path d={`M ${x - 14} ${y - 12} L ${x} ${y} L ${x - 14} ${y + 12} Z`} fill="#24303c" stroke={PIPE} strokeWidth="1.6" />
      <path d={`M ${x + 14} ${y - 12} L ${x} ${y} L ${x + 14} ${y + 12} Z`} fill="#24303c" stroke={PIPE} strokeWidth="1.6" />
      <line x1={x} y1={y - 12} x2={x} y2={y - 34} stroke={PIPE} strokeWidth="1.8" />
      <circle cx={x} cy={y - 40} r="7" fill="#151c26" stroke={PIPE} strokeWidth="1.5" />
      <line x1={x - 6} y1={y - 40} x2={x + 6} y2={y - 40} stroke={PIPE} strokeWidth="1.3" />
    </g>
  );
}

function Gauge({ x, y }: { x: number; y: number }) {
  return (
    <g>
      <line x1={x} y1={y - 6} x2={x} y2={y - 22} stroke={PIPE} strokeWidth="1.7" />
      <circle cx={x} cy={y - 34} r="12" fill="#151c26" stroke={PIPE} strokeWidth="1.6" />
      <path d={`M ${x - 5} ${y - 33} L ${x + 4} ${y - 40}`} stroke={ORANGE} strokeWidth="1.5" />
    </g>
  );
}

function Pump({ x, y }: { x: number; y: number }) {
  return (
    <g>
      <rect x={x - 70} y={y + 30} width="132" height="11" rx="2" fill="#6a7582" />
      <rect x={x - 54} y={y + 41} width="14" height="6" rx="1" fill="#3c4652" />
      <rect x={x + 36} y={y + 41} width="14" height="6" rx="1" fill="#3c4652" />
      <path d={`M ${x - 16} ${y + 10} L ${x - 30} ${y + 30} L ${x + 28} ${y + 30} L ${x + 14} ${y + 10} Z`} fill="#3c4652" stroke={PIPE} strokeWidth="1.4" />
      <rect x={x - 62} y={y - 9} width="30" height="18" fill="#2c3644" stroke={PIPE} strokeWidth="1.6" />
      <circle cx={x} cy={y} r="32" fill="#2c3644" stroke={PIPE} strokeWidth="2" />
      <circle cx={x - 4} cy={y + 2} r="11" fill="#121820" stroke={PIPE} strokeWidth="1.5" />
      <path d={`M ${x - 8} ${y - 2} Q ${x + 2} ${y - 10} ${x + 6} ${y + 3}`} fill="none" stroke={ORANGE} strokeWidth="1.4" />
      <rect x={x + 28} y={y - 10} width="36" height="20" fill="#2c3644" stroke={PIPE} strokeWidth="1.6" />
      <Flange x={x + 66} y={y} />
    </g>
  );
}

function Meter({ x, y }: { x: number; y: number }) {
  return (
    <g>
      <rect x={x - 24} y={y - 13} width="48" height="26" rx="3" fill="#24303c" stroke={PIPE} strokeWidth="1.8" />
      <line x1={x} y1={y - 13} x2={x} y2={y - 28} stroke={PIPE} strokeWidth="1.6" />
      <circle cx={x} cy={y - 40} r="11" fill="#151c26" stroke={PIPE} strokeWidth="1.5" />
      <path d={`M ${x - 4} ${y - 40} L ${x + 3} ${y - 46}`} stroke={ORANGE} strokeWidth="1.4" />
    </g>
  );
}

function ReliefStack({ x, y, dir = 1 }: { x: number; y: number; dir?: 1 | -1 }) {
  const s = dir;
  return (
    <g>
      <rect x={x - 14} y={y - 20} width="28" height="40" rx="2" fill="#24303c" stroke={PIPE} strokeWidth="1.8" />
      <line x1={x} y1={y - 20} x2={x} y2={y - 36} stroke={PIPE} strokeWidth="1.7" />
      <circle cx={x} cy={y - 42} r="6.5" fill="#151c26" stroke={PIPE} strokeWidth="1.5" />
      <path d={`M ${x + 14 * s} ${y - 8} H ${x + 34 * s} V ${y + 10} H ${x + 14 * s} Z`} fill="#24303c" stroke={PIPE} strokeWidth="1.5" />
      <path d={`M ${x + 34 * s} ${y - 6} L ${x + 74 * s} ${y - 20} L ${x + 74 * s} ${y + 24} L ${x + 34 * s} ${y + 12} Z`} fill="#1b232d" stroke={PIPE} strokeWidth="1.6" />
    </g>
  );
}

function HoseHeader({ x, yTop }: { x: number; yTop: number }) {
  const outlets = [yTop + 52, yTop + 104, yTop + 156];
  return (
    <g>
      <VPipe x={x} y1={yTop} y2={yTop + 210} />
      {outlets.map(outlet => (
        <g key={outlet}>
          <HPipe x1={x - 46} x2={x} y={outlet} w={8} />
          <circle cx={x - 54} cy={outlet} r="8" fill="#24303c" stroke={PIPE} strokeWidth="1.6" />
        </g>
      ))}
      <HPipe x1={x - 16} x2={x + 18} y={yTop + 228} w={8} />
      <circle cx={x - 28} cy={yTop + 228} r="7" fill="#24303c" stroke={PIPE} strokeWidth="1.5" />
      <Label x={x - 46} y={yTop + 214} text="Drain" size={13} />
    </g>
  );
}

export type PumpSchematicProps = {
  suction: string;
  discharge: string;
  relief: string;
  reliefDischarge: string;
  meter: string;
  header: string;
  hoseCount: number;
  hoseSize: string;
  circ: string;
};

function Desktop(props: PumpSchematicProps) {
  const yMain = 520;
  const yTop = 108;
  const loopX = 300;
  const reliefX = 700;
  return (
    <svg viewBox="0 0 1040 700" role="img" aria-label="Centrifugal fire pump piping schematic" style={{ width: '100%', height: 'auto', display: 'block' }}>
      <Dash x={loopX} y1={yTop + 8} y2={yMain - 8} />
      <Arrow x={loopX - 18} y={390} dir="down" />
      <text x="318" y="300" fill={PIPE_DARK} fontSize="13" fontFamily={FONT} fontWeight="700">OPTIONAL</text>
      <text x="318" y="318" fill={PIPE_DARK} fontSize="13" fontFamily={FONT} fontWeight="700">CIRCULATION</text>
      <text x="318" y="336" fill={PIPE_DARK} fontSize="13" fontFamily={FONT} fontWeight="700">TEST LOOP</text>

      <HPipe x1={78} x2={990} y={yTop} />
      <VPipe x={960} y1={yTop} y2={yMain} />
      <Arrow x={978} y={300} dir="up" />
      <Meter x={620} y={yTop} />
      <Label x={620} y={40} text={`${props.meter}" Meter`} />
      <Arrow x={400} y={yTop - 18} dir="left" />
      <Label x={175} y={156} text={`${props.header}" Test Header`} />
      <HoseHeader x={78} yTop={yTop} />
      <Label x={96} y={400} text={`(${props.hoseCount}) ${props.hoseSize}" Valve(s)`} anchor="start" size={15} />

      <HPipe x1={18} x2={1010} y={yMain} />
      <Arrow x={52} y={yMain - 22} dir="right" />
      <Label x={22} y={yMain - 96} text={`${props.suction}" Suction`} anchor="start" />
      <Osy x={150} y={yMain} />
      <Tee x={loopX} y={yMain} />
      <Gauge x={380} y={yMain} />
      <Pump x={470} y={yMain} />
      <VPipe x={544} y1={yMain + 6} y2={640} w={8} />
      <Arrow x={560} y={618} dir="down" />
      <Label x={544} y={676} text={`${props.circ}" Circulation Relief`} size={15} />
      <Gauge x={610} y={yMain} />
      <Tee x={reliefX} y={yMain} />
      <Dash x={reliefX} y1={250} y2={yMain - 8} />
      <ReliefStack x={reliefX} y={230} />
      <Label x={786} y={214} text={`${props.relief}" Relief`} anchor="start" />
      <Label x={786} y={238} text={`${props.reliefDischarge}" outlet`} anchor="start" />
      <SwingCheck x={830} y={yMain} />
      <Gate x={910} y={yMain} />
      <Arrow x={975} y={yMain - 22} dir="right" />
      <Label x={1012} y={yMain - 96} text={`${props.discharge}" Discharge`} anchor="end" />
    </svg>
  );
}

function Mobile(props: PumpSchematicProps) {
  const yMain = 720;
  const yTop = 78;
  const loopX = 112;
  const reliefX = 330;
  return (
    <svg viewBox="0 0 440 960" role="img" aria-label="Centrifugal fire pump piping schematic" style={{ width: '100%', height: 'auto', display: 'block' }}>
      <Dash x={loopX} y1={yTop + 6} y2={yMain - 8} />
      <Arrow x={loopX - 16} y={400} dir="down" />
      <text x="126" y="470" fill={PIPE_DARK} fontSize="12" fontFamily={FONT} fontWeight="700">OPTIONAL</text>
      <text x="126" y="486" fill={PIPE_DARK} fontSize="12" fontFamily={FONT} fontWeight="700">CIRCULATION</text>
      <text x="126" y="502" fill={PIPE_DARK} fontSize="12" fontFamily={FONT} fontWeight="700">TEST LOOP</text>

      <HPipe x1={64} x2={420} y={yTop} />
      <VPipe x={420} y1={yTop} y2={yMain} />
      <Arrow x={404} y={300} dir="up" />
      <Meter x={300} y={yTop} />
      <Label x={300} y={26} text={`${props.meter}" Meter`} size={16} />
      <Arrow x={190} y={yTop - 18} dir="left" />
      <Label x={175} y={124} text={`${props.header}" Test Header`} size={16} />
      <HoseHeader x={64} yTop={yTop} />
      <Label x={124} y={210} text={`(${props.hoseCount}) ${props.hoseSize}" Valve(s)`} anchor="start" size={16} />

      <HPipe x1={8} x2={432} y={yMain} />
      <Arrow x={28} y={yMain - 22} dir="right" />
      <Label x={8} y={600} text={`${props.suction}" Suction`} anchor="start" size={16} />
      <g transform={`translate(62 ${yMain}) scale(0.82)`}><Osy x={0} y={0} /></g>
      <Tee x={loopX} y={yMain} />
      <Gauge x={156} y={yMain} />
      <g transform={`translate(214 ${yMain}) scale(0.7)`}><Pump x={0} y={0} /></g>
      <VPipe x={270} y1={yMain + 6} y2={840} w={8} />
      <Arrow x={286} y={818} dir="down" />
      <Label x={210} y={900} text={`${props.circ}" Circulation Relief`} size={16} />
      <Gauge x={296} y={yMain} />
      <Tee x={reliefX} y={yMain} />
      <Dash x={reliefX} y1={464} y2={yMain - 8} />
      <g transform={`translate(${reliefX} 448) scale(0.8)`}><ReliefStack x={0} y={0} dir={-1} /></g>
      <Label x={248} y={360} text={`${props.relief}" Relief`} anchor="end" size={16} />
      <Label x={248} y={382} text={`${props.reliefDischarge}" outlet`} anchor="end" size={16} />
      <SwingCheck x={364} y={yMain} />
      <g transform={`translate(398 ${yMain}) scale(0.8)`}><Gate x={0} y={0} /></g>
      <Label x={432} y={640} text={`${props.discharge}" Discharge`} anchor="end" size={16} />
    </svg>
  );
}

export default function PumpSchematic(props: PumpSchematicProps) {
  return (
    <div data-testid="pump-schematic">
      <div className="pump-desktop"><Desktop {...props} /></div>
      <div className="pump-mobile"><Mobile {...props} /></div>
    </div>
  );
}
