/**
 * NFPA 20 (2025) §4.28, Table 4.28(a) — minimum nominal sizes for centrifugal fire pumps.
 * Verified in NFPA LiNK on 2026-12-11. Sizes are inches. An asterisk marks rows where
 * each nonthreaded outlet needs its own control valve.
 */

export type PumpAccessoryRow = {
  ratingGpm: number;
  suction: string;
  discharge: string;
  mainRelief: string;
  reliefDischarge: string;
  meter: string;
  hoseValveCount: number;
  hoseValveSize: string;
  nonthreadedCount: number;
  nonthreadedSize: string;
  nonthreadedStar: boolean;
  headerSupply: string;
};

export const PUMP_SOURCE = {
  standard: 'NFPA 20',
  edition: '2025',
  section: '4.28',
  table: '4.28(a)',
  verifiedOn: '2026-12-11',
};

function row(
  ratingGpm: number,
  suction: string,
  discharge: string,
  mainRelief: string,
  reliefDischarge: string,
  meter: string,
  hoseValveCount: number,
  hoseValveSize: string,
  nonthreadedCount: number,
  nonthreadedSize: string,
  headerSupply: string,
  nonthreadedStar = false,
): PumpAccessoryRow {
  return {
    ratingGpm, suction, discharge, mainRelief, reliefDischarge, meter,
    hoseValveCount, hoseValveSize, nonthreadedCount, nonthreadedSize, nonthreadedStar, headerSupply,
  };
}

export const PUMP_ACCESSORIES: PumpAccessoryRow[] = [
  row(25, '1', '1', '¾', '1', '1¼', 1, '1½', 1, '2½', '1'),
  row(50, '1½', '1¼', '1¼', '1½', '2', 1, '1½', 1, '2½', '1½'),
  row(100, '2', '2', '1½', '2', '2½', 1, '2½', 1, '2½', '2½'),
  row(150, '2½', '2½', '2', '2½', '3', 1, '2½', 1, '2½', '2½'),
  row(200, '3', '3', '2', '2½', '3', 1, '2½', 1, '2½', '2½'),
  row(250, '3½', '3', '2', '2½', '3½', 1, '2½', 1, '2½', '3'),
  row(300, '4', '4', '2½', '3½', '3½', 1, '2½', 1, '2½', '3'),
  row(400, '4', '4', '3', '5', '4', 2, '2½', 1, '5', '4'),
  row(450, '5', '5', '3', '5', '4', 2, '2½', 1, '5', '4'),
  row(500, '5', '5', '3', '5', '5', 2, '2½', 1, '5', '4'),
  row(750, '6', '6', '4', '6', '5', 3, '2½', 1, '5', '6'),
  row(1000, '8', '6', '4', '8', '6', 4, '2½', 1, '5', '6'),
  row(1250, '8', '8', '6', '8', '6', 6, '2½', 1, '5', '8'),
  row(1500, '8', '8', '6', '8', '8', 6, '2½', 1, '5', '8'),
  row(2000, '10', '10', '6', '10', '8', 6, '2½', 2, '5', '8', true),
  row(2500, '10', '10', '6', '10', '8', 8, '2½', 2, '5', '10', true),
  row(3000, '12', '12', '8', '12', '8', 12, '2½', 2, '5', '10', true),
  row(3500, '12', '12', '8', '12', '10', 12, '2½', 3, '5', '12', true),
  row(4000, '14', '12', '8', '14', '10', 16, '2½', 3, '5', '12', true),
  row(4500, '16', '14', '8', '14', '10', 16, '2½', 3, '5', '12', true),
  row(5000, '16', '14', '8', '14', '10', 20, '2½', 3, '5', '12', true),
];

export const PUMP_RATINGS = PUMP_ACCESSORIES.map(item => item.ratingGpm);

export function pumpAccessories(ratingGpm: number): PumpAccessoryRow | undefined {
  return PUMP_ACCESSORIES.find(item => item.ratingGpm === ratingGpm);
}

/** Circulation relief nominal size. ¾ in through 2,500 gpm and 1 in from 3,000 gpm, with NFPA 20 (2025) §4.28 Table 4.28(a). */
export function circulationRelief(ratingGpm: number): string {
  return ratingGpm >= 3000 ? '1' : '¾';
}

export function hoseValveLabel(rowData: PumpAccessoryRow): string {
  return `${rowData.hoseValveCount} — ${rowData.hoseValveSize}`;
}

export function nonthreadedLabel(rowData: PumpAccessoryRow): string {
  return `${rowData.nonthreadedCount} — ${rowData.nonthreadedSize}${rowData.nonthreadedStar ? '*' : ''}`;
}
