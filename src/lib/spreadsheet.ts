import { strFromU8, unzipSync } from 'fflate';
import { HttpError } from './errors';

export type ImportedProject = {
  name: string;
  address: string;
  city?: string;
  state?: string;
  zipCode?: string;
  projectType?: string;
  sector?: string;
  year?: number;
  systemsScope?: string;
  description?: string;
  narrative?: string;
};

export type ImportIssue = { row: number; message: string };

type Field = keyof ImportedProject;

const HEADER_FIELDS: Record<string, Field> = {
  projectname: 'name',
  nombreproyecto: 'name',
  nombredeproyecto: 'name',
  nombredelproyecto: 'name',
  nombredelproyectos: 'name',
  proyecto: 'name',
  project: 'name',
  buildingname: 'name',
  nombre: 'name',
  name: 'name',
  address: 'address',
  direccion: 'address',
  domicilio: 'address',
  ubicacion: 'address',
  location: 'address',
  city: 'city',
  ciudad: 'city',
  state: 'state',
  estado: 'state',
  zip: 'zipCode',
  zipcode: 'zipCode',
  codigopostal: 'zipCode',
  postalcode: 'zipCode',
  cp: 'zipCode',
  year: 'year',
  ano: 'year',
  yearbuilt: 'year',
  type: 'projectType',
  projecttype: 'projectType',
  tipo: 'projectType',
  buildingtype: 'projectType',
  tipodeedificio: 'projectType',
  sector: 'sector',
  scope: 'systemsScope',
  alcance: 'systemsScope',
  systemsscope: 'systemsScope',
  description: 'description',
  descripcion: 'description',
  narrative: 'narrative',
  narrativa: 'narrative',
};

const NAME_PRIORITY = ['projectname', 'nombredelproyecto', 'nombredelproyectos', 'nombreproyecto', 'nombredeproyecto', 'proyecto', 'project', 'buildingname', 'nombre', 'name'];

function norm(value: unknown): string {
  return String(value ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '');
}

function cell(value: unknown): string {
  return String(value ?? '').replace(/\s+/g, ' ').trim();
}

function mapHeader(headers: string[]): Record<Field, number> | null {
  const indexes = new Map<Field, { index: number; rank: number }>();
  headers.forEach((header, index) => {
    const key = norm(header);
    const field = HEADER_FIELDS[key];
    if (!field) return;
    const rank = field === 'name' ? NAME_PRIORITY.indexOf(key) : 0;
    const current = indexes.get(field);
    if (!current || rank < current.rank) indexes.set(field, { index, rank });
  });
  if (!indexes.has('name') || !indexes.has('address')) return null;
  const mapped = {} as Record<Field, number>;
  indexes.forEach((value, field) => { mapped[field] = value.index; });
  return mapped;
}

function yearOf(value: string): number | undefined {
  const match = value.match(/\d{4}/);
  if (!match) return undefined;
  const year = Number(match[0]);
  if (year < 1900 || year > 2100) return undefined;
  return year;
}

function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let value = '';
  let quoted = false;
  const source = text.replace(/^\uFEFF/, '');
  for (let i = 0; i < source.length; i++) {
    const char = source[i];
    if (quoted) {
      if (char === '"') {
        if (source[i + 1] === '"') { value += '"'; i += 1; }
        else quoted = false;
      } else value += char;
    } else if (char === '"') quoted = true;
    else if (char === ',') { row.push(value); value = ''; }
    else if (char === '\n') { row.push(value); rows.push(row); row = []; value = ''; }
    else if (char !== '\r') value += char;
  }
  if (value.length || row.length) { row.push(value); rows.push(row); }
  return rows;
}

