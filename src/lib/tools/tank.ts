import { toInches, type LengthUnit } from './format';

export const IN3_PER_GAL = 231;
export const IN3_PER_FT3 = 1728;
export const LITER_PER_GAL = 3.785411784;
export const LITER_PER_IMP_GAL = 4.54609;

const PI = Math.PI;

export type TankShape =
  | 'cyl_h'
  | 'cyl_v'
  | 'rect'
  | 'oval_h'
  | 'oval_v'
  | 'cap_h'
  | 'cap_v'
  | 'ell_h'
  | 'dish_h'
  | 'ellipse';

export type TankDims = {
  l?: number;
  dia?: number;
  h?: number;
  w?: number;
  a?: number;
  f?: number;
};

export type VolumeSet = {
  cubicInches: number;
  gallons: number;
  quarts: number;
  imperialGallons: number;
  liters: number;
  cubicMeters: number;
  cubicFeet: number;
};

export const TANK_SHAPES: { id: TankShape; label: string; fields: ('l' | 'dia' | 'h' | 'w' | 'a')[] }[] = [
  { id: 'cyl_h', label: 'Horizontal cylinder (flat heads)', fields: ['l', 'dia'] },
  { id: 'cyl_v', label: 'Vertical cylinder (flat heads)', fields: ['h', 'dia'] },
  { id: 'rect', label: 'Rectangle', fields: ['h', 'w', 'l'] },
  { id: 'oval_h', label: 'Horizontal oval (stadium, flat heads)', fields: ['h', 'w', 'l'] },
  { id: 'oval_v', label: 'Vertical oval (stadium, flat heads)', fields: ['h', 'w', 'l'] },
  { id: 'cap_h', label: 'Horizontal capsule (hemispherical heads)', fields: ['a', 'dia'] },
  { id: 'cap_v', label: 'Vertical capsule (hemispherical heads)', fields: ['a', 'dia'] },
  { id: 'ell_h', label: 'Horizontal 2:1 elliptical heads', fields: ['a', 'dia'] },
  { id: 'dish_h', label: 'Horizontal dish ends', fields: ['a', 'dia'] },
  { id: 'ellipse', label: 'Horizontal ellipse (flat heads)', fields: ['h', 'w', 'l'] },
];

export const FIELD_LABELS: Record<'l' | 'dia' | 'h' | 'w' | 'a', string> = {
  l: 'Length (l)',
  dia: 'Diameter (d)',
  h: 'Height (h)',
  w: 'Width (w)',
  a: 'Side length (a)',
};

/** Circular segment area, radius r, filled from the bottom to depth f. */
export function segmentArea(r: number, f: number): number {
  const depth = Math.max(0, Math.min(2 * r, f));
  if (depth <= 0) return 0;
  if (depth >= 2 * r) return PI * r * r;
  const m = Math.abs(r - depth);
  const theta = 2 * Math.acos(m / r);
  const small = 0.5 * r * r * (theta - Math.sin(theta));
  return depth < r ? small : PI * r * r - small;
}

export function sphereCap(R: number, f: number): number {
  return (PI / 3) * f * f * (3 * R - f);
}

export function verticalSpan(shape: TankShape, d: TankDims): number {
  const dia = d.dia ?? 0;
  const h = d.h ?? 0;
  const a = d.a ?? 0;
  if (shape === 'cyl_h' || shape === 'cap_h' || shape === 'ell_h' || shape === 'dish_h') return dia;
  if (shape === 'cap_v') return dia + a;
  return h;
}

