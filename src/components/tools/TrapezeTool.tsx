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
      {mode === 'table' ? (
        <>
          <div className="tool-grid" style={{ marginTop: '1rem' }}>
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
            <Beam span={parseMeasure(customSpan) ?? 0} from={parseMeasure(fromSupport) ?? 0} />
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

function Beam({ span, from }: { span: number; from: number }) {
  const x = span > 0 ? 40 + (180 * Math.min(Math.max(from, 0), span)) / span : 130;
  return (
    <svg viewBox="0 0 260 70" width="260" height="70" aria-hidden="true">
      <line x1="40" y1="28" x2="220" y2="28" stroke="#f3793d" strokeWidth="3" />
      <path d="M40 28v16M220 28v16" stroke="#8a94a6" />
      <path d={`M${x} 10v18`} stroke="#fff" />
      <text x="130" y="62" textAnchor="middle" fill="#8a94a6" fontSize="11">span a · load at b</text>
    </svg>
  );
}
