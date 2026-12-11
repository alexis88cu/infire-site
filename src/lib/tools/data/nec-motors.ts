/**
 * Full-load currents: NFPA 70 (2026) Table 430.250 (three-phase) and Table 430.248 (single-phase).
 * 460 V induction values were spot-checked in NFPA LiNK on 2026-12-11.
 * Locked-rotor currents are the design-B (Table 430.251(B)) and single-phase (Table 430.251(A)) values
 * for the same horsepower and voltage. The 15 HP single-phase 230 V nameplate row is intentionally absent.
 * Ampacities: Table 310.16, 75 °C column.
 */

export type MotorPoint = { hp: number; flc: number; lrc: number };

export type MotorTable = {
  phases: 1 | 3;
  volts: number;
  motors: MotorPoint[];
};

function motors(rows: [number, number, number][]): MotorPoint[] {
  return rows.map(([hp, flc, lrc]) => ({ hp, flc, lrc }));
}

export const MOTOR_TABLES: MotorTable[] = [
  {
    phases: 3,
    volts: 200,
    motors: motors([
      [5, 17.5, 105.8], [7.5, 25.3, 146], [10, 32.2, 186.3], [15, 48.3, 267], [20, 62.1, 334],
      [25, 78.2, 420], [30, 92, 500], [40, 120, 667], [50, 150, 834], [60, 177, 1001],
      [75, 221, 1248], [100, 285, 1668], [125, 359, 2087], [150, 414, 2496], [200, 552, 3335],
    ]),
  },
  {
    phases: 3,
    volts: 230,
    motors: motors([
      [5, 15.2, 92], [7.5, 22, 127], [10, 28, 162], [15, 42, 232], [20, 54, 290],
      [25, 68, 365], [30, 80, 435], [40, 104, 580], [50, 130, 725], [60, 154, 870],
      [75, 192, 1085], [100, 248, 1450], [125, 312, 1815], [150, 360, 2170], [200, 480, 2900],
    ]),
  },
  {
    phases: 3,
    volts: 460,
    motors: motors([
      [5, 7.6, 46], [7.5, 11, 63.5], [10, 14, 81], [15, 21, 116], [20, 27, 145],
      [25, 34, 183], [30, 40, 218], [40, 52, 290], [50, 65, 363], [60, 77, 435],
      [75, 96, 543], [100, 124, 725], [125, 156, 908], [150, 180, 1085], [200, 240, 1450],
      [250, 302, 1825], [300, 361, 2200], [350, 414, 2550], [400, 477, 2900], [450, 515, 3250],
      [500, 590, 3625],
    ]),
  },
  {
    phases: 1,
    volts: 230,
    motors: motors([
      [5, 28, 168], [7.5, 40, 240], [10, 50, 300],
    ]),
  },
];

export type ConductorSize = { size: string; cu: number; al: number | null };

export const AMPACITY_75C: ConductorSize[] = [
  { size: '14 AWG', cu: 20, al: null },
  { size: '12 AWG', cu: 25, al: 20 },
  { size: '10 AWG', cu: 35, al: 30 },
  { size: '8 AWG', cu: 50, al: 40 },
  { size: '6 AWG', cu: 65, al: 50 },
  { size: '4 AWG', cu: 85, al: 65 },
  { size: '3 AWG', cu: 100, al: 75 },
  { size: '2 AWG', cu: 115, al: 90 },
  { size: '1 AWG', cu: 130, al: 100 },
  { size: '1/0', cu: 150, al: 120 },
  { size: '2/0', cu: 175, al: 135 },
  { size: '3/0', cu: 200, al: 155 },
  { size: '4/0', cu: 230, al: 180 },
  { size: '250 kcmil', cu: 255, al: 205 },
  { size: '300 kcmil', cu: 285, al: 230 },
  { size: '350 kcmil', cu: 310, al: 250 },
  { size: '400 kcmil', cu: 335, al: 270 },
  { size: '500 kcmil', cu: 380, al: 310 },
  { size: '600 kcmil', cu: 420, al: 340 },
  { size: '700 kcmil', cu: 460, al: 375 },
  { size: '750 kcmil', cu: 475, al: 385 },
  { size: '800 kcmil', cu: 490, al: 395 },
  { size: '900 kcmil', cu: 520, al: 425 },
  { size: '1000 kcmil', cu: 545, al: 445 },
  { size: '1250 kcmil', cu: 590, al: 485 },
  { size: '1500 kcmil', cu: 625, al: 520 },
  { size: '1750 kcmil', cu: 650, al: 545 },
  { size: '2000 kcmil', cu: 665, al: 560 },
];

export function motorPoint(phases: 1 | 3, volts: number, hp: number): MotorPoint | undefined {
  return MOTOR_TABLES.find(table => table.phases === phases && table.volts === volts)?.motors.find(item => item.hp === hp);
}