export function tankCubicInches(shape: TankShape, d: TankDims): { total: number; fill: number | null } {
  const l = d.l ?? 0;
  const dia = d.dia ?? 0;
  const h = d.h ?? 0;
  const w = d.w ?? 0;
  const a = d.a ?? 0;
  const r = dia / 2;
  const span = verticalSpan(shape, d);
  const hasFill = d.f != null && Number.isFinite(d.f);
  const f = hasFill ? Math.max(0, Math.min(span, d.f as number)) : 0;

  let total = 0;
  let fill = 0;

  switch (shape) {
    case 'cyl_h':
      total = PI * r * r * l;
      fill = segmentArea(r, f) * l;
      break;
    case 'cyl_v':
      total = PI * r * r * h;
      fill = PI * r * r * Math.min(f, h);
      break;
    case 'rect':
      total = l * w * h;
      fill = l * w * Math.min(f, h);
      break;
    case 'oval_h': {
      const rr = h / 2;
      const aa = w - h;
      total = (PI * rr * rr + 2 * rr * aa) * l;
      fill = (segmentArea(rr, f) + aa * Math.min(f, h)) * l;
      break;
    }
    case 'oval_v': {
      const rr = w / 2;
      const aa = h - w;
      const area = (ff: number) => {
        if (ff <= rr) return segmentArea(rr, ff);
        if (ff <= rr + aa) return (PI * rr * rr) / 2 + (ff - rr) * 2 * rr;
        return PI * rr * rr + 2 * rr * aa - segmentArea(rr, h - ff);
      };
      total = (PI * rr * rr + 2 * rr * aa) * l;
      fill = area(Math.min(f, h)) * l;
      break;
    }
    case 'cap_h':
      total = PI * r * r * ((4 / 3) * r + a);
      fill = segmentArea(r, f) * a + sphereCap(r, Math.min(f, dia));
      break;
    case 'cap_v': {
      const V = PI * r * r * ((4 / 3) * r + a);
      const H = dia + a;
      const ff = Math.min(f, H);
      total = V;
      fill = ff <= r
        ? sphereCap(r, ff)
        : ff <= r + a
          ? (2 / 3) * PI * r * r * r + PI * r * r * (ff - r)
          : V - sphereCap(r, H - ff);
      break;
    }
    case 'ell_h':
      total = PI * r * r * a + (PI * dia * dia * dia) / 12;
      fill = segmentArea(r, f) * a + 0.5 * sphereCap(r, Math.min(f, dia));
      break;
    case 'dish_h': {
      const R = dia;
      const H = R - Math.sqrt(R * R - r * r);
      const head = (PI * H * (3 * r * r + H * H)) / 6;
      const headFillBoth = sphereCap(r, Math.min(f, dia)) * (2 * head) / ((4 / 3) * PI * r * r * r);
      total = PI * r * r * a + 2 * head;
      fill = segmentArea(r, f) * a + headFillBoth;
      break;
    }
    case 'ellipse': {
      const b = h / 2;
      const c = w / 2;
      total = PI * b * c * l;
      fill = (c / b) * segmentArea(b, f) * l;
      break;
    }
    default:
      total = 0;
      fill = 0;
  }

  return { total, fill: hasFill ? fill : null };
}

export function volumesFromCubicInches(cubicInches: number): VolumeSet {
  const gallons = cubicInches / IN3_PER_GAL;
  const liters = gallons * LITER_PER_GAL;
  return {
    cubicInches,
    gallons,
    quarts: gallons * 4,
    imperialGallons: liters / LITER_PER_IMP_GAL,
    liters,
    cubicMeters: liters / 1000,
    cubicFeet: cubicInches / IN3_PER_FT3,
  };
}

export function tankError(shape: TankShape, dims: TankDims): string | null {
  const need = TANK_SHAPES.find(item => item.id === shape)?.fields ?? [];
  for (const key of need) {
    const value = dims[key];
    if (value == null || !Number.isFinite(value) || value <= 0) {
      return `Enter a ${FIELD_LABELS[key].toLowerCase()} greater than zero.`;
    }
  }
  if (shape === 'oval_h' && (dims.w ?? 0) <= (dims.h ?? 0)) {
    return 'A horizontal oval needs the width greater than the height.';
  }
  if (shape === 'oval_v' && (dims.h ?? 0) <= (dims.w ?? 0)) {
    return 'A vertical oval needs the height greater than the width.';
  }
  if (dims.f != null && (!Number.isFinite(dims.f) || dims.f < 0)) {
    return 'Filled depth cannot be negative.';
  }
  return null;
}

export function resolveFillInches(
  raw: number | null,
  unit: LengthUnit | '%',
  spanInches: number,
): number | undefined {
  if (raw == null) return undefined;
  if (unit === '%') return (raw / 100) * spanInches;
  return toInches(raw, unit);
}
