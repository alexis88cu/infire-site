/**
 * Client-side calculation sheet for the pump test header tool.
 * White letter page, charcoal type, Infire accent bar. No NFPA prose is copied.
 */

import { jsPDF } from 'jspdf';
import autoTable, { type UserOptions } from 'jspdf-autotable';
import { sizeLabel } from './data/test-header-tables';
import { formatNumber, roundTo } from './format';
import type { TestHeaderResult } from './test-header';

export type TestHeaderPdfInput = {
  projectName: string;
  preparedBy: string;
  notes: string;
  generatedOn: string;
  result: TestHeaderResult;
};

type DocWithTable = jsPDF & { lastAutoTable?: { finalY: number } };

const RED: [number, number, number] = [194, 48, 36];
const INK: [number, number, number] = [28, 32, 36];
const MUTED: [number, number, number] = [80, 86, 94];
const RULE: [number, number, number] = [214, 218, 222];
const BAND: [number, number, number] = [255, 236, 232];
const ZEBR: [number, number, number] = [248, 249, 250];

const LEFT = 36;
const RIGHT = 576;
const BOTTOM = 740;

export function testHeaderPdfName(pumpGpm: number): string {
  return `Infire-Test-Header-Calculation-${pumpGpm}GPM.pdf`;
}

function paintBar(doc: jsPDF) {
  doc.setFillColor(...RED);
  doc.rect(0, 0, doc.internal.pageSize.getWidth(), 8, 'F');
}

function paintFooters(doc: jsPDF) {
  const pages = doc.getNumberOfPages();
  for (let page = 1; page <= pages; page += 1) {
    doc.setPage(page);
    paintBar(doc);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(...MUTED);
    doc.text('Infire Inc.  ·  www.infireinc.com  ·  Pump test header calculation', LEFT, 780);
    doc.text(`Page ${page} of ${pages}`, RIGHT, 780, { align: 'right' });
  }
}

function psi(value: number, digits = 6): string {
  return `${formatNumber(value, digits)} psi`;
}

function gpm(value: number): string {
  const digits = Math.abs(value - roundTo(value, 0)) < 1e-6 ? 0 : 2;
  return `${formatNumber(value, digits)} gpm`;
}

function feet(value: number): string {
  const whole = Math.abs(value - roundTo(value, 0)) < 1e-6;
  const tenth = Math.abs(value - roundTo(value, 1)) < 1e-6;
  return `${formatNumber(value, whole ? 0 : tenth ? 1 : 2)} ft`;
}

function count(value: number): string {
  return formatNumber(value, Math.abs(value - roundTo(value, 0)) < 1e-6 ? 0 : 2);
}

function ensure(doc: jsPDF, y: number, need: number): number {
  if (y + need <= BOTTOM) return y;
  doc.addPage();
  return 28;
}

function heading(doc: jsPDF, text: string, y: number): number {
  const top = ensure(doc, y, 28);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(...INK);
  doc.text(text, LEFT, top);
  doc.setDrawColor(...RED);
  doc.setLineWidth(1.15);
  doc.line(LEFT, top + 4, RIGHT, top + 4);
  return top + 12;
}

function drawTable(doc: jsPDF, y: number, options: UserOptions): number {
  autoTable(doc, {
    startY: y,
    margin: { top: 22, right: LEFT, bottom: 42, left: LEFT },
    theme: 'plain',
    styles: {
      font: 'helvetica',
      fontSize: 8.5,
      textColor: INK,
      cellPadding: { top: 3.1, right: 4, bottom: 3.1, left: 4 },
      lineColor: RULE,
      lineWidth: 0.2,
      valign: 'middle',
    },
    headStyles: {
      fillColor: INK,
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      fontSize: 8,
    },
    alternateRowStyles: { fillColor: ZEBR },
    ...options,
  });
  return (doc as DocWithTable).lastAutoTable?.finalY ?? y;
}

function paragraph(doc: jsPDF, text: string, y: number, size = 8.5): number {
  const lines = doc.splitTextToSize(text, RIGHT - LEFT) as string[];
  const height = lines.length * (size + 2.6);
  const top = ensure(doc, y, height + 2);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(size);
  doc.setTextColor(...INK);
  doc.text(lines, LEFT, top);
  return top + height + 4;
}

function statusSentence(result: TestHeaderResult): string {
  if (result.status === 'unrated' || result.ratedPressurePsi == null || result.pressureAt150Psi == null) {
    return 'Rated pump pressure was left blank. It is not used in the loss total. Enter it when you want a comparison against 65% and 100% of rating.';
  }
  const lead = `Rated pressure ${psi(result.ratedPressurePsi, 2)} is not part of the loss total. At 150% of rated flow, NFPA 20 §4.8.2 calls for at least 65% of rated pressure (${psi(result.pressureAt150Psi, 2)}). Required discharge pressure is ${psi(result.requiredPsi, 2)}.`;
  if (result.status === 'pass') return `${lead} That floor is met, with ${psi(result.marginAt150Psi ?? 0, 2)} of margin.`;
  if (result.status === 'caution') {
    return `${lead} The required pressure is above that 65% floor and still within rated pressure. The test may need more suction pressure or a larger header pipe.`;
  }
  return `${lead} The required pressure exceeds rated pressure by ${psi(result.requiredPsi - result.ratedPressurePsi, 2)}.`;
}

