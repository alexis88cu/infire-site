/**
 * Pump test header hydraulics.
 *
 * The loss total follows the method in NFPA 20 (2025) §4.22.3.4(3) and
 * Annex A Figure A.4.22.3.4(3): pipe friction, hose friction, hose-valve
 * friction, Pitot pressure, and elevation. Coefficients match the office
 * workbook (Hazen–Williams 4.52, Pitot constant 29.83, 0.433 psi/ft).
 * NFPA 291 (2025) §4.9.3 publishes 29.84; this tool keeps 29.83 so a
 * workbook check lands on the same Pitot pressure.
 */

import {
  FITTING_ITEMS,
  fittingEquivalent,
  hoseValveDiameter,
  hoseValveEquivalent,
  insideDiameter,
  pumpRow,
  type FittingId,
  type PipeSchedule,
  type TestHeaderPump,
} from './data/test-header-tables';

export type CustomFitting = {
  name: string;
  qty: number;
  equivFt: number;
};

export type TestHeaderInput = {
  pumpGpm: number;
  /** Null when the engineer leaves rated pressure blank. It never enters the loss total. */
  ratedPressurePsi: number | null;
  nozzleCoefficient: number;
  nozzleDiameterIn: number;
  pipeSizeIn: number;
  schedule: PipeSchedule;
  cFactor: number;
  quantities: Partial<Record<FittingId, number>>;
  custom: CustomFitting[];
  pipeLengthFt: number;
  hoseLengthFt: number;
  hoseStreams: number;
  hoseValveSize: number;
  pumpElevationFt: number;
  headerElevationFt: number;
};

export type FittingLine = {
  id: string;
  group: string;
  name: string;
  nominalIn: number;
  qty: number;
  unitFt: number | null;
  totalFt: number;
  directionChange: boolean;
};

export type PressureStatus = 'pass' | 'caution' | 'exceeds' | 'unrated';

export type TestHeaderResult = {
  pump: TestHeaderPump;
  lines: FittingLine[];
  fittingEquivFt: number;
  pipeLengthFt: number;
  totalEquivalentFt: number;
  directionChanges: number;
  lengthTriggersStepUp: boolean;
  fittingsTriggerStepUp: boolean;
  stepUpTriggered: boolean;
  maxTestFlowGpm: number;
  insideDiameterIn: number;
  diameterSource: 'workbook' | 'astm';
  pipeLossPerFt: number;
  pipeLossPsi: number;
  hoseStreams: number;
  hoseValveSize: number;
  hoseLengthFt: number;
  flowPerHoseGpm: number;
  hoseLossPsi: number;
  /** True when the hose is 1½ in. The factor 2 is the 2½ in. example factor. */
  hoseFactorIsForTwoAndHalf: boolean;
  valveEquivFt: number;
  valveIdIn: number;
  valveLossPerFt: number;
  valveLossPsi: number;
  pitotPsi: number;
  elevationPsi: number;
  requiredPsi: number;
  ratedPressurePsi: number | null;
  pressureAt150Psi: number | null;
  marginAt150Psi: number | null;
  status: PressureStatus;
  nozzleDiameterIn: number;
  nozzleCoefficient: number;
  cFactor: number;
  schedule: PipeSchedule;
  pipeSizeIn: number;
  pumpElevationFt: number;
  headerElevationFt: number;
};

export type TestHeaderError = { error: string };

const HAZEN = 4.52;
/** Workbook Pitot constant. Not the 29.84 coefficient in NFPA 291. */
export const PITOT_CONSTANT = 29.83;
/** 2½ in. hose factor used by the annex example: 2 × (q/100)² × (L/100). */
export const HOSE_FRICTION_FACTOR = 2;
const PSI_PER_FOOT = 0.433;

export function hazenPsiPerFt(flowGpm: number, cFactor: number, idIn: number): number {
  return (HAZEN * flowGpm ** 1.85) / (cFactor ** 1.85 * idIn ** 4.87);
}

export function pitotPressure(flowGpm: number, coefficient: number, nozzleIn: number): number {
  return (flowGpm / (PITOT_CONSTANT * coefficient * nozzleIn ** 2)) ** 2;
}

function customTurns(name: string): boolean {
  return /\b(ell|elbows?|tees?|bends?|bull)\b/i.test(name);
}

function bad(label: string): TestHeaderError {
  return { error: label };
}

