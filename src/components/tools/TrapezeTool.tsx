'use client';

import { useMemo, useState } from 'react';
import ToolChrome, { Field } from './ToolChrome';
import { TRAPEZE_CITATION } from '@/lib/tools/citations';
import { TRAPEZE_PIPE_SIZES, type TrapezeSchedule } from '@/lib/tools/data/trapeze-tables';
import { sizeByNominal } from '@/lib/tools/data/pipe-dimensions';
import { formatNumber, parseMeasure } from '@/lib/tools/format';
import { waterFilledSteelWeight } from '@/lib/tools/pipe';
import { customTrapeze, lookupTrapeze, recommendMembers } from '@/lib/tools/trapeze';

const NOMINALS: { size: number; nominal: string; label: string }[] = [
  { size: 1, nominal: '1', label: '1' },
  { size: 1.25, nominal: '1-1/4', label: '1¼' },
  { size: 1.5, nominal: '1-1/2', label: '1½' },
  { size: 2, nominal: '2', label: '2' },
  { size: 2.5, nominal: '2-1/2', label: '2½' },
  { size: 3, nominal: '3', label: '3' },
  { size: 3.5, nominal: '3-1/2', label: '3½' },
  { size: 4, nominal: '4', label: '4' },
  { size: 5, nominal: '5', label: '5' },
  { size: 6, nominal: '6', label: '6' },
];

