'use client';

import { useMemo, useState } from 'react';
import ToolChrome, { Field } from './ToolChrome';
import { PIPE_CITATION } from '@/lib/tools/citations';
import { PIPE_MATERIALS } from '@/lib/tools/data/pipe-dimensions';
import { formatNumber, parseMeasure } from '@/lib/tools/format';
import { segmentVolume, sumSegments, type PipeSegmentResult } from '@/lib/tools/pipe';

type Row = {
  key: number;
  materialId: string;
  nominal: string;
  length: string;
  unit: 'ft' | 'm';
  quantity: string;
  customId: string;
};

let nextKey = 2;

function blankRow(key: number): Row {
  return { key, materialId: 'steel-40', nominal: '2', length: '100', unit: 'ft', quantity: '1', customId: '' };
}

export default function PipeTool() {
  const [rows, setRows] = useState<Row[]>([blankRow(1)]);
  const [copied, setCopied] = useState(false);

  const computed = useMemo(() => {
    const results: (PipeSegmentResult | { error: string })[] = rows.map(row => segmentVolume({
      materialId: row.materialId,
      nominal: row.nominal,
      length: parseMeasure(row.length) ?? NaN,
      unit: row.unit,
      quantity: parseMeasure(row.quantity) ?? NaN,
      customId: row.materialId === 'custom' ? parseMeasure(row.customId) ?? undefined : undefined,
    }));
    const good = results.filter((item): item is PipeSegmentResult => !('error' in item));
    return { results, total: sumSegments(good), complete: good.length === results.length && results.length > 0 };
  }, [rows]);

  function update(key: number, patch: Partial<Row>) {
    setRows(prev => prev.map(row => row.key === key ? { ...row, ...patch } : row));
  }

  async function copy() {
    const text = `System total ${formatNumber(computed.total.gallons, 2)} gal`;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }

  return (
    <ToolChrome
      path="/tools/pipe-volume"
      kicker="Piping"
      title="Pipe Volume"
      lede="Water volume from the actual inside diameter, not the nominal size. Add each run, including a quantity when the same piece repeats. Gallons are rounded to two decimals per run, and the total is the sum of those rounded runs."
      citation={PIPE_CITATION}
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
        {rows.map(row => {
          const material = PIPE_MATERIALS.find(item => item.id === row.materialId)!;
          const outcome = computed.results[rows.indexOf(row)];
          return (
            <div key={row.key} className="tool-card">
              <div className="seg-row">
                <Field label="Material">
                  <select className="tool-select seg-wide" value={row.materialId} onChange={event => {
                    const next = PIPE_MATERIALS.find(item => item.id === event.target.value)!;
                    update(row.key, { materialId: next.id, nominal: next.sizes[0]?.nominal || '' });
                  }}>
                    {PIPE_MATERIALS.map(item => <option key={item.id} value={item.id}>{item.label}</option>)}
                  </select>
                </Field>
                {material.id === 'custom' ? (
                  <Field label="Inside diameter (in)">
                    <input className="tool-input" inputMode="decimal" value={row.customId} onChange={event => update(row.key, { customId: event.target.value })} />
                  </Field>
                ) : (
                  <Field label="Nominal size">
                    <select className="tool-select" value={row.nominal} onChange={event => update(row.key, { nominal: event.target.value })}>
                      {material.sizes.map(size => <option key={size.nominal} value={size.nominal}>{size.nominal} in</option>)}
                    </select>
                  </Field>
                )}
                <Field label="Length">
                  <input className="tool-input" inputMode="decimal" value={row.length} onChange={event => update(row.key, { length: event.target.value })} />
                </Field>
                <Field label="Unit">
                  <select className="tool-select" value={row.unit} onChange={event => update(row.key, { unit: event.target.value as 'ft' | 'm' })}>
                    <option value="ft">ft</option>
                    <option value="m">m</option>
                  </select>
                </Field>
                <Field label="Quantity">
                  <input className="tool-input" inputMode="decimal" value={row.quantity} onChange={event => update(row.key, { quantity: event.target.value })} />
                </Field>
                <button type="button" className="tool-btn-ghost" disabled={rows.length === 1} onClick={() => setRows(prev => prev.filter(item => item.key !== row.key))}>Remove</button>
              </div>
              {'error' in outcome ? <p className="tool-error" style={{ marginTop: '0.6rem' }}>{outcome.error}</p> : (
                <p style={{ marginTop: '0.65rem', color: '#adb5bd' }}>
                  ID {formatNumber(outcome.idInches, 3)} in · {formatNumber(outcome.galPerFt, 4)} gal/ft · <strong style={{ color: '#fff' }}>{formatNumber(outcome.gallons, 2)} gal</strong>
                  {outcome.provisional ? ' · provisional CTS diameter' : ''}
                </p>
              )}
            </div>
          );
        })}
      </div>
      <div className="tool-actions">
        <button type="button" className="tool-btn-ghost" disabled={rows.length >= 30} onClick={() => setRows(prev => [...prev, blankRow(nextKey++)])}>Add run</button>
      </div>
      <div className="tool-card" style={{ marginTop: '1rem' }} data-testid="pipe-total">
        <div className="tool-unit">System total</div>
        <div className="tool-stat" data-testid="pipe-total-gal">{formatNumber(computed.total.gallons, 2)} gal</div>
        <p style={{ color: '#adb5bd', marginTop: '0.35rem' }}>
          {formatNumber(computed.total.liters, 2)} L · {formatNumber(computed.total.cubicFeet, 2)} ft³ · {formatNumber(computed.total.lengthFt, 1)} ft of pipe · water weight {formatNumber(computed.total.waterLb, 1)} lb
        </p>
        <button type="button" className="tool-btn" style={{ marginTop: '0.7rem' }} onClick={copy}>{copied ? 'Copied' : 'Copy result'}</button>
      </div>
      <p className="tool-note" style={{ marginTop: '1rem' }}>
        Steel diameters follow ASME B36.10M. Copper follows ASTM B88. Schedule PVC and CPVC follow ASTM D1785 / F441. CPVC CTS SDR 13.5 uses a wall of outside diameter divided by 13.5 — confirm the manufacturer’s inside diameter before a hydraulic calculation. Weight uses 8.34 lb/gal and is the water only.
      </p>
    </ToolChrome>
  );
}
