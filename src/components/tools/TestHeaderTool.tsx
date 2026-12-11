'use client';

import { useMemo, useState } from 'react';
import ToolChrome from './ToolChrome';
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
import { formatFlow, formatNumber, parseMeasure } from '@/lib/tools/format';
import {
  EXAMPLE_INPUT,
  calculateTestHeader,
  emptyQuantities,
  isTestHeaderError,
  type CustomFitting,
  type TestHeaderResult,
} from '@/lib/tools/test-header';

type CustomDraft = { name: string; qty: string; equiv: string };

const BLANK_CUSTOM: CustomDraft[] = [
  { name: '', qty: '', equiv: '' },
  { name: '', qty: '', equiv: '' },
  { name: '', qty: '', equiv: '' },
];

const CODE_BADGE = 'NFPA 20 (2025 Edition) — §4.22.3.4, §4.28 Table 4.28(a) & Figure A.4.22.3.4(3)';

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

function feetText(value: number): string {
  const whole = Math.abs(value - Math.round(value)) < 1e-6;
  const tenth = Math.abs(value * 10 - Math.round(value * 10)) < 1e-4;
  return `${formatNumber(value, whole ? 0 : tenth ? 1 : 2)} ft`;
}

function Psi({ value, withUnit = false }: { value: number; withUnit?: boolean }) {
  const fine = formatNumber(value, 3);
  return (
    <span className="th-psi">
      <strong>{formatNumber(value, 2)} psi</strong>
      <span className="th-fine">({withUnit ? `${fine} psi` : fine})</span>
    </span>
  );
}