export function calculateTestHeader(input: TestHeaderInput): TestHeaderResult | TestHeaderError {
  const pump = pumpRow(input.pumpGpm);
  if (!pump) return bad('Choose a pump rating from NFPA 20 Table 4.28(a).');

  const diameter = insideDiameter(input.pipeSizeIn, input.schedule);
  if (!diameter || !(diameter.idIn > 0)) return bad('Choose a pipe size that has an inside diameter.');

  if (!(input.cFactor > 0) || !Number.isFinite(input.cFactor)) return bad('C-factor must be a number greater than zero.');
  if (!(input.nozzleCoefficient > 0) || !Number.isFinite(input.nozzleCoefficient)) return bad('Nozzle coefficient must be a number greater than zero.');
  if (!(input.nozzleDiameterIn > 0) || !Number.isFinite(input.nozzleDiameterIn)) return bad('Nozzle size must be greater than zero.');
  if (!(input.hoseStreams > 0) || !Number.isFinite(input.hoseStreams)) return bad('The number of hose streams must be greater than zero.');
  if (!(input.hoseValveSize > 0) || !Number.isFinite(input.hoseValveSize)) return bad('Hose valve size must be greater than zero.');
  if (!Number.isFinite(input.pipeLengthFt) || input.pipeLengthFt < 0) return bad('Pipe length cannot be negative.');
  if (!Number.isFinite(input.hoseLengthFt) || input.hoseLengthFt < 0) return bad('Hose length cannot be negative.');
  if (!Number.isFinite(input.pumpElevationFt) || !Number.isFinite(input.headerElevationFt)) return bad('Enter both elevations in feet.');
  if (input.ratedPressurePsi != null && (!(input.ratedPressurePsi > 0) || !Number.isFinite(input.ratedPressurePsi))) {
    return bad('Rated pressure is optional. Leave it blank, or enter a pressure greater than zero. It does not change the required discharge pressure.');
  }

  const lines: FittingLine[] = [];
  let fittingEquivFt = 0;
  let directionChanges = 0;

  for (const item of FITTING_ITEMS) {
    const qty = input.quantities[item.id] ?? 0;
    if (!Number.isFinite(qty) || qty < 0) return bad(`Quantity for ${item.label} cannot be negative.`);
    const unitFt = fittingEquivalent(item.id, input.pipeSizeIn);
    const enabled = unitFt != null;
    const totalFt = enabled ? qty * unitFt : 0;
    fittingEquivFt += totalFt;
    if (item.turns && enabled && qty > 0) directionChanges += qty;
    lines.push({
      id: item.id,
      group: item.group,
      name: item.label,
      nominalIn: input.pipeSizeIn,
      qty,
      unitFt,
      totalFt,
      directionChange: item.turns && enabled,
    });
  }

  for (let index = 0; index < input.custom.length; index += 1) {
    const row = input.custom[index];
    const name = row.name.trim();
    if (!Number.isFinite(row.qty) || row.qty < 0) return bad(`Quantity for custom fitting ${index + 1} cannot be negative.`);
    if (!Number.isFinite(row.equivFt) || row.equivFt < 0) return bad(`Equivalent length for custom fitting ${index + 1} cannot be negative.`);
    const totalFt = row.qty * row.equivFt;
    fittingEquivFt += totalFt;
    const turns = customTurns(name) && row.qty > 0;
    if (turns) directionChanges += row.qty;
    if (row.qty > 0 || name || row.equivFt > 0) {
      lines.push({
        id: `custom-${index + 1}`,
        group: 'Custom',
        name: name || `Custom fitting ${index + 1}`,
        nominalIn: input.pipeSizeIn,
        qty: row.qty,
        unitFt: row.equivFt,
        totalFt,
        directionChange: turns,
      });
    }
  }

  const totalEquivalentFt = fittingEquivFt + input.pipeLengthFt;
  const maxTestFlowGpm = input.pumpGpm * 1.5;
  const pipeLossPerFt = hazenPsiPerFt(maxTestFlowGpm, input.cFactor, diameter.idIn);
  const pipeLossPsi = totalEquivalentFt * pipeLossPerFt;
  const flowPerHoseGpm = maxTestFlowGpm / input.hoseStreams;
  const hoseLossPsi = HOSE_FRICTION_FACTOR * (flowPerHoseGpm / 100) ** 2 * (input.hoseLengthFt / 100);
  const valveEquivFt = hoseValveEquivalent(input.hoseValveSize);
  const valveIdIn = hoseValveDiameter(input.hoseValveSize);
  const valveLossPerFt = hazenPsiPerFt(flowPerHoseGpm, input.cFactor, valveIdIn);
  const valveLossPsi = valveEquivFt * valveLossPerFt;
  const pitotPsi = pitotPressure(flowPerHoseGpm, input.nozzleCoefficient, input.nozzleDiameterIn);
  const elevationPsi = (input.headerElevationFt - input.pumpElevationFt) * PSI_PER_FOOT;
  const requiredPsi = pipeLossPsi + hoseLossPsi + valveLossPsi + pitotPsi + elevationPsi;

  const values = [pipeLossPerFt, pipeLossPsi, hoseLossPsi, valveLossPerFt, valveLossPsi, pitotPsi, elevationPsi, requiredPsi, totalEquivalentFt];
  if (values.some(value => !Number.isFinite(value))) return bad('The calculation did not produce a finite pressure. Check the pipe size, C-factor, and nozzle.');

  const rated = input.ratedPressurePsi;
  const pressureAt150Psi = rated == null ? null : rated * 0.65;
  const marginAt150Psi = pressureAt150Psi == null ? null : pressureAt150Psi - requiredPsi;
  let status: PressureStatus = 'unrated';
  if (pressureAt150Psi != null && rated != null) {
    if (requiredPsi <= pressureAt150Psi) status = 'pass';
    else if (requiredPsi <= rated) status = 'caution';
    else status = 'exceeds';
  }

  return {
    pump,
    lines,
    fittingEquivFt,
    pipeLengthFt: input.pipeLengthFt,
    totalEquivalentFt,
    directionChanges,
    lengthTriggersStepUp: input.pipeLengthFt > 15,
    fittingsTriggerStepUp: directionChanges > 4,
    stepUpTriggered: input.pipeLengthFt > 15 || directionChanges > 4,
    maxTestFlowGpm,
    insideDiameterIn: diameter.idIn,
    diameterSource: diameter.source,
    pipeLossPerFt,
    pipeLossPsi,
    hoseStreams: input.hoseStreams,
    hoseValveSize: input.hoseValveSize,
    hoseLengthFt: input.hoseLengthFt,
    flowPerHoseGpm,
    hoseLossPsi,
    hoseFactorIsForTwoAndHalf: input.hoseValveSize <= 1.5,
    valveEquivFt,
    valveIdIn,
    valveLossPerFt,
    valveLossPsi,
    pitotPsi,
    elevationPsi,
    requiredPsi,
    ratedPressurePsi: rated,
    pressureAt150Psi,
    marginAt150Psi,
    status,
    nozzleDiameterIn: input.nozzleDiameterIn,
    nozzleCoefficient: input.nozzleCoefficient,
    cFactor: input.cFactor,
    schedule: input.schedule,
    pipeSizeIn: input.pipeSizeIn,
    pumpElevationFt: input.pumpElevationFt,
    headerElevationFt: input.headerElevationFt,
  };
}

