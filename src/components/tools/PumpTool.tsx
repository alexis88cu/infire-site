'use client';

import { useState } from 'react';
import ToolChrome from './ToolChrome';
import { PUMP_CITATION } from '@/lib/tools/citations';
import { PUMP_ACCESSORIES, PUMP_RATINGS, circulationRelief, hoseValveLabel, nonthreadedLabel, pumpAccessories } from '@/lib/tools/data/nfpa20-pump';
import PumpSchematic from './PumpSchematic';

export default function PumpTool() {
  const [rating, setRating] = useState(250);
  const row = pumpAccessories(rating)!;
  const index = PUMP_RATINGS.indexOf(rating);
  const circ = circulationRelief(rating);
  const items = [
    ['Suction', `${row.suction} in`],
    ['Discharge', `${row.discharge} in`],
    ['Main relief valve', `${row.mainRelief} in`],
    ['Relief valve discharge', `${row.reliefDischarge} in`],
    ['Meter device', `${row.meter} in`],
    ['Hose valves', `${hoseValveLabel(row)} in`],
    ['Nonthreaded connections', `${nonthreadedLabel(row)} in`],
    ['Hose header supply', `${row.headerSupply} in`],
    ['Circulation relief', `${circ} in`],
  ];

  return (
    <ToolChrome
      path="/tools/fire-pump-sizing"
      kicker="NFPA 20"
      title="Fire Pump Sizing"
      lede="Minimum nominal pipe and outlet sizes for a centrifugal fire pump. The engineer of record still chooses the final sizes. The pump flange can differ from the pipe."
      citation={PUMP_CITATION}
    >
      <div className="gpm-readout" data-testid="pump-gpm">{rating.toLocaleString('en-US')} GPM</div>
      <label className="tool-field">
        <span>Pump rating</span>
        <input
          className="gpm-slider"
          type="range"
          min={0}
          max={PUMP_RATINGS.length - 1}
          step={1}
          value={index}
          aria-valuemin={0}
          aria-valuemax={PUMP_RATINGS.length - 1}
          aria-valuenow={index}
          aria-valuetext={`${rating} gallons per minute`}
          onChange={event => setRating(PUMP_RATINGS[Number(event.target.value)])}
        />
      </label>
      <div className="gpm-marks" aria-hidden="true">
        {PUMP_RATINGS.map((gpm, mark) => (
          <span key={gpm} className={gpm === rating ? 'on' : undefined} style={{ left: `${(mark / (PUMP_RATINGS.length - 1)) * 100}%` }} />
        ))}
      </div>
      <select className="tool-select" style={{ marginTop: '0.55rem' }} value={rating} aria-label="Pump rating" onChange={event => setRating(Number(event.target.value))}>
        {PUMP_ACCESSORIES.map(item => <option key={item.ratingGpm} value={item.ratingGpm}>{item.ratingGpm.toLocaleString('en-US')} gpm</option>)}
      </select>
      <div className="tool-card pump-schematic" style={{ marginTop: '1rem' }} data-testid="pump-result">
        <PumpSchematic
          suction={row.suction}
          discharge={row.discharge}
          relief={row.mainRelief}
          reliefDischarge={row.reliefDischarge}
          meter={row.meter}
          header={row.headerSupply}
          hoseCount={row.hoseValveCount}
          hoseSize={row.hoseValveSize}
          circ={circ}
        />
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
        <p style={{ marginTop: '0.45rem' }}>Relief valve, relief discharge, meter, and hose-header supply may also be sized under §4.20.2.1, §4.20.6.2, §4.22.2.3, and §4.22.3.4. Circulation relief is 0.75 in through 2,500 gpm and 1 in from 3,000 through 5,000 gpm, per §4.12. Where more than one nonthreaded connection is required (marked *), each outlet needs its own control valve. Other test outlets are allowed when they are approved.</p>
      </div>
    </ToolChrome>
  );
}

