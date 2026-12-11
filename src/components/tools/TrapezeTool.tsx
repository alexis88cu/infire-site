'use client';

import { useState } from 'react';
import ToolChrome, { Field } from './ToolChrome';
import { TRAPEZE_CITATION } from '@/lib/tools/citations';
import { AVAILABLE_ANGLES, AVAILABLE_PIPE, TRAPEZE_PIPE_SIZES, type TrapezeSchedule } from '@/lib/tools/data/trapeze-tables';
import { sizeByNominal } from '@/lib/tools/data/pipe-dimensions';
import { formatNumber, parseMeasure } from '@/lib/tools/format';
import { waterFilledSteelWeight } from '@/lib/tools/pipe';
import { lookupTrapeze, requiredSectionModulus, adjustedPointLoad } from '@/lib/tools/trapeze';

type MemberKind = 'sch40' | 'sch10' | 'angle';

const NOMINAL_KEY: Record<number, string> = {
  1: '1',
  1.25: '1-1/4',
  1.5: '1-1/2',
  2: '2',
  2.5: '2-1/2',
  3: '3',
  3.5: '3-1/2',
  4: '4',
  5: '5',
  6: '6',
  8: '8',
  10: '10',
};

const PRETTY: Record<number, string> = {
  1: '1',
  1.25: '1¼',
  1.5: '1½',
  2: '2',
  2.5: '2½',
  3: '3',
  3.5: '3½',
  4: '4',
  5: '5',
  6: '6',
  8: '8',
  10: '10',
};

function pretty(size: number): string {
  return PRETTY[size] ?? String(size);
}

function percent(value: number): string {
  if (!Number.isFinite(value)) return '—';
  const rounded = Math.round(value * 10) / 10;
  return Number.isInteger(rounded) ? `${rounded.toFixed(0)}%` : `${rounded.toFixed(1)}%`;
}

