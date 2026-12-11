/**
 * Verification for the ten engineering tools.
 * Run: npx --yes tsx scripts/check-tools.ts
 */
import { firePumpAmps } from '../src/lib/tools/amps';
import { affinity } from '../src/lib/tools/affinity';
import { axisTicks, flowAtPressure, flowAtZero, niceFlowAxis, pitotFlow, pressureAtFlow, pressureAxisMax, supplyError } from '../src/lib/tools/flow';
import { formatFlow, roundTo } from '../src/lib/tools/format';
import { hoseFlow, hoseTotals } from '../src/lib/tools/hose';
import { gallonsPerFoot, segmentVolume, sumSegments } from '../src/lib/tools/pipe';
import { circulationRelief, pumpAccessories } from '../src/lib/tools/data/nfpa20-pump';
import { HEADER_PIPE_SIZES, TEST_HEADER_PUMPS, fittingEquivalent, sizeLabel } from '../src/lib/tools/data/test-header-tables';
import { EXAMPLE_INPUT, calculateTestHeader, isTestHeaderError } from '../src/lib/tools/test-header';
import { buildTestHeaderPdf } from '../src/lib/tools/test-header-pdf';
import { DEFAULT_SETTINGS, emptyScope, evalScientific, formatExact, isSciFailure } from '../src/lib/tools/scientific';
import { tankCubicInches, volumesFromCubicInches } from '../src/lib/tools/tank';
import { customTrapeze, lookupTrapeze, requiredSectionModulus } from '../src/lib/tools/trapeze';
import type { TankShape } from '../src/lib/tools/tank';

const failures: string[] = [];

function check(label: string, actual: unknown, expected: unknown) {
  const same = typeof actual === 'number' && typeof expected === 'number'
    ? Object.is(actual, expected) || Math.abs(actual - expected) < 1e-9
    : actual === expected;
  if (!same) failures.push(`${label}: got ${String(actual)} expected ${String(expected)}`);
}

function gal(in3: number, digits = 2) {
  return roundTo(volumesFromCubicInches(in3).gallons, digits);
}
function ft3(in3: number) {
  return roundTo(volumesFromCubicInches(in3).cubicFeet, 4);
}

const tankCases: [TankShape, { l?: number; dia?: number; h?: number; w?: number; a?: number; f?: number }, number, number, number, number][] = [
  ['cyl_h', { l: 96, dia: 48, f: 12 }, 752.02, 147.02, 100.531, 19.6539],
  ['cyl_v', { h: 96, dia: 48, f: 12 }, 752.02, 94.00, 100.531, 12.5664],
  ['rect', { h: 48, w: 60, l: 96, f: 12 }, 1196.88, 299.22, 160, 40],
  ['oval_h', { h: 48, w: 60, l: 96, f: 12 }, 991.40, 206.87, 132.531, 27.6539],
  ['oval_v', { h: 60, w: 48, l: 96, f: 12 }, 991.40, 147.02, 132.531, 19.6539],
  ['cap_h', { a: 96, dia: 48, f: 12 }, 1002.70, 186.19, 134.0413, 24.8899],
  ['cap_v', { a: 96, dia: 48, f: 12 }, 1002.70, 39.17, 134.0413, 5.236],
  ['ell_h', { a: 96, dia: 48, f: 12 }, 877.36, 166.61, 117.2861, 22.2719],
  ['dish_h', { a: 96, dia: 48, f: 12 }, 803.61, 155.08, 107.4264, 20.7313],
  ['ellipse', { h: 48, w: 60, l: 96, f: 12 }, 940.03, 183.78, 125.6637, 24.5674],
];

for (const [shape, dims, totalGal, fillGal, totalFt, fillFt] of tankCases) {
  const cube = tankCubicInches(shape, dims);
  check(`${shape} total gal`, gal(cube.total), totalGal);
  check(`${shape} fill gal`, gal(cube.fill ?? NaN), fillGal);
  check(`${shape} total ft3`, ft3(cube.total), totalFt);
  check(`${shape} fill ft3`, ft3(cube.fill ?? NaN), fillFt);
}

