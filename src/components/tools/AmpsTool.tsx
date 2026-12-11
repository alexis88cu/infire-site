'use client';

import { useMemo, useState } from 'react';
import ToolChrome, { Field } from './ToolChrome';
import { AMPS_CITATION } from '@/lib/tools/citations';
import { MOTOR_TABLES } from '@/lib/tools/data/nec-motors';
import { firePumpAmps } from '@/lib/tools/amps';
import { formatNumber } from '@/lib/tools/format';

export default function AmpsTool() {
  const [phases, setPhases] = useState<1 | 3>(3);
  const [volts, setVolts] = useState(460);
  const [hp, setHp] = useState(50);

  const voltages = MOTOR_TABLES.filter(table => table.phases === phases);
  const motors = voltages.find(table => table.volts === volts)?.motors ?? voltages[0]?.motors ?? [];
  const result = useMemo(() => firePumpAmps(phases, volts, hp), [hp, phases, volts]);

  function changePhase(next: 1 | 3) {
    const table = MOTOR_TABLES.find(item => item.phases === next)!;
    setPhases(next);
    setVolts(table.volts);
    setHp(table.motors.find(item => item.hp === 50)?.hp ?? table.motors[0].hp);
  }

  return (
    <ToolChrome
      path="/tools/amps-calculator"
      kicker="NEC 2026"
      title="Fire Pump Amps"
      lede="Full-load and locked-rotor current for the motor, then the minimum 75 °C copper and aluminum conductors. Across-the-line sizing is 125 percent of full-load current. For a three-phase wye-start, delta-run motor, the conductors between the controller and the motor are 72 percent. The line side of the controller stays at 125 percent."
      citation={AMPS_CITATION}
    >
      <div className="tool-grid">
        <Field label="Phases">
          <select className="tool-select" value={phases} onChange={event => changePhase(Number(event.target.value) as 1 | 3)}>
            <option value={3}>3 phase</option>
            <option value={1}>1 phase</option>
          </select>
        </Field>
        <Field label="Volts">
          <select className="tool-select" value={volts} onChange={event => {
            const nextVolts = Number(event.target.value);
            const table = MOTOR_TABLES.find(item => item.phases === phases && item.volts === nextVolts)!;
            setVolts(nextVolts);
            if (!table.motors.some(item => item.hp === hp)) setHp(table.motors[0].hp);
          }}>
            {voltages.map(table => <option key={table.volts} value={table.volts}>{table.volts} V</option>)}
          </select>
        </Field>
        <Field label="Rated horsepower">
          <select className="tool-select" value={hp} onChange={event => setHp(Number(event.target.value))}>
            {motors.map(motor => <option key={motor.hp} value={motor.hp}>{motor.hp} HP</option>)}
          </select>
        </Field>
      </div>
      {'error' in result ? <p className="tool-error" style={{ marginTop: '1rem' }}>{result.error}</p> : (
        <div className="tool-grid" style={{ marginTop: '1rem' }} data-testid="amps-result">
          <div className="tool-card">
            <div className="tool-unit">Full-load current · Table {phases === 3 ? '430.250' : '430.248'}</div>
            <p className="tool-stat" data-testid="amps-flc">{formatNumber(result.flc, result.flc % 1 ? 1 : 0)} A</p>
            <div className="tool-unit" style={{ marginTop: '0.7rem' }}>Locked-rotor current · Table {phases === 3 ? '430.251(B)' : '430.251(A)'}</div>
            <p className="tool-stat">{formatNumber(result.lrc, result.lrc % 1 ? 1 : 0)} A</p>
          </div>
          <div className="tool-card">
            <div className="tool-unit">Across-the-line · 125% · §695.7(B)(1)</div>
            <p className="tool-stat">{formatNumber(result.acrossTheLine, 1)} A</p>
            <p style={{ marginTop: '0.45rem' }}>Copper {result.lineCopper?.size ?? 'Exceeds table — consult the engineer'} ({result.lineCopper?.cu ?? '—'} A)</p>
            <p>Aluminum {result.lineAluminum?.size ?? 'Exceeds table — consult the engineer'} ({result.lineAluminum?.al ?? '—'} A)</p>
          </div>
          {result.wyeDelta != null ? (
            <div className="tool-card">
              <div className="tool-unit">Wye-delta, controller to motor · 72% · §430.22(C)</div>
              <p className="tool-stat">{formatNumber(result.wyeDelta, 1)} A</p>
              <p style={{ marginTop: '0.45rem' }}>Copper {result.wyeCopper?.size} ({result.wyeCopper?.cu} A)</p>
              <p>Aluminum {result.wyeAluminum?.size} ({result.wyeAluminum?.al} A)</p>
            </div>
          ) : null}
        </div>
      )}
      <p className="tool-note" style={{ marginTop: '1rem' }}>
        Conductors are the smallest size in the 75 °C column of Table 310.16 (THW, THWN, and similar) whose ampacity meets the required amperes. Ambient temperature, bundling, and terminal-temperature limits are not applied. 200 V is not 208 V. Also check voltage drop under the adopted code. Locked-rotor current is the code value paired with these full-load rows; the Dec 11, 2026 LiNK pass spot-checked the 460 V full-load column.
      </p>
    </ToolChrome>
  );
}
