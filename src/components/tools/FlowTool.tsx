'use client';

import { useMemo, useRef, useState } from 'react';
import ToolChrome, { Field } from './ToolChrome';
import { FLOW_CITATION } from '@/lib/tools/citations';
import { OUTLET_COEFFICIENTS, axisTicks, flowAtPressure, flowAtZero, niceFlowAxis, pitotTotal, pressureAtFlow, pressureAxisMax, supplyError, type SupplyInput } from '@/lib/tools/flow';
import { formatNumber, parseMeasure } from '@/lib/tools/format';

/** Plain decimal for inputs. Grouping commas fight the next edit. */
function fieldNumber(value: number, digits: number): string {
  if (!Number.isFinite(value)) return '';
  return value.toFixed(digits);
}

type Outlet = { key: number; coefficient: number; diameter: string; pitot: string };
let outletKey = 2;

export default function FlowTool() {
  const [staticPsi, setStaticPsi] = useState('100');
  const [residualPsi, setResidualPsi] = useState('50');
  const [residualGpm, setResidualGpm] = useState('1000');
  const [dataPsi, setDataPsi] = useState('20');
  const [dataGpm, setDataGpm] = useState('1288.9');
  const [demandOn, setDemandOn] = useState(false);
  const [demandGpm, setDemandGpm] = useState('750');
  const [demandPsi, setDemandPsi] = useState('40');
  const [outlets, setOutlets] = useState<Outlet[]>([{ key: 1, coefficient: 0.9, diameter: '2.5', pitot: '10' }]);
  const [hover, setHover] = useState<{ q: number; p: number } | null>(null);
  const [printedOn, setPrintedOn] = useState('');
  const svgRef = useRef<SVGSVGElement>(null);

  const supply = useMemo(() => {
    const input: SupplyInput = {
      staticPsi: parseMeasure(staticPsi) ?? NaN,
      residualPsi: parseMeasure(residualPsi) ?? NaN,
      residualGpm: parseMeasure(residualGpm) ?? NaN,
    };
    const error = supplyError(input);
    return error ? { error } : { input };
  }, [residualGpm, residualPsi, staticPsi]);

  const input = 'input' in supply ? supply.input : null;
  const q20 = input && input.staticPsi > 20 ? flowAtPressure(input, 20) : null;
  const qMax = input ? flowAtZero(input) : null;
  const pointQ = parseMeasure(dataGpm);
  const pointP = parseMeasure(dataPsi);
  const demandQ = parseMeasure(demandGpm);
  const demandP = parseMeasure(demandPsi);
  const demand = input && demandOn && demandQ != null && demandQ >= 0 && demandP != null
    ? {
        pressure: pressureAtFlow(input, demandQ),
        flowAtDemand: demandP <= input.staticPsi ? flowAtPressure(input, demandP) : NaN,
      }
    : null;

  function withSupply(next: SupplyInput, anchor: 'pressure' | 'flow', pressure: number, flow: number) {
    if (supplyError(next)) return;
    if (anchor === 'pressure') setDataGpm(fieldNumber(flowAtPressure(next, Math.min(Math.max(pressure, 0), next.staticPsi)), 1));
    else setDataPsi(fieldNumber(Math.max(pressureAtFlow(next, Math.min(flow, flowAtZero(next))), 0), 2));
  }

  function editSupply(which: 's' | 'r' | 'q', value: string) {
    const s = which === 's' ? value : staticPsi;
    const r = which === 'r' ? value : residualPsi;
    const q = which === 'q' ? value : residualGpm;
    if (which === 's') setStaticPsi(value);
    if (which === 'r') setResidualPsi(value);
    if (which === 'q') setResidualGpm(value);
    const next = { staticPsi: parseMeasure(s) ?? NaN, residualPsi: parseMeasure(r) ?? NaN, residualGpm: parseMeasure(q) ?? NaN };
    withSupply(next, 'pressure', parseMeasure(dataPsi) ?? 20, parseMeasure(dataGpm) ?? 0);
  }

  function editPressure(value: string) {
    setDataPsi(value);
    if (!input) return;
    const p = parseMeasure(value);
    if (p == null || p > input.staticPsi || p < 0) return;
    setDataGpm(fieldNumber(flowAtPressure(input, p), 1));
  }

  function editFlow(value: string) {
    setDataGpm(value);
    if (!input) return;
    const q = parseMeasure(value);
    if (q == null || q < 0) return;
    const cap = flowAtZero(input);
    const used = Math.min(q, cap);
    setDataPsi(fieldNumber(Math.max(pressureAtFlow(input, used), 0), 2));
    if (q > cap) setDataGpm(fieldNumber(cap, 1));
  }

  function usePitot() {
    const total = pitotTotal(outlets.map(outlet => ({
      coefficient: outlet.coefficient,
      diameterIn: parseMeasure(outlet.diameter) ?? 0,
      pitotPsi: parseMeasure(outlet.pitot) ?? 0,
    })));
    if (total > 0) editSupply('q', fieldNumber(total, 1));
  }

  function download() {
    const svg = svgRef.current;
    if (!svg) return;
    const clone = svg.cloneNode(true) as SVGSVGElement;
    clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
    const blob = new Blob([clone.outerHTML], { type: 'image/svg+xml' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'infire-flow-test.svg';
    link.click();
    URL.revokeObjectURL(url);
  }

  const pitotSum = pitotTotal(outlets.map(outlet => ({
    coefficient: outlet.coefficient,
    diameterIn: parseMeasure(outlet.diameter) ?? 0,
    pitotPsi: parseMeasure(outlet.pitot) ?? 0,
  })));

  return (
    <ToolChrome
      path="/tools/flow-test-graph"
      kicker="NFPA 291"
      title="Flow Test Graph"
      lede="A water-supply curve on an N^1.85 flow scale, so the test plots as a straight line. Flow at a chosen residual uses the 0.54 exponent from the hydrant-flow equation. Available flow at 20 psi is the usual hydrant rating point. Click the graph to move the data point."
      citation={FLOW_CITATION}
    >
      <div className="print-only">
        <strong>Infire Inc. — water supply curve</strong>
        <div>{printedOn}</div>
      </div>
      <div className="tool-grid">
        <Field label="Static pressure (psi)"><input className="tool-input" inputMode="decimal" value={staticPsi} onChange={event => editSupply('s', event.target.value)} /></Field>
        <Field label="Residual pressure (psi)"><input className="tool-input" inputMode="decimal" value={residualPsi} onChange={event => editSupply('r', event.target.value)} /></Field>
        <Field label="Residual flow (gpm)"><input className="tool-input" inputMode="decimal" value={residualGpm} onChange={event => editSupply('q', event.target.value)} /></Field>
        <Field label="Pressure at the data point (psi)"><input className="tool-input" inputMode="decimal" value={dataPsi} onChange={event => editPressure(event.target.value)} /></Field>
        <Field label="Flow at the data point (gpm)"><input className="tool-input" inputMode="decimal" value={dataGpm} onChange={event => editFlow(event.target.value)} /></Field>
      </div>
      {'error' in supply ? <p className="tool-error" style={{ marginTop: '0.8rem' }} role="alert">{supply.error}</p> : input && qMax != null ? (
        <>
          <div className="tool-grid" style={{ marginTop: '0.9rem' }}>
            <div className="tool-card"><div className="tool-unit">Hydrant rating at 20 psi</div><p className="tool-stat" data-testid="flow-q20">{q20 == null ? 'Static is 20 psi or less' : `${formatNumber(q20, 1)} gpm`}</p></div>
            <div className="tool-card"><div className="tool-unit">Flow at the selected pressure</div><p className="tool-stat">{formatNumber(parseMeasure(dataGpm) ?? 0, 1)} gpm <span className="tool-unit">at {formatNumber(parseMeasure(dataPsi) ?? 0, 2)} psi</span></p></div>
            <div className="tool-card"><div className="tool-unit">Pressure at the selected flow</div><p className="tool-stat">{formatNumber(parseMeasure(dataPsi) ?? 0, 2)} psi <span className="tool-unit">at {formatNumber(parseMeasure(dataGpm) ?? 0, 1)} gpm</span></p></div>
            <div className="tool-card"><div className="tool-unit">Flow at 0 psi</div><p className="tool-stat">{formatNumber(qMax, 1)} gpm</p></div>
          </div>
          <div className="flow-sheet" style={{ marginTop: '1rem' }}>
            <SupplyChart
              svgRef={svgRef}
              input={input}
              qMax={qMax}
              q20={q20}
              pointQ={pointQ ?? 0}
              pointP={pointP ?? 0}
              demandOn={demandOn}
              demandQ={demandQ}
              demandP={demandP}
              hover={hover}
              onHover={setHover}
              onPick={q => {
                const cap = Math.min(Math.max(q, 0), qMax);
                setDataGpm(fieldNumber(cap, 1));
                setDataPsi(fieldNumber(Math.max(pressureAtFlow(input, cap), 0), 2));
              }}
            />
          </div>
          <div className="tool-actions no-print">
            <button type="button" className="tool-btn" onClick={() => { setPrintedOn(new Date().toLocaleDateString('en-US', { dateStyle: 'long' })); setTimeout(() => window.print(), 50); }}>Print</button>
            <button type="button" className="tool-btn-ghost" onClick={download}>Download SVG</button>
          </div>
          <div className="tool-card" style={{ marginTop: '0.4rem' }}>
            <label style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', fontWeight: 700 }}>
              <input type="checkbox" checked={demandOn} onChange={event => setDemandOn(event.target.checked)} />
              Plot a system demand point
            </label>
            {demandOn ? (
              <div className="tool-grid" style={{ marginTop: '0.7rem' }}>
                <Field label="Demand flow (gpm)"><input className="tool-input" inputMode="decimal" value={demandGpm} onChange={event => setDemandGpm(event.target.value)} /></Field>
                <Field label="Demand pressure (psi)"><input className="tool-input" inputMode="decimal" value={demandPsi} onChange={event => setDemandPsi(event.target.value)} /></Field>
              </div>
            ) : null}
            {demand && demandQ != null && demandP != null && qMax != null ? (
              <DemandNote input={input} demandQ={demandQ} demandP={demandP} qMax={qMax} supplyPressure={demand.pressure} />
            ) : null}
          </div>
        </>
      ) : null}
      <div className="tool-card no-print" style={{ marginTop: '1rem' }}>
        <h2 style={{ fontSize: '1rem', fontWeight: 800, marginBottom: '0.35rem' }}>Pitot to gpm</h2>
        <p style={{ color: '#adb5bd', marginBottom: '0.7rem' }}>Q = 29.84 · c · d² · √p. Add the outlets on the flowing hydrant, then send the sum in as the residual flow.</p>
        {outlets.map(outlet => (
          <div key={outlet.key} className="tool-grid" style={{ marginBottom: '0.45rem' }}>
            <Field label="Outlet coefficient">
              <select className="tool-select" value={outlet.coefficient} onChange={event => setOutlets(prev => prev.map(item => item.key === outlet.key ? { ...item, coefficient: Number(event.target.value) } : item))}>
                {OUTLET_COEFFICIENTS.map(item => <option key={item.id} value={item.c}>{item.c.toFixed(2)} · {item.label}</option>)}
              </select>
            </Field>
            <Field label="Diameter (in)"><input className="tool-input" inputMode="decimal" value={outlet.diameter} onChange={event => setOutlets(prev => prev.map(item => item.key === outlet.key ? { ...item, diameter: event.target.value } : item))} /></Field>
            <Field label="Pitot (psi)"><input className="tool-input" inputMode="decimal" value={outlet.pitot} onChange={event => setOutlets(prev => prev.map(item => item.key === outlet.key ? { ...item, pitot: event.target.value } : item))} /></Field>
          </div>
        ))}
        <p style={{ margin: '0.4rem 0' }}>Outlet total {formatNumber(pitotSum, 1)} gpm</p>
        <div className="tool-actions">
          <button type="button" className="tool-btn-ghost" onClick={() => setOutlets(prev => [...prev, { key: outletKey++, coefficient: 0.9, diameter: '2.5', pitot: '' }])}>Add outlet</button>
          <button type="button" className="tool-btn" onClick={usePitot}>Use as residual flow</button>
        </div>
      </div>
    </ToolChrome>
  );
}

function SupplyChart({
  svgRef, input, qMax, q20, pointQ, pointP, demandOn, demandQ, demandP, hover, onHover, onPick,
}: {
  svgRef: React.RefObject<SVGSVGElement>;
  input: SupplyInput;
  qMax: number;
  q20: number | null;
  pointQ: number;
  pointP: number;
  demandOn: boolean;
  demandQ: number | null;
  demandP: number | null;
  hover: { q: number; p: number } | null;
  onHover: (value: { q: number; p: number } | null) => void;
  onPick: (q: number) => void;
}) {
  const left = 58;
  const right = 40;
  const top = 16;
  const bottom = 62;
  const width = 760;
  const height = 420;
  const plotW = width - left - right;
  const plotH = height - top - bottom;
  const axis = niceFlowAxis(Math.max(qMax, pointQ, demandOn && demandQ ? demandQ : 0) * 1.06);
  const yAxis = pressureAxisMax(input.staticPsi);
  const xOf = (q: number) => left + (Math.pow(Math.max(q, 0), 1.85) / Math.pow(axis.max, 1.85)) * plotW;
  const yOf = (p: number) => top + (1 - p / yAxis.max) * plotH;
  const qFromX = (x: number) => {
    const t = Math.min(1, Math.max(0, (x - left) / plotW));
    return Math.pow(t * Math.pow(axis.max, 1.85), 1 / 1.85);
  };

  function pointer(event: React.MouseEvent<SVGSVGElement>) {
    const svg = svgRef.current;
    if (!svg) return null;
    const point = svg.createSVGPoint();
    point.x = event.clientX;
    point.y = event.clientY;
    const ctm = svg.getScreenCTM();
    if (!ctm) return null;
    const mapped = point.matrixTransform(ctm.inverse());
    const q = Math.min(qFromX(mapped.x), qMax);
    return { q, p: Math.max(pressureAtFlow(input, q), 0) };
  }

  const xTicks = axisTicks(axis.max, axis.step);
  const yTicks = axisTicks(yAxis.max, yAxis.step);
  let lastLabel = -1000;
  const samePoint = q20 != null && Math.abs(pointQ - q20) < 1 && Math.abs(pointP - 20) < 0.35;

  return (
    <svg ref={svgRef} viewBox={`0 0 ${width} ${height}`} role="img" aria-label="N^1.85 water supply graph" onMouseMove={event => onHover(pointer(event))} onMouseLeave={() => onHover(null)} onClick={event => { const hit = pointer(event); if (hit) onPick(hit.q); }}>
      {yTicks.map(p => <line key={`y${p}`} className="flow-grid" x1={left} x2={left + plotW} y1={yOf(p)} y2={yOf(p)} stroke="#21262d" />)}
      {xTicks.map(q => <line key={`x${q}`} className="flow-grid" y1={top} y2={top + plotH} x1={xOf(q)} x2={xOf(q)} stroke="#21262d" />)}
      <line className="flow-axis" x1={left} x2={left + plotW} y1={yOf(0)} y2={yOf(0)} stroke="#8a94a6" />
      <line className="flow-axis" y1={top} y2={top + plotH} x1={left} x2={left} stroke="#8a94a6" />
      {yTicks.map(p => <text key={`yl${p}`} className="flow-label" x={left - 8} y={yOf(p) + 4} textAnchor="end" fill="#8a94a6" fontSize="14">{p}</text>)}
      {xTicks.map(q => {
        const x = xOf(q);
        const label = q.toLocaleString('en-US');
        const close = x - lastLabel < 36;
        lastLabel = x;
        const raised = close && q !== 0;
        return (
          <text key={`xl${q}`} className="flow-label" data-flow-tick={q} x={raised ? x + 2 : x} y={raised ? height - 36 : height - 20} textAnchor={raised ? 'start' : 'middle'} fill="#e7eef6" fontSize="14" fontWeight="650">{label}</text>
        );
      })}
      <text className="flow-label" x={left + plotW / 2} y={height - 4} textAnchor="middle" fill="#8a94a6" fontSize="13">Flow (gpm) · N^1.85 scale</text>
      <text className="flow-label" x={14} y={top + plotH / 2} fill="#8a94a6" fontSize="14" transform={`rotate(-90 14 ${top + plotH / 2})`}>Pressure (psi)</text>
      <line x1={xOf(0)} y1={yOf(input.staticPsi)} x2={xOf(qMax)} y2={yOf(0)} stroke="#f3793d" strokeWidth="2.5" />
      <Point x={xOf(0)} y={yOf(input.staticPsi)} color="#fff" label="Static" dx={8} dy={16} />
      <Point x={xOf(input.residualGpm)} y={yOf(input.residualPsi)} color="#60a5fa" label="Test" />
      {q20 != null ? <Point x={xOf(q20)} y={yOf(20)} color="#3fb950" label={samePoint ? '20 psi · Data' : '20 psi'} dx={samePoint ? 8 : -54} dy={samePoint ? -14 : -8} /> : null}
      {samePoint ? null : <Point x={xOf(Math.min(pointQ, qMax))} y={yOf(Math.max(pointP, 0))} color="#f3793d" label="Data" dx={8} dy={14} />}
      <line x1={xOf(Math.min(pointQ, qMax))} x2={xOf(Math.min(pointQ, qMax))} y1={yOf(Math.max(pointP, 0))} y2={yOf(0)} stroke="#f3793d" strokeDasharray="4 4" opacity="0.7" />
      <line x1={left} x2={xOf(Math.min(pointQ, qMax))} y1={yOf(Math.max(pointP, 0))} y2={yOf(Math.max(pointP, 0))} stroke="#f3793d" strokeDasharray="4 4" opacity="0.7" />
      {demandOn && demandQ != null && demandP != null ? (
        <Point
          x={xOf(Math.min(Math.max(demandQ, 0), qMax))}
          y={yOf(Math.min(Math.max(demandP, 0), input.staticPsi))}
          color={demandQ <= qMax && demandP <= pressureAtFlow(input, Math.min(demandQ, qMax)) ? '#3fb950' : '#f08080'}
          label="Demand"
          dx={8}
          dy={-14}
        />
      ) : null}
      {hover ? <HoverReadout left={left} top={top} plotW={plotW} plotH={plotH} x={xOf(hover.q)} y={yOf(hover.p)} text={`${formatNumber(hover.q, 0)} gpm at ${formatNumber(hover.p, 1)} psi`} /> : null}
    </svg>
  );
}

function Point({ x, y, color, label, dx = 8, dy = -8 }: { x: number; y: number; color: string; label: string; dx?: number; dy?: number }) {
  return (
    <g>
      <circle cx={x} cy={y} r="4.5" fill={color} />
      <text x={x + dx} y={y + dy} fill={color} fontSize="13" fontWeight="700">{label}</text>
    </g>
  );
}

function HoverReadout({ left, top, plotW, plotH, x, y, text }: { left: number; top: number; plotW: number; plotH: number; x: number; y: number; text: string }) {
  const width = 168;
  const tx = x + 12 + width > left + plotW ? x - width - 8 : x + 12;
  const ty = y - 16 < top + 18 ? y + 22 : y - 10;
  const clampedX = Math.min(Math.max(tx, left + 4), left + plotW - width);
  const clampedY = Math.min(Math.max(ty, top + 16), top + plotH - 6);
  return (
    <g>
      <rect x={clampedX - 4} y={clampedY - 14} width={width} height="20" rx="4" fill="#0d1117" fillOpacity="0.88" />
      <text x={clampedX} y={clampedY} fill="#fff" fontSize="13">{text}</text>
    </g>
  );
}

function DemandNote({ input, demandQ, demandP, qMax, supplyPressure }: { input: SupplyInput; demandQ: number; demandP: number; qMax: number; supplyPressure: number }) {
  if (demandP > input.staticPsi) {
    return <p className="tool-bad" style={{ marginTop: '0.7rem' }}>Demand pressure is above static pressure, so the point is above the supply curve.</p>;
  }
  if (demandQ > qMax) {
    return <p className="tool-bad" style={{ marginTop: '0.7rem' }}>That demand flow is past the end of the supply curve. Available flow reaches 0 psi at {formatNumber(qMax, 1)} gpm.</p>;
  }
  const margin = supplyPressure - demandP;
  const flowGap = flowAtPressure(input, demandP) - demandQ;
  const below = margin >= -0.005;
  return (
    <p className={below ? 'tool-ok' : 'tool-bad'} style={{ marginTop: '0.7rem' }}>
      Supply pressure at {formatNumber(demandQ, 0)} gpm is {formatNumber(supplyPressure, 2)} psi
      {' '}({formatNumber(Math.abs(margin), 2)} psi {below ? 'margin' : 'short'}).
      {' '}At the demand pressure, supply flow is {formatNumber(Math.abs(flowGap), 1)} gpm {below ? 'above' : 'short of'} the demand.
      {' '}Demand is {below ? 'below' : 'above'} the supply curve.
    </p>
  );
}