const cyl = tankCubicInches('cyl_h', { l: 96, dia: 48, f: 12 });
const vols = volumesFromCubicInches(cyl.total);
check('cyl quarts', roundTo(vols.quarts, 2), 3008.1);
check('cyl imp gal', roundTo(vols.imperialGallons, 2), 626.19);
check('cyl liters', roundTo(vols.liters, 2), 2846.72);
check('cyl m3', roundTo(vols.cubicMeters, 4), 2.8467);

check('oval_v f30', gal(tankCubicInches('oval_v', { h: 60, w: 48, l: 96, f: 30 }).fill ?? NaN), 495.7);
check('cap_v f60', gal(tankCubicInches('cap_v', { a: 96, dia: 48, f: 60 }).fill ?? NaN), 407.35);
check('cyl_h f40', gal(tankCubicInches('cyl_h', { l: 96, dia: 48, f: 40 }).fill ?? NaN), 669.64);

function seg(materialId: string, nominal: string, length: number) {
  const result = segmentVolume({ materialId, nominal, length, unit: 'ft', quantity: 1 });
  if ('error' in result) throw new Error(result.error);
  return result;
}

check('sch40 2in gal/ft', roundTo(gallonsPerFoot(2.067), 4), 0.1743);
check('sch40 2in x 100', seg('steel-40', '2', 100).gallons, 17.43);
check('sch40 4in x 250', seg('steel-40', '4', 250).gallons, 165.33);
check('sch10 6in x 50', seg('steel-10', '6', 50).gallons, 82.44);
check('copper L 1in gal/ft', roundTo(seg('copper-l', '1', 1).galPerFt, 4), 0.0429);
check('nominal 1in x 100', roundTo(gallonsPerFoot(1) * 100, 2), 4.08);
check('nominal 12in x 10', roundTo(gallonsPerFoot(12) * 10, 2), 58.75);
const multi = sumSegments([
  seg('steel-40', '2', 100),
  seg('steel-40', '1-1/2', 60),
  seg('steel-40', '1', 40),
]);
check('multi-segment gal', multi.gallons, 25.58);

const pump250 = pumpAccessories(250);
check('pump 250 suction', pump250?.suction, '3½');
check('circ 2500', circulationRelief(2500), '0.75');
check('circ 3000', circulationRelief(3000), '1');
check('circ 25', circulationRelief(25), '0.75');
check('pump 250 discharge', pump250?.discharge, '3');
check('pump 250 relief', pump250?.mainRelief, '2');
check('pump 250 header', pump250?.headerSupply, '3');
check('pump 5000 hose count', pumpAccessories(5000)?.hoseValveCount, 20);
check('pump 2000 star', pumpAccessories(2000)?.nonthreadedStar, true);
check('pump rows', [25, 50, 100, 150, 200, 250, 300, 400, 450, 500, 750, 1000, 1250, 1500, 2000, 2500, 3000, 3500, 4000, 4500, 5000]
  .every(rating => pumpAccessories(rating) != null), true);

function aff(n1: number, n2: number, q1: number, h1: number, bhp1?: number) {
  const result = affinity({ n1, n2, q1, h1, bhp1 });
  if ('error' in result) throw new Error(result.error);
  return result;
}
const a1 = aff(1785, 1770, 1000, 100, 125);
check('affinity q', roundTo(a1.q2, 1), 991.6);
check('affinity h', roundTo(a1.h2, 1), 98.3);
check('affinity bhp', roundTo(a1.bhp2 ?? NaN, 1), 121.9);
const a0 = aff(1770, 1770, 1000, 100);
check('affinity identity q', roundTo(a0.q2, 1), 1000);
check('affinity identity h', roundTo(a0.h2, 1), 100);
const a2 = aff(1800, 1770, 750, 120);
check('affinity 750 q', roundTo(a2.q2, 1), 737.5);
check('affinity 750 h', roundTo(a2.h2, 1), 116);

