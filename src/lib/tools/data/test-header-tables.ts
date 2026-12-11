/**
 * Lookup tables for the NFPA 20 (2025) pump test header calculator.
 *
 * Hose-valve size, hose-valve count, and the standard supply size match
 * NFPA 20 (2025) §4.28 Table 4.28(a). The next larger supply is the prescriptive
 * step-up in §4.22.3.4 when the run exceeds 15 ft or has more than four
 * direction-changing fittings.
 *
 * Inside diameters that appear in the office workbook are kept exactly.
 * Sizes the workbook left blank use ASTM A53 / ASME B36.10M steel diameters.
 * Fitting equivalents through 12 in. (except 5 in.) are the workbook schedule.
 * 5 in. screwed fittings and valves follow the same NFPA 13 equivalent-length
 * schedule those rows came from. 5 in. grooved lengths are the midpoint of the
 * 4 in. and 6 in. rows. 14 in. continues each series by the 10-to-12 step.
 */

export type PipeSchedule = 'sch10' | 'sch40';

export type TestHeaderPump = {
  ratingGpm: number;
  hoseValveSize: 1.5 | 2.5;
  hoseValveCount: number;
  standardPipe: number;
  nextLargerPipe: number;
  /** Starting nozzle. Table 4.28(a) does not list a nozzle; 1.75 in. is the usual smooth-bore for 100 gpm and up. */
  defaultNozzle: number;
};

export const TEST_HEADER_PUMPS: TestHeaderPump[] = [
  { ratingGpm: 25, hoseValveSize: 1.5, hoseValveCount: 1, standardPipe: 1, nextLargerPipe: 1.25, defaultNozzle: 1.125 },
  { ratingGpm: 50, hoseValveSize: 1.5, hoseValveCount: 1, standardPipe: 1.5, nextLargerPipe: 2, defaultNozzle: 1.125 },
  { ratingGpm: 100, hoseValveSize: 2.5, hoseValveCount: 1, standardPipe: 2.5, nextLargerPipe: 3, defaultNozzle: 1.75 },
  { ratingGpm: 150, hoseValveSize: 2.5, hoseValveCount: 1, standardPipe: 2.5, nextLargerPipe: 3, defaultNozzle: 1.75 },
  { ratingGpm: 200, hoseValveSize: 2.5, hoseValveCount: 1, standardPipe: 2.5, nextLargerPipe: 3, defaultNozzle: 1.75 },
  { ratingGpm: 250, hoseValveSize: 2.5, hoseValveCount: 1, standardPipe: 3, nextLargerPipe: 4, defaultNozzle: 1.75 },
  { ratingGpm: 300, hoseValveSize: 2.5, hoseValveCount: 1, standardPipe: 3, nextLargerPipe: 4, defaultNozzle: 1.75 },
  { ratingGpm: 400, hoseValveSize: 2.5, hoseValveCount: 2, standardPipe: 4, nextLargerPipe: 6, defaultNozzle: 1.75 },
  { ratingGpm: 450, hoseValveSize: 2.5, hoseValveCount: 2, standardPipe: 4, nextLargerPipe: 6, defaultNozzle: 1.75 },
  { ratingGpm: 500, hoseValveSize: 2.5, hoseValveCount: 2, standardPipe: 4, nextLargerPipe: 6, defaultNozzle: 1.75 },
  { ratingGpm: 750, hoseValveSize: 2.5, hoseValveCount: 3, standardPipe: 6, nextLargerPipe: 8, defaultNozzle: 1.75 },
  { ratingGpm: 1000, hoseValveSize: 2.5, hoseValveCount: 4, standardPipe: 6, nextLargerPipe: 8, defaultNozzle: 1.75 },
  { ratingGpm: 1250, hoseValveSize: 2.5, hoseValveCount: 6, standardPipe: 8, nextLargerPipe: 10, defaultNozzle: 1.75 },
  { ratingGpm: 1500, hoseValveSize: 2.5, hoseValveCount: 6, standardPipe: 8, nextLargerPipe: 10, defaultNozzle: 1.75 },
  { ratingGpm: 2000, hoseValveSize: 2.5, hoseValveCount: 6, standardPipe: 8, nextLargerPipe: 10, defaultNozzle: 1.75 },
  { ratingGpm: 2500, hoseValveSize: 2.5, hoseValveCount: 8, standardPipe: 10, nextLargerPipe: 12, defaultNozzle: 1.75 },
  { ratingGpm: 3000, hoseValveSize: 2.5, hoseValveCount: 12, standardPipe: 10, nextLargerPipe: 12, defaultNozzle: 1.75 },
  { ratingGpm: 3500, hoseValveSize: 2.5, hoseValveCount: 12, standardPipe: 12, nextLargerPipe: 14, defaultNozzle: 1.75 },
  { ratingGpm: 4000, hoseValveSize: 2.5, hoseValveCount: 16, standardPipe: 12, nextLargerPipe: 14, defaultNozzle: 1.75 },
  { ratingGpm: 4500, hoseValveSize: 2.5, hoseValveCount: 16, standardPipe: 12, nextLargerPipe: 14, defaultNozzle: 1.75 },
  { ratingGpm: 5000, hoseValveSize: 2.5, hoseValveCount: 20, standardPipe: 12, nextLargerPipe: 14, defaultNozzle: 1.75 },
];

