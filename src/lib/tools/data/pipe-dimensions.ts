/**
 * Nominal internal diameters used for volume.
 * Steel: ASME B36.10M. Copper: ASTM B88. PVC/CPVC schedule: ASTM D1785 / F441.
 * NFPA 13 (2025) §28.2.2.1.1 requires the actual internal diameter for Hazen–Williams work.
 * CTS SDR 13.5 is provisional (wall = OD / 13.5), not a listed NFPA diameter.
 */

export type PipeSize = {
  nominal: string;
  od: number;
  wall: number;
  id: number;
};

export type PipeMaterial = {
  id: string;
  label: string;
  standard: string;
  provisional?: boolean;
  sizes: PipeSize[];
};

const SCH10: PipeSize[] = [
  { nominal: '1/2', od: 0.840, wall: 0.083, id: 0.674 },
  { nominal: '3/4', od: 1.050, wall: 0.083, id: 0.884 },
  { nominal: '1', od: 1.315, wall: 0.109, id: 1.097 },
  { nominal: '1-1/4', od: 1.660, wall: 0.109, id: 1.442 },
  { nominal: '1-1/2', od: 1.900, wall: 0.109, id: 1.682 },
  { nominal: '2', od: 2.375, wall: 0.109, id: 2.157 },
  { nominal: '2-1/2', od: 2.875, wall: 0.120, id: 2.635 },
  { nominal: '3', od: 3.500, wall: 0.120, id: 3.260 },
  { nominal: '3-1/2', od: 4.000, wall: 0.120, id: 3.760 },
  { nominal: '4', od: 4.500, wall: 0.120, id: 4.260 },
  { nominal: '5', od: 5.563, wall: 0.134, id: 5.295 },
  { nominal: '6', od: 6.625, wall: 0.134, id: 6.357 },
  { nominal: '8', od: 8.625, wall: 0.148, id: 8.329 },
  { nominal: '10', od: 10.750, wall: 0.165, id: 10.420 },
  { nominal: '12', od: 12.750, wall: 0.180, id: 12.390 },
];

const SCH40: PipeSize[] = [
  { nominal: '1/2', od: 0.840, wall: 0.109, id: 0.622 },
  { nominal: '3/4', od: 1.050, wall: 0.113, id: 0.824 },
  { nominal: '1', od: 1.315, wall: 0.133, id: 1.049 },
  { nominal: '1-1/4', od: 1.660, wall: 0.140, id: 1.380 },
  { nominal: '1-1/2', od: 1.900, wall: 0.145, id: 1.610 },
  { nominal: '2', od: 2.375, wall: 0.154, id: 2.067 },
  { nominal: '2-1/2', od: 2.875, wall: 0.203, id: 2.469 },
  { nominal: '3', od: 3.500, wall: 0.216, id: 3.068 },
  { nominal: '3-1/2', od: 4.000, wall: 0.226, id: 3.548 },
  { nominal: '4', od: 4.500, wall: 0.237, id: 4.026 },
  { nominal: '5', od: 5.563, wall: 0.258, id: 5.047 },
  { nominal: '6', od: 6.625, wall: 0.280, id: 6.065 },
  { nominal: '8', od: 8.625, wall: 0.322, id: 7.981 },
  { nominal: '10', od: 10.750, wall: 0.365, id: 10.020 },
  { nominal: '12', od: 12.750, wall: 0.406, id: 11.938 },
];

const SCH80: PipeSize[] = [
  { nominal: '1/2', od: 0.840, wall: 0.147, id: 0.546 },
  { nominal: '3/4', od: 1.050, wall: 0.154, id: 0.742 },
  { nominal: '1', od: 1.315, wall: 0.179, id: 0.957 },
  { nominal: '1-1/4', od: 1.660, wall: 0.191, id: 1.278 },
  { nominal: '1-1/2', od: 1.900, wall: 0.200, id: 1.500 },
  { nominal: '2', od: 2.375, wall: 0.218, id: 1.939 },
  { nominal: '2-1/2', od: 2.875, wall: 0.276, id: 2.323 },
  { nominal: '3', od: 3.500, wall: 0.300, id: 2.900 },
  { nominal: '3-1/2', od: 4.000, wall: 0.318, id: 3.364 },
  { nominal: '4', od: 4.500, wall: 0.337, id: 3.826 },
  { nominal: '5', od: 5.563, wall: 0.375, id: 4.813 },
  { nominal: '6', od: 6.625, wall: 0.432, id: 5.761 },
  { nominal: '8', od: 8.625, wall: 0.500, id: 7.625 },
  { nominal: '10', od: 10.750, wall: 0.593, id: 9.564 },
  { nominal: '12', od: 12.750, wall: 0.687, id: 11.376 },
];

const COPPER_K: PipeSize[] = [
  { nominal: '1/2', od: 0.625, wall: 0.049, id: 0.527 },
  { nominal: '3/4', od: 0.875, wall: 0.065, id: 0.745 },
  { nominal: '1', od: 1.125, wall: 0.065, id: 0.995 },
  { nominal: '1-1/4', od: 1.375, wall: 0.065, id: 1.245 },
  { nominal: '1-1/2', od: 1.625, wall: 0.072, id: 1.481 },
  { nominal: '2', od: 2.125, wall: 0.083, id: 1.959 },
  { nominal: '2-1/2', od: 2.625, wall: 0.095, id: 2.435 },
  { nominal: '3', od: 3.125, wall: 0.109, id: 2.907 },
  { nominal: '3-1/2', od: 3.625, wall: 0.120, id: 3.385 },
  { nominal: '4', od: 4.125, wall: 0.134, id: 3.857 },
  { nominal: '5', od: 5.125, wall: 0.160, id: 4.805 },
  { nominal: '6', od: 6.125, wall: 0.192, id: 5.741 },
  { nominal: '8', od: 8.125, wall: 0.271, id: 7.583 },
  { nominal: '10', od: 10.125, wall: 0.338, id: 9.449 },
  { nominal: '12', od: 12.125, wall: 0.405, id: 11.315 },
];

