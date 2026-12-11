'use client';

import { useState } from 'react';
import ToolChrome from './ToolChrome';
import { PUMP_CITATION } from '@/lib/tools/citations';
import { PUMP_ACCESSORIES, PUMP_RATINGS, hoseValveLabel, nonthreadedLabel, pumpAccessories } from '@/lib/tools/data/nfpa20-pump';

export default function PumpTool() {
  const [rating, setRating] = useState(250);
  const row = pumpAccessories(rating)!;
  const index = PUMP_RATINGS.indexOf(rating);
  const items = [
    ['Suction', `${row.suction} in`],
    ['Discharge', `${row.discharge} in`],
    ['Main relief valve', `${row.mainRelief} in`],
    ['Relief valve discharge', `${row.reliefDischarge} in`],
    ['Meter device', `${row.meter} in`],
    ['Hose valves', `${hoseValveLabel(row)} in`],
    ['Nonthreaded connections', `${nonthreadedLabel(row)} in`],
    ['Hose header supply', `${row.headerSupply} in`],
  ];

  return (
    <ToolChrome
      path="/tools/fire-pump-sizing"
      kicker="NFPA 20"
      title="Fire Pump Sizing"
      lede="Minimum nominal pipe and outlet sizes for a centrifugal fire pump. The engineer of record still chooses the final sizes. The pump flange can differ from the pipe."
      citation={PUMP_CITATION}
    >
      <FieldLike label="Pump rating (gpm)">
        <input
          className="tool-input"
          type="range"
          min={0}
          max={PUMP_RATINGS.length - 1}
          step={1}
          value={index}
          aria-valuetext={`${rating} gallons per minute`}
          onChange={event => setRating(PUMP_RATINGS[Number(event.target.value)])}
        />
        <select className="tool-select" style={{ marginTop: '0.45rem' }} value={rating} aria-label="Pump rating" onChange={event => setRating(Number(event.target.value))}>
          {PUMP_ACCESSORIES.map(item => <option key={item.ratingGpm} value={item.ratingGpm}>{item.ratingGpm.toLocaleString('en-US')} gpm</option>)}
        </select>
      </FieldLike>
      <div className="tool-card" style={{ marginTop: '1rem' }} data-testid="pump-result">
        <PumpSketch row={items} />
        <div className="table-scroll">
          <table className="tool-table">
            <thead><tr><th>#</th><th>Component</th><th>Minimum size</th></tr></thead>
            <tbody>
              {items.map((item, itemIndex) => (
                <tr key={item[0]}>
                  <td>{itemIndex + 1}</td>
                  <td>{item[0]}</td>
                  <td data-testid={itemIndex === 0 ? 'pump-suction' : undefined}>{item[1]}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      <div className="tool-note" style={{ marginTop: '1rem' }}>
        <p>Sizes in the table are minimums. Suction sizing in the section of the standard that covers suction pipe is generally based on about 15 ft/s at 150 percent of rated capacity.</p>
        <p style={{ marginTop: '0.45rem' }}>Relief valve, relief discharge, meter, and hose-header supply may also be sized under §4.20.2.1, §4.20.6.2, §4.22.2.3, and §4.22.3.4. Where more than one nonthreaded connection is required (marked *), each outlet needs its own control valve. Other test outlets are allowed when they are approved.</p>
      </div>
    </ToolChrome>
  );
}

function FieldLike({ label, children }: { label: string; children: React.ReactNode }) {
  return <label className="tool-field"><span>{label}</span>{children}</label>;
}

function PumpSketch({ row }: { row: string[][] }) {
  return (
    <svg viewBox="0 0 640 220" role="img" aria-label="Pump accessory schematic" style={{ width: '100%', height: 'auto', marginBottom: '0.6rem' }}>
      <rect x="250" y="78" width="140" height="64" rx="32" fill="#161b22" stroke="#f3793d" strokeWidth="2" />
      <text x="320" y="115" textAnchor="middle" fill="#fff" fontSize="14" fontWeight="700">Pump</text>
      <line x1="40" y1="110" x2="250" y2="110" stroke="#8a94a6" strokeWidth="8" />
      <line x1="390" y1="110" x2="600" y2="110" stroke="#8a94a6" strokeWidth="8" />
      <line x1="320" y1="142" x2="320" y2="190" stroke="#8a94a6" strokeWidth="6" />
      <text x="40" y="96" fill="#f3793d" fontSize="12">{row[0][1]} suction</text>
      <text x="430" y="96" fill="#f3793d" fontSize="12">{row[1][1]} discharge</text>
      <text x="336" y="170" fill="#c9d1d9" fontSize="12">Relief {row[2][1]}</text>
      <text x="40" y="40" fill="#c9d1d9" fontSize="12">Header supply {row[7][1]} · meter {row[4][1]}</text>
      <text x="40" y="206" fill="#8a94a6" fontSize="12">Hose valves {row[5][1]} · nonthreaded {row[6][1]}</text>
    </svg>
  );
}
