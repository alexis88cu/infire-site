/**
 * Whole-psi flows (gpm) for common pitotless nozzles.
 * "diffuser" is a nozzle with a stream diffuser attached. "open" is a straight stream.
 * Readings outside the published range are null (no chart data). Not an NFPA table.
 * Chart columns transcribed from the 2023-04-30 pitotless-nozzle flow sheets.
 */

export type HoseType =
  | '1-diffuser'
  | '1-open'
  | '1.125-diffuser'
  | '1.125-open'
  | '1.75-diffuser'
  | '1.75-open'
  | '2-diffuser'
  | '2-open';

export const HOSE_TYPES: { id: HoseType; label: string; size: string; open: boolean }[] = [
  { id: '1-diffuser', label: '1 in with diffuser', size: '1', open: false },
  { id: '1-open', label: '1 in open stream', size: '1', open: true },
  { id: '1.125-diffuser', label: '1-1/8 in with diffuser', size: '1.125', open: false },
  { id: '1.125-open', label: '1-1/8 in open stream', size: '1.125', open: true },
  { id: '1.75-diffuser', label: '1-3/4 in with diffuser', size: '1.75', open: false },
  { id: '1.75-open', label: '1-3/4 in open stream', size: '1.75', open: true },
  { id: '2-diffuser', label: '2 in with diffuser', size: '2', open: false },
  { id: '2-open', label: '2 in open stream', size: '2', open: true },
];

function series(start: number, end: number, values: number[]): (number | null)[] {
  if (values.length !== end - start + 1) {
    throw new Error(`Hose chart length ${values.length} does not span ${start}–${end}`);
  }
  const row: (number | null)[] = Array.from({ length: 91 }, () => null);
  values.forEach((value, index) => {
    row[start + index] = value;
  });
  return row;
}

const ONE_DIFFUSER = series(3, 80, [
  47, 54, 61, 67, 72, 77, 82, 86, 90, 94,
  98, 102, 105, 109, 112, 115, 119, 122, 125, 128,
  130, 133, 136, 139, 141, 144, 146, 149, 151, 154,
  156, 159, 161, 163, 165, 168, 170, 172, 174, 176,
  178, 180, 182, 184, 186, 188, 190, 192, 194, 196,
  198, 200, 202, 204, 205, 207, 209, 211, 212, 214,
  216, 218, 219, 221, 223, 224, 226, 228, 229, 231,
  232, 234, 236, 237, 239, 240, 242, 243,
]);

const ONE_OPEN = series(3, 80, [
  48, 55, 62, 68, 73, 78, 83, 88, 92, 96,
  100, 104, 107, 111, 114, 118, 121, 124, 127, 130,
  133, 136, 139, 141, 144, 147, 149, 152, 154, 157,
  159, 162, 164, 166, 168, 171, 173, 175, 177, 180,
  182, 184, 186, 188, 190, 192, 194, 196, 198, 200,
  202, 204, 205, 207, 209, 211, 213, 215, 216, 218,
  220, 222, 223, 225, 227, 228, 230, 232, 233, 235,
  237, 238, 240, 241, 243, 245, 246, 248,
]);

const INCH_125_DIFFUSER = series(5, 80, [
  83, 91, 98, 105, 112, 118, 123, 129, 134, 139,
  144, 149, 153, 158, 162, 166, 170, 174, 178, 182,
  186, 190, 193, 197, 200, 204, 207, 210, 214, 217,
  220, 223, 226, 229, 232, 235, 238, 241, 244, 247,
  250, 252, 255, 258, 260, 263, 266, 268, 271, 273,
  276, 278, 281, 283, 286, 288, 291, 293, 295, 298,
  300, 302, 304, 307, 309, 311, 313, 316, 318, 320,
  322, 324, 326, 329, 331, 333,
]);

const INCH_125_OPEN = series(5, 80, [
  83, 91, 98, 105, 111, 117, 123, 128, 133, 138,
  143, 148, 153, 157, 161, 165, 170, 174, 177, 181,
  185, 189, 192, 196, 199, 203, 206, 209, 213, 216,
  219, 222, 225, 228, 231, 234, 237, 240, 243, 245,
  248, 251, 254, 256, 259, 262, 264, 267, 269, 272,
  274, 277, 279, 282, 284, 287, 289, 291, 294, 296,
  298, 301, 303, 305, 307, 310, 312, 314, 316, 318,
  320, 323, 325, 327, 329, 331,
]);

const INCH_175_DIFFUSER = series(10, 80, [
  331, 347, 363, 378, 392, 406, 419, 432, 444, 456,
  468, 480, 491, 502, 513, 524, 534, 544, 554, 564,
  573, 583, 592, 601, 611, 619, 628, 637, 645, 654,
  662, 670, 679, 687, 695, 702, 710, 718, 725, 733,
  740, 748, 755, 762, 769, 776, 784, 790, 797, 804,
  811, 818, 824, 831, 838, 844, 851, 857, 863, 870,
  876, 882, 888, 895, 901, 907, 913, 919, 925, 931,
  936,
]);

