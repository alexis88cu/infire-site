import { roundTo, toFeet } from './format';
import { materialById, sizeByNominal, type PipeSize } from './data/pipe-dimensions';

/** gal/ft = (π/4) · ID² · 12 / 231. ID in inches. */
export const GAL_PER_FT_FACTOR = (Math.PI / 4) * 12 / 231;
export const WATER_LB_PER_GAL = 8.34;
/** Carbon-steel weight, lb/ft, from outside diameter and wall (inches). */
export const STEEL_WEIGHT_FACTOR = 10.6802;

export type PipeSegmentInput = {
  materialId: string;
  nominal: string;
  length: number;
  unit: 'ft' | 'm';
  quantity: number;
  customId?: number;
};

export type PipeSegmentResult = {
  idInches: number;
  lengthFt: number;
  quantity: number;
  galPerFt: number;
  gallonsExact: number;
  gallons: number;
  label: string;
  provisional: boolean;
};

export function gallonsPerFoot(idInches: number): number {
  return GAL_PER_FT_FACTOR * idInches * idInches;
}

export function steelWeightPerFoot(od: number, wall: number): number {
  return STEEL_WEIGHT_FACTOR * wall * (od - wall);
}

export function waterWeightPerFoot(idInches: number): number {
  return gallonsPerFoot(idInches) * WATER_LB_PER_GAL;
}

export function waterFilledSteelWeight(size: PipeSize): number {
  return steelWeightPerFoot(size.od, size.wall) + waterWeightPerFoot(size.id);
}

export function segmentVolume(input: PipeSegmentInput): PipeSegmentResult | { error: string } {
  const qty = input.quantity;
  if (!Number.isFinite(qty) || qty <= 0) return { error: 'Quantity must be greater than zero.' };
  if (!Number.isFinite(input.length) || input.length <= 0) return { error: 'Length must be greater than zero.' };

  const material = materialById(input.materialId);
  if (!material) return { error: 'Choose a pipe material.' };

  let idInches = input.customId;
  let label = 'Custom ID';
  if (material.id === 'custom') {
    if (idInches == null || !Number.isFinite(idInches) || idInches <= 0) {
      return { error: 'Enter an inside diameter greater than zero.' };
    }
    label = `Custom ${idInches} in ID`;
  } else {
    const size = sizeByNominal(material.id, input.nominal);
    if (!size) return { error: 'Choose a nominal size.' };
    idInches = size.id;
    label = `${material.label} ${size.nominal} in`;
  }

  const lengthFt = toFeet(input.length, input.unit);
  const galPerFt = gallonsPerFoot(idInches);
  const gallonsExact = galPerFt * lengthFt * qty;
  return {
    idInches,
    lengthFt: lengthFt * qty,
    quantity: qty,
    galPerFt,
    gallonsExact,
    gallons: roundTo(gallonsExact, 2),
    label,
    provisional: Boolean(material.provisional),
  };
}

export function sumSegments(rows: PipeSegmentResult[]): {
  gallons: number;
  gallonsExact: number;
  liters: number;
  cubicFeet: number;
  lengthFt: number;
  waterLb: number;
} {
  const gallons = roundTo(rows.reduce((sum, row) => sum + row.gallons, 0), 2);
  const gallonsExact = rows.reduce((sum, row) => sum + row.gallonsExact, 0);
  const lengthFt = rows.reduce((sum, row) => sum + row.lengthFt, 0);
  return {
    gallons,
    gallonsExact,
    liters: gallonsExact * 3.785411784,
    cubicFeet: gallonsExact / 7.48052,
    lengthFt,
    waterLb: gallonsExact * WATER_LB_PER_GAL,
  };
}