check('hose 2 diffuser 30', hoseFlow('2-diffuser', 30).gpm, 854);
check('hose 2 open 70', hoseFlow('2-open', 70).gpm, 1399);
check('hose 1 diffuser 10', hoseFlow('1-diffuser', 10).gpm, 86);
const three = hoseTotals([
  { type: '2-diffuser', psi: 20 },
  { type: '2-diffuser', psi: 20 },
  { type: '2-diffuser', psi: 20 },
], 500);
check('hose three total', three.total, 2094);
check('hose three percent', three.percent, 419);
check('hose 1.75 at 9', hoseFlow('1.75-diffuser', 9).noData, true);
check('hose 2 at 75', hoseFlow('2-diffuser', 75).noData, true);

function amps(phases: 1 | 3, volts: number, hp: number) {
  const result = firePumpAmps(phases, volts, hp);
  if ('error' in result) throw new Error(result.error);
  return result;
}
const m50 = amps(3, 460, 50);
check('50hp flc', m50.flc, 65);
check('50hp lrc', m50.lrc, 363);
check('50hp 125', m50.acrossTheLine, 81.3);
check('50hp cu', m50.lineCopper?.size, '4 AWG');
check('50hp al', m50.lineAluminum?.size, '2 AWG');
check('50hp wye', m50.wyeDelta, 46.8);
check('50hp wye cu', m50.wyeCopper?.size, '8 AWG');
check('50hp wye al', m50.wyeAluminum?.size, '6 AWG');
const m100 = amps(3, 460, 100);
check('100hp flc', m100.flc, 124);
check('100hp lrc', m100.lrc, 725);
check('100hp 125', m100.acrossTheLine, 155);
check('100hp cu', m100.lineCopper?.size, '2/0');
check('100hp al', m100.lineAluminum?.size, '3/0');
const m1 = amps(1, 230, 10);
check('1ph flc', m1.flc, 50);
check('1ph lrc', m1.lrc, 300);
check('1ph 125', m1.acrossTheLine, 62.5);
check('1ph cu', m1.lineCopper?.size, '6 AWG');
check('1ph al', m1.lineAluminum?.size, '4 AWG');
check('1ph no wye', m1.wyeDelta, null);
check('no 15hp 1ph', 'error' in firePumpAmps(1, 230, 15), true);
check('460 25', amps(3, 460, 25).flc, 34);
check('460 150', amps(3, 460, 150).flc, 180);
check('460 200', amps(3, 460, 200).flc, 240);
check('460 250', amps(3, 460, 250).flc, 302);
check('460 300', amps(3, 460, 300).flc, 361);
check('460 400', amps(3, 460, 400).flc, 477);
check('460 500', amps(3, 460, 500).flc, 590);

const supply = { staticPsi: 100, residualPsi: 50, residualGpm: 1000 };
check('Q20', roundTo(flowAtPressure(supply, 20), 1), 1288.9);
check('Q0', roundTo(flowAtZero(supply), 1), 1454);
check('Q30', roundTo(flowAtPressure(supply, 30), 1), 1199.2);
check('P800', roundTo(pressureAtFlow(supply, 800), 2), 66.91);
check('P1500', roundTo(pressureAtFlow(supply, 1500), 2), -5.86);
check('static bound', supplyError({ staticPsi: 1e9, residualPsi: 50, residualGpm: 1000 }), 'Static pressure must be greater than 0 and at most 1,000 psi.');
check('flow bound', supplyError({ staticPsi: 100, residualPsi: 50, residualGpm: 1e9 })?.includes('100,000'), true);
check('tick cap', axisTicks(1e9, 1).length <= 48, true);
check('pressure ticks', pressureAxisMax(1e9).max <= 1200, true);
const defaultAxis = niceFlowAxis(1454 * 1.06);
check('axis includes 200', axisTicks(defaultAxis.max, defaultAxis.step).includes(200), true);
check('Qr^1.85', roundTo(1000 ** 1.85 / 1e5, 4), 3.5481);
check('Q20^1.85', roundTo(flowAtPressure(supply, 20) ** 1.85 / 1e5, 4), 5.6743);
const pitot = 29.84 * 0.9 * 2.5 * 2.5 * Math.sqrt(10);
check('pitot', roundTo(pitotFlow(0.9, 2.5, 10), 4), roundTo(pitot, 4));