export const PUMP_RATINGS_GPM = TEST_HEADER_PUMPS.map(row => row.ratingGpm);

export function pumpRow(ratingGpm: number): TestHeaderPump | undefined {
  return TEST_HEADER_PUMPS.find(row => row.ratingGpm === ratingGpm);
}

/** Nominal sizes offered for a hydraulic check, including every Table 4.28(a) supply. */
export const HEADER_PIPE_SIZES = [1, 1.25, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10, 12, 14] as const;

export const NOZZLE_SIZES = [
  { inches: 1.125, label: '1⅛"' },
  { inches: 1.25, label: '1¼"' },
  { inches: 1.5, label: '1½"' },
  { inches: 1.75, label: '1¾"' },
  { inches: 2, label: '2"' },
] as const;

const SIZE_LABEL: Record<number, string> = {
  1: '1"',
  1.125: '1⅛"',
  1.25: '1¼"',
  1.5: '1½"',
  1.75: '1¾"',
  2: '2"',
  2.5: '2½"',
  3: '3"',
  4: '4"',
  5: '5"',
  6: '6"',
  8: '8"',
  10: '10"',
  12: '12"',
  14: '14"',
};

export function sizeLabel(inches: number): string {
  return SIZE_LABEL[inches] ?? `${inches}"`;
}

type Diameter = { sch10: number; sch40: number; source: 'workbook' | 'astm' };

/**
 * Workbook inside diameters are kept for every size that workbook published.
 * 8 in. and 10 in. Schedule 10 stay at the workbook values (8.249 and 10.37),
 * not the ASTM diameters used by the pipe-volume tool.
 */
const DIAMETERS: Record<number, Diameter> = {
  1: { sch10: 1.097, sch40: 1.049, source: 'workbook' },
  1.25: { sch10: 1.442, sch40: 1.38, source: 'astm' },
  1.5: { sch10: 1.682, sch40: 1.61, source: 'workbook' },
  2: { sch10: 2.157, sch40: 2.067, source: 'astm' },
  2.5: { sch10: 2.635, sch40: 2.469, source: 'workbook' },
  3: { sch10: 3.26, sch40: 3.068, source: 'workbook' },
  4: { sch10: 4.26, sch40: 4.026, source: 'workbook' },
  5: { sch10: 5.295, sch40: 5.047, source: 'astm' },
  6: { sch10: 6.357, sch40: 6.065, source: 'workbook' },
  8: { sch10: 8.249, sch40: 7.981, source: 'workbook' },
  10: { sch10: 10.37, sch40: 10.02, source: 'workbook' },
  12: { sch10: 12.39, sch40: 11.938, source: 'workbook' },
  14: { sch10: 13.5, sch40: 13.124, source: 'astm' },
};

/** 12 in. Schedule 10 was blank in the workbook; that one cell is ASTM even though Schedule 40 is a workbook value. */
const ASTM_CELLS = new Set(['12|sch10', '1.25|sch10', '1.25|sch40', '2|sch10', '2|sch40', '5|sch10', '5|sch40', '14|sch10', '14|sch40']);

export function insideDiameter(nominalIn: number, schedule: PipeSchedule): { idIn: number; source: 'workbook' | 'astm' } | undefined {
  const row = DIAMETERS[nominalIn];
  if (!row) return undefined;
  const source = ASTM_CELLS.has(`${nominalIn}|${schedule}`) ? 'astm' : row.source;
  return { idIn: schedule === 'sch10' ? row.sch10 : row.sch40, source };
}

export type FittingId =
  | 'screwed-45'
  | 'screwed-90'
  | 'screwed-tee'
  | 'valve-bfly'
  | 'valve-gate'
  | 'valve-check'
  | 'std-45'
  | 'std-90'
  | 'std-tee'
  | 'fl-45'
  | 'fl-90'
  | 'fl-tee';

export type FittingItem = {
  id: FittingId;
  group: string;
  label: string;
  /** Elbows and tees count toward the §4.22.3.4(2) limit. Valves do not. */
  turns: boolean;
};

export const FITTING_GROUPS: { id: string; label: string; items: FittingItem[] }[] = [
  {
    id: 'screwed',
    label: 'Screwed Fittings',
    items: [
      { id: 'screwed-45', group: 'Screwed Fittings', label: '45° ELL', turns: true },
      { id: 'screwed-90', group: 'Screwed Fittings', label: '90° ELL', turns: true },
      { id: 'screwed-tee', group: 'Screwed Fittings', label: 'TEE / CRSS', turns: true },
    ],
  },
  {
    id: 'valves',
    label: 'Valves',
    items: [
      { id: 'valve-bfly', group: 'Valves', label: "B'FLY", turns: false },
      { id: 'valve-gate', group: 'Valves', label: 'GATE', turns: false },
      { id: 'valve-check', group: 'Valves', label: 'CHECK', turns: false },
    ],
  },
  {
    id: 'grooved',
    label: 'Std Grooved Fittings',
    items: [
      { id: 'std-45', group: 'Std Grooved Fittings', label: '45° ELL', turns: true },
      { id: 'std-90', group: 'Std Grooved Fittings', label: '90° ELL', turns: true },
      { id: 'std-tee', group: 'Std Grooved Fittings', label: 'TEE / BULL', turns: true },
    ],
  },
  {
    id: 'firelock',
    label: 'Firelock Grooved Fittings',
    items: [
      { id: 'fl-45', group: 'Firelock Grooved Fittings', label: '45° ELL', turns: true },
      { id: 'fl-90', group: 'Firelock Grooved Fittings', label: '90° ELL', turns: true },
      { id: 'fl-tee', group: 'Firelock Grooved Fittings', label: 'TEE / BULL', turns: true },
    ],
  },
];

