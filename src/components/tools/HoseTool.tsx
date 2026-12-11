'use client';

import { useMemo, useState } from 'react';
import ToolChrome, { Field } from './ToolChrome';
import { FLOW_CITATION } from '@/lib/tools/citations';
import { HOSE_RATINGS, HOSE_TYPES, type HoseType } from '@/lib/tools/data/hose-chart';
import { formatNumber } from '@/lib/tools/format';
import { hoseFlow, hoseTotals, presetFor, type HoseReading } from '@/lib/tools/hose';

const COLORS: Record<string, string> = { '1': '#f3793d', '1.125': '#60a5fa', '1.75': '#3fb950', '2': '#d2a8ff' };

function emptyRows(): HoseReading[] {
  return Array.from({ length: 6 }, () => ({ type: 'none' as const, psi: 0 }));
}

export default function HoseTool() {
  const [rows, setRows] = useState<HoseReading[]>(emptyRows);
  const [rating, setRating] = useState(500);
  const [preset, setPreset] = useState<'manual' | '75' | '100' | '125' | '150'>('manual');

  const totals = useMemo(() => hoseTotals(rows, rating), [rating, rows]);

  function applyPreset(next: typeof preset, nextRating = rating) {
    setPreset(next);
    if (next === 'manual') return;
    const filled = presetFor(nextRating, Number(next) as 75 | 100 | 125 | 150);
    const fresh = emptyRows();
    if (!filled) {
      setRows(fresh);
      return;
    }
    filled.forEach((item, index) => {
      if (index < fresh.length) fresh[index] = { type: item.type, psi: item.psi };
    });
    setRows(fresh);
  }

  return (
    <ToolChrome
      path="/tools/hose-monster"
      kicker="Flow test"
      title="Pitotless Nozzle Flow"
      lede="Look up flow from a pitot pressure on a common pitotless nozzle, with a diffuser or as an open stream. Whole-psi chart values are used. A pressure with no published value is flagged on that row instead of being treated as zero in silence."
      citation={`${FLOW_CITATION} The nozzle table itself is a device chart, not an NFPA table. The general outlet equation is Q = 29.84 · c · d² · √p.`}
    >
      <div className="tool-grid">
        <Field label="Pump rating (gpm)">
          <select className="tool-select" value={rating} onChange={event => {
            const next = Number(event.target.value);
            setRating(next);
            if (preset !== 'manual') applyPreset(preset, next);
          }}>
            {HOSE_RATINGS.map(value => <option key={value} value={value}>{value.toLocaleString('en-US')}</option>)}
          </select>
        </Field>
        <Field label="Percent preset">
          <select className="tool-select" value={preset} onChange={event => applyPreset(event.target.value as typeof preset)}>
            <option value="manual">Manual</option>
            <option value="75">75%</option>
            <option value="100">100%</option>
            <option value="125">125%</option>
            <option value="150">150%</option>
          </select>
        </Field>
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.55rem', marginTop: '0.9rem' }}>
        {rows.map((row, index) => {
          const flow = hoseFlow(row.type, row.psi);
          const meta = HOSE_TYPES.find(item => item.id === row.type);
          const color = meta ? COLORS[meta.size] : '#8a94a6';
          return (
            <div key={index} className="tool-card" style={{ borderColor: color, background: meta?.open ? 'rgba(255,255,255,0.02)' : 'rgba(255,255,255,0.05)' }}>
              <div className="tool-grid">
                <Field label={`Outlet ${index + 1}`}>
                  <select className="tool-select" value={row.type} onChange={event => setRows(prev => prev.map((item, itemIndex) => itemIndex === index ? { ...item, type: event.target.value as HoseType | 'none' } : item))}>
                    <option value="none">None</option>
                    {HOSE_TYPES.map(item => <option key={item.id} value={item.id}>{item.label}</option>)}
                  </select>
                </Field>
                <Field label="Pitot (psi)">
                  <input className="tool-input" inputMode="numeric" value={String(row.psi)} onChange={event => {
                    const psi = Math.max(0, Math.min(90, Math.round(Number(event.target.value) || 0)));
                    setRows(prev => prev.map((item, itemIndex) => itemIndex === index ? { ...item, psi } : item));
                    setPreset('manual');
                  }} />
                </Field>
              </div>
              <p style={{ marginTop: '0.45rem', fontWeight: 700 }} className={flow.noData ? 'tool-bad' : undefined}>
                {flow.empty ? '—' : flow.noData ? 'No chart data at this pressure' : `${formatNumber(flow.gpm, 0)} gpm`}
              </p>
            </div>
          );
        })}
      </div>
      <div className="tool-actions">
        <button type="button" className="tool-btn-ghost" onClick={() => { setRows(emptyRows()); setPreset('manual'); }}>Reset</button>
      </div>
      <div className="tool-card" style={{ marginTop: '0.4rem' }} data-testid="hose-total">
        {totals.blocked ? <p className="tool-error">One or more outlets have no chart data, so the total is not shown.</p> : (
          <>
            <div className="tool-unit">Total flow</div>
            <p className="tool-stat">{formatNumber(totals.total, 0)} gpm</p>
            <p style={{ color: '#adb5bd' }}>{totals.percent}% of the {rating.toLocaleString('en-US')} gpm rating</p>
          </>
        )}
      </div>
      <p className="tool-note" style={{ marginTop: '1rem' }}>
        Presets fill reasonable diffuser readings for a rating. Ratings without a published preset, including 25, 50, and 200 gpm, stay on manual entry. Compare the total with the pump rating you intend to witness, and confirm the test points required by the adopted pump standard.
      </p>
    </ToolChrome>
  );
}