const INCH_175_OPEN = series(10, 80, [
  347, 364, 380, 396, 410, 425, 439, 452, 465, 478,
  491, 503, 515, 526, 537, 549, 559, 570, 580, 591,
  601, 611, 621, 630, 640, 649, 658, 667, 676, 685,
  694, 702, 711, 719, 728, 736, 744, 752, 760, 768,
  776, 783, 791, 799, 806, 814, 821, 828, 835, 843,
  850, 857, 864, 871, 878, 884, 891, 898, 905, 911,
  918, 924, 931, 937, 944, 950, 956, 963, 969, 975,
  981,
]);

const TWO_DIFFUSER = series(10, 70, [
  493, 517, 540, 562, 584, 604, 624, 643, 662, 680,
  698, 715, 732, 748, 764, 780, 795, 811, 825, 840,
  854, 869, 882, 896, 910, 923, 936, 949, 962, 974,
  987, 999, 1011, 1023, 1035, 1046, 1058, 1069, 1081, 1092,
  1103, 1114, 1125, 1136, 1146, 1157, 1167, 1178, 1188, 1198,
  1208, 1218, 1228, 1238, 1248, 1258, 1267, 1277, 1286, 1296,
  1305,
]);

const TWO_OPEN = series(10, 70, [
  529, 555, 579, 603, 626, 648, 669, 689, 709, 729,
  748, 766, 784, 802, 819, 836, 853, 869, 885, 900,
  916, 931, 946, 960, 975, 989, 1003, 1017, 1031, 1044,
  1057, 1071, 1084, 1096, 1109, 1122, 1134, 1146, 1158, 1170,
  1182, 1194, 1206, 1217, 1229, 1240, 1251, 1262, 1273, 1284,
  1295, 1306, 1317, 1327, 1338, 1348, 1358, 1369, 1379, 1389,
  1399,
]);

export const HOSE_GPM: Record<HoseType, (number | null)[]> = {
  '1-diffuser': ONE_DIFFUSER,
  '1-open': ONE_OPEN,
  '1.125-diffuser': INCH_125_DIFFUSER,
  '1.125-open': INCH_125_OPEN,
  '1.75-diffuser': INCH_175_DIFFUSER,
  '1.75-open': INCH_175_OPEN,
  '2-diffuser': TWO_DIFFUSER,
  '2-open': TWO_OPEN,
};

export type HosePreset = { type: HoseType; psi: number };