export default function TestHeaderTool() {
  const [projectOpen, setProjectOpen] = useState(false);
  const [projectName, setProjectName] = useState('');
  const [preparedBy, setPreparedBy] = useState('');
  const [projectNotes, setProjectNotes] = useState('');
  const [pumpGpm, setPumpGpm] = useState(EXAMPLE_INPUT.pumpGpm);
  const [rated, setRated] = useState(String(EXAMPLE_INPUT.ratedPressurePsi));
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
    const ratedTrimmed = rated.trim();
    const ratedPressurePsi = ratedTrimmed ? readNumber(ratedTrimmed) : null;
    if (pipeLengthFt == null) return { error: 'Enter the test header pipe length in feet.' };
    if (hoseLengthFt == null) return { error: 'Enter the hose length in feet.' };
    if (pumpElevationFt == null || headerElevationFt == null) return { error: 'Enter the pump elevation and the test header elevation.' };
    if (nozzleCoefficient == null) return { error: 'Enter the nozzle coefficient.' };
    if (cValue == null) return { error: 'Enter the Hazen–Williams C-factor.' };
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
      hoseStreams: pump.hoseValveCount,
      hoseValveSize: pump.hoseValveSize,
      pumpElevationFt,
      headerElevationFt,
    });
  }, [cFactor, coeff, custom, headerElev, hoseLen, nominal, nozzle, pipeLen, pump.hoseValveCount, pump.hoseValveSize, pumpElev, pumpGpm, qty, rated, schedule]);

  const result: TestHeaderResult | null = solved && !isTestHeaderError(solved) ? solved : null;
  const error = solved && isTestHeaderError(solved) ? solved.error : '';
  const otherSizes = HEADER_PIPE_SIZES.filter(size => size >= 1.25 && size !== pump.standardPipe && size !== pump.nextLargerPipe);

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

  return (
    <ToolChrome
      path="/tools/test-header-calculation"
      kicker=""
      title="Pump Test Header Size Calculation"
      subtitle={CODE_BADGE}
      citation={TEST_HEADER_CITATION}
    >
      <div className="print-only">
        <strong>Infire Inc. — Pump test header size calculation</strong>
        <div>{printedOn}</div>
        {projectName.trim() ? <div>Project: {projectName.trim()}</div> : null}
        {preparedBy.trim() ? <div>Prepared by: {preparedBy.trim()}</div> : null}
        {projectNotes.trim() ? <div>Notes / location: {projectNotes.trim()}</div> : null}
      </div>

      <div className="th-actions no-print">
        <button type="button" className="tool-btn" onClick={exportPdf} disabled={!result || busy}>Export PDF</button>
        <button type="button" className="tool-btn-ghost" onClick={printSheet} disabled={!result}>Print</button>
        <button type="button" className="tool-btn-ghost" onClick={resetExample}>Reset to Example</button>
        <button type="button" className="tool-btn-ghost" onClick={clearFittings}>Clear Fittings</button>
        <button type="button" className="tool-btn-ghost" aria-expanded={projectOpen} onClick={() => setProjectOpen(open => !open)}>
          Project Info (for PDF)
        </button>
      </div>

      {projectOpen ? (
        <div className="tool-card th-project">
          <div className="tool-grid">
            <label className="tool-field"><span>Project Name</span><input className="th-input" value={projectName} onChange={event => setProjectName(event.target.value)} /></label>
            <label className="tool-field"><span>Prepared By</span><input className="th-input" value={preparedBy} onChange={event => setPreparedBy(event.target.value)} /></label>
            <label className="tool-field"><span>Notes / Location</span><input className="th-input" value={projectNotes} onChange={event => setProjectNotes(event.target.value)} /></label>
          </div>
        </div>
      ) : null}

      {error ? <p className="tool-error" role="alert" style={{ marginBottom: '0.7rem' }}>{error}</p> : null}
      {exportError ? <p className="tool-error" role="alert" style={{ marginBottom: '0.7rem' }}>{exportError}</p> : null}
      {result ? <StatusStrips result={result} /> : null}

      <div className="th-sheet">
        <h2>Pump and test header parameters</h2>
        <table className="th-grid">
          <tbody>
            <tr>
              <th scope="row" id="th-pump">Pump Size (Rated Flow)</th>
              <td className="th-mid">
                <select id="th-pump-input" className="th-input" aria-labelledby="th-pump" value={pumpGpm} onChange={event => applyPump(Number(event.target.value))}>
                  {TEST_HEADER_PUMPS.map(row => <option key={row.ratingGpm} value={row.ratingGpm}>{row.ratingGpm.toLocaleString('en-US')}</option>)}
                </select>
              </td>
              <td className="th-end">gpm</td>
            </tr>
            <tr>
              <th scope="row" id="th-rated">Pump Pressure (Optional)</th>
              <td className="th-mid"><input className="th-input" aria-labelledby="th-rated" inputMode="decimal" value={rated} onChange={event => setRated(event.target.value)} /></td>
              <td className="th-end">psi</td>
            </tr>
            <tr>
              <th scope="row">Number of Test Hose Streams</th>
              <td className="th-num">{pump.hoseValveCount}</td>
              <td className="th-end">streams</td>
            </tr>
            <tr>
              <th scope="row">Size of Hose / Hose Valve</th>
              <td className="th-num">{sizeLabel(pump.hoseValveSize)}</td>
              <td className="th-end">in.</td>
            </tr>
            <tr>
              <th scope="row" id="th-nozzle">Nozzle Size</th>
              <td className="th-mid">
                <select className="th-input" aria-labelledby="th-nozzle" value={nozzle} onChange={event => setNozzle(event.target.value)}>
                  {NOZZLE_SIZES.map(item => <option key={item.inches} value={item.inches}>{item.label}</option>)}
                </select>
              </td>
              <td className="th-end">in.</td>
            </tr>
            <tr>
              <th scope="row" id="th-c">Nozzle Coefficient (c)</th>
              <td className="th-mid"><input className="th-input" aria-labelledby="th-c" inputMode="decimal" value={coeff} onChange={event => setCoeff(event.target.value)} /></td>
              <td className="th-end">—</td>
            </tr>
            <tr>
              <th scope="row" id="th-pipe">Pump Test Header Pipe Size</th>
              <td className="th-mid">
                <select className="th-input" aria-labelledby="th-pipe" value={pipeSize} onChange={event => setPipeSize(event.target.value)}>
                  <optgroup label="Table 4.28(a) and §4.22.3.4">
                    <option value={pump.standardPipe}>{sizeLabel(pump.standardPipe)} — standard (≤ 15 ft and ≤ 4 fittings)</option>
                    <option value={pump.nextLargerPipe}>{sizeLabel(pump.nextLargerPipe)} — next larger (&gt; 15 ft or &gt; 4 fittings)</option>
                  </optgroup>
                  <optgroup label="Other sizes (hydraulic check)">
                    {otherSizes.map(size => <option key={size} value={size}>{sizeLabel(size)}</option>)}
                  </optgroup>
                </select>
              </td>
              <td className="th-end" data-testid="th-id">{diameter ? `Inside dia.: ${formatNumber(diameter.idIn, 3)} in.` : '—'}</td>
            </tr>
            <tr>
              <th scope="row" id="th-sch">Pipe Schedule</th>
              <td className="th-mid">
                <select className="th-input" aria-labelledby="th-sch" value={schedule} onChange={event => setSchedule(event.target.value as PipeSchedule)}>
                  <option value="sch40">Sch 40</option>
                  <option value="sch10">Sch 10</option>
                </select>
              </td>
              <td className="th-end">Nominal ID</td>
            </tr>
            <tr>
              <th scope="row" id="th-cf">C Factor (Hazen-Williams)</th>
              <td className="th-mid"><input className="th-input" aria-labelledby="th-cf" inputMode="decimal" value={cFactor} onChange={event => setCFactor(event.target.value)} /></td>
              <td className="th-end">—</td>
            </tr>
          </tbody>
        </table>

        <h2>Fittings and equivalent lengths</h2>
        <div className="th-scroll">
          <table className="th-fittings">
            <thead>
              <tr>
                <th>Category</th>
                <th>Dia. (in.)</th>
                <th>Type Fitting</th>
                <th className="th-num">Number</th>
                <th className="th-num">Equiv. Length (ft)</th>
                <th className="th-num">Total Equiv. Length (ft)</th>
              </tr>
            </thead>
            <tbody>
              {FITTING_GROUPS.map(group => group.items.map((item, index) => {
                const unit = fittingEquivalent(item.id, nominal);
                const count = readNumber(qty[item.id] || '0') ?? 0;
                const disabled = unit == null;
                const total = disabled ? 0 : count * unit;
                return (
                  <tr key={item.id}>
                    {index === 0 ? <td className="th-cat" rowSpan={group.items.length}>{group.label}</td> : null}
                    <td className="th-num">{sizeLabel(nominal)}</td>
                    <td>{item.label}</td>
                    <td>
                      <input
                        className="th-input"
                        inputMode="decimal"
                        aria-label={`${group.label} ${item.label} number`}
                        value={qty[item.id]}
                        disabled={disabled}
                        onChange={event => setQty(current => ({ ...current, [item.id]: event.target.value }))}
                      />
                    </td>
                    <td className="th-num">{disabled ? 'N/A' : feetText(unit).replace(' ft', '')}</td>
                    <td className="th-num">{disabled ? '—' : feetText(total).replace(' ft', '')}</td>
                  </tr>
                );
              }))}
              {custom.map((row, index) => {
                const count = readNumber(row.qty || '0') ?? 0;
                const each = readNumber(row.equiv || '0') ?? 0;
                return (
                  <tr key={`custom-${index}`}>
                    {index === 0 ? <td className="th-cat" rowSpan={custom.length}>Other Fittings</td> : null}
                    <td className="th-num">{sizeLabel(nominal)}</td>
                    <td><input className="th-input" aria-label={`Other fitting ${index + 1} name`} placeholder="Name" value={row.name} onChange={event => setCustom(rows => rows.map((item, itemIndex) => itemIndex === index ? { ...item, name: event.target.value } : item))} /></td>
                    <td><input className="th-input" inputMode="decimal" aria-label={`Other fitting ${index + 1} number`} value={row.qty} onChange={event => setCustom(rows => rows.map((item, itemIndex) => itemIndex === index ? { ...item, qty: event.target.value } : item))} /></td>
                    <td><input className="th-input" inputMode="decimal" aria-label={`Other fitting ${index + 1} equivalent length`} value={row.equiv} onChange={event => setCustom(rows => rows.map((item, itemIndex) => itemIndex === index ? { ...item, equiv: event.target.value } : item))} /></td>
                    <td className="th-num">{feetText(count * each).replace(' ft', '')}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <h2>Hydraulic calculation and pressure summary</h2>
        {result ? <Hydraulic result={result} pipeLen={pipeLen} setPipeLen={setPipeLen} hoseLen={hoseLen} setHoseLen={setHoseLen} pumpElev={pumpElev} setPumpElev={setPumpElev} headerElev={headerElev} setHeaderElev={setHeaderElev} /> : <p className="th-note">Enter the missing numbers to calculate the sheet.</p>}
        {result?.hoseFactorIsForTwoAndHalf ? (
          <p className="th-note">The hose term uses the factor 2.0 from the classic 2½ in. worksheet example. A 1½ in. hose loses more pressure than this term shows.</p>
        ) : null}
      </div>

      <details className="tool-card th-details">
        <summary>NFPA 20 (2025) §4.28 Table 4.28(a) — {pump.ratingGpm.toLocaleString('en-US')} gpm highlighted</summary>
        <div className="th-scroll">
          <table className="tool-table th-ref">
            <thead>
              <tr>
                <th>Rating</th>
                <th>Hose valve</th>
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
        <p className="tool-unit">Hose-valve size, count, and the standard supply are Table 4.28(a). The next larger size is the §4.22.3.4 step-up when the run is over 15 ft or has more than four direction changes.</p>
      </details>
    </ToolChrome>
  );
}

function StatusStrips({ result }: { result: TestHeaderResult }) {
  const rated = result.ratedPressurePsi;
  const floor = result.pressureAt150Psi;
  const scale = Math.max(rated ?? 0, result.requiredPsi, 1);
  const reqWidth = Math.max(0, Math.min(100, (result.requiredPsi / scale) * 100));
  const mark = floor == null ? null : Math.max(0, Math.min(100, (floor / scale) * 100));
  let pill = '';
  let tone: 'pass' | 'caution' | 'exceeds' | '' = '';
  if (result.status === 'pass' && result.marginAt150Psi != null) {
    tone = 'pass';
    pill = `PASS — +${formatNumber(result.marginAt150Psi, 2)} psi margin`;
  } else if (result.status === 'caution') {
    tone = 'caution';
    pill = 'CAUTION';
  } else if (result.status === 'exceeds') {
    tone = 'exceeds';
    pill = 'EXCEEDS RATED';
  }
  const turns = formatNumber(result.directionChanges, result.directionChanges % 1 === 0 ? 0 : 2);
  return (
    <>
      <div className="th-strip">
        <div className="th-strip-main">
          <div className="th-strip-kicker">Required pump discharge pressure</div>
          <p className="th-strip-value" data-testid="th-required">{formatNumber(result.requiredPsi, 2)} psi</p>
          <p className="th-strip-flow">at 150% flow ({formatFlow(result.maxTestFlowGpm)} gpm)</p>
          {pill ? <p className={`th-pill ${tone}`} data-testid="th-status">{pill}</p> : <p className="th-strip-flow">Rated pressure is blank, so there is no pass check.</p>}
        </div>
        {rated != null && floor != null ? (
          <div className="th-cmp" aria-label="Comparison with rated pump pressure">
            <div className="th-track">
              <span className="th-track-req" style={{ width: `${reqWidth}%` }} />
              {mark != null ? <span className="th-track-mark" style={{ left: `${mark}%` }} /> : null}
            </div>
            <div className="th-cmp-key">
              <span>Required {formatNumber(result.requiredPsi, 2)}</span>
              <span>65% {formatNumber(floor, 2)}</span>
              <span>100% {formatNumber(rated, 2)}</span>
            </div>
          </div>
        ) : null}
      </div>
      <div className={result.stepUpTriggered ? 'tool-note th-alert' : 'tool-note'} style={{ marginBottom: '0.75rem' }}>
        <p>
          Pipe length is {feetText(result.pipeLengthFt)}{result.lengthTriggersStepUp ? ', over the 15 ft limit in §4.22.3.4(1)' : ', within the 15 ft limit in §4.22.3.4(1)'}.
          {' '}Direction-changing fittings: {turns}{result.fittingsTriggerStepUp ? ', over the limit of 4 in §4.22.3.4(2)' : ', within the limit of 4 in §4.22.3.4(2)'}.
          {' '}{result.stepUpTriggered
            ? `Step up from ${sizeLabel(result.pump.standardPipe)} to ${sizeLabel(result.pump.nextLargerPipe)} unless the header is sized by the hydraulic calculation below (§4.22.3.4(3)).`
            : 'A larger pipe than the Table 4.28(a) standard is not required by those two checks.'}
        </p>
      </div>
    </>
  );
}

function Hydraulic({
  result, pipeLen, setPipeLen, hoseLen, setHoseLen, pumpElev, setPumpElev, headerElev, setHeaderElev,
}: {
  result: TestHeaderResult;
  pipeLen: string;
  setPipeLen: (value: string) => void;
  hoseLen: string;
  setHoseLen: (value: string) => void;
  pumpElev: string;
  setPumpElev: (value: string) => void;
  headerElev: string;
  setHeaderElev: (value: string) => void;
}) {
  return (
    <table className="th-grid">
      <tbody>
        <tr>
          <th scope="row" id="th-plen">Pump Test Header Pipe Length</th>
          <td className="th-mid"><input className="th-input" aria-labelledby="th-plen" inputMode="decimal" value={pipeLen} onChange={event => setPipeLen(event.target.value)} /></td>
          <td className="th-num">{feetText(result.pipeLengthFt)}</td>
        </tr>
        <tr>
          <th scope="row">Total Equivalent Length</th>
          <td />
          <td className="th-num" data-testid="th-equiv">{feetText(result.totalEquivalentFt)}</td>
        </tr>
        <tr>
          <th scope="row">Maximum Test Flow (150% Rated)</th>
          <td className="th-hint">150% of rated flow</td>
          <td className="th-num" data-testid="th-qmax">{formatFlow(result.maxTestFlowGpm)} gpm</td>
        </tr>
        <tr>
          <th scope="row">Friction Loss per ft in Pipe</th>
          <td />
          <td className="th-num">{formatNumber(result.pipeLossPerFt, 6)} psi/ft</td>
        </tr>
        <tr className="th-emph">
          <th scope="row">Total Loss in Pump Test Header Pipe</th>
          <td />
          <td className="th-num"><Psi value={result.pipeLossPsi} /></td>
        </tr>
        <tr>
          <th scope="row">Flow in Each Hose</th>
          <td />
          <td className="th-num">{formatFlow(result.flowPerHoseGpm)} gpm</td>
        </tr>
        <tr className="th-emph">
          <th scope="row" id="th-hose">Friction Loss in {hoseLen || '—'} ft of Hose</th>
          <td className="th-mid">
            <input className="th-input" aria-labelledby="th-hose" inputMode="decimal" value={hoseLen} onChange={event => setHoseLen(event.target.value)} />
            <div className="th-presets no-print">
              {[25, 50, 100].map(feet => (
                <button key={feet} type="button" className={Number(hoseLen) === feet ? 'on' : undefined} onClick={() => setHoseLen(String(feet))}>{feet} ft</button>
              ))}
            </div>
          </td>
          <td className="th-num"><Psi value={result.hoseLossPsi} /></td>
        </tr>
        <tr>
          <th scope="row">Equivalent Pipe Length — Hose Valve</th>
          <td className="th-hint">{sizeLabel(result.hoseValveSize)} valve</td>
          <td className="th-num">{formatNumber(result.valveEquivFt, 0)} ft</td>
        </tr>
        <tr>
          <th scope="row">Friction Loss per ft in Valve Pipe</th>
          <td className="th-hint">ID {formatNumber(result.valveIdIn, 3)}"</td>
          <td className="th-num">{formatNumber(result.valveLossPerFt, 6)} psi/ft</td>
        </tr>
        <tr className="th-emph">
          <th scope="row">Friction Loss Through Hose Valve</th>
          <td />
          <td className="th-num"><Psi value={result.valveLossPsi} /></td>
        </tr>
        <tr className="th-emph">
          <th scope="row">Required Pitot Pressure</th>
          <td className="th-hint">constant 29.83</td>
          <td className="th-num"><Psi value={result.pitotPsi} /></td>
        </tr>
        <tr>
          <th scope="row" id="th-pelev">Pump Elevation</th>
          <td className="th-mid"><input className="th-input" aria-labelledby="th-pelev" inputMode="decimal" value={pumpElev} onChange={event => setPumpElev(event.target.value)} /></td>
          <td className="th-num">{feetText(result.pumpElevationFt)}</td>
        </tr>
        <tr>
          <th scope="row" id="th-helev">Test Header Elevation</th>
          <td className="th-mid"><input className="th-input" aria-labelledby="th-helev" inputMode="decimal" value={headerElev} onChange={event => setHeaderElev(event.target.value)} /></td>
          <td className="th-num">{feetText(result.headerElevationFt)}</td>
        </tr>
        <tr className="th-emph">
          <th scope="row">Elevation Difference</th>
          <td className="th-hint">header − pump</td>
          <td className="th-num"><Psi value={result.elevationPsi} /></td>
        </tr>
        <tr className="th-total">
          <th scope="row">Required Pump Discharge Pressure</th>
          <td />
          <td className="th-num"><Psi value={result.requiredPsi} withUnit /></td>
        </tr>
      </tbody>
    </table>
  );
}
