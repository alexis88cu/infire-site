'use client';

import { useMemo, useState } from 'react';
import ToolChrome, { Field } from './ToolChrome';
import { formatNumber, parseMeasure, toInches, LENGTH_UNITS, type LengthUnit } from '@/lib/tools/format';
import {
  FIELD_LABELS, TANK_SHAPES, resolveFillInches, tankCubicInches, tankError, verticalSpan, volumesFromCubicInches,
  type TankDims, type TankShape,
} from '@/lib/tools/tank';
import TankDiagram from './TankDiagram';

const UNITS = [...LENGTH_UNITS, '%'] as const;

export default function TankTool() {
  const [shape, setShape] = useState<TankShape>('cyl_h');
  const [values, setValues] = useState<Record<string, string>>({ l: '96', dia: '48', h: '48', w: '60', a: '96', f: '12' });
  const [units, setUnits] = useState<Record<string, LengthUnit | '%'>>({ l: 'in', dia: 'in', h: 'in', w: 'in', a: 'in', f: 'in' });

  const spec = TANK_SHAPES.find(item => item.id === shape)!;
  const fillRatio = useMemo(() => {
    if (!values.f.trim()) return null;
    const fillRaw = parseMeasure(values.f);
    if (fillRaw == null) return null;
    const dims: TankDims = {};
    for (const key of spec.fields) {
      const parsed = parseMeasure(values[key] || '');
      const unit = units[key];
      if (parsed == null || parsed <= 0 || unit === '%') return null;
      dims[key] = toInches(parsed, unit);
    }
    const span = verticalSpan(shape, dims);
    const inches = resolveFillInches(fillRaw, units.f, span);
    if (span <= 0 || inches == null) return null;
    return Math.max(0, Math.min(1, inches / span));
  }, [shape, spec.fields, units, values]);
  const result = useMemo(() => {
    const dims: TankDims = {};
    for (const key of spec.fields) {
      const parsed = parseMeasure(values[key] || '');
      if (parsed == null) return { error: `Enter ${FIELD_LABELS[key].toLowerCase()}.` };
      dims[key] = units[key] === '%' ? parsed : parsed * (units[key] === 'in' ? 1 : units[key] === 'ft' ? 12 : units[key] === 'yd' ? 36 : units[key] === 'mm' ? 1 / 25.4 : units[key] === 'cm' ? 1 / 2.54 : 1000 / 25.4);
    }
    const span = verticalSpan(shape, dims);
    const fillRaw = parseMeasure(values.f || '');
    dims.f = resolveFillInches(values.f.trim() ? fillRaw : null, units.f, span);
    if (values.f.trim() && fillRaw == null) return { error: 'Filled depth needs a number, a fraction, or a percent.' };
    const error = tankError(shape, dims);
    if (error) return { error };
    const cube = tankCubicInches(shape, dims);
    return {
      total: volumesFromCubicInches(cube.total),
      fill: cube.fill == null ? null : volumesFromCubicInches(cube.fill),
      span,
    };
  }, [shape, spec.fields, units, values]);

  function setValue(key: string, value: string) {
    setValues(prev => ({ ...prev, [key]: value }));
  }

  const rows = result && 'total' in result ? [
    ['U.S. gallons', result.total.gallons, result.fill?.gallons],
    ['U.S. quarts', result.total.quarts, result.fill?.quarts],
    ['Imperial gallons', result.total.imperialGallons, result.fill?.imperialGallons],
    ['Litres', result.total.liters, result.fill?.liters],
    ['Cubic metres', result.total.cubicMeters, result.fill?.cubicMeters],
    ['Cubic feet', result.total.cubicFeet, result.fill?.cubicFeet],
  ] as const : [];

  return (
    <ToolChrome
      path="/tools/tank-volume"
      kicker="Geometry"
      title="Tank Volume"
      lede="Inside volume for ten tank shapes. Enter inside dimensions as decimals or fractions such as 3 1/2. Filled depth is measured up from the bottom. Leave it blank to see total capacity only."
      citation="Pure geometry from the inside dimensions. No code table is used. Treat the fill as an estimate for an exact geometric shape."
    >
      <div className="tank-layout">
      <div className="tank-form">
      <div className="tool-grid">
        <Field label="Tank shape">
          <select className="tool-select" value={shape} onChange={event => setShape(event.target.value as TankShape)}>
            {TANK_SHAPES.map(item => <option key={item.id} value={item.id}>{item.label}</option>)}
          </select>
        </Field>
        {spec.fields.map(key => (
          <Field key={key} label={FIELD_LABELS[key]}>
            <span style={{ display: 'grid', gridTemplateColumns: '1fr 88px', gap: '0.4rem' }}>
              <input className="tool-input" inputMode="decimal" value={values[key]} aria-label={FIELD_LABELS[key]} onChange={event => setValue(key, event.target.value)} />
              <select className="tool-select" aria-label={`${FIELD_LABELS[key]} unit`} value={units[key]} onChange={event => setUnits(prev => ({ ...prev, [key]: event.target.value as LengthUnit }))}>
                {LENGTH_UNITS.map(unit => <option key={unit} value={unit}>{unit}</option>)}
              </select>
            </span>
          </Field>
        ))}
        <Field label="Fill depth (f)">
          <span style={{ display: 'grid', gridTemplateColumns: '1fr 88px', gap: '0.4rem' }}>
            <input className="tool-input" inputMode="decimal" value={values.f} aria-label="Fill depth (f)" onChange={event => setValue('f', event.target.value)} />
            <select className="tool-select" aria-label="Fill depth unit" value={units.f} onChange={event => setUnits(prev => ({ ...prev, f: event.target.value as LengthUnit | '%' }))}>
              {UNITS.map(unit => <option key={unit} value={unit}>{unit}</option>)}
            </select>
          </span>
        </Field>
      </div>
      </div>
      <figure className="tool-card tank-figure">
        <TankDiagram shape={shape} fill={fillRatio} />
      </figure>
      </div>
      <div style={{ marginTop: '1rem' }}>
        {'error' in result ? <p className="tool-error" role="alert">{result.error}</p> : (
          <div className="tool-card" data-testid="tank-result">
            {'fill' in result && result.fill ? (
              <p style={{ margin: '0.4rem 0 0.7rem' }} data-testid="tank-percent">
                About <strong>{formatNumber(result.total.gallons ? (result.fill.gallons / result.total.gallons) * 100 : 0, 1)}%</strong> full
              </p>
            ) : null}
            <div className="table-scroll">
              <table className="tool-table">
                <thead><tr><th>Unit</th><th>Total capacity</th><th>Filled volume</th></tr></thead>
                <tbody>
                  {rows.map(([label, total, fill]) => (
                    <tr key={label}>
                      <td>{label}</td>
                      <td data-testid={label === 'U.S. gallons' ? 'tank-total-gal' : undefined}>{formatNumber(total, label === 'Cubic feet' || label === 'Cubic metres' ? 4 : 2)}</td>
                      <td>{fill == null ? '—' : formatNumber(fill, label === 'Cubic feet' || label === 'Cubic metres' ? 4 : 2)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </ToolChrome>
  );
}