export default function TrapezeTool() {
  const [span, setSpan] = useState('6');
  const [centered, setCentered] = useState(true);
  const [loadAt, setLoadAt] = useState('2');
  const [pipeSch, setPipeSch] = useState<TrapezeSchedule>('sch40');
  const [pipeSize, setPipeSize] = useState('1');
  const [pipeLen, setPipeLen] = useState('15');
  const [memberKind, setMemberKind] = useState<MemberKind>('sch40');
  const [member, setMember] = useState('1.5');

  const L = parseMeasure(span);
  const len = parseMeasure(pipeLen);
  const aTyped = parseMeasure(loadAt);
  const size = Number(pipeSize);
  const a = L != null && centered ? L / 2 : aTyped;
  const b = L != null && a != null ? L - a : null;
  const positionOk = L != null && a != null && b != null && L > 0 && a > 0 && b > 1e-9;
  const nominal = NOMINAL_KEY[size];
  const dims = nominal ? sizeByNominal(pipeSch === 'sch10' ? 'steel-10' : 'steel-40', nominal) : undefined;
  const wpf = dims ? waterFilledSteelWeight(dims) : NaN;
  const loadResult = Number.isFinite(wpf) && len != null ? adjustedPointLoad(wpf, len) : null;
  const loadLb = typeof loadResult === 'number' ? loadResult : NaN;
  const valid = positionOk && typeof loadResult === 'number';
  const leq = valid && L != null && a != null && b != null ? (4 * a * b) / L : NaN;
  const formula = valid && L != null && a != null ? requiredSectionModulus(loadLb, L, a) : null;
  const sCalc = typeof formula === 'number' ? formula : NaN;
  const lengthIsTable = len != null && Math.abs(len - 15) < 1e-6;
  const lookupSpan = centered ? L : leq;
  const tableResult = valid && lengthIsTable && lookupSpan != null && Number.isFinite(lookupSpan)
    ? lookupTrapeze(pipeSch, lookupSpan, size)
    : null;
  const tableHit = tableResult && !('error' in tableResult) ? tableResult : null;
  const useTable = Boolean(centered && tableHit);
  const sTable = tableHit ? tableHit.required : NaN;
  const sReq = useTable ? sTable : sCalc;

  const memberOptions = memberKind === 'angle'
    ? AVAILABLE_ANGLES.map(item => ({ value: item.label, label: `L ${item.label} (S = ${formatNumber(item.modulus, 2)})`, modulus: item.modulus }))
    : AVAILABLE_PIPE.map(item => ({
      value: String(item.size),
      label: `${item.nominal} in (S = ${formatNumber(item[memberKind], 2)})`,
      modulus: item[memberKind],
    }));
  const memberValue = memberOptions.some(option => option.value === member) ? member : memberOptions[0].value;
  const sAvail = memberOptions.find(option => option.value === memberValue)?.modulus ?? NaN;
  const ok = valid && Number.isFinite(sReq) && sAvail + 1e-9 >= sReq;
  const utilization = valid && sAvail > 0 ? (sReq / sAvail) * 100 : NaN;

  const pipeChoices = (schedule: 'sch10' | 'sch40') => AVAILABLE_PIPE
    .map(item => ({ nominal: item.nominal, modulus: item[schedule] }))
    .filter(item => Number.isFinite(sReq) && item.modulus + 1e-9 >= sReq)
    .sort((left, right) => left.modulus - right.modulus);
  const angleChoices = AVAILABLE_ANGLES
    .filter(item => Number.isFinite(sReq) && item.modulus + 1e-9 >= sReq)
    .slice()
    .sort((left, right) => left.modulus - right.modulus);
  const recommended = valid ? [...pipeChoices('sch40').map(item => ({ label: `${item.nominal} in Schedule 40 pipe`, modulus: item.modulus })),
    ...pipeChoices('sch10').map(item => ({ label: `${item.nominal} in Schedule 10 pipe`, modulus: item.modulus })),
    ...angleChoices.map(item => ({ label: `${item.label} angle`, modulus: item.modulus })),
  ].sort((left, right) => left.modulus - right.modulus)[0] : undefined;

  const memberText = memberKind === 'angle'
    ? `Angle ${memberValue}`
    : `${memberKind === 'sch40' ? 'Sch 40' : 'Sch 10'} ${pretty(Number(memberValue))} in`;
  const pipeText = `Steel Sch ${pipeSch === 'sch40' ? '40' : '10'} ${pretty(size)} in`;

  function chooseKind(next: MemberKind) {
    setMemberKind(next);
    if (next === 'angle') setMember(AVAILABLE_ANGLES[0].label);
    else setMember('1.5');
  }

  let basis = 'Enter the span, the load position, and the hanger spacing to see which value governs.';
  if (valid && useTable && tableHit) {
    basis = tableHit.rounded
      ? `Table 17.3.1(a) governs. The load is centered and the hanger spacing is 15 ft, so the listed modulus is used. The span was rounded up to ${formatNumber(tableHit.spanFt, 1)} ft. Do not interpolate. The formula result is shown only for reference.`
      : `Table 17.3.1(a) governs. The load is centered and the hanger spacing is 15 ft, so the listed modulus for a ${formatNumber(tableHit.spanFt, 1)} ft span and ${pretty(tableHit.pipeSize)} in pipe is used. The formula result is shown only for reference.`;
  } else if (valid && !centered) {
    basis = 'The formula governs because the load is off-center. S = (12 × W × a × b) / (L × 15,000), using a 15,000 psi bending stress and 250 lb added to the water-filled pipe.';
  } else if (valid && !lengthIsTable) {
    basis = 'The formula governs because the hanger spacing is not 15 ft. Table 17.3.1(a) is based on 15 ft of water-filled pipe. S = (12 × W × a × b) / (L × 15,000).';
  } else if (valid) {
    basis = 'The formula governs because this span is outside Table 17.3.1(a) (1.5 ft through 16 ft). S = (12 × W × a × b) / (L × 15,000).';
  }

  const modClass = !valid ? 'trap-mod' : ok ? 'trap-mod pass' : 'trap-mod fail';

  return (
    <ToolChrome
      path="/tools/trapeze-calculation"
      kicker="NFPA 13"
      title="Trapeze Calculation"
      lede="One pass from the pipe, the trapeze span, and the bar you pick. A centered load on 15 ft of pipe uses Table 17.3.1(a). Every other case uses S = (12 × W × a × b) / (L × 15,000). The bar has to provide at least that section modulus."
      citation={TRAPEZE_CITATION}
    >
      <div className="trap-flow">
        <section className="tool-card trap-card trap-card-1">
          <h2>1 · Pipe and span</h2>
          <div className="tool-grid">
            <Field label="Pipe schedule">
              <select className="tool-select" value={pipeSch} onChange={event => setPipeSch(event.target.value as TrapezeSchedule)}>
                <option value="sch40">Steel Schedule 40</option>
                <option value="sch10">Steel Schedule 10</option>
              </select>
            </Field>
            <Field label="Pipe size">
              <select className="tool-select" value={pipeSize} onChange={event => setPipeSize(event.target.value)}>
                {TRAPEZE_PIPE_SIZES.map(item => <option key={item} value={String(item)}>{pretty(item)} in</option>)}
              </select>
            </Field>
            <Field label="Hanger spacing (ft)">
              <input className="tool-input" inputMode="decimal" value={pipeLen} onChange={event => setPipeLen(event.target.value)} />
            </Field>
            <Field label="Trapeze span L (ft)">
              <input className="tool-input" inputMode="decimal" value={span} onChange={event => setSpan(event.target.value)} />
            </Field>
            <Field label="Load position">
              <div className="trap-chips">
                <button type="button" className={centered ? 'trap-chip on' : 'trap-chip'} aria-pressed={centered} onClick={() => setCentered(true)}>Centered</button>
                <button type="button" className={!centered ? 'trap-chip on' : 'trap-chip'} aria-pressed={!centered} onClick={() => setCentered(false)}>Off-center</button>
              </div>
            </Field>
            {centered ? (
              <p className="trap-hint">Centered load: a = L / 2 = <strong style={{ color: '#e7eef6' }}>{L != null && L > 0 ? `${formatNumber(L / 2, 2)} ft` : '—'}</strong></p>
            ) : (
              <Field label="Load position a (ft)">
                <input className="tool-input" inputMode="decimal" value={loadAt} onChange={event => setLoadAt(event.target.value)} />
              </Field>
            )}
          </div>
          <p className="trap-hint">Hanger spacing is the length of pipe this trapeze carries. Table 17.3.1(a) is based on 15 ft.</p>
          <div className="tool-grid" style={{ marginTop: '0.85rem' }}>
            <div>
              <p className="tool-unit">Weight per foot, water-filled</p>
              <p className="tool-stat" style={{ fontSize: '1.25rem' }}>{formatNumber(wpf, 2)} <span className="tool-unit">lb/ft</span></p>
            </div>
            <div>
              <p className="tool-unit">Point load (filled weight × length + 250 lb)</p>
              <p className="tool-stat" style={{ fontSize: '1.25rem' }} data-testid="trap-load">{valid ? formatNumber(loadLb, 1) : '—'} <span className="tool-unit">lb</span></p>
            </div>
          </div>
          {!valid ? <p className="tool-error" style={{ marginTop: '0.85rem' }}>Check the span, the load position (0 &lt; a &lt; L), and the hanger spacing.</p> : null}
        </section>

        <section className="tool-card trap-card trap-card-2">
          <h2>2 · Trapeze bar</h2>
          <div className="tool-grid">
            <Field label="Material">
              <select className="tool-select" value={memberKind} onChange={event => chooseKind(event.target.value as MemberKind)}>
                <option value="sch40">Schedule 40 pipe</option>
                <option value="sch10">Schedule 10 pipe</option>
                <option value="angle">Structural angle</option>
              </select>
            </Field>
            <Field label="Size / profile">
              <select className="tool-select" value={memberValue} onChange={event => setMember(event.target.value)}>
                {memberOptions.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}
              </select>
            </Field>
          </div>
          <div className={modClass} data-testid="trap-modulus-box" data-ok={valid ? String(ok) : 'na'}>
            <div>
              <span>S provided</span>
              <strong data-testid="trap-savail">{formatNumber(sAvail, 2)} in³</strong>
            </div>
            <div>
              <span>S required</span>
              <strong>{valid ? formatNumber(sReq, useTable ? 2 : 3) : '—'} in³</strong>
            </div>
          </div>
        </section>

        <section className="tool-card trap-card trap-card-3">
          <h2>3 · Structural check</h2>
          {valid ? (
            <>
              <p className={ok ? 'trap-verdict pass' : 'trap-verdict fail'} data-testid="trap-verdict">{ok ? 'PASS' : 'FAIL'}</p>
              <div className="tool-grid" style={{ marginTop: '0.85rem' }}>
                <div>
                  <p className="tool-unit">S required{useTable ? ' · table' : ' · formula'}</p>
                  <p className="tool-stat" data-testid="trapeze-sreq">{formatNumber(sReq, useTable ? 2 : 3)} <span className="tool-unit">in³</span></p>
                </div>
                <div>
                  <p className="tool-unit">S provided</p>
                  <p className="tool-stat">{formatNumber(sAvail, 2)} <span className="tool-unit">in³</span></p>
                </div>
                <div>
                  <p className="tool-unit">Utilization</p>
                  <p className="tool-stat" data-testid="trap-utilization">{percent(utilization)}</p>
                </div>
                <div>
                  <p className="tool-unit">Equivalent length</p>
                  <p className="tool-stat">{formatNumber(leq, 2)} <span className="tool-unit">ft</span></p>
                </div>
                <div>
                  <p className="tool-unit">S from Table 17.3.1(a)</p>
                  <p className="tool-stat" style={{ fontSize: '1.25rem' }}>{Number.isFinite(sTable) ? formatNumber(sTable, 2) : '—'} <span className="tool-unit">in³</span></p>
                </div>
                <div>
                  <p className="tool-unit">S by formula (reference)</p>
                  <p className="tool-stat" style={{ fontSize: '1.25rem' }}>{formatNumber(sCalc, 3)} <span className="tool-unit">in³</span></p>
                </div>
              </div>
              <p style={{ marginTop: '0.85rem' }}>
                <span className="tool-unit">Recommended minimum</span><br />
                <strong>{recommended ? `${recommended.label} · ${formatNumber(recommended.modulus, 2)} in³` : `No listed member in Table 17.3.1(c) reaches ${formatNumber(sReq, 3)} in³.`}</strong>
              </p>
              <p className="trap-basis" data-testid="trap-basis">{basis}</p>
              <div className="trap-members">
                <div>
                  <p>Schedule 40 pipe</p>
                  <ul>
                    {pipeChoices('sch40').slice(0, 4).map(item => <li key={item.nominal}>{item.nominal} in · {formatNumber(item.modulus, 2)}</li>)}
                    {!pipeChoices('sch40').length ? <li>—</li> : null}
                  </ul>
                </div>
                <div>
                  <p>Schedule 10 pipe</p>
                  <ul>
                    {pipeChoices('sch10').slice(0, 4).map(item => <li key={item.nominal}>{item.nominal} in · {formatNumber(item.modulus, 2)}</li>)}
                    {!pipeChoices('sch10').length ? <li>—</li> : null}
                  </ul>
                </div>
                <div>
                  <p>Angles</p>
                  <ul data-testid="trap-angles">
                    {angleChoices.slice(0, 4).map(item => <li key={item.label}>L {item.label} · {formatNumber(item.modulus, 2)}</li>)}
                    {!angleChoices.length ? <li>—</li> : null}
                  </ul>
                </div>
              </div>
              <p className="trap-hint" style={{ marginTop: '0.75rem' }}>Set an angle with the longer leg vertical. Another shape is acceptable when its section modulus is at least the required value. This check is bending only.</p>
            </>
          ) : (
            <p className="trap-hint">Fill in the pipe and span to see the required modulus, utilization, and the smallest bar that passes.</p>
          )}
        </section>

        <section className="tool-card trap-card trap-card-diagram">
          <h2>4 · Trapeze diagram</h2>
          <p className="trap-swipe">Swipe the diagram sideways to see all of it.</p>
          <div className="trap-diagram-scroll">
            <TrapezeDiagram
              L={L ?? NaN}
              a={a ?? NaN}
              valid={valid}
              size={size}
              memberText={memberText}
              pipeText={pipeText}
              sAvail={sAvail}
              sReq={sReq}
              ok={ok}
              load={loadLb}
              useTable={useTable}
            />
          </div>
        </section>
      </div>
      <p className="tool-note" style={{ marginTop: '1rem' }}>
        Filled weight is nominal steel plus water at 8.34 lb/gal. Equivalent length is 4ab/L. S = (12 × W × a × b) / (L × 15,000). The table lookup rounds the span up to the next listed row and does not interpolate. This does not check deflection, the ceiling attachment, seismic bracing, or lateral load.
      </p>
    </ToolChrome>
  );
}