export default function TrapezeTool() {
  const [mode, setMode] = useState<'table' | 'custom'>('table');
  const [schedule, setSchedule] = useState<TrapezeSchedule>('sch40');
  const [span, setSpan] = useState('5');
  const [pipe, setPipe] = useState('2');
  const [weight, setWeight] = useState('2.05');
  const [length, setLength] = useState('15');
  const [customSpan, setCustomSpan] = useState('6');
  const [fromSupport, setFromSupport] = useState('3');
  const [weightSchedule, setWeightSchedule] = useState<'sch10' | 'sch40'>('sch40');
  const [weightSize, setWeightSize] = useState('1');

  const table = useMemo(() => lookupTrapeze(schedule, parseMeasure(span) ?? NaN, parseMeasure(pipe) ?? NaN), [pipe, schedule, span]);
  const custom = useMemo(() => customTrapeze({
    weightPerFt: parseMeasure(weight) ?? NaN,
    pipeLengthFt: parseMeasure(length) ?? NaN,
    spanFt: parseMeasure(customSpan) ?? NaN,
    fromSupportFt: parseMeasure(fromSupport) ?? NaN,
  }), [customSpan, fromSupport, length, weight]);

  function fillWeight(nextSchedule: 'sch10' | 'sch40', nominal: string) {
    setWeightSchedule(nextSchedule);
    setWeightSize(nominal);
    const size = sizeByNominal(nextSchedule === 'sch10' ? 'steel-10' : 'steel-40', nominal);
    if (size) setWeight(formatNumber(waterFilledSteelWeight(size), 2));
  }

  return (
    <ToolChrome
      path="/tools/trapeze-calculation"
      kicker="NFPA 13"
      title="Trapeze Calculation"
      lede="Two checks. The table lookup uses Table 17.3.1(a) and rounds the span and pipe size up — interpolation is not allowed. The custom check uses a 15,000 psi bending stress and a point load of water-filled pipe plus 250 lb. A centered load is the usual case."
      citation={TRAPEZE_CITATION}
    >
      <div className="tool-actions" style={{ marginTop: 0 }}>
        <button type="button" className={mode === 'table' ? 'tool-btn' : 'tool-btn-ghost'} onClick={() => setMode('table')}>Table 17.3.1(a)</button>
        <button type="button" className={mode === 'custom' ? 'tool-btn' : 'tool-btn-ghost'} onClick={() => setMode('custom')}>Custom span and load</button>
      </div>
      <div className="trap-layout">
        <figure className="tool-card trap-schematic">
          <TrapezeDiagram
            spanFt={mode === 'table' ? (parseMeasure(span) ?? 0) : (parseMeasure(customSpan) ?? 0)}
            loadFt={mode === 'table' ? ((parseMeasure(span) ?? 0) / 2) : (parseMeasure(fromSupport) ?? 0)}
            member={mode === 'table'
              ? ('error' in table ? 'Check span and pipe' : (recommendMembers(table.required).pipes[0]?.label ?? recommendMembers(table.required).angle?.label ?? 'No listed member'))
              : ('error' in custom ? 'Check span and load' : (custom.members.pipes[0]?.label ?? custom.members.angle?.label ?? 'No listed member'))}
            pipeLabel={mode === 'table' ? `${pipe || '—'} in ${schedule === 'sch10' ? 'Sch 10' : 'Sch 40'}` : `${NOMINALS.find(item => item.nominal === weightSize)?.label ?? weightSize} in`}
            loadText={mode === 'custom' && !('error' in custom) ? `${formatNumber(custom.loadLb, 2)} lb point load` : tableLoadText(schedule, pipe)}
            adequate={mode === 'table'
              ? (!('error' in table) && !recommendMembers(table.required).none)
              : (!('error' in custom) && !custom.members.none)}
          />
        </figure>
        <div>
      {mode === 'table' ? (
        <>
          <div className="tool-grid">
            <Field label="Pipe schedule">
              <select className="tool-select" value={schedule} onChange={event => setSchedule(event.target.value as TrapezeSchedule)}>
                <option value="sch10">Schedule 10</option>
                <option value="sch40">Schedule 40</option>
              </select>
            </Field>
            <Field label="Pipe size (in)">
              <input className="tool-input" inputMode="decimal" value={pipe} onChange={event => setPipe(event.target.value)} />
            </Field>
            <Field label="Trapeze span (ft)">
              <input className="tool-input" inputMode="decimal" value={span} onChange={event => setSpan(event.target.value)} />
            </Field>
          </div>
          {'error' in table ? <p className="tool-error" style={{ marginTop: '1rem' }}>{table.error}</p> : (
            <div className="tool-card" style={{ marginTop: '1rem' }} data-testid="trapeze-table">
              <p>{table.rounded ? `Rounded up to a ${table.spanFt} ft span and ${table.pipeSize} in pipe. Do not interpolate.` : `Listed value for a ${table.spanFt} ft span and ${table.pipeSize} in pipe.`}</p>
              <p className="tool-stat">Required section modulus {formatNumber(table.required, 2)} in³</p>
              <Members required={table.required} />
            </div>
          )}
        </>
      ) : (
        <>
          <div className="tool-grid" style={{ marginTop: '1rem' }}>
            <Field label="Water-filled weight (lb/ft)">
              <input className="tool-input" inputMode="decimal" value={weight} onChange={event => setWeight(event.target.value)} />
            </Field>
            <Field label="Pipe carried by the trapeze (ft)">
              <input className="tool-input" inputMode="decimal" value={length} onChange={event => setLength(event.target.value)} />
            </Field>
            <Field label="Span between supports (ft)">
              <input className="tool-input" inputMode="decimal" value={customSpan} onChange={event => setCustomSpan(event.target.value)} />
            </Field>
            <Field label="Load distance from one support (ft)">
              <input className="tool-input" inputMode="decimal" value={fromSupport} onChange={event => setFromSupport(event.target.value)} />
            </Field>
            <Field label="Fill weight from steel pipe">
              <select className="tool-select" value={weightSchedule} onChange={event => fillWeight(event.target.value as 'sch10' | 'sch40', weightSize)}>
                <option value="sch10">Schedule 10</option>
                <option value="sch40">Schedule 40</option>
              </select>
            </Field>
            <Field label="Nominal size for that weight">
              <select className="tool-select" value={weightSize} onChange={event => fillWeight(weightSchedule, event.target.value)}>
                {NOMINALS.map(item => <option key={item.nominal} value={item.nominal}>{item.label} in</option>)}
              </select>
            </Field>
          </div>
          <div className="tool-card" style={{ marginTop: '1rem' }}>
            {'error' in custom ? <p className="tool-error">{custom.error}</p> : (
              <>
                <p>Point load {formatNumber(custom.loadLb, 2)} lb, including the 250 lb allowance.</p>
                <p className="tool-stat" data-testid="trapeze-sreq">Required section modulus {formatNumber(custom.required, 3)} in³</p>
                <Members required={custom.required} />
              </>
            )}
          </div>
        </>
      )}
        </div>
      </div>
      <p className="tool-note" style={{ marginTop: '1rem' }}>
        This checks bending only. It does not check deflection, the ceiling attachment, seismic bracing, or lateral load. The trapeze member’s available section modulus has to be at least the required value. Another shape is acceptable when its section modulus is at least that large. Set a steel angle with the long leg vertical, and keep the member from slipping. Listed pipe sizes are {TRAPEZE_PIPE_SIZES.join(', ')} inches. The filled-in weight is nominal steel plus water at 8.34 lb/gal — override it when the pipe differs.
      </p>
    </ToolChrome>
  );
}

function Members({ required }: { required: number }) {
  const members = recommendMembers(required);
  return (
    <div style={{ marginTop: '0.55rem' }}>
      {members.pipes.map(item => (
        <p key={item.label}>{item.label} provides {formatNumber(item.modulus, 2)} in³. Required section modulus is {formatNumber((required / item.modulus) * 100, 0)}% of this member's available capacity.</p>
      ))}
      {members.angle ? <p>{members.angle.label} provides {formatNumber(members.angle.modulus, 2)} in³. Install the longer leg vertical.</p> : null}
      {members.none ? <p>No listed pipe or angle in Table 17.3.1(c) is large enough. Another shape is acceptable if its section modulus is at least {formatNumber(required, 3)} in³.</p> : null}
    </div>
  );
}