export const FITTING_ITEMS: FittingItem[] = FITTING_GROUPS.flatMap(group => group.items);

type Triple = Record<number, [number, number, number]>;
type ValveTriple = Record<number, [number | null, number | null, number | null]>;

/** [45° elbow, 90° elbow, tee] in feet of pipe. */
const SCREWED: Triple = {
  1: [1, 2, 5],
  1.25: [1, 3, 6],
  1.5: [2, 4, 8],
  2: [2, 5, 10],
  2.5: [3, 6, 12],
  3: [3, 7, 15],
  4: [4, 10, 20],
  5: [5, 12, 25],
  6: [7, 14, 30],
  8: [9, 18, 35],
  10: [11, 22, 50],
  12: [13, 27, 60],
  14: [15, 32, 70],
};

/** [butterfly, gate, check]. Null is the workbook "---" entry (not available). */
const VALVES: ValveTriple = {
  1: [null, null, 5],
  1.25: [null, null, 7],
  1.5: [null, null, 9],
  2: [6, 1, 11],
  2.5: [7, 1, 14],
  3: [10, 1, 16],
  4: [12, 2, 22],
  5: [9, 2, 27],
  6: [10, 3, 32],
  8: [12, 4, 45],
  10: [19, 5, 55],
  12: [21, 6, 65],
  14: [23, 7, 75],
};

const GROOVED: Triple = {
  1: [0.8, 1.7, 4.2],
  1.25: [1, 3, 6],
  1.5: [2, 4, 8],
  2: [1.8, 3.5, 8.5],
  2.5: [3, 6, 12],
  3: [2.6, 5, 13],
  4: [3.4, 6.8, 16],
  5: [4.2, 8.4, 20.5],
  6: [5, 10, 25],
  8: [6.5, 13, 33],
  10: [8.3, 17, 41],
  12: [10, 20, 50],
  14: [11.7, 23, 59],
};

/** Firelock differs from standard grooved at 2½ in. and at the 8 in. 45° elbow. */
const FIRELOCK: Triple = {
  1: [0.8, 1.7, 4.2],
  1.25: [1, 3, 6],
  1.5: [2, 4, 8],
  2: [1.8, 3.5, 8.5],
  2.5: [2.2, 4.3, 10.8],
  3: [2.6, 5, 13],
  4: [3.4, 6.8, 16],
  5: [4.2, 8.4, 20.5],
  6: [5, 10, 25],
  8: [5, 13, 33],
  10: [8.3, 17, 41],
  12: [10, 20, 50],
  14: [11.7, 23, 59],
};

const FITTING_TABLE: Record<FittingId, Triple | ValveTriple> = {
  'screwed-45': SCREWED,
  'screwed-90': SCREWED,
  'screwed-tee': SCREWED,
  'valve-bfly': VALVES,
  'valve-gate': VALVES,
  'valve-check': VALVES,
  'std-45': GROOVED,
  'std-90': GROOVED,
  'std-tee': GROOVED,
  'fl-45': FIRELOCK,
  'fl-90': FIRELOCK,
  'fl-tee': FIRELOCK,
};

const FITTING_INDEX: Record<FittingId, 0 | 1 | 2> = {
  'screwed-45': 0,
  'screwed-90': 1,
  'screwed-tee': 2,
  'valve-bfly': 0,
  'valve-gate': 1,
  'valve-check': 2,
  'std-45': 0,
  'std-90': 1,
  'std-tee': 2,
  'fl-45': 0,
  'fl-90': 1,
  'fl-tee': 2,
};

/** Unit equivalent length in feet, or null when that fitting is not used at this size. */
export function fittingEquivalent(id: FittingId, nominalIn: number): number | null {
  const row = FITTING_TABLE[id][nominalIn];
  if (!row) return null;
  const value = row[FITTING_INDEX[id]];
  return value == null ? null : value;
}

/** Hose-valve equivalent length. 2½ in. valves use 7 ft; 1½ in. valves use 3 ft. The valve is always Schedule 40. */
export function hoseValveEquivalent(hoseValveSize: number): number {
  return hoseValveSize <= 1.5 ? 3 : 7;
}

export function hoseValveDiameter(hoseValveSize: number): number {
  const nominal = hoseValveSize <= 1.5 ? 1.5 : 2.5;
  return insideDiameter(nominal, 'sch40')!.idIn;
}