function DimArrow({ x1, x2, y }: { x1: number; x2: number; y: number }) {
  const dir = x2 >= x1 ? 1 : -1;
  const head = 9;
  return (
    <g stroke="#e2e8f0" strokeWidth={2} fill="none">
      <line x1={x1} y1={y} x2={x2} y2={y} />
      <path d={`M${x1 + dir * head} ${y - 5} L${x1} ${y} L${x1 + dir * head} ${y + 5}`} />
      <path d={`M${x2 - dir * head} ${y - 5} L${x2} ${y} L${x2 - dir * head} ${y + 5}`} />
    </g>
  );
}

function TrapezeDiagram({
  L, a, valid, size, memberText, pipeText, sAvail, sReq, ok, load, useTable,
}: {
  L: number;
  a: number;
  valid: boolean;
  size: number;
  memberText: string;
  pipeText: string;
  sAvail: number;
  sReq: number;
  ok: boolean;
  load: number;
  useTable: boolean;
}) {
  const xl = 70;
  const xr = 390;
  const beamY = 200;
  const px = valid ? Math.min(xr, Math.max(xl, xl + ((xr - xl) * a) / L)) : (xl + xr) / 2;
  const radius = Math.min(40, 20 + size * 4.5);
  const cy = 430;
  const strap = radius + 7;
  const boltY = cy - radius * 0.55;
  const status = !valid ? '#64748b' : ok ? '#16a34a' : '#dc2626';
  const loadOnRight = px > 260;
  const ink = '#e2e8f0';
  const body = '#1e293b';
  const text = '#f1f5f9';
  const muted = '#cbd5e1';
  const dash = '#94a3b8';
  return (
    <svg viewBox="0 0 646 560" role="img" aria-label="Technical side view of the trapeze with dimensions L and a" data-testid="trapeze-diagram" data-ok={valid ? String(ok) : 'na'}>
      <defs>
        <clipPath id="trapPipeClip"><circle cx={px} cy={cy} r={radius - 4} /></clipPath>
      </defs>
      <line x1={xl} y1={218} x2={xl} y2={44} stroke={dash} strokeWidth={1.5} strokeDasharray="6 5" />
      <line x1={xr} y1={218} x2={xr} y2={44} stroke={dash} strokeWidth={1.5} strokeDasharray="6 5" />
      <DimArrow x1={xl} x2={xr} y={64} />
      <text x={(xl + xr) / 2} y={54} textAnchor="middle" fontSize={16} fontWeight={700} fill={text}>L = {valid ? formatNumber(L, 1) : '—'} ft</text>
      <DimArrow x1={xl} x2={Math.max(px, xl + 14)} y={120} />
      <text x={(xl + Math.max(px, xl + 14)) / 2} y={110} textAnchor="middle" fontSize={16} fontWeight={700} fill={text}>a = {valid ? formatNumber(a, 1) : '—'} ft</text>
      <line x1={px} y1={120} x2={px} y2={168} stroke={dash} strokeWidth={1.5} strokeDasharray="6 5" />
      <polygon points={`${px - 15},166 ${px + 15},166 ${px},198`} fill="#f87171" stroke="#0f172a" strokeWidth={2} />
      <text x={loadOnRight ? px - 22 : px + 22} y={160} textAnchor={loadOnRight ? 'end' : 'start'} fontSize={14} fontWeight={700} fill="#fca5a5">P = {valid ? formatNumber(load, 0) : '—'} lb</text>
      {[xl, xr].map(x => (
        <g key={x}>
          <polygon points={`${x},218 ${x - 26},264 ${x + 26},264`} fill={body} stroke={ink} strokeWidth={2.5} strokeLinejoin="round" />
          <rect x={x - 34} y={264} width={68} height={8} fill="#64748b" stroke={ink} strokeWidth={2} />
        </g>
      ))}
      <rect x={xl - 30} y={beamY} width={xr - xl + 60} height={18} rx={3} fill={body} stroke={ink} strokeWidth={2.5} />
      <rect x={xl - 30} y={beamY} width={xr - xl + 60} height={5} rx={2} fill={status} opacity={0.95} data-testid="trap-beam-status" data-ok={valid ? String(ok) : 'na'} />
      <line x1={px} y1={218} x2={px} y2={boltY} stroke={ink} strokeWidth={5} />
      <rect x={px - 7} y={226} width={14} height={8} fill={body} stroke={ink} strokeWidth={2} />
      <path d={`M${px - strap} ${boltY} V${cy} A${strap} ${strap} 0 0 0 ${px + strap} ${cy} V${boltY}`} fill="none" stroke={ink} strokeWidth={6} strokeLinecap="round" />
      <line x1={px - strap - 7} y1={boltY} x2={px + strap + 7} y2={boltY} stroke={ink} strokeWidth={5} strokeLinecap="round" />
      <circle cx={px - strap - 7} cy={boltY} r={5} fill={body} stroke={ink} strokeWidth={2} />
      <circle cx={px + strap + 7} cy={boltY} r={5} fill={body} stroke={ink} strokeWidth={2} />
      <circle cx={px} cy={cy} r={radius} fill="#475569" stroke={ink} strokeWidth={4} />
      <g clipPath="url(#trapPipeClip)">
        <rect x={px - radius} y={cy - radius} width={2 * radius} height={2 * radius} fill="#0f172a" />
        <path d={`M${px - radius} ${cy - radius * 0.2} q${radius / 4} -7 ${radius / 2} 0 t${radius / 2} 0 t${radius / 2} 0 t${radius / 2} 0 V${cy + radius} H${px - radius} Z`} fill="#38bdf8" fillOpacity={0.7} />
      </g>
      <line x1={xr + 8} y1={64} x2={466} y2={64} stroke={dash} strokeWidth={1.5} />
      <circle cx={xr + 8} cy={64} r={3} fill={dash} />
      <rect x={466} y={36} width={170} height={92} rx={10} fill="#0d1117" stroke={dash} strokeWidth={1.5} data-testid="trap-callout-1" />
      <circle cx={484} cy={54} r={10} fill="#f3793d" />
      <text x={484} y={59} textAnchor="middle" fontSize={13} fontWeight={700} fill="#0d1117">1</text>
      <text x={501} y={59} fontSize={13} fontWeight={700} fill={text}>Span</text>
      <text x={479} y={85} fontSize={15} fontWeight={700} fill={text}>L = {valid ? formatNumber(L, 1) : '—'} ft</text>
      <text x={479} y={108} fontSize={15} fontWeight={700} fill={text}>a = {valid ? formatNumber(a, 1) : '—'} ft</text>
      <line x1={xr + 30} y1={209} x2={466} y2={209} stroke={dash} strokeWidth={1.5} />
      <circle cx={xr + 30} cy={209} r={3} fill={dash} />
      <rect x={466} y={170} width={170} height={84} rx={10} fill="#0d1117" stroke={dash} strokeWidth={1.5} data-testid="trap-callout-2" />
      <circle cx={484} cy={188} r={10} fill="#f3793d" />
      <text x={484} y={193} textAnchor="middle" fontSize={13} fontWeight={700} fill="#0d1117">2</text>
      <text x={501} y={193} fontSize={13} fontWeight={700} fill={text}>Trapeze bar</text>
      <text x={479} y={216} fontSize={12} fontWeight={700} fill={text}>{memberText}</text>
      <rect x={479} y={224} width={142} height={22} rx={11} fill={status} />
      <text x={550} y={239} textAnchor="middle" fontSize={12} fontWeight={700} fill="#ffffff">S = {formatNumber(sAvail, 2)} in³</text>
      <line x1={px + strap + 12} y1={cy} x2={466} y2={cy} stroke={dash} strokeWidth={1.5} />
      <circle cx={px + strap + 12} cy={cy} r={3} fill={dash} />
      <rect x={466} y={cy - 40} width={170} height={80} rx={10} fill="#0d1117" stroke={dash} strokeWidth={1.5} data-testid="trap-callout-3" />
      <circle cx={484} cy={cy - 22} r={10} fill="#f3793d" />
      <text x={484} y={cy - 17} textAnchor="middle" fontSize={13} fontWeight={700} fill="#0d1117">3</text>
      <text x={501} y={cy - 17} fontSize={12} fontWeight={700} fill={text}>Supported pipe</text>
      <text x={479} y={cy + 6} fontSize={13} fontWeight={700} fill={text}>{pipeText}</text>
      <text x={479} y={cy + 28} fontSize={12} fill={muted}>water-filled</text>
      <rect x={70} y={498} width={500} height={42} rx={10} fill="#0d1117" stroke={status} strokeWidth={3} />
      <circle cx={94} cy={519} r={10} fill="#f3793d" />
      <text x={94} y={524} textAnchor="middle" fontSize={13} fontWeight={700} fill="#0d1117">4</text>
      <text x={116} y={525} fontSize={15} fontWeight={700} fill={text} data-testid="trap-diagram-sreq">
        Req&apos;d S = {valid ? formatNumber(sReq, useTable ? 2 : 3) : '—'} in³{valid ? (ok ? '  ✓' : '  ✗') : ''}
      </text>
    </svg>
  );
}