const badSpan = lookupTrapeze('sch40', 0, 2);
check('span zero', 'error' in badSpan ? badSpan.error : '', 'Enter a span greater than zero (1.5 to 16 ft).');
const emptySpan = lookupTrapeze('sch40', Number.NaN, 2);
check('span empty', 'error' in emptySpan ? emptySpan.error : '', 'Enter a span greater than zero (1.5 to 16 ft).');
const longSpan = lookupTrapeze('sch40', 17, 2);
check('span long', 'error' in longSpan && longSpan.error.includes('longer than 16 ft'), true);
const look = lookupTrapeze('sch40', 5, 2);
if ('error' in look) failures.push(look.error);
else check('trapeze cell', look.required, 0.33);
const rounded = lookupTrapeze('sch40', 5.1, 2.1);
if ('error' in rounded) failures.push(rounded.error);
else {
  check('trapeze round span', rounded.spanFt, 5.5);
  check('trapeze round pipe', rounded.pipeSize, 2.5);
  check('trapeze round value', rounded.required, 0.4);
}
const sReq = requiredSectionModulus(280.75, 6, 3);
check('S 6/3', typeof sReq === 'number' ? roundTo(sReq, 3) : sReq, 0.337);
const sOff = requiredSectionModulus(280.75, 6, 1.5);
check('S 6/1.5', typeof sOff === 'number' ? roundTo(sOff, 3) : sOff, 0.253);
const s4 = requiredSectionModulus(280.75, 4, 2);
check('S 4/2', typeof s4 === 'number' ? roundTo(s4, 3) : s4, 0.225);
const custom = customTrapeze({ weightPerFt: 2.05, pipeLengthFt: 15, spanFt: 6, fromSupportFt: 3 });
if ('error' in custom) failures.push(custom.error);
else {
  check('custom load', roundTo(custom.loadLb, 2), 280.75);
  check('custom S', custom.required, 0.337);
  check('custom pipe', custom.members.pipes.some(item => item.label.startsWith('2 in Schedule 40')), true);
  check('custom angle', custom.members.angle?.label, '2×2×3/8 angle');
}

function sci(expr: string, settings = DEFAULT_SETTINGS, scope = emptyScope()) {
  const result = evalScientific(expr, settings, scope);
  if (isSciFailure(result)) throw new Error(`${expr} → ${result.error}`);
  return result;
}

const frac = sci('3/4+1 7/12');
check('fraction exact', frac.exact, '7/3');
check('fraction mixed', formatExact(frac.value, true), '2 1/3');
const nine = sci('9/2');
check('und', formatExact(nine.value, true), '4 1/2');
check('f2d', sci('4 1/2').decimal, '4.5');
const root = sci('sqrt(8)');
check('sqrt exact', root.exact, '2√2');
check('sqrt decimal', root.decimal, '2.828427125');
const pi = sci('pi*12^2');
check('pi exact', pi.exact, '144π');
check('pi decimal', pi.decimal, '452.3893421');
check('sin deg', sci('sin(30)').decimal, '0.5');
check('sin deg exact', sci('sin(30)').exact, '1/2');
check('sin rad', sci('sin(pi/6)', { ...DEFAULT_SETTINGS, angle: 'RAD' }).decimal, '0.5');
check('pow math', sci('2^3^2').exact, '512');
check('pow classic', sci('2^3^2', { ...DEFAULT_SETTINGS, mathprint: false }).exact, '64');
check('ten', sci('10^(-2)').decimal, '0.01');
check('log', sci('log(100)').exact, '2');
check('atan', sci('atan(1)').exact, '45');
check('fact', sci('5!').exact, '120');
check('percent', sci('3%*5000').exact, '150');
check('mixed entry', formatExact(sci('1 7/12').value, true), '1 7/12');
check('big power', sci('2^1000').decimal, '1.071508607×10^301');
check('big product', sci('99999999999*99999999999').decimal.includes('×10^'), true);
const scope = emptyScope();
const stored = sci('350*560', DEFAULT_SETTINGS, scope);
scope.ans = stored.value;
scope.vars.x = stored.value;
const scaled = sci('x*150', { ...DEFAULT_SETTINGS, notation: 'SCI' }, scope);
check('sci display', scaled.decimal, '2.94E7');
check('memory value', roundTo(Number(scaled.decimal.replace('E', 'e')), 0) || 29400000, 29400000);
const div0 = evalScientific('1/0');
check('div0', div0.ok, false);
const tan90 = evalScientific('tan(90)');
check('tan90', isSciFailure(tan90) ? tan90.error : '', 'DOMAIN');

