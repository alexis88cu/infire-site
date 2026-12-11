import { roundTo } from './format';
import {
  AVAILABLE_ANGLES,
  AVAILABLE_PIPE,
  REQUIRED_MODULUS,
  TRAPEZE_PIPE_SIZES,
  TRAPEZE_SOURCE,
  TRAPEZE_SPANS,
  type TrapezeSchedule,
} from './data/trapeze-tables';

export { TRAPEZE_PIPE_SIZES, TRAPEZE_SPANS, TRAPEZE_SOURCE };

/** Next listed value at or above the input. Null when the input is above the table. */
export function roundUpListed(value: number, options: number[]): number | null {
  if (!Number.isFinite(value) || value <= 0) return null;
  for (const option of options) {
    if (option + 1e-9 >= value) return option;
  }
  return null;
}

export type TableLookup = {
  schedule: TrapezeSchedule;
  inputSpanFt: number;
  inputPipe: number;
  spanFt: number;
  pipeSize: number;
  rounded: boolean;
  required: number;
};

export function lookupTrapeze(schedule: TrapezeSchedule, spanFt: number, pipeSize: number): TableLookup | { error: string } {
  if (!Number.isFinite(spanFt) || spanFt <= 0) return { error: 'Enter a span greater than zero (1.5 to 16 ft).' };
  if (spanFt > 16) return { error: 'That span is longer than 16 ft, the last span in Table 17.3.1(a). Use the custom calculation.' };
  if (!Number.isFinite(pipeSize) || pipeSize <= 0) return { error: 'Enter a pipe size greater than zero.' };
  const span = roundUpListed(spanFt, TRAPEZE_SPANS);
  const pipe = roundUpListed(pipeSize, TRAPEZE_PIPE_SIZES);
  if (span == null) return { error: 'Enter a span greater than zero (1.5 to 16 ft).' };
  if (pipe == null) return { error: 'That pipe is larger than 10 in, the last size in Table 17.3.1(a). Use the custom calculation.' };
  const spanIndex = TRAPEZE_SPANS.indexOf(span);
  const pipeIndex = TRAPEZE_PIPE_SIZES.indexOf(pipe);
  return {
    schedule,
    inputSpanFt: spanFt,
    inputPipe: pipeSize,
    spanFt: span,
    pipeSize: pipe,
    rounded: Math.abs(span - spanFt) > 1e-9 || Math.abs(pipe - pipeSize) > 1e-9,
    required: REQUIRED_MODULUS[schedule][spanIndex][pipeIndex],
  };
}

/**
 * Section modulus for one concentrated load on a simple beam.
 * Centered load (b = L/2) reduces to S = P · L_in / (4 · 15,000).
 */
export function requiredSectionModulus(loadLb: number, spanFt: number, fromSupportFt: number): number | { error: string } {
  if (!Number.isFinite(loadLb) || loadLb <= 0) return { error: 'The point load must be greater than zero.' };
  if (!Number.isFinite(spanFt) || spanFt <= 0) return { error: 'The span must be greater than zero.' };
  if (!Number.isFinite(fromSupportFt) || fromSupportFt <= 0 || fromSupportFt >= spanFt) {
    return { error: 'Place the load between the supports, not on a support.' };
  }
  const momentFtLb = loadLb * fromSupportFt * (spanFt - fromSupportFt) / spanFt;
  return (momentFtLb * 12) / TRAPEZE_SOURCE.bendingStressPsi;
}

export function adjustedPointLoad(weightPerFt: number, pipeLengthFt: number): number | { error: string } {
  if (!Number.isFinite(weightPerFt) || weightPerFt <= 0) return { error: 'Enter the water-filled weight per foot.' };
  if (!Number.isFinite(pipeLengthFt) || pipeLengthFt <= 0) return { error: 'Enter the length of pipe the trapeze carries.' };
  return weightPerFt * pipeLengthFt + TRAPEZE_SOURCE.addedLoadLb;
}

export type MemberPick = { kind: 'pipe' | 'angle'; label: string; modulus: number };

export function recommendMembers(required: number): { pipes: MemberPick[]; angle: MemberPick | null; none: boolean } {
  const pipes: MemberPick[] = [];
  for (const schedule of ['sch10', 'sch40'] as const) {
    const match = AVAILABLE_PIPE.find(item => item[schedule] + 1e-9 >= required);
    if (match) {
      pipes.push({
        kind: 'pipe',
        label: `${match.nominal} in ${schedule === 'sch10' ? 'Schedule 10' : 'Schedule 40'} pipe`,
        modulus: match[schedule],
      });
    }
  }
  const angle = AVAILABLE_ANGLES.find(item => item.modulus + 1e-9 >= required);
  const none = pipes.length === 0 && !angle;
  return {
    pipes,
    angle: angle ? { kind: 'angle', label: `${angle.label} angle`, modulus: angle.modulus } : null,
    none,
  };
}

export function customTrapeze(input: {
  weightPerFt: number;
  pipeLengthFt: number;
  spanFt: number;
  fromSupportFt: number;
}): {
  loadLb: number;
  required: number;
  members: ReturnType<typeof recommendMembers>;
} | { error: string } {
  const load = adjustedPointLoad(input.weightPerFt, input.pipeLengthFt);
  if (typeof load !== 'number') return load;
  const required = requiredSectionModulus(load, input.spanFt, input.fromSupportFt);
  if (typeof required !== 'number') return required;
  return {
    loadLb: load,
    required: roundTo(required, 3),
    members: recommendMembers(required),
  };
}
