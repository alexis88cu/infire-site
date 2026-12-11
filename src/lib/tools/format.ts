/** Shared display rounding for the engineering tools. */

export function roundTo(value: number, digits: number): number {
  if (!Number.isFinite(value)) return value;
  const p = 10 ** digits;
  return Math.round(value * p + Math.sign(value) * 1e-8) / p;
}

export function formatNumber(value: number, digits: number): string {
  if (!Number.isFinite(value)) return '—';
  return roundTo(value, digits).toLocaleString('en-US', {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });
}

export function formatInt(value: number): string {
  if (!Number.isFinite(value)) return '—';
  return Math.round(value).toLocaleString('en-US');
}

/** GPM display that keeps 37.5 as 37.5. Whole numbers stay whole. */
export function formatFlow(value: number): string {
  if (!Number.isFinite(value)) return '—';
  if (Math.abs(value - roundTo(value, 0)) < 1e-6) return formatNumber(value, 0);
  if (Math.abs(value - roundTo(value, 1)) < 1e-6) return formatNumber(value, 1);
  if (Math.abs(value - roundTo(value, 2)) < 1e-6) return formatNumber(value, 2);
  return formatNumber(value, 3);
}

/** Feet from a length the user typed in feet or metres. */
export function toFeet(value: number, unit: 'ft' | 'm'): number {
  return unit === 'm' ? value * 3.280839895013123 : value;
}

const IN_PER: Record<string, number> = {
  in: 1,
  ft: 12,
  yd: 36,
  mm: 1 / 25.4,
  cm: 1 / 2.54,
  m: 1000 / 25.4,
};

export const LENGTH_UNITS = ['in', 'ft', 'yd', 'mm', 'cm', 'm'] as const;
export type LengthUnit = (typeof LENGTH_UNITS)[number];

export function toInches(value: number, unit: LengthUnit | '%'): number {
  if (unit === '%') return value;
  const factor = IN_PER[unit];
  if (!factor) throw new Error(`Unknown unit ${unit}`);
  return value * factor;
}

/** "3 1/2", "3/4", "3.5", or "4". Empty string is null. */
export function parseMeasure(input: string): number | null {
  const s = input.trim();
  if (!s) return null;
  const mixed = s.match(/^(-?\d+)\s+(\d+)\s*\/\s*(\d+)$/);
  if (mixed) {
    const denom = Number(mixed[3]);
    if (!denom) return null;
    const sign = Number(mixed[1]) < 0 ? -1 : 1;
    return Number(mixed[1]) + sign * (Number(mixed[2]) / denom);
  }
  const frac = s.match(/^(-?\d+)\s*\/\s*(\d+)$/);
  if (frac) {
    const denom = Number(frac[2]);
    if (!denom) return null;
    return Number(frac[1]) / denom;
  }
  const n = Number(s.replace(/,/g, ''));
  return Number.isFinite(n) ? n : null;
}