function stepUpSentence(result: TestHeaderResult): string {
  const rule = 'NFPA 20 (2025) §4.22.3.4 steps the supply up one pipe size above Table 4.28(a) when the pipe from the pump discharge connection to the hose-valve header is longer than 15 ft (4.5 m), or when that pipe contains more than four direction-changing fittings. Sizing the actual test setup by hydraulic calculation (§4.22.3.4(3) and Annex A Figure A.4.22.3.4(3)) is the other accepted path, and it is the method used here. The 2025 edition uses 15 ft and four fittings.';
  const facts = `This run is ${feet(result.pipeLengthFt)} with ${count(result.directionChanges)} direction-changing fittings (elbows and tees). Table 4.28(a) standard supply for ${formatNumber(result.pump.ratingGpm, 0)} gpm is ${sizeLabel(result.pump.standardPipe)}. The next larger size is ${sizeLabel(result.pump.nextLargerPipe)}. Selected pipe is ${sizeLabel(result.pipeSizeIn)}.`;
  if (result.stepUpTriggered) {
    return `${rule} ${facts} The length or the fitting count would call for the next larger size if the header were not sized by this calculation.`;
  }
  return `${rule} ${facts} Neither the length nor the fitting count calls for a size above the standard supply.`;
}

export function buildTestHeaderPdf(input: TestHeaderPdfInput): Uint8Array {
  const { result } = input;
  const doc = new jsPDF({ unit: 'pt', format: 'letter' });
  paintBar(doc);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(...RED);
  doc.text('INFIRE INC.', LEFT, 28);
  doc.setFontSize(15);
  doc.setTextColor(...INK);
  doc.text('PUMP TEST HEADER SIZE CALCULATION', LEFT, 48);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(...MUTED);
  doc.text(input.generatedOn, RIGHT, 28, { align: 'right' });

  let y = 64;
  const project = input.projectName.trim();
  const prepared = input.preparedBy.trim();
  const notes = input.notes.trim();
  doc.setFontSize(9);
  doc.setTextColor(...INK);
  if (project || prepared) {
    const bits = [project ? `Project: ${project}` : '', prepared ? `Prepared by: ${prepared}` : ''].filter(Boolean).join('   ·   ');
    const wrapped = doc.splitTextToSize(bits, RIGHT - LEFT) as string[];
    doc.text(wrapped, LEFT, y);
    y += wrapped.length * 12;
  }
  if (notes) {
    const wrapped = doc.splitTextToSize(`Notes / location: ${notes}`, RIGHT - LEFT) as string[];
    doc.text(wrapped, LEFT, y);
    y += wrapped.length * 12;
  }
  doc.setFontSize(8);
  doc.setTextColor(...MUTED);
  const cite = doc.splitTextToSize(
    'NFPA 20 (2025 Edition) — §4.22.3.4, §4.28 Table 4.28(a), & Annex A Figure A.4.22.3.4(3)',
    RIGHT - LEFT,
  ) as string[];
  doc.text(cite, LEFT, y + 2);
  y += cite.length * 11 + 8;

  y = heading(doc, '1  —  Pump and test header parameters', y);
  const scheduleLabel = result.schedule === 'sch10' ? 'Schedule 10' : 'Schedule 40';
  const diameterNote = result.diameterSource === 'astm' ? 'ASTM steel' : 'Workbook diameter';
  y = drawTable(doc, y + 2, {
    body: [
      ['Pump rating', gpm(result.pump.ratingGpm), 'Rated pressure', result.ratedPressurePsi == null ? 'Not entered' : psi(result.ratedPressurePsi, 2)],
      ['Maximum test flow (150%)', gpm(result.maxTestFlowGpm), 'Hose streams', count(result.hoseStreams)],
      ['Hose / valve size', sizeLabel(result.hoseValveSize), 'Nozzle size and coefficient', `${sizeLabel(result.nozzleDiameterIn)}   ·   c = ${formatNumber(result.nozzleCoefficient, 2)}`],
      ['Header pipe', `${sizeLabel(result.pipeSizeIn)}  ${scheduleLabel}`, 'Inside diameter', `${formatNumber(result.insideDiameterIn, 3)} in (${diameterNote})`],
      ['C-factor (Hazen–Williams)', count(result.cFactor), 'Pipe length', feet(result.pipeLengthFt)],
      ['Hose length', feet(result.hoseLengthFt), 'Pump / header elevation', `${feet(result.pumpElevationFt)}  /  ${feet(result.headerElevationFt)}`],
    ],
  });

  y = heading(doc, '2  —  Fittings and equivalent length', y + 14);
  const active = result.lines.filter(line => line.qty > 0);
  const fittingBody: UserOptions['body'] = active.map(line => [
    sizeLabel(line.nominalIn),
    `${line.group} — ${line.name}`,
    count(line.qty),
    line.unitFt == null ? 'N/A' : feet(line.unitFt),
    feet(line.totalFt),
  ]);
  fittingBody.push(['—', 'Pipe length', '—', '—', feet(result.pipeLengthFt)]);
  fittingBody.push([
    { content: 'Total equivalent length', colSpan: 4, styles: { fontStyle: 'bold', fillColor: BAND } },
    { content: feet(result.totalEquivalentFt), styles: { fontStyle: 'bold', fillColor: BAND } },
  ]);
  y = drawTable(doc, y + 2, {
    head: [['Diameter', 'Type', 'Qty', 'Unit equiv.', 'Total equiv.']],
    body: fittingBody,
    columnStyles: {
      0: { cellWidth: 62 },
      2: { cellWidth: 48, halign: 'right' },
      3: { cellWidth: 78, halign: 'right' },
      4: { cellWidth: 78, halign: 'right' },
    },
  });
  if (!active.length) {
    y = paragraph(doc, 'No fittings were entered with a quantity greater than zero. Equivalent length is the pipe length alone.', y + 6, 8);
  }

  y = heading(doc, '3  —  Hydraulic loss summary', y + 14);
  const lossRow = (label: string, value: string, emphasize = false) => (
    emphasize
      ? [
        { content: label, styles: { fontStyle: 'bold' as const, fillColor: BAND, textColor: INK } },
        { content: value, styles: { fontStyle: 'bold' as const, fillColor: BAND, textColor: RED, halign: 'right' as const } },
      ]
      : [label, { content: value, styles: { halign: 'right' as const } }]
  );
  y = drawTable(doc, y + 2, {
    head: [['Item', 'Value']],
    body: [
      lossRow('Pipe friction loss', `${formatNumber(result.pipeLossPerFt, 6)} psi/ft`),
      lossRow('Total loss in the test header pipe', psi(result.pipeLossPsi)),
      lossRow('Flow in each hose', gpm(result.flowPerHoseGpm)),
      lossRow('Friction loss in the hose', psi(result.hoseLossPsi)),
      lossRow(`Hose valve (${feet(result.valveEquivFt)} of ${formatNumber(result.valveIdIn, 3)} in Schedule 40)`, psi(result.valveLossPsi)),
      lossRow('Required Pitot pressure', psi(result.pitotPsi)),
      lossRow('Elevation difference', psi(result.elevationPsi)),
      lossRow('Required pump discharge pressure', `${psi(result.requiredPsi, 2)}   (${psi(result.requiredPsi)})`, true),
    ],
    columnStyles: { 1: { cellWidth: 220 } },
  });

  y = heading(doc, '4  —  Pump pressure check and NFPA 20 (2025) notes', y + 14);
  y = paragraph(doc, statusSentence(result), y + 4);
  y = paragraph(doc, stepUpSentence(result), y);
  if (result.hoseFactorIsForTwoAndHalf) {
    y = paragraph(doc, 'Hose friction still uses the factor 2 from the 2½ in. hose example (28.125 psi per 100 ft at 375 gpm). A 1½ in. hose loses more pressure. Substitute the listed hose loss when the test uses that hose.', y);
  }
  y = paragraph(doc, 'The supply pipe needs a listed indicating gate or butterfly valve near the pump, and a drain valve or automatic ball drip at the low point (§4.22.3.3). Connect the header to the pump discharge piping between the discharge check valve and the discharge control valve, where the test water will not harm the driver or controller (A.4.22.3.1).', y);
  y = paragraph(doc, 'Prove the installation with a flow test at the lesser of 150% of rated flow and the most flow available at the lowest permitted suction pressure. The test has to reach at least the Pitot pressure used above (§4.22.3.4.1).', y);
  paragraph(doc, 'Informational calculation for preliminary coordination. Confirm the inside diameter, fitting equivalent lengths, hose friction, and the test layout with the project documents and the authority having jurisdiction before relying on this sheet. www.infireinc.com', y);

  paintFooters(doc);
  return new Uint8Array(doc.output('arraybuffer'));
}

export function downloadTestHeaderPdf(input: TestHeaderPdfInput): void {
  const bytes = buildTestHeaderPdf(input);
  const copy = new ArrayBuffer(bytes.byteLength);
  new Uint8Array(copy).set(bytes);
  const blob = new Blob([copy], { type: 'application/pdf' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = testHeaderPdfName(input.result.pump.ratingGpm);
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}
