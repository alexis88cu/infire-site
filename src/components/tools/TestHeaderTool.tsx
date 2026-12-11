'use client';

import { useMemo, useState } from 'react';
import ToolChrome, { Field } from './ToolChrome';
import { TEST_HEADER_CITATION } from '@/lib/tools/citations';
import {
  FITTING_GROUPS,
  FITTING_ITEMS,
  HEADER_PIPE_SIZES,
  NOZZLE_SIZES,
  TEST_HEADER_PUMPS,
  fittingEquivalent,
  insideDiameter,
  pumpRow,
  sizeLabel,
  type FittingId,
  type PipeSchedule,
} from '@/lib/tools/data/test-header-tables';
import { formatNumber, parseMeasure } from '@/lib/tools/format';
import {
  EXAMPLE_INPUT,
  calculateTestHeader,
  emptyQuantities,
  isTestHeaderError,
  type CustomFitting,
  type PressureStatus,
  type TestHeaderResult,
} from '@/lib/tools/test-header';

type CustomDraft = { name: string; qty: string; equiv: string };

const BLANK_CUSTOM: CustomDraft[] = [
  { name: '', qty: '', equiv: '' },
  { name: '', qty: '', equiv: '' },
  { name: '', qty: '', equiv: '' },
];

const LOSS_COLORS = {
  pipe: '#f3793d',
  hose: '#6cb6ff',
  valve: '#e3c15a',
  pitot: '#c792ea',
  elevation: '#8fd6a6',
};

function qtyDraft(source: Partial<Record<FittingId, number>>): Record<FittingId, string> {
  const next = {} as Record<FittingId, string>;
  for (const item of FITTING_ITEMS) next[item.id] = String(source[item.id] ?? 0);
  return next;
}

function readNumber(raw: string): number | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  return parseMeasure(trimmed);
}

