'use client';

import { useState } from 'react';
import ToolChrome from './ToolChrome';
import { PUMP_CITATION } from '@/lib/tools/citations';
import { PUMP_ACCESSORIES, PUMP_RATINGS, circulationRelief, hoseValveLabel, nonthreadedLabel, pumpAccessories } from '@/lib/tools/data/nfpa20-pump';
import PumpSchematic from './PumpSchematic';

function MinusIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round">
      <path d="M5 12h14" />
    </svg>
  );
}

function PlusIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round">
      <path d="M12 5v14M5 12h14" />
    </svg>
  );
}

export default function PumpTool() {
  const [rating, setRating] = useState(250);
  const [hover, setHover] = useState<number | null>(null);
  const [pinned, setPinned] = useState<number | null>(null);
  const row = pumpAccessories(rating)!;
  const index = PUMP_RATINGS.indexOf(rating);
  const last = PUMP_RATINGS.length - 1;
  const circ = circulationRelief(rating);
  const focus = hover ?? pinned;

  const parts: { n: number; name: string; value: string; note: string }[] = [
    { n: 1, name: 'Suction', value: `${row.suction} in`, note: 'NFPA 20 (2025) §4.28 Table 4.28(a). Size the suction run so velocity stays near 15 ft/s at 150% of rated flow.' },
    { n: 2, name: 'Discharge', value: `${row.discharge} in`, note: 'NFPA 20 (2025) §4.28 Table 4.28(a). Discharge pipe, fittings, and the bypass are at least this size.' },
    { n: 3, name: 'Relief valve', value: `${row.mainRelief} in`, note: 'NFPA 20 (2025) §4.28 Table 4.28(a). Minimum nominal size of the main relief valve.' },
    { n: 4, name: 'Relief valve discharge', value: `${row.reliefDischarge} in`, note: 'NFPA 20 (2025) §4.28 Table 4.28(a). Minimum nominal size of the relief discharge, including the cone.' },
    { n: 5, name: 'Meter device', value: `${row.meter} in`, note: 'NFPA 20 (2025) §4.28 Table 4.28(a). Minimum nominal size of the flowmeter device.' },
    { n: 6, name: 'Hose valves', value: `${hoseValveLabel(row)} in`, note: 'NFPA 20 (2025) Table 4.28(a), test header. Count and nominal size of the hose valves.' },
    {
      n: 7,
      name: 'Header nonthreaded connections',
      value: `${nonthreadedLabel(row)} in`,
      note: row.nonthreadedStar
        ? 'NFPA 20 (2025) Table 4.28(a). When more than one nonthreaded outlet is required, each outlet needs its own control valve.'
        : 'NFPA 20 (2025) Table 4.28(a), test header. Count and nominal size of the nonthreaded header connections.',
    },
    { n: 8, name: 'Hose header supply', value: `${row.headerSupply} in`, note: 'NFPA 20 (2025) §4.28 Table 4.28(a). Minimum nominal size of the pipe supplying the hose header.' },
    { n: 9, name: 'Circulation relief', value: `${circ} in`, note: 'NFPA 20 (2025) §4.13.2. ¾ in through 2,500 gpm and 1 in from 3,000 gpm.' },
  ];

  function reveal(part: number) {
    const target = part === 7 ? '8' : String(part);
    const badge = document.querySelector<HTMLElement>(`[data-part="${target}"]`);
    const scroller = badge?.closest('.pump-room-scroll');
    if (!badge || !(scroller instanceof HTMLElement)) return;
    const badgeBox = badge.getBoundingClientRect();
    const frame = scroller.getBoundingClientRect();
    if (badgeBox.left < frame.left || badgeBox.right > frame.right) {
      scroller.scrollBy({ left: badgeBox.left - frame.left - 12, behavior: 'smooth' });
    }
  }

  function toggle(part: number) {
    setPinned(current => (current === part ? null : part));
    reveal(part);
  }

  return (
    <ToolChrome
      path="/tools/fire-pump-sizing"
      kicker="NFPA 20"
      title="Fire Pump Sizing"
      lede="Minimum nominal pipe and outlet sizes for a centrifugal fire pump. The engineer of record still chooses the final sizes. The pump flange can differ from the pipe."
      citation={PUMP_CITATION}
    >
      <section className="tool-card">
        <h2 style={{ fontSize: '1.05rem', fontWeight: 800, marginBottom: '0.85rem' }}>Pump rated flow</h2>
        <div className="gpm-head">
          <button type="button" className="gpm-step" aria-label="Previous rating" disabled={index === 0} onClick={() => setRating(PUMP_RATINGS[Math.max(0, index - 1)])}>
            <MinusIcon />
          </button>
          <p className="gpm-readout" data-testid="pump-gpm" aria-live="polite">{rating.toLocaleString('en-US')} GPM</p>
          <button type="button" className="gpm-step" aria-label="Next rating" disabled={index === last} onClick={() => setRating(PUMP_RATINGS[Math.min(last, index + 1)])}>
            <PlusIcon />
          </button>
        </div>
        <input
          className="gpm-slider"
          type="range"
          min={0}
          max={last}
          step={1}
          value={index}
          aria-label="Rated flow (gpm)"
          aria-valuemin={0}
          aria-valuemax={last}
          aria-valuenow={index}
          aria-valuetext={`${rating} gallons per minute`}
          data-testid="pump-slider"
          onChange={event => setRating(PUMP_RATINGS[Number(event.target.value)])}
        />
        <div className="gpm-scale-scroll">
          <div className="gpm-scale">
            {PUMP_RATINGS.map((gpm, mark) => (
              <button
                key={gpm}
                type="button"
                className={gpm === rating ? 'gpm-tick on' : 'gpm-tick'}
                style={{ left: `${(mark / last) * 100}%` }}
                aria-label={`${gpm} gallons per minute`}
                aria-pressed={gpm === rating}
                onClick={() => setRating(gpm)}
              >
                <i />
                <span>{gpm}</span>
              </button>
            ))}
          </div>
        </div>
        <label className="tool-field">
          <span>Pump rating</span>
          <select className="tool-select gpm-select" value={rating} aria-label="Pump rating" onChange={event => setRating(Number(event.target.value))}>
            {PUMP_ACCESSORIES.map(item => <option key={item.ratingGpm} value={item.ratingGpm}>{item.ratingGpm.toLocaleString('en-US')} gpm</option>)}
          </select>
        </label>
        <p className="trap-hint" style={{ marginTop: '0.75rem' }}>Suction pressure at the flange should not fall below 0 psi at 150% of rated flow. A suction tank may allow a small negative.</p>
      </section>

      <section className="tool-card pump-card">
        <h2>Pump room</h2>
        <p className="pump-swipe">Swipe the schematic sideways to see all of it. Tap a label or a table row to highlight the match.</p>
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
          focus={focus}
          onHover={setHover}
          onToggle={toggle}
        />
        <p className="trap-hint">Minimum sizes in nominal inches, NFPA 20 (2025) Table 4.28(a). The drawing is illustrative and is not to scale. Hover or tap a row to outline the matching label.</p>
      </section>

      <section className="tool-card pump-card" data-testid="pump-result">
        <h2>Minimum sizes</h2>
        <div className="table-scroll">
          <table className="tool-table" data-testid="pump-table">
            <thead>
              <tr><th>#</th><th>Component</th><th style={{ textAlign: 'right' }}>Minimum</th></tr>
            </thead>
            <tbody>
              {parts.map(part => (
                <tr
                  key={part.n}
                  className={focus === part.n ? 'pump-row on' : 'pump-row'}
                  data-testid={`pump-row-${part.n}`}
                  tabIndex={0}
                  aria-pressed={focus === part.n}
                  onPointerEnter={event => { if (event.pointerType === 'mouse') setHover(part.n); }}
                  onPointerLeave={event => { if (event.pointerType === 'mouse') setHover(null); }}
                  onClick={() => toggle(part.n)}
                  onKeyDown={event => {
                    if (event.key === 'Enter' || event.key === ' ') {
                      event.preventDefault();
                      toggle(part.n);
                    }
                  }}
                >
                  <td>{part.n}</td>
                  <td>
                    {part.name}
                    <span className="pump-note">{part.note}</span>
                  </td>
                  <td className="pump-size" data-testid={part.n === 1 ? 'pump-suction' : `pump-part-${part.n}`}>{part.value}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <div className="tool-note" style={{ marginTop: '1rem' }}>
        <p>Sizes in the table are minimums. Suction sizing is generally based on about 15 ft/s at 150 percent of rated capacity.</p>
        <p style={{ marginTop: '0.45rem' }}>Relief valve, relief discharge, meter, and hose-header supply are the Table 4.28(a) minimums. Related installation rules for those pieces are in §4.20 and §4.22. Circulation relief is ¾ in through 2,500 gpm and 1 in from 3,000 through 5,000 gpm, per NFPA 20 (2025) §4.13.2. Where more than one nonthreaded connection is required (marked *), each outlet needs its own control valve. Other approved test outlets are allowed.</p>
      </div>
    </ToolChrome>
  );
}