const COPPER_L: PipeSize[] = [
  { nominal: '1/2', od: 0.625, wall: 0.040, id: 0.545 },
  { nominal: '3/4', od: 0.875, wall: 0.045, id: 0.785 },
  { nominal: '1', od: 1.125, wall: 0.050, id: 1.025 },
  { nominal: '1-1/4', od: 1.375, wall: 0.055, id: 1.265 },
  { nominal: '1-1/2', od: 1.625, wall: 0.060, id: 1.505 },
  { nominal: '2', od: 2.125, wall: 0.070, id: 1.985 },
  { nominal: '2-1/2', od: 2.625, wall: 0.080, id: 2.465 },
  { nominal: '3', od: 3.125, wall: 0.090, id: 2.945 },
  { nominal: '3-1/2', od: 3.625, wall: 0.100, id: 3.425 },
  { nominal: '4', od: 4.125, wall: 0.110, id: 3.905 },
  { nominal: '5', od: 5.125, wall: 0.125, id: 4.875 },
  { nominal: '6', od: 6.125, wall: 0.140, id: 5.845 },
  { nominal: '8', od: 8.125, wall: 0.200, id: 7.725 },
  { nominal: '10', od: 10.125, wall: 0.250, id: 9.625 },
  { nominal: '12', od: 12.125, wall: 0.280, id: 11.565 },
];

const COPPER_M: PipeSize[] = [
  { nominal: '1/2', od: 0.625, wall: 0.028, id: 0.569 },
  { nominal: '3/4', od: 0.875, wall: 0.032, id: 0.811 },
  { nominal: '1', od: 1.125, wall: 0.035, id: 1.055 },
  { nominal: '1-1/4', od: 1.375, wall: 0.042, id: 1.291 },
  { nominal: '1-1/2', od: 1.625, wall: 0.049, id: 1.527 },
  { nominal: '2', od: 2.125, wall: 0.058, id: 2.009 },
  { nominal: '2-1/2', od: 2.625, wall: 0.065, id: 2.495 },
  { nominal: '3', od: 3.125, wall: 0.072, id: 2.981 },
  { nominal: '3-1/2', od: 3.625, wall: 0.083, id: 3.459 },
  { nominal: '4', od: 4.125, wall: 0.095, id: 3.935 },
  { nominal: '5', od: 5.125, wall: 0.109, id: 4.907 },
  { nominal: '6', od: 6.125, wall: 0.122, id: 5.881 },
  { nominal: '8', od: 8.125, wall: 0.170, id: 7.785 },
  { nominal: '10', od: 10.125, wall: 0.212, id: 9.701 },
  { nominal: '12', od: 12.125, wall: 0.254, id: 11.617 },
];

function cts(nominal: string, od: number): PipeSize {
  const wall = od / 13.5;
  return { nominal, od, wall: Math.round(wall * 1000) / 1000, id: Math.round((od - 2 * wall) * 1000) / 1000 };
}

const CPVC_CTS: PipeSize[] = [
  cts('3/4', 0.875),
  cts('1', 1.125),
  cts('1-1/4', 1.375),
  cts('1-1/2', 1.625),
  cts('2', 2.125),
];

export const PIPE_MATERIALS: PipeMaterial[] = [
  { id: 'steel-10', label: 'Steel Schedule 10', standard: 'ASME B36.10M', sizes: SCH10 },
  { id: 'steel-40', label: 'Steel Schedule 40', standard: 'ASME B36.10M', sizes: SCH40 },
  { id: 'steel-80', label: 'Steel Schedule 80', standard: 'ASME B36.10M', sizes: SCH80 },
  { id: 'copper-k', label: 'Copper Type K', standard: 'ASTM B88', sizes: COPPER_K },
  { id: 'copper-l', label: 'Copper Type L', standard: 'ASTM B88', sizes: COPPER_L },
  { id: 'copper-m', label: 'Copper Type M', standard: 'ASTM B88', sizes: COPPER_M },
  { id: 'pvc-40', label: 'PVC / CPVC Schedule 40', standard: 'ASTM D1785 / F441', sizes: SCH40 },
  { id: 'pvc-80', label: 'PVC / CPVC Schedule 80', standard: 'ASTM D1785 / F441', sizes: SCH80 },
  { id: 'cpvc-cts', label: 'CPVC CTS SDR 13.5 (provisional)', standard: 'Wall = OD / 13.5', provisional: true, sizes: CPVC_CTS },
  { id: 'custom', label: 'Custom inside diameter', standard: 'Entered ID', sizes: [] },
];

export function materialById(id: string): PipeMaterial | undefined {
  return PIPE_MATERIALS.find(item => item.id === id);
}

export function sizeByNominal(materialId: string, nominal: string): PipeSize | undefined {
  return materialById(materialId)?.sizes.find(size => size.nominal === nominal);
}