export default function TestHeaderTool() {
  const [projectName, setProjectName] = useState('');
  const [preparedBy, setPreparedBy] = useState('');
  const [projectNotes, setProjectNotes] = useState('');
  const [pumpGpm, setPumpGpm] = useState(EXAMPLE_INPUT.pumpGpm);
  const [rated, setRated] = useState(String(EXAMPLE_INPUT.ratedPressurePsi));
  const [streams, setStreams] = useState(String(EXAMPLE_INPUT.hoseStreams));
  const [hoseSize, setHoseSize] = useState(String(EXAMPLE_INPUT.hoseValveSize));
  const [nozzle, setNozzle] = useState(String(EXAMPLE_INPUT.nozzleDiameterIn));
  const [coeff, setCoeff] = useState(String(EXAMPLE_INPUT.nozzleCoefficient));
  const [pipeSize, setPipeSize] = useState(String(EXAMPLE_INPUT.pipeSizeIn));
  const [schedule, setSchedule] = useState<PipeSchedule>(EXAMPLE_INPUT.schedule);
  const [cFactor, setCFactor] = useState(String(EXAMPLE_INPUT.cFactor));
  const [qty, setQty] = useState<Record<FittingId, string>>(() => qtyDraft(EXAMPLE_INPUT.quantities));
  const [custom, setCustom] = useState<CustomDraft[]>(BLANK_CUSTOM);
  const [pipeLen, setPipeLen] = useState(String(EXAMPLE_INPUT.pipeLengthFt));
  const [hoseLen, setHoseLen] = useState(String(EXAMPLE_INPUT.hoseLengthFt));
  const [pumpElev, setPumpElev] = useState(String(EXAMPLE_INPUT.pumpElevationFt));
  const [headerElev, setHeaderElev] = useState(String(EXAMPLE_INPUT.headerElevationFt));
  const [printedOn, setPrintedOn] = useState('');
  const [busy, setBusy] = useState(false);
  const [exportError, setExportError] = useState('');

  const pump = pumpRow(pumpGpm) ?? TEST_HEADER_PUMPS[11];
  const nominal = Number(pipeSize);
  const diameter = insideDiameter(nominal, schedule);

  function applyPump(nextGpm: number) {
    const row = pumpRow(nextGpm);
    setPumpGpm(nextGpm);
    if (!row) return;
    setStreams(String(row.hoseValveCount));
    setHoseSize(String(row.hoseValveSize));
    setNozzle(String(row.defaultNozzle));
    setPipeSize(String(row.standardPipe));
  }

  function resetExample() {
    applyPump(EXAMPLE_INPUT.pumpGpm);
    setRated(String(EXAMPLE_INPUT.ratedPressurePsi));
    setCoeff(String(EXAMPLE_INPUT.nozzleCoefficient));
    setSchedule(EXAMPLE_INPUT.schedule);
    setCFactor(String(EXAMPLE_INPUT.cFactor));
    setQty(qtyDraft(EXAMPLE_INPUT.quantities));
    setCustom(BLANK_CUSTOM.map(row => ({ ...row })));
    setPipeLen(String(EXAMPLE_INPUT.pipeLengthFt));
    setHoseLen(String(EXAMPLE_INPUT.hoseLengthFt));
    setPumpElev(String(EXAMPLE_INPUT.pumpElevationFt));
    setHeaderElev(String(EXAMPLE_INPUT.headerElevationFt));
    setExportError('');
  }

  function clearFittings() {
    setQty(qtyDraft(emptyQuantities()));
    setCustom(BLANK_CUSTOM.map(row => ({ ...row })));
  }

  const solved = useMemo(() => {
    const pipeLengthFt = readNumber(pipeLen);
    const hoseLengthFt = readNumber(hoseLen);
    const pumpElevationFt = readNumber(pumpElev);
    const headerElevationFt = readNumber(headerElev);
    const nozzleCoefficient = readNumber(coeff);
    const cValue = readNumber(cFactor);
    const hoseStreams = readNumber(streams);
    const ratedTrimmed = rated.trim();
    const ratedPressurePsi = ratedTrimmed ? readNumber(ratedTrimmed) : null;
    if (pipeLengthFt == null) return { error: 'Enter the test header pipe length in feet.' };
    if (hoseLengthFt == null) return { error: 'Enter the hose length in feet.' };
    if (pumpElevationFt == null || headerElevationFt == null) return { error: 'Enter the pump elevation and the test header elevation.' };
    if (nozzleCoefficient == null) return { error: 'Enter the nozzle coefficient.' };
    if (cValue == null) return { error: 'Enter the Hazen–Williams C-factor.' };
    if (hoseStreams == null) return { error: 'Enter the number of hose streams.' };
    if (ratedTrimmed && ratedPressurePsi == null) return { error: 'Rated pressure must be blank or a number. It does not change the required discharge pressure.' };

    const quantities: Partial<Record<FittingId, number>> = {};
    for (const item of FITTING_ITEMS) {
      const raw = qty[item.id]?.trim() ?? '';
      if (!raw) {
        quantities[item.id] = 0;
        continue;
      }
      const value = parseMeasure(raw);
      if (value == null) return { error: `Quantity for ${item.label} must be a number.` };
      quantities[item.id] = value;
    }

    const customRows: CustomFitting[] = [];
    for (let index = 0; index < custom.length; index += 1) {
      const row = custom[index];
      const qtyRaw = row.qty.trim();
      const equivRaw = row.equiv.trim();
      const qtyValue = qtyRaw ? parseMeasure(qtyRaw) : 0;
      const equivValue = equivRaw ? parseMeasure(equivRaw) : 0;
      if (qtyValue == null) return { error: `Quantity for custom fitting ${index + 1} must be a number.` };
      if (equivValue == null) return { error: `Equivalent length for custom fitting ${index + 1} must be a number.` };
      if (qtyValue > 0 && !equivRaw) return { error: `Enter an equivalent length for custom fitting ${index + 1}.` };
      customRows.push({ name: row.name, qty: qtyValue, equivFt: equivValue });
    }

    return calculateTestHeader({
      pumpGpm,
      ratedPressurePsi,
      nozzleCoefficient,
      nozzleDiameterIn: Number(nozzle),
      pipeSizeIn: nominal,
      schedule,
      cFactor: cValue,
      quantities,
      custom: customRows,
      pipeLengthFt,
      hoseLengthFt,
      hoseStreams,
      hoseValveSize: Number(hoseSize),
      pumpElevationFt,
      headerElevationFt,
    });
  }, [cFactor, coeff, custom, headerElev, hoseLen, hoseSize, nominal, nozzle, pipeLen, pumpElev, pumpGpm, qty, rated, schedule, streams]);

  const result: TestHeaderResult | null = solved && !isTestHeaderError(solved) && !('error' in solved) ? solved : null;
  const error = solved && 'error' in solved ? solved.error : '';

  async function exportPdf() {
    if (!result) return;
    setBusy(true);
    setExportError('');
    try {
      const { downloadTestHeaderPdf } = await import('@/lib/tools/test-header-pdf');
      downloadTestHeaderPdf({
        projectName,
        preparedBy,
        notes: projectNotes,
        generatedOn: new Date().toLocaleDateString('en-US', { dateStyle: 'long' }),
        result,
      });
    } catch {
      setExportError('The PDF could not be created in this browser.');
    } finally {
      setBusy(false);
    }
  }

  function printSheet() {
    setPrintedOn(new Date().toLocaleDateString('en-US', { dateStyle: 'long' }));
    setTimeout(() => window.print(), 50);
  }

  const otherSizes = HEADER_PIPE_SIZES.filter(size => size !== pump.standardPipe && size !== pump.nextLargerPipe);

  return (
    <ToolChrome
      path="/tools/test-header-calculation"
      kicker="NFPA 20"
      title="Test Header Calculation"
      subtitle="NFPA 20 (2025) Pump Test Header Sizing & Hydraulic Calculation"
      lede="The sheet opens on the office worked example: 1,000 gpm, 6 in. Schedule 40, 200 ft of pipe, fifteen Firelock 90° elbows, and five Firelock branch tees. Pipe friction, hose friction, the hose valve, Pitot pressure, and elevation add up to the discharge pressure the pump must produce at 150% of rated flow. Rated pressure is only a comparison. It does not change that total."
      citation={TEST_HEADER_CITATION}
    >
      <div className="print-only">
        <strong>Infire Inc. — Pump test header calculation</strong>
        <div>{printedOn}</div>
        {projectName.trim() ? <div>Project: {projectName.trim()}</div> : null}
        {preparedBy.trim() ? <div>Prepared by: {preparedBy.trim()}</div> : null}
        {projectNotes.trim() ? <div>Notes / location: {projectNotes.trim()}</div> : null}
      </div>

      <div className="th-layout">
        <div id="th-inputs">
          <details className="tool-card th-details">
            <summary>Project info for the PDF</summary>
            <div className="tool-grid" style={{ marginTop: '0.75rem' }}>
              <Field label="Project name">
                <input className="tool-input" value={projectName} onChange={event => setProjectName(event.target.value)} />
              </Field>
              <Field label="Prepared by">
                <input className="tool-input" value={preparedBy} onChange={event => setPreparedBy(event.target.value)} />
              </Field>
              <Field label="Notes / location">
                <input className="tool-input" value={projectNotes} onChange={event => setProjectNotes(event.target.value)} />
              </Field>
            </div>
            <p className="tool-unit" style={{ marginTop: '0.55rem' }}>Optional. These labels print on the sheet and do not enter the math.</p>
          </details>

          <h2 className="th-h">Pump and header parameters</h2>
          <div className="tool-grid">
            <Field label="Pump size (rated flow, gpm)">
              <select className="tool-select" value={pumpGpm} onChange={event => applyPump(Number(event.target.value))}>
                {TEST_HEADER_PUMPS.map(row => (
                  <option key={row.ratingGpm} value={row.ratingGpm}>{row.ratingGpm.toLocaleString('en-US')} gpm</option>
                ))}
              </select>
            </Field>
            <Field label="Pump rated pressure (psi, optional)">
              <input className="tool-input" inputMode="decimal" value={rated} placeholder="Optional" onChange={event => setRated(event.target.value)} />
            </Field>
            <Field label="Hose streams">
              <input className="tool-input" inputMode="decimal" aria-label="Number of test hose streams" value={streams} onChange={event => setStreams(event.target.value)} />
            </Field>
            <Field label="Hose / valve size">
              <select className="tool-select" aria-label="Hose and hose valve size" value={hoseSize} onChange={event => setHoseSize(event.target.value)}>
                <option value="1.5">1½"</option>
                <option value="2.5">2½"</option>
              </select>
            </Field>
            <Field label="Nozzle size">
              <select className="tool-select" value={nozzle} onChange={event => setNozzle(event.target.value)}>
                {NOZZLE_SIZES.map(item => <option key={item.inches} value={item.inches}>{item.label}</option>)}
              </select>
            </Field>
            <Field label="Nozzle coefficient (c)">
              <input className="tool-input" inputMode="decimal" value={coeff} onChange={event => setCoeff(event.target.value)} />
            </Field>
            <Field label="Test header pipe size">
              <select className="tool-select" value={pipeSize} onChange={event => setPipeSize(event.target.value)}>
                <optgroup label="Table 4.28(a) and §4.22.3.4">
                  <option value={pump.standardPipe}>{sizeLabel(pump.standardPipe)} — standard (≤ 15 ft and ≤ 4 fittings)</option>
                  <option value={pump.nextLargerPipe}>{sizeLabel(pump.nextLargerPipe)} — next larger (&gt; 15 ft or &gt; 4 fittings)</option>
                </optgroup>
                <optgroup label="Other sizes (hydraulic check)">
                  {otherSizes.map(size => <option key={size} value={size}>{sizeLabel(size)}</option>)}
                </optgroup>
              </select>
            </Field>
            <Field label="Pipe schedule">
              <select className="tool-select" value={schedule} onChange={event => setSchedule(event.target.value as PipeSchedule)}>
                <option value="sch40">Sch 40</option>
                <option value="sch10">Sch 10</option>
              </select>
            </Field>
            <Field label="Inside diameter">
              <p className="th-id" data-testid="th-id">{diameter ? `${formatNumber(diameter.idIn, 3)} in` : '—'}</p>
              <span className="tool-unit">{diameter?.source === 'astm' ? 'ASTM steel diameter' : 'Workbook diameter'}</span>
            </Field>
            <Field label="C-factor (Hazen–Williams)">
              <input className="tool-input" inputMode="decimal" value={cFactor} onChange={event => setCFactor(event.target.value)} />
            </Field>
          </div>
          <p className="th-derived">
            Table 4.28(a) for {pump.ratingGpm.toLocaleString('en-US')} gpm: {pump.hoseValveCount} × {sizeLabel(pump.hoseValveSize)} hose valves, {sizeLabel(pump.standardPipe)} standard supply, {sizeLabel(pump.nextLargerPipe)} next larger.
            {pump.ratingGpm <= 50 ? ' No nozzle is listed for 25 and 50 gpm. 1⅛ in. is the starting size — change it to the nozzle you will pitot.' : ' Nozzle starts at 1¾ in. Change it if the test nozzle differs.'}
            {' '}Changing the pump rating reloads those starting values.
          </p>

          <div className="th-h-row">
            <h2 className="th-h">Fittings and equivalent length</h2>
            <div className="tool-actions no-print">
              <button type="button" className="tool-btn-ghost" onClick={resetExample}>Reset to Example</button>
              <button type="button" className="tool-btn-ghost" onClick={clearFittings}>Clear Fittings</button>
            </div>
          </div>
          {FITTING_GROUPS.map(group => (
            <fieldset key={group.id} className="th-group">
              <legend>{group.label}</legend>
              <div className="th-fit th-fit-head" aria-hidden="true">
                <span>Fitting</span><span>Qty</span><span>Each</span><span>Total</span>
              </div>
              {group.items.map(item => {
                const unit = fittingEquivalent(item.id, nominal);
                const count = readNumber(qty[item.id] || '0') ?? 0;
                const disabled = unit == null;
                const total = disabled ? 0 : count * unit;
                return (
                  <div className="th-fit" key={item.id}>
                    <span className="th-fit-name">{item.label}</span>
                    <input
                      className="tool-input"
                      inputMode="decimal"
                      aria-label={`${group.label} ${item.label} quantity`}
                      value={qty[item.id]}
                      disabled={disabled}
                      onChange={event => setQty(current => ({ ...current, [item.id]: event.target.value }))}
                    />
                    <span className="th-fit-num">{disabled ? 'N/A' : `${formatNumber(unit, unit % 1 === 0 ? 0 : 1)} ft`}</span>
                    <span className="th-fit-num">{disabled ? '—' : `${formatNumber(total, total % 1 === 0 ? 0 : 1)} ft`}</span>
                  </div>
                );
              })}
            </fieldset>
          ))}
          <fieldset className="th-group">
            <legend>Other / custom fittings</legend>
            <div className="th-fit th-custom th-fit-head" aria-hidden="true">
              <span>Name</span><span>Qty</span><span>Each</span><span>Total</span>
            </div>
            {custom.map((row, index) => {
              const count = readNumber(row.qty || '0') ?? 0;
              const each = readNumber(row.equiv || '0') ?? 0;
              const total = count * each;
              return (
                <div className="th-fit th-custom" key={index}>
                  <input className="tool-input" aria-label={`Custom fitting ${index + 1} name`} placeholder="Name" value={row.name} onChange={event => setCustom(rows => rows.map((item, itemIndex) => itemIndex === index ? { ...item, name: event.target.value } : item))} />
                  <input className="tool-input" inputMode="decimal" aria-label={`Custom fitting ${index + 1} quantity`} placeholder="Qty" value={row.qty} onChange={event => setCustom(rows => rows.map((item, itemIndex) => itemIndex === index ? { ...item, qty: event.target.value } : item))} />
                  <input className="tool-input" inputMode="decimal" aria-label={`Custom fitting ${index + 1} equivalent length in feet`} placeholder="ft" value={row.equiv} onChange={event => setCustom(rows => rows.map((item, itemIndex) => itemIndex === index ? { ...item, equiv: event.target.value } : item))} />
                  <span className="th-fit-num">{formatNumber(total, total % 1 === 0 ? 0 : 1)} ft</span>
                </div>
              );
            })}
          </fieldset>
          <p className="tool-unit">Elbows and tees count toward the four direction changes in §4.22.3.4(2). Valves do not. Name a custom fitting with “elbow” or “tee” if it should count. Butterfly and gate valves show N/A on 1 in. through 1½ in., where the fitting schedule has no length.</p>

          <h2 className="th-h">Pipe length, hose, and elevation</h2>
          <div className="tool-grid">
            <Field label="Pump test header pipe length (ft)">
              <input className="tool-input" inputMode="decimal" value={pipeLen} onChange={event => setPipeLen(event.target.value)} />
            </Field>
            <Field label="Hose length (ft)">
              <input className="tool-input" inputMode="decimal" value={hoseLen} onChange={event => setHoseLen(event.target.value)} />
            </Field>
            <Field label="Pump elevation (ft)">
              <input className="tool-input" inputMode="decimal" value={pumpElev} onChange={event => setPumpElev(event.target.value)} />
            </Field>
            <Field label="Test header elevation (ft)">
              <input className="tool-input" inputMode="decimal" value={headerElev} onChange={event => setHeaderElev(event.target.value)} />
            </Field>
          </div>
          <div className="th-presets no-print" aria-label="Hose length presets">
            {[25, 50, 100].map(feet => (
              <button key={feet} type="button" className={Number(hoseLen) === feet ? 'tool-btn' : 'tool-btn-ghost'} onClick={() => setHoseLen(String(feet))}>{feet} ft</button>
            ))}
          </div>
        </div>

        <aside className="th-side">
          <div className="tool-card" data-testid="th-results">
            <Actions onExport={exportPdf} onPrint={printSheet} disabled={!result} busy={busy} />
            {error ? <p className="tool-error" style={{ marginTop: '0.8rem' }} role="alert">{error}</p> : null}
            {exportError ? <p className="tool-error" style={{ marginTop: '0.8rem' }} role="alert">{exportError}</p> : null}
            {result ? <ResultBody result={result} /> : null}
          </div>
        </aside>
      </div>

      {result ? (
        <>
          <Advisory result={result} />
          <details className="tool-card th-details">
            <summary>NFPA 20 (2025) Table 4.28(a) — {pump.ratingGpm.toLocaleString('en-US')} gpm highlighted</summary>
            <div className="table-scroll">
              <table className="tool-table th-ref">
                <thead>
                  <tr>
                    <th>Rating</th>
                    <th>Valve</th>
                    <th>Count</th>
                    <th>Standard ≤ 15 ft</th>
                    <th>Next larger</th>
                  </tr>
                </thead>
                <tbody>
                  {TEST_HEADER_PUMPS.map(row => (
                    <tr key={row.ratingGpm} className={row.ratingGpm === pumpGpm ? 'on' : undefined}>
                      <td>{row.ratingGpm.toLocaleString('en-US')}</td>
                      <td>{sizeLabel(row.hoseValveSize)}</td>
                      <td>{row.hoseValveCount}</td>
                      <td>{sizeLabel(row.standardPipe)}</td>
                      <td>{sizeLabel(row.nextLargerPipe)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="tool-unit">Hose-valve size, count, and standard supply are Table 4.28(a). The next larger size is the §4.22.3.4 step-up when the run is over 15 ft or has more than four direction changes.</p>
          </details>
          <div className="tool-note" style={{ marginTop: '0.85rem' }}>
            <p>The supply needs a listed indicating gate or butterfly valve near the pump, and a drain or automatic ball drip at the low point (§4.22.3.3). Tie the header into the pump discharge between the discharge check valve and the discharge control valve, where the test water will not harm the driver or controller (A.4.22.3.1).</p>
            <p style={{ marginTop: '0.45rem' }}>Prove the installation with a flow test at the lesser of 150% of rated flow and the most flow available at the lowest permitted suction pressure. The test has to reach at least the Pitot pressure used here (§4.22.3.4.1).</p>
          </div>
          <div className="tool-card" style={{ marginTop: '0.85rem' }}>
            <Actions onExport={exportPdf} onPrint={printSheet} disabled={!result} busy={busy} />
          </div>
        </>
      ) : null}
    </ToolChrome>
  );
}

function Actions({
  onExport, onPrint, disabled, busy,
}: {
  onExport: () => void;
  onPrint: () => void;
  disabled: boolean;
  busy: boolean;
}) {
  return (
    <div className="tool-actions no-print">
      <button type="button" className="tool-btn" onClick={onExport} disabled={disabled || busy}>Export PDF</button>
      <button type="button" className="tool-btn-ghost" onClick={onPrint} disabled={disabled}>Print</button>
    </div>
  );
}

function ResultBody({ result }: { result: TestHeaderResult }) {
  const parts = [
    { key: 'pipe', label: 'Pipe', psi: result.pipeLossPsi, color: LOSS_COLORS.pipe },
    { key: 'hose', label: 'Hose', psi: result.hoseLossPsi, color: LOSS_COLORS.hose },
    { key: 'valve', label: 'Valve', psi: result.valveLossPsi, color: LOSS_COLORS.valve },
    { key: 'pitot', label: 'Pitot', psi: result.pitotPsi, color: LOSS_COLORS.pitot },
    { key: 'elevation', label: 'Elevation', psi: result.elevationPsi, color: LOSS_COLORS.elevation },
  ];
  const positive = parts.filter(part => part.psi > 0);
  const positiveSum = positive.reduce((sum, part) => sum + part.psi, 0);

  return (
    <div>
      <p className="tool-unit" style={{ marginTop: '0.85rem' }}>Required pump discharge pressure</p>
      <p className="tool-stat" data-testid="th-required">{formatNumber(result.requiredPsi, 2)} psi</p>
      <StatusBadge result={result} />
      <p className="th-flowline" data-testid="th-equiv">
        {formatNumber(result.totalEquivalentFt, result.totalEquivalentFt % 1 === 0 ? 0 : 2)} ft equivalent
        <span> · </span>
        {formatNumber(result.maxTestFlowGpm, 0)} gpm at 150%
        <span> · </span>
        {formatNumber(result.flowPerHoseGpm, result.flowPerHoseGpm % 1 === 0 ? 0 : 2)} gpm per hose
      </p>
      <div className="th-stack" role="img" aria-label="Share of required discharge pressure">
        {positiveSum > 0 ? positive.map(part => (
          <span key={part.key} style={{ width: `${(part.psi / positiveSum) * 100}%`, background: part.color }} title={`${part.label} ${formatNumber(part.psi, 2)} psi`} />
        )) : null}
      </div>
      <ul className="th-legend">
        {parts.map(part => (
          <li key={part.key}>
            <i style={{ background: part.color }} />
            <span>{part.label}</span>
            <span>{formatNumber(part.psi, 3)} psi</span>
            <span className="tool-unit">{result.requiredPsi > 0 ? `${formatNumber((part.psi / result.requiredPsi) * 100, 0)}%` : ''}</span>
          </li>
        ))}
      </ul>
      <Comparison result={result} />
      {result.hoseFactorIsForTwoAndHalf ? (
        <p className="tool-unit" style={{ marginTop: '0.65rem' }}>The hose term uses the factor 2 from the 2½ in. example. A 1½ in. hose loses more pressure than this term shows.</p>
      ) : null}
      <details className="th-details">
        <summary>Full-precision breakdown</summary>
        <dl className="th-precision">
          <div><dt>Total equivalent length</dt><dd>{formatNumber(result.totalEquivalentFt, 3)} ft</dd></div>
          <div><dt>Maximum test flow</dt><dd>{formatNumber(result.maxTestFlowGpm, 3)} gpm</dd></div>
          <div><dt>Pipe friction</dt><dd>{formatNumber(result.pipeLossPerFt, 6)} psi/ft</dd></div>
          <div><dt>Total pipe loss</dt><dd>{formatNumber(result.pipeLossPsi, 6)} psi</dd></div>
          <div><dt>Hose loss</dt><dd>{formatNumber(result.hoseLossPsi, 6)} psi</dd></div>
          <div><dt>Valve loss</dt><dd>{formatNumber(result.valveLossPsi, 6)} psi</dd></div>
          <div><dt>Valve friction</dt><dd>{formatNumber(result.valveLossPerFt, 6)} psi/ft over {formatNumber(result.valveEquivFt, 0)} ft of {formatNumber(result.valveIdIn, 3)} in</dd></div>
          <div><dt>Required Pitot</dt><dd>{formatNumber(result.pitotPsi, 6)} psi</dd></div>
          <div><dt>Elevation</dt><dd>{formatNumber(result.elevationPsi, 6)} psi</dd></div>
          <div><dt>Required discharge pressure</dt><dd>{formatNumber(result.requiredPsi, 6)} psi</dd></div>
        </dl>
      </details>
    </div>
  );
}

function StatusBadge({ result }: { result: TestHeaderResult }) {
  if (result.status === 'unrated' || result.marginAt150Psi == null || result.pressureAt150Psi == null || result.ratedPressurePsi == null) {
    return <p className="tool-unit">Rated pressure is blank, so there is no pass / caution check. The required pressure above does not use it.</p>;
  }
  const label: Record<Exclude<PressureStatus, 'unrated'>, string> = {
    pass: 'PASS — Adequate Pressure',
    caution: 'CAUTION — Above 65% Rated Pressure',
    exceeds: 'EXCEEDS RATED PRESSURE',
  };
  let detail = '';
  if (result.status === 'pass') detail = `+${formatNumber(result.marginAt150Psi, 2)} psi margin at 150% flow`;
  if (result.status === 'caution') detail = `${formatNumber(result.requiredPsi - result.pressureAt150Psi, 2)} psi above the 65% floor, ${formatNumber(result.ratedPressurePsi - result.requiredPsi, 2)} psi under rated pressure`;
  if (result.status === 'exceeds') detail = `${formatNumber(result.requiredPsi - result.ratedPressurePsi, 2)} psi over rated pressure`;
  return (
    <p className={`th-badge ${result.status}`} data-testid="th-status">
      <strong>{label[result.status]}</strong>
      <span>{detail}</span>
    </p>
  );
}

function Comparison({ result }: { result: TestHeaderResult }) {
  if (result.ratedPressurePsi == null || result.pressureAt150Psi == null) return null;
  const rows = [
    { label: 'Required discharge', psi: result.requiredPsi, color: '#f3793d' },
    { label: '65% of rated pressure', psi: result.pressureAt150Psi, color: '#8fd6a6' },
    { label: 'Rated pressure', psi: result.ratedPressurePsi, color: '#9aa6b2' },
  ];
  const max = Math.max(...rows.map(row => row.psi), 1) * 1.04;
  return (
    <div className="th-compare">
      <p className="tool-label">Compared with the pump rating</p>
      {rows.map(row => (
        <div key={row.label} className="th-meter">
          <div className="th-meter-label"><span>{row.label}</span><span>{formatNumber(row.psi, 2)} psi</span></div>
          <div className="th-meter-track" aria-hidden="true"><span style={{ width: `${Math.max(0, (row.psi / max) * 100)}%`, background: row.color }} /></div>
        </div>
      ))}
      <p className="tool-unit">65% of rated pressure is the §4.8.2 floor at 150% of rated flow. For this pump that floor is {formatNumber(result.pressureAt150Psi, 2)} psi.</p>
    </div>
  );
}

function Advisory({ result }: { result: TestHeaderResult }) {
  const turns = formatNumber(result.directionChanges, result.directionChanges % 1 === 0 ? 0 : 2);
  return (
    <div className={result.stepUpTriggered ? 'tool-note th-alert' : 'tool-note'} style={{ marginTop: '1rem' }}>
      <p>
        NFPA 20 (2025) §4.22.3.4 steps the supply up one pipe size above Table 4.28(a) when the run from the pump discharge connection to the hose-valve header is longer than 15 ft (4.5 m), or when that pipe has more than four direction-changing fittings. The hydraulic calculation in this tool (§4.22.3.4(3)) is the other accepted way to size that pipe. The 2025 edition uses 15 ft and four fittings.
      </p>
      <p style={{ marginTop: '0.45rem' }}>
        This header is {formatNumber(result.pipeLengthFt, result.pipeLengthFt % 1 === 0 ? 0 : 2)} ft with {turns} direction changes.
        {' '}Standard supply is {sizeLabel(result.pump.standardPipe)}. Next larger is {sizeLabel(result.pump.nextLargerPipe)}. Selected pipe is {sizeLabel(result.pipeSizeIn)} {result.schedule === 'sch10' ? 'Sch 10' : 'Sch 40'}.
        {' '}{result.stepUpTriggered
          ? 'The length or the fitting count would call for the next larger size if you were not sizing the pipe by this calculation.'
          : 'Neither the length nor the fitting count calls for a size above the standard supply.'}
      </p>
    </div>
  );
}
