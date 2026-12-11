'use client';

import { useMemo, useState } from 'react';
import ToolChrome, { Field } from './ToolChrome';
import { AFFINITY_NOTE } from '@/lib/tools/citations';
import { affinity, feetToPsi, psiToFeet } from '@/lib/tools/affinity';
import { formatNumber, parseMeasure } from '@/lib/tools/format';

export default function AffinityTool() {
  const [n1, setN1] = useState('1770');
  const [n2, setN2] = useState('1770');
  const [q1, setQ1] = useState('1000');
  const [h1, setH1] = useState('100');
  const [bhp, setBhp] = useState('');
  const [d1, setD1] = useState('');
  const [d2, setD2] = useState('');
  const [headUnit, setHeadUnit] = useState<'psi' | 'ft'>('psi');

  const result = useMemo(() => affinity({
    n1: parseMeasure(n1) ?? NaN,
    n2: parseMeasure(n2) ?? NaN,
    q1: parseMeasure(q1) ?? NaN,
    h1: parseMeasure(h1) ?? NaN,
    bhp1: bhp.trim() ? parseMeasure(bhp) : null,
    d1: d1.trim() ? parseMeasure(d1) : null,
    d2: d2.trim() ? parseMeasure(d2) : null,
  }), [bhp, d1, d2, h1, n1, n2, q1]);

  function switchHead(next: 'psi' | 'ft') {
    if (next === headUnit) return;
    const current = parseMeasure(h1);
    if (current != null) setH1(String(Math.round((next === 'ft' ? psiToFeet(current) : feetToPsi(current)) * 10) / 10));
    setHeadUnit(next);
  }

  return (
    <ToolChrome
      path="/tools/affinity-calculator"
      kicker="Hydraulics"
      title="Affinity Calculator"
      lede="Move a measured pump point to another speed, or to another impeller diameter at the same speed. Diameter trim is only a guide for small changes. Head can be entered in psi or feet of water (2.31 ft per psi)."
      citation={AFFINITY_NOTE}
    >
      <div className="tool-grid">
        <Field label="Measured speed (rpm)"><input className="tool-input" inputMode="decimal" value={n1} onChange={event => setN1(event.target.value)} /></Field>
        <Field label="Factory or target speed (rpm)"><input className="tool-input" inputMode="decimal" value={n2} onChange={event => setN2(event.target.value)} /></Field>
        <Field label="Measured flow (gpm)"><input className="tool-input" inputMode="decimal" value={q1} onChange={event => setQ1(event.target.value)} /></Field>
        <Field label={`Measured head (${headUnit})`}>
          <input className="tool-input" inputMode="decimal" value={h1} onChange={event => setH1(event.target.value)} />
        </Field>
        <Field label="Measured power (bhp, optional)"><input className="tool-input" inputMode="decimal" value={bhp} onChange={event => setBhp(event.target.value)} /></Field>
        <Field label="Head unit">
          <select className="tool-select" value={headUnit} onChange={event => switchHead(event.target.value as 'psi' | 'ft')}>
            <option value="psi">psi</option>
            <option value="ft">ft of water</option>
          </select>
        </Field>
        <Field label="Impeller diameter now (optional)"><input className="tool-input" inputMode="decimal" value={d1} onChange={event => setD1(event.target.value)} /></Field>
        <Field label="Impeller diameter trimmed (optional)"><input className="tool-input" inputMode="decimal" value={d2} onChange={event => setD2(event.target.value)} /></Field>
      </div>
      <div className="tool-card" style={{ marginTop: '1rem' }} data-testid="affinity-result">
        {'error' in result ? <p className="tool-error">{result.error}</p> : (
          <>
            <div className="tool-unit">Adjusted to the target speed{result.diameterRatio !== 1 ? ' and diameter' : ''}</div>
            <p className="tool-stat" data-testid="affinity-q2">{formatNumber(result.q2, 1)} gpm <span className="tool-unit">{formatNumber(result.qChange, 1)}%</span></p>
            <p className="tool-stat">{formatNumber(result.h2, 1)} {headUnit} <span className="tool-unit">{formatNumber(result.hChange, 1)}%</span></p>
            {result.bhp2 != null ? <p className="tool-stat">{formatNumber(result.bhp2, 2)} bhp <span className="tool-unit">{formatNumber(result.bhpChange ?? 0, 1)}%</span></p> : null}
            <p style={{ color: '#adb5bd', marginTop: '0.45rem' }}>Speed ratio {formatNumber(result.speedRatio, 4)} · combined ratio {formatNumber(result.ratio, 4)}</p>
            {result.wideRatio ? <p className="tool-note" style={{ marginTop: '0.7rem' }}>The ratio is more than 20 percent away from 1. Affinity laws get less reliable that far from the original point.</p> : null}
          </>
        )}
      </div>
    </ToolChrome>
  );
}