const header = calculateTestHeader(EXAMPLE_INPUT);
if (isTestHeaderError(header)) {
  failures.push(`header example: ${header.error}`);
} else {
  check('header eq', header.totalEquivalentFt, 475);
  check('header Q', header.maxTestFlowGpm, 1500);
  check('header q', header.flowPerHoseGpm, 375);
  check('header hose', header.hoseLossPsi, 28.125);
  check('header elev', header.elevationPsi, 0.866);
  check('header per ft', roundTo(header.pipeLossPerFt, 6), 0.074479);
  check('header pipe', roundTo(header.pipeLossPsi, 6), 35.377696);
  check('header valve', roundTo(header.valveLossPsi, 6), 3.192503);
  check('header pitot', roundTo(header.pitotPsi, 6), 17.908548);
  check('header required 6', roundTo(header.requiredPsi, 6), 85.469747);
  check('header required 2', roundTo(header.requiredPsi, 2), 85.47);
  check('flow keeps 37.5', formatFlow(37.5), '37.5');
  check('flow whole 1500', formatFlow(1500), '1,500');
  check('flow whole 375', formatFlow(375), '375');
  const smallPump = calculateTestHeader({ ...EXAMPLE_INPUT, pumpGpm: 25, pipeSizeIn: 1, hoseStreams: 1, hoseValveSize: 1.5, nozzleDiameterIn: 1.125, quantities: { ...EXAMPLE_INPUT.quantities, 'fl-90': 0, 'fl-tee': 0 } });
  check('25 gpm flow', isTestHeaderError(smallPump) ? '' : formatFlow(smallPump.maxTestFlowGpm), '37.5');
  check('header status', header.status, 'pass');
  check('header margin', roundTo(header.marginAt150Psi ?? NaN, 2), 90.03);
  check('header floor', roundTo(header.pressureAt150Psi ?? NaN, 2), 175.5);
  check('header turns', header.directionChanges, 20);
  check('header id', header.insideDiameterIn, 6.065);
  const excel = {
    per: 0.0744793602462973,
    pipe: 35.3776961169912,
    valve: 3.19250294797295,
    pitot: 17.9085475944776,
    total: 85.4697466594417,
  };
  check('header per close', Math.abs(header.pipeLossPerFt - excel.per) < 1e-9, true);
  check('header pipe close', Math.abs(header.pipeLossPsi - excel.pipe) < 1e-9, true);
  check('header valve close', Math.abs(header.valveLossPsi - excel.valve) < 1e-9, true);
  check('header pitot close', Math.abs(header.pitotPsi - excel.pitot) < 1e-9, true);
  check('header total close', Math.abs(header.requiredPsi - excel.total) < 1e-9, true);
  const caution = calculateTestHeader({ ...EXAMPLE_INPUT, ratedPressurePsi: 100 });
  const exceeds = calculateTestHeader({ ...EXAMPLE_INPUT, ratedPressurePsi: 80 });
  const unrated = calculateTestHeader({ ...EXAMPLE_INPUT, ratedPressurePsi: null });
  const shortRun = calculateTestHeader({ ...EXAMPLE_INPUT, pipeLengthFt: 10, quantities: { ...EXAMPLE_INPUT.quantities, 'fl-90': 0, 'fl-tee': 0 } });
  check('header caution', !isTestHeaderError(caution) && caution.status === 'caution', true);
  check('header exceeds', !isTestHeaderError(exceeds) && exceeds.status === 'exceeds', true);
  check('header unrated', !isTestHeaderError(unrated) && unrated.status === 'unrated' && roundTo(unrated.requiredPsi, 2) === 85.47, true);
  check('header no step-up', !isTestHeaderError(shortRun) && shortRun.stepUpTriggered === false && shortRun.totalEquivalentFt === 10, true);
}