function TrapezeDiagram({
  spanFt, loadFt, member, pipeLabel, loadText, adequate,
}: {
  spanFt: number;
  loadFt: number;
  member: string;
  pipeLabel: string;
  loadText: string;
  adequate: boolean;
}) {
  const spanOk = Number.isFinite(spanFt) && spanFt > 0;
  const ratio = spanOk ? Math.min(0.92, Math.max(0.08, loadFt / spanFt)) : 0.5;
  const x1 = 90;
  const x2 = 310;
  const xLoad = x1 + (x2 - x1) * ratio;
  const beamY = 168;
  const color = adequate ? '#3fb950' : '#f08080';
  const spanText = spanOk ? `${formatNumber(spanFt, 2)} ft` : '— ft';
  const locText = spanOk && Number.isFinite(loadFt) ? `${formatNumber(loadFt, 2)} ft` : '— ft';
  return (
    <svg viewBox="0 0 680 470" role="img" aria-label="Trapeze hanger side elevation" data-testid="trapeze-diagram" style={{ width: '100%', height: 'auto', display: 'block' }}>
      <line x1={x1} y1="46" x2={x2} y2="46" stroke="#93a0b0" strokeWidth="1.3" markerStart="url(#trap-arrow)" markerEnd="url(#trap-arrow)" />
      <line x1={x1} y1="46" x2={x1} y2={beamY} stroke="#93a0b0" strokeWidth="1" />
      <line x1={x2} y1="46" x2={x2} y2={beamY} stroke="#93a0b0" strokeWidth="1" />
      <text x={(x1 + x2) / 2} y="34" textAnchor="middle" fill="#e7eef6" fontSize="15" fontWeight="700">Span {spanText}</text>
      <line x1={x1} y1="78" x2={xLoad} y2="78" stroke="#93a0b0" strokeWidth="1.3" markerStart="url(#trap-arrow)" markerEnd="url(#trap-arrow)" />
      <line x1={xLoad} y1="78" x2={xLoad} y2={beamY - 18} stroke="#93a0b0" strokeWidth="1" />
      <text x={(x1 + xLoad) / 2} y="70" textAnchor="middle" fill="#e7eef6" fontSize="14" fontWeight="700">Location {locText}</text>
      <path d={`M ${x1 - 18} ${beamY + 36} L ${x1} ${beamY} L ${x1 + 18} ${beamY + 36} Z`} fill="#24303c" stroke="#d5dde6" strokeWidth="1.6" />
      <path d={`M ${x2 - 18} ${beamY + 36} L ${x2} ${beamY} L ${x2 + 18} ${beamY + 36} Z`} fill="#24303c" stroke="#d5dde6" strokeWidth="1.6" />
      <rect x={x1 - 28} y={beamY - 12} width={x2 - x1 + 56} height="14" rx="2" fill="#2c3644" stroke={color} strokeWidth="2.2" />
      <path d={`M ${xLoad} ${beamY - 34} L ${xLoad - 10} ${beamY - 16} L ${xLoad + 10} ${beamY - 16} Z`} fill={ORANGE} />
      <line x1={xLoad} y1={beamY + 2} x2={xLoad} y2="286" stroke="#d5dde6" strokeWidth="2.2" />
      <path d={`M ${xLoad - 7} 286 L ${xLoad - 7} 304 Q ${xLoad - 26} 330 ${xLoad} 338 Q ${xLoad + 26} 330 ${xLoad + 7} 304 L ${xLoad + 7} 286`} fill="none" stroke="#d5dde6" strokeWidth="1.8" />
      <circle cx={xLoad} cy="326" r="18" fill="#1a6cb5" fillOpacity="0.85" stroke="#d5dde6" strokeWidth="5" />
      <text x="400" y="138" fill={color} fontSize="15" fontWeight="700">Trapeze Material</text>
      <text x="400" y="158" fill="#e7eef6" fontSize="14">{member}</text>
      <text x="400" y="178" fill={color} fontSize="14">{adequate ? 'Section modulus adequate' : 'Section modulus inadequate'}</text>
      <path d={`M 392 156 L ${Math.min(x2 + 6, 380)} ${beamY - 5}`} fill="none" stroke={color} strokeWidth="1.4" />
      <text x="400" y="292" fill="#e7eef6" fontSize="15" fontWeight="700">Pipe to be Supported</text>
      <text x="400" y="312" fill="#f3793d" fontSize="14">{pipeLabel}</text>
      <text x="400" y="332" fill="#9bd4ff" fontSize="14">{loadText}</text>
      <path d={`M 392 310 L ${xLoad + 24} 322`} fill="none" stroke="#9bd4ff" strokeWidth="1.4" />
      <defs>
        <marker id="trap-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
          <path d="M0.5 1 L9 5 L0.5 9 Z" fill="#93a0b0" />
        </marker>
      </defs>
    </svg>
  );
}

const ORANGE = '#f3793d';

function tableLoadText(schedule: TrapezeSchedule, pipe: string): string {
  const size = parseMeasure(pipe);
  const nominal = NOMINALS.find(item => size != null && Math.abs(item.size - size) < 0.01)?.nominal;
  const dims = nominal ? sizeByNominal(schedule === 'sch10' ? 'steel-10' : 'steel-40', nominal) : undefined;
  if (!dims) return '15 ft pipe + 250 lb';
  return `${formatNumber(waterFilledSteelWeight(dims) * 15 + 250, 0)} lb water-filled`;
}