function decodeXml(value: string): string {
  return value
    .replace(/&#x([0-9a-f]+);/gi, (_, hex) => String.fromCodePoint(parseInt(hex, 16)))
    .replace(/&#(\d+);/g, (_, num) => String.fromCodePoint(Number(num)))
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&amp;/g, '&');
}

function columnIndex(ref: string): number {
  const letters = ref.replace(/[0-9]/g, '');
  let index = 0;
  for (const char of letters) index = index * 26 + (char.toUpperCase().charCodeAt(0) - 64);
  return Math.max(0, index - 1);
}

function readXlsx(bytes: Buffer): string[][] {
  let files: Record<string, Uint8Array>;
  try {
    files = unzipSync(new Uint8Array(bytes));
  } catch {
    throw new HttpError(400, 'No se pudo leer el Excel.');
  }
  let total = 0;
  for (const file of Object.values(files)) {
    total += file.length;
    if (total > 20 * 1024 * 1024) throw new HttpError(400, 'El Excel es demasiado grande.');
  }
  const names = Object.keys(files);
  const sheetName = names.find(name => /xl\/worksheets\/sheet1\.xml$/i.test(name))
    || names.find(name => /xl\/worksheets\/sheet\d+\.xml$/i.test(name));
  if (!sheetName) throw new HttpError(400, 'El Excel no tiene una hoja.');

  const sharedXml = files['xl/sharedStrings.xml'] ? strFromU8(files['xl/sharedStrings.xml']) : '';
  const shared = Array.from(sharedXml.matchAll(/<si\b[\s\S]*?<\/si>/g)).map(item =>
    Array.from(item[0].matchAll(/<t[^>]*>([\s\S]*?)<\/t>/g)).map(part => decodeXml(part[1])).join('')
  );
  const sheet = strFromU8(files[sheetName]);
  const rows = Array.from(sheet.matchAll(/<row\b[\s\S]*?<\/row>/g)).slice(0, 500);
  return rows.map(row => {
    const values: string[] = [];
    const cells = Array.from(row[0].matchAll(/<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g));
    for (let cellIndex = 0; cellIndex < cells.length; cellIndex++) {
      const cellMatch = cells[cellIndex];
      const attrs = cellMatch[1];
      const body = cellMatch[2] || '';
      const ref = attrs.match(/\br="([A-Z]+)\d+"/i)?.[1] || '';
      const index = ref ? columnIndex(ref) : values.length;
      const type = attrs.match(/\bt="([^"]+)"/)?.[1] || '';
      let text = '';
      if (type === 'inlineStr') {
        text = Array.from(body.matchAll(/<t[^>]*>([\s\S]*?)<\/t>/g)).map(part => decodeXml(part[1])).join('');
      } else {
        const raw = body.match(/<v>([\s\S]*?)<\/v>/)?.[1] || '';
        text = type === 's' ? (shared[Number(raw)] || '') : decodeXml(raw);
      }
      while (values.length < index) values.push('');
      values[index] = text;
    }
    return values;
  });
}

export function parseSpreadsheet(bytes: Buffer, filename: string): { projects: ImportedProject[]; issues: ImportIssue[] } {
  const lower = filename.toLowerCase();
  if (!lower.endsWith('.xlsx') && !lower.endsWith('.csv')) {
    throw new HttpError(400, 'Usa un archivo .xlsx o .csv.');
  }
  if (bytes.length > 5 * 1024 * 1024) throw new HttpError(400, 'El archivo supera 5 MB.');
  const matrix = (lower.endsWith('.csv') ? parseCsv(bytes.toString('utf8')) : readXlsx(bytes)).slice(0, 500);
  const rows = matrix.filter(row => row.some(value => cell(value)));
  if (rows.length === 0) throw new HttpError(400, 'El archivo está vacío.');

  let headerAt = -1;
  let mapped: Record<Field, number> | null = null;
  for (let i = 0; i < Math.min(5, rows.length); i++) {
    mapped = mapHeader(rows[i].map(cell));
    if (mapped) { headerAt = i; break; }
  }

  const dataRows = headerAt >= 0 ? rows.slice(headerAt + 1) : rows;
  const projects: ImportedProject[] = [];
  const issues: ImportIssue[] = [];
  dataRows.forEach((row, index) => {
    const excelRow = headerAt >= 0 ? headerAt + index + 2 : index + 1;
    const value = (field: Field, fallback: number): string => {
      const column = mapped ? mapped[field] : fallback;
      if (column === undefined) return '';
      return cell(row[column]);
    };
    const name = value('name', 0);
    const address = value('address', 1);
    if (!name && !address) return;
    if (!name || !address) {
      issues.push({ row: excelRow, message: 'Cada fila necesita nombre del proyecto y dirección.' });
      return;
    }
    projects.push({
      name: name.slice(0, 160),
      address: address.slice(0, 240),
      city: value('city', 2).slice(0, 80) || undefined,
      state: value('state', 3).slice(0, 40) || undefined,
      zipCode: value('zipCode', 4).slice(0, 20) || undefined,
      projectType: value('projectType', 5).slice(0, 80) || undefined,
      sector: mapped ? value('sector', -1).slice(0, 80) || undefined : undefined,
      year: yearOf(value('year', -1)),
      systemsScope: mapped ? value('systemsScope', -1).slice(0, 500) || undefined : undefined,
      description: mapped ? value('description', -1).slice(0, 2000) || undefined : undefined,
      narrative: mapped ? value('narrative', -1).slice(0, 8000) || undefined : undefined,
    });
  });

  if (projects.length === 0) {
    throw new HttpError(400, issues[0]?.message || 'No encontré filas con nombre y dirección.');
  }
  return { projects, issues };
}