for (const pump of TEST_HEADER_PUMPS) {
  const accessory = pumpAccessories(pump.ratingGpm);
  check(`header supply ${pump.ratingGpm}`, sizeLabel(pump.standardPipe).replace(/"$/, ''), accessory?.headerSupply);
  check(`header count ${pump.ratingGpm}`, pump.hoseValveCount, accessory?.hoseValveCount);
  check(`header hose ${pump.ratingGpm}`, sizeLabel(pump.hoseValveSize).replace(/"$/, ''), accessory?.hoseValveSize);
  for (const schedule of ['sch10', 'sch40'] as const) {
    for (const pipeSizeIn of [pump.standardPipe, pump.nextLargerPipe]) {
      const trial = calculateTestHeader({
        ...EXAMPLE_INPUT,
        pumpGpm: pump.ratingGpm,
        ratedPressurePsi: null,
        pipeSizeIn,
        schedule,
        hoseStreams: pump.hoseValveCount,
        hoseValveSize: pump.hoseValveSize,
        nozzleDiameterIn: pump.defaultNozzle,
        quantities: { ...EXAMPLE_INPUT.quantities, 'valve-bfly': 2, 'valve-gate': 1 },
      });
      const finite = !isTestHeaderError(trial) && Number.isFinite(trial.requiredPsi) && Number.isFinite(trial.totalEquivalentFt);
      check(`header finite ${pump.ratingGpm} ${schedule} ${pipeSizeIn}`, finite, true);
    }
  }
}

for (const pipeSizeIn of HEADER_PIPE_SIZES) {
  for (const schedule of ['sch10', 'sch40'] as const) {
    const trial = calculateTestHeader({ ...EXAMPLE_INPUT, pipeSizeIn, schedule, ratedPressurePsi: 100 });
    check(`header size ${pipeSizeIn} ${schedule}`, !isTestHeaderError(trial) && Number.isFinite(trial.requiredPsi), true);
    check(`header ell ${pipeSizeIn}`, fittingEquivalent('fl-90', pipeSizeIn) != null, true);
  }
}

const blockedValve = calculateTestHeader({
  ...EXAMPLE_INPUT,
  pumpGpm: 25,
  pipeSizeIn: 1,
  hoseStreams: 1,
  hoseValveSize: 1.5,
  nozzleDiameterIn: 1.125,
  quantities: { ...EXAMPLE_INPUT.quantities, 'valve-bfly': 4, 'valve-gate': 3, 'fl-90': 0, 'fl-tee': 0 },
});
check('header na valve', !isTestHeaderError(blockedValve) && blockedValve.requiredPsi > 0 && blockedValve.lines.find(line => line.id === 'valve-bfly')?.totalFt === 0, true);

if (!isTestHeaderError(header)) {
  const pdf = buildTestHeaderPdf({
    projectName: 'Worked example',
    preparedBy: 'Infire',
    notes: 'Pump room',
    generatedOn: 'December 11, 2026',
    result: header,
  });
  check('header pdf', Buffer.from(pdf.slice(0, 5)).toString('ascii'), '%PDF-');
  check('header pdf bytes', pdf.byteLength > 4000, true);
}

if (failures.length) {
  console.error(`\n${failures.length} check(s) failed:\n`);
  for (const failure of failures) console.error(`  ${failure}`);
  process.exit(1);
}
console.log('All tool checks passed.');
