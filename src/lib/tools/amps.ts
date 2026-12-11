import { AMPACITY_75C, motorPoint, type ConductorSize, type MotorPoint } from './data/nec-motors';

export type Metal = 'cu' | 'al';

/** Round up to the next 0.1 A. Values already on a tenth stay put. */
export function roundUpTenth(amps: number): number {
  return Math.ceil(amps * 10 - 1e-9) / 10;
}

export function selectConductor(amps: number, metal: Metal): ConductorSize | null {
  for (const size of AMPACITY_75C) {
    const ampacity = metal === 'cu' ? size.cu : size.al;
    if (ampacity != null && ampacity >= amps - 1e-9) return size;
  }
  return null;
}

export type AmpsResult = {
  motor: MotorPoint;
  flc: number;
  lrc: number;
  acrossTheLine: number;
  wyeDelta: number | null;
  lineCopper: ConductorSize | null;
  lineAluminum: ConductorSize | null;
  wyeCopper: ConductorSize | null;
  wyeAluminum: ConductorSize | null;
};

export function firePumpAmps(phases: 1 | 3, volts: number, hp: number): AmpsResult | { error: string } {
  const motor = motorPoint(phases, volts, hp);
  if (!motor) return { error: 'That horsepower is not in the table for this voltage.' };
  const acrossTheLine = roundUpTenth(motor.flc * 1.25);
  const wyeDelta = phases === 3 ? roundUpTenth(motor.flc * 0.72) : null;
  return {
    motor,
    flc: motor.flc,
    lrc: motor.lrc,
    acrossTheLine,
    wyeDelta,
    lineCopper: selectConductor(acrossTheLine, 'cu'),
    lineAluminum: selectConductor(acrossTheLine, 'al'),
    wyeCopper: wyeDelta == null ? null : selectConductor(wyeDelta, 'cu'),
    wyeAluminum: wyeDelta == null ? null : selectConductor(wyeDelta, 'al'),
  };
}