export const HOSE_PRESETS: Record<number, Partial<Record<75 | 100 | 125 | 150, HosePreset[]>>> = {
  100: {
    75: [{ type: '1-diffuser', psi: 7 }],
    100: [{ type: '1-diffuser', psi: 14 }],
    125: [{ type: '1-diffuser', psi: 21 }],
    150: [{ type: '1-diffuser', psi: 31 }],
  },
  150: {
    75: [{ type: '1-diffuser', psi: 17 }],
    100: [{ type: '1-diffuser', psi: 31 }],
    125: [{ type: '1-diffuser', psi: 48 }],
    150: [{ type: '1.125-diffuser', psi: 36 }],
  },
  250: {
    75: [{ type: '1.125-diffuser', psi: 25 }],
    100: [{ type: '1.125-diffuser', psi: 45 }],
    125: [{ type: '1.75-diffuser', psi: 10 }],
    150: [{ type: '1.75-diffuser', psi: 13 }],
  },
  300: {
    75: [{ type: '1.125-diffuser', psi: 37 }],
    100: [{ type: '1.75-diffuser', psi: 10 }],
    125: [{ type: '1.75-diffuser', psi: 13 }],
    150: [{ type: '1.75-diffuser', psi: 19 }],
  },
  400: {
    75: [{ type: '1.75-diffuser', psi: 10 }],
    100: [{ type: '1.75-diffuser', psi: 15 }],
    125: [{ type: '1.75-diffuser', psi: 23 }],
    150: [{ type: '1.75-diffuser', psi: 10 }, { type: '1.75-diffuser', psi: 10 }],
  },
  450: {
    75: [{ type: '1.75-diffuser', psi: 10 }],
    100: [{ type: '1.75-diffuser', psi: 19 }],
    125: [{ type: '1.75-diffuser', psi: 10 }, { type: '1.75-diffuser', psi: 10 }],
    150: [{ type: '1.75-diffuser', psi: 11 }, { type: '1.75-diffuser', psi: 11 }],
  },
  500: {
    75: [{ type: '1.75-diffuser', psi: 13 }],
    100: [{ type: '1.75-diffuser', psi: 23 }],
    125: [{ type: '1.75-diffuser', psi: 10 }, { type: '1.75-diffuser', psi: 10 }],
    150: [{ type: '1.75-diffuser', psi: 13 }, { type: '1.75-diffuser', psi: 13 }],
  },
  750: {
    75: [{ type: '1.75-diffuser', psi: 10 }, { type: '1.75-diffuser', psi: 10 }],
    100: [{ type: '1.75-diffuser', psi: 13 }, { type: '1.75-diffuser', psi: 13 }],
    125: [{ type: '1.75-diffuser', psi: 21 }, { type: '1.75-diffuser', psi: 21 }],
    150: [{ type: '1.75-diffuser', psi: 29 }, { type: '1.75-diffuser', psi: 29 }],
  },
  1000: {
    75: [{ type: '2-diffuser', psi: 23 }],
    100: [{ type: '2-diffuser', psi: 10 }, { type: '2-diffuser', psi: 10 }],
    125: [{ type: '2-diffuser', psi: 16 }, { type: '2-diffuser', psi: 16 }],
    150: [{ type: '2-diffuser', psi: 10 }, { type: '2-diffuser', psi: 10 }, { type: '2-diffuser', psi: 10 }],
  },
  1250: {
    75: [{ type: '2-diffuser', psi: 36 }],
    100: [{ type: '2-diffuser', psi: 16 }, { type: '2-diffuser', psi: 16 }],
    125: [{ type: '2-diffuser', psi: 11 }, { type: '2-diffuser', psi: 11 }, { type: '2-diffuser', psi: 11 }],
    150: [{ type: '2-diffuser', psi: 16 }, { type: '2-diffuser', psi: 16 }, { type: '2-diffuser', psi: 16 }],
  },
  1500: {
    75: [{ type: '2-diffuser', psi: 13 }, { type: '2-diffuser', psi: 13 }],
    100: [{ type: '2-diffuser', psi: 10 }, { type: '2-diffuser', psi: 10 }, { type: '2-diffuser', psi: 10 }],
    125: [{ type: '2-diffuser', psi: 16 }, { type: '2-diffuser', psi: 16 }, { type: '2-diffuser', psi: 16 }],
    150: [{ type: '2-diffuser', psi: 13 }, { type: '2-diffuser', psi: 13 }, { type: '2-diffuser', psi: 13 }, { type: '2-diffuser', psi: 13 }],
  },
  2000: {
    75: [{ type: '2-diffuser', psi: 10 }, { type: '2-diffuser', psi: 10 }, { type: '2-diffuser', psi: 10 }],
    100: [{ type: '2-diffuser', psi: 10 }, { type: '2-diffuser', psi: 10 }, { type: '2-diffuser', psi: 10 }, { type: '2-diffuser', psi: 10 }],
    125: [{ type: '2-diffuser', psi: 10 }, { type: '2-diffuser', psi: 10 }, { type: '2-diffuser', psi: 10 }, { type: '2-diffuser', psi: 10 }, { type: '2-diffuser', psi: 10 }],
    150: [{ type: '2-diffuser', psi: 10 }, { type: '2-diffuser', psi: 10 }, { type: '2-diffuser', psi: 10 }, { type: '2-diffuser', psi: 10 }, { type: '2-diffuser', psi: 10 }, { type: '2-diffuser', psi: 10 }],
  },
  2500: {
    75: [{ type: '2-diffuser', psi: 16 }, { type: '2-diffuser', psi: 16 }, { type: '2-diffuser', psi: 16 }],
    100: [{ type: '2-diffuser', psi: 16 }, { type: '2-diffuser', psi: 16 }, { type: '2-diffuser', psi: 16 }, { type: '2-diffuser', psi: 16 }],
    125: [{ type: '2-diffuser', psi: 16 }, { type: '2-diffuser', psi: 16 }, { type: '2-diffuser', psi: 16 }, { type: '2-diffuser', psi: 16 }, { type: '2-diffuser', psi: 16 }],
    150: [{ type: '2-diffuser', psi: 23 }, { type: '2-diffuser', psi: 23 }, { type: '2-diffuser', psi: 23 }, { type: '2-diffuser', psi: 23 }, { type: '2-diffuser', psi: 23 }],
  },
  3000: {
    75: [{ type: '2-diffuser', psi: 13 }, { type: '2-diffuser', psi: 13 }, { type: '2-diffuser', psi: 13 }, { type: '2-diffuser', psi: 13 }],
    100: [{ type: '2-diffuser', psi: 10 }, { type: '2-diffuser', psi: 10 }, { type: '2-diffuser', psi: 10 }, { type: '2-diffuser', psi: 10 }, { type: '2-diffuser', psi: 10 }, { type: '2-diffuser', psi: 10 }],
  },
};

export const HOSE_RATINGS = [25, 50, 100, 150, 200, 250, 300, 400, 450, 500, 750, 1000, 1250, 1500, 2000, 2500, 3000];
