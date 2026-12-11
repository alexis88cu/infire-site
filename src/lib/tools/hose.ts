import { HOSE_GPM, HOSE_PRESETS, type HosePreset, type HoseType } from './data/hose-chart';

export type HoseReading = { type: HoseType | 'none'; psi: number };

export type HoseRowResult = {
  gpm: number;
  noData: boolean;
  empty: boolean;
};

export function hoseFlow(type: HoseType | 'none', psi: number): HoseRowResult {
  if (type === 'none') return { gpm: 0, noData: false, empty: true };
  if (!Number.isFinite(psi) || psi < 0 || psi > 90) return { gpm: 0, noData: true, empty: false };
  if (psi === 0) return { gpm: 0, noData: false, empty: false };
  const whole = Math.round(psi);
  const table = HOSE_GPM[type];
  const exact = Number.isInteger(psi) ? table[psi] : null;
  if (Number.isInteger(psi)) {
    if (exact == null) return { gpm: 0, noData: true, empty: false };
    return { gpm: exact, noData: false, empty: false };
  }
  const low = Math.floor(psi);
  const high = Math.ceil(psi);
  const a = table[low];
  const b = table[high];
  if (a == null || b == null) return { gpm: 0, noData: true, empty: false };
  const gpm = a + (b - a) * (psi - low);
  return { gpm, noData: false, empty: false };
}

export function hoseTotals(rows: HoseReading[], ratingGpm: number): {
  total: number;
  percent: number | null;
  blocked: boolean;
} {
  let total = 0;
  let blocked = false;
  for (const row of rows) {
    const result = hoseFlow(row.type, row.psi);
    if (result.noData) blocked = true;
    else total += result.gpm;
  }
  const percent = !blocked && ratingGpm > 0 ? Math.round((total * 100) / ratingGpm) : null;
  return { total: blocked ? 0 : total, percent, blocked };
}

export function presetFor(ratingGpm: number, percent: 75 | 100 | 125 | 150): HosePreset[] | null {
  const group = HOSE_PRESETS[ratingGpm];
  if (!group) return null;
  return group[percent] ?? null;
}