export function isTestHeaderError(value: TestHeaderResult | TestHeaderError): value is TestHeaderError {
  return 'error' in value;
}

const ZERO_QTY: Record<FittingId, number> = {
  'screwed-45': 0,
  'screwed-90': 0,
  'screwed-tee': 0,
  'valve-bfly': 0,
  'valve-gate': 0,
  'valve-check': 0,
  'std-45': 0,
  'std-90': 0,
  'std-tee': 0,
  'fl-45': 0,
  'fl-90': 0,
  'fl-tee': 0,
};

/** Office-workbook example: 1,000 gpm, 6 in. Schedule 40, 15 Firelock 90° elbows, 5 Firelock branch tees. */
export const EXAMPLE_INPUT: TestHeaderInput = {
  pumpGpm: 1000,
  ratedPressurePsi: 270,
  nozzleCoefficient: 0.97,
  nozzleDiameterIn: 1.75,
  pipeSizeIn: 6,
  schedule: 'sch40',
  cFactor: 120,
  quantities: { ...ZERO_QTY, 'fl-90': 15, 'fl-tee': 5 },
  custom: [
    { name: '', qty: 0, equivFt: 0 },
    { name: '', qty: 0, equivFt: 0 },
    { name: '', qty: 0, equivFt: 0 },
  ],
  pipeLengthFt: 200,
  hoseLengthFt: 100,
  hoseStreams: 4,
  hoseValveSize: 2.5,
  pumpElevationFt: 22,
  headerElevationFt: 24,
};

export function emptyQuantities(): Record<FittingId, number> {
  return { ...ZERO_QTY };
}
