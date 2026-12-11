/** NFPA 291 (2025) water-flow helpers. The 0.54 exponent matches Eq. 4.12.1.2. */

export const FLOW_EXP = 0.54;
export const HAZEN_EXP = 1.85;
export const PITOT_COEFFICIENT = 29.84;

export const OUTLET_COEFFICIENTS = [
  { id: 'rounded', c: 0.9, label: 'Smooth and rounded outlet', source: 'Fig. 4.9.1' },
  { id: 'sharp', c: 0.8, label: 'Square and sharp outlet', source: 'Fig. 4.9.1' },
  { id: 'projecting', c: 0.7, label: 'Square outlet projecting into the barrel', source: 'Fig. 4.9.1' },
  { id: 'tube', c: 0.95, label: 'Flow tube or stream straightener', source: '§4.9.2' },
] as const;

export type SupplyInput = { staticPsi: number; residualPsi: number; residualGpm: number };

export const MAX_PRESSURE_PSI = 1000;
export const MAX_FLOW_GPM = 100000;
export const MAX_AXIS_TICKS = 48;

export function supplyError(input: SupplyInput): string | null {
  if (!Number.isFinite(input.staticPsi) || input.staticPsi <= 0 || input.staticPsi > MAX_PRESSURE_PSI) {
    return 'Static pressure must be greater than 0 and at most 1,000 psi.';
  }
  if (!Number.isFinite(input.residualPsi) || input.residualPsi < 0 || input.residualPsi > MAX_PRESSURE_PSI) {
    return 'Residual pressure must be from 0 through 1,000 psi.';
  }
  if (!Number.isFinite(input.residualGpm) || input.residualGpm <= 0 || input.residualGpm > MAX_FLOW_GPM) {
    return 'Residual flow must be greater than 0 and at most 100,000 gpm.';
  }
  if (input.residualPsi >= input.staticPsi) return 'Residual pressure must be lower than static pressure.';
  return null;
}

/** Q(P) = Qr · ((S − P) / (S − R))^0.54 */
export function flowAtPressure(input: SupplyInput, pressurePsi: number): number {
  const drop = input.staticPsi - input.residualPsi;
  const available = input.staticPsi - pressurePsi;
  if (available < 0) return NaN;
  if (available === 0) return 0;
  return input.residualGpm * Math.pow(available / drop, FLOW_EXP);
}

/** P(Q) = S − (S − R) · (Q / Qr)^1.85 */
export function pressureAtFlow(input: SupplyInput, flowGpm: number): number {
  if (flowGpm < 0) return NaN;
  return input.staticPsi - (input.staticPsi - input.residualPsi) * Math.pow(flowGpm / input.residualGpm, HAZEN_EXP);
}

export function flowAtZero(input: SupplyInput): number {
  return flowAtPressure(input, 0);
}

/** Q = 29.84 · c · d² · √p. d in inches, p in psi, Q in gpm. */
export function pitotFlow(coefficient: number, diameterIn: number, pitotPsi: number): number {
  if (pitotPsi < 0 || diameterIn <= 0 || coefficient <= 0) return NaN;
  return PITOT_COEFFICIENT * coefficient * diameterIn * diameterIn * Math.sqrt(pitotPsi);
}

export type PitotOutlet = { coefficient: number; diameterIn: number; pitotPsi: number };

export function pitotTotal(outlets: PitotOutlet[]): number {
  return outlets.reduce((sum, outlet) => {
    const q = pitotFlow(outlet.coefficient, outlet.diameterIn, outlet.pitotPsi);
    return sum + (Number.isFinite(q) ? q : 0);
  }, 0);
}

const AXIS_STEPS = [10, 25, 50, 100, 200, 250, 500, 1000, 2000, 2500, 5000];

export function niceFlowAxis(qMin: number): { max: number; step: number } {
  const finite = Number.isFinite(qMin) ? qMin : 1;
  const target = Math.min(Math.max(finite, 1), MAX_FLOW_GPM * 1.2);
  for (const step of AXIS_STEPS) {
    const max = Math.ceil(target / step) * step;
    if (max / step <= 12) return { max, step };
  }
  let step = AXIS_STEPS[AXIS_STEPS.length - 1];
  let max = Math.ceil(target / step) * step;
  while (max / step > MAX_AXIS_TICKS) step *= 2;
  max = Math.ceil(target / step) * step;
  return { max, step };
}

export function pressureAxisMax(staticPsi: number): { max: number; step: number } {
  const bounded = Math.min(Math.max(Number.isFinite(staticPsi) ? staticPsi : 0, 0), MAX_PRESSURE_PSI);
  let max = Math.ceil((1.08 * bounded) / 10) * 10;
  if (!Number.isFinite(max) || max <= 0) max = 10;
  let step = max > 150 ? 20 : 10;
  while (max / step > MAX_AXIS_TICKS) step *= 2;
  return { max, step };
}

/** Never returns more than MAX_AXIS_TICKS values, even if step is tiny. */
export function axisTicks(max: number, step: number): number[] {
  if (!Number.isFinite(max) || max < 0) return [0];
  const safeStep = Number.isFinite(step) && step > 0 ? Math.max(step, max / MAX_AXIS_TICKS) : Math.max(max, 1);
  const out: number[] = [];
  for (let i = 0; i < MAX_AXIS_TICKS; i += 1) {
    const value = i * safeStep;
    if (value > max + safeStep * 0.001) break;
    out.push(Math.round(value));
  }
  if (out.length === 0) out.push(0);
  return out;
}
