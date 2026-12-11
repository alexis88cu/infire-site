export type AffinityInput = {
  n1: number;
  n2: number;
  q1: number;
  h1: number;
  bhp1?: number | null;
  /** Impeller diameters. Omit either one to skip the diameter ratio. */
  d1?: number | null;
  d2?: number | null;
};

export type AffinityResult = {
  speedRatio: number;
  diameterRatio: number;
  ratio: number;
  q2: number;
  h2: number;
  bhp2: number | null;
  qChange: number;
  hChange: number;
  bhpChange: number | null;
  wideRatio: boolean;
};

export function affinity(input: AffinityInput): AffinityResult | { error: string } {
  const { n1, n2, q1, h1 } = input;
  if (!Number.isFinite(n1) || n1 <= 0 || !Number.isFinite(n2) || n2 <= 0) {
    return { error: 'Both speeds must be greater than zero.' };
  }
  if (!Number.isFinite(q1) || q1 < 0 || !Number.isFinite(h1) || h1 < 0) {
    return { error: 'Flow and head cannot be negative.' };
  }
  let diameterRatio = 1;
  const usingDiameter = (input.d1 != null && input.d1 > 0) || (input.d2 != null && input.d2 > 0);
  if (usingDiameter) {
    if (input.d1 == null || input.d2 == null || input.d1 <= 0 || input.d2 <= 0) {
      return { error: 'Enter both impeller diameters, or leave both blank.' };
    }
    diameterRatio = input.d2 / input.d1;
  }
  const speedRatio = n2 / n1;
  const ratio = speedRatio * diameterRatio;
  const q2 = q1 * ratio;
  const h2 = h1 * ratio * ratio;
  let bhp2: number | null = null;
  if (input.bhp1 != null && Number.isFinite(input.bhp1)) {
    if (input.bhp1 < 0) return { error: 'Power cannot be negative.' };
    bhp2 = input.bhp1 * ratio * ratio * ratio;
  }
  const change = (next: number, prev: number) => (prev === 0 ? 0 : ((next - prev) / prev) * 100);
  return {
    speedRatio,
    diameterRatio,
    ratio,
    q2,
    h2,
    bhp2,
    qChange: change(q2, q1),
    hChange: change(h2, h1),
    bhpChange: bhp2 == null || input.bhp1 == null ? null : change(bhp2, input.bhp1),
    wideRatio: Math.abs(ratio - 1) > 0.2,
  };
}

/** psi × 2.31 = feet of water, at the usual fire-pump conversion. */
export const FT_PER_PSI = 2.31;

export function psiToFeet(psi: number): number {
  return psi * FT_PER_PSI;
}

export function feetToPsi(feet: number): number {
  return feet / FT_PER_PSI;
}
