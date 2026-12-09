import { NFPA_STANDARDS } from './nfpa';
import type { TrainingQuestion } from './types';

/** Standards covered by the Training quiz. */
export const TRAINING_STANDARDS = ['13', '13R', '13D', '14', '20', '25', '22', '409', '88A', '1'] as const;
export const QUIZ_LENGTH = 10;
export const PASS_PERCENT = 70;
/** Questions per standard in the automatic monthly pool (10 standards x 3 = 30). */
export const AUTO_PER_STANDARD = 3;

export const MONTH_RE = /^\d{4}-(0[1-9]|1[0-2])$/;

export function monthKey(date: Date = new Date()): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
}

export function monthLabel(key: string): string {
  const [y, m] = key.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, 1)).toLocaleDateString('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' });
}

/** Small deterministic PRNG (mulberry32). */
export function seededRandom(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hash(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) { h ^= text.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}

export function shuffle<T>(list: T[], rand: () => number = Math.random): T[] {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** Year the question was written against. Falls back to the current edition in the NFPA map. */
export function questionEdition(q: { standard?: string; edition?: number | null }): number | undefined {
  const own = Number(q.edition);
  if (Number.isInteger(own) && own >= 1990 && own <= 2100) return own;
  const standard = String(q.standard ?? '').trim();
  const current = NFPA_STANDARDS[standard]?.edition;
  return typeof current === 'number' ? current : undefined;
}

/** `NFPA 13 (2025 ed.)`, or `NFPA 13` when neither the question nor the editions map has a year. */
export function standardLabel(q: { standard?: string; edition?: number | null }): string {
  const standard = String(q.standard ?? '').trim();
  const name = standard ? `NFPA ${standard}` : 'NFPA';
  const edition = questionEdition(q);
  return edition ? `${name} (${edition} ed.)` : name;
}

/** `NFPA 13 (2025) §8.2.4.3.2`. Empty when the question has no section. */
export function citationLine(q: { standard?: string; edition?: number | null; section?: string | null }): string {
  const section = String(q.section ?? '').trim();
  if (!section) return '';
  const standard = String(q.standard ?? '').trim();
  const edition = questionEdition(q);
  const head = edition ? `NFPA ${standard} (${edition})` : `NFPA ${standard}`;
  return `${head} §${section}`;
}

/** Drop a trailing "Reference: NFPA …" sentence so the citation line is not repeated. */
export function displayExplanation(text: string): string {
  return text.replace(/\s*Reference:\s*NFPA\b[\s\S]*$/i, '').trim();
}

export function referenceLine(q: Pick<TrainingQuestion, 'standard' | 'edition' | 'section'>): string {
  return citationLine(q) || standardLabel(q);
}

export interface MonthPool {
  month: string;
  /** assigned = the month has its own questions (enough for a quiz); mixed = few assigned, topped up automatically; auto = seeded selection only. */
  source: 'assigned' | 'mixed' | 'auto';
  questions: TrainingQuestion[];
  assignedCount: number;
}

/** Automatic, deterministic selection for a month: 3 per standard, rotating through each standard's general bank month by month. */
export function seededPool(bank: TrainingQuestion[], month: string): TrainingQuestion[] {
  const [y, m] = month.split('-').map(Number);
  const monthIndex = y * 12 + (m - 1);
  // The general bank is every active question that is not reserved for specific months.
  const general = bank.filter(q => q.active !== false && !q.monthOnly);
  const out: TrainingQuestion[] = [];
  const standards = Array.from(new Set(general.map(q => q.standard)));
  for (const std of standards) {
    const list = general.filter(q => q.standard === std).sort((a, b) => a.id.localeCompare(b.id));
    const ordered = shuffle(list, seededRandom(hash(`std-${std}`)));
    const n = ordered.length;
    const take = Math.min(AUTO_PER_STANDARD, n);
    const start = (monthIndex * AUTO_PER_STANDARD) % n;
    for (let i = 0; i < take; i++) out.push(ordered[(start + i) % n]);
  }
  return out;
}

/** The pool a month's quiz draws from. Uses the questions explicitly assigned to the month when they exist. */
export function monthPool(bank: TrainingQuestion[], month: string): MonthPool {
  const assigned = bank.filter(q => q.active !== false && (q.months || []).includes(month));
  if (assigned.length >= QUIZ_LENGTH) return { month, source: 'assigned', questions: assigned, assignedCount: assigned.length };
  const ids = new Set(assigned.map(q => q.id));
  const auto = seededPool(bank, month).filter(q => !ids.has(q.id));
  return {
    month,
    source: assigned.length ? 'mixed' : 'auto',
    questions: [...assigned, ...auto],
    assignedCount: assigned.length,
  };
}

/** Pick one quiz: round-robin across standards so the quiz spreads over as many standards as the pool has. */
export function pickQuiz(pool: TrainingQuestion[], count = QUIZ_LENGTH, rand: () => number = Math.random, avoid: string[] = []): TrainingQuestion[] {
  const by = new Map<string, TrainingQuestion[]>();
  for (const q of shuffle(pool, rand)) {
    const list = by.get(q.standard) || [];
    list.push(q);
    by.set(q.standard, list);
  }
  const standards = shuffle(Array.from(by.keys()), rand);
  const lists = standards.map(s => {
    const l = by.get(s) as TrainingQuestion[];
    // try to prefer questions that were not in the previous attempt
    return [...l.filter(q => !avoid.includes(q.id)), ...l.filter(q => avoid.includes(q.id))];
  });
  const picked: TrainingQuestion[] = [];
  for (let round = 0; picked.length < count; round++) {
    let added = false;
    for (const l of lists) {
      if (picked.length >= count) break;
      if (round < l.length) { picked.push(l[round]); added = true; }
    }
    if (!added) break;
  }
  return shuffle(picked, rand);
}

/** Shuffle the options of a question for display and track where the right answer went. */
export function shuffledOptions(q: TrainingQuestion, rand: () => number = Math.random): { options: string[]; correctIndex: number } {
  const order = shuffle(q.options.map((_, i) => i), rand);
  return { options: order.map(i => q.options[i]), correctIndex: order.indexOf(q.correctIndex) };
}

export function cleanQuestionInput(input: Record<string, unknown>, known: readonly string[] = TRAINING_STANDARDS): { error?: undefined; value: Omit<TrainingQuestion, 'id' | 'active' | 'months' | 'monthOnly' | 'createdAt' | 'updatedAt'> } | { error: string; value?: undefined } {
  const standard = String(input.standard ?? '').trim().toUpperCase().replace(/^NFPA\s*/, '');
  if (!known.includes(standard)) return { error: `standard must be one of: ${known.join(', ')}.` };
  const edition = Number(input.edition);
  if (!Number.isInteger(edition) || edition < 1990 || edition > 2100) return { error: 'edition must be a year such as 2025.' };
  const question = String(input.question ?? '').trim();
  if (question.length < 10 || question.length > 600) return { error: 'question must be 10 to 600 characters.' };
  const options = Array.isArray(input.options) ? input.options.map(o => String(o ?? '').trim()) : [];
  if (options.length !== 4 || options.some(o => !o || o.length > 300)) return { error: 'options must be exactly 4 non-empty answers (300 characters max each).' };
  if (new Set(options.map(o => o.toLowerCase())).size !== 4) return { error: 'options must be 4 different answers.' };
  const rawIndex = input.correctIndex ?? input.answer;
  const correctIndex = Number(rawIndex);
  if (rawIndex === '' || rawIndex === null || rawIndex === undefined || !Number.isInteger(correctIndex) || correctIndex < 0 || correctIndex > 3) {
    return { error: 'correctIndex must be 0, 1, 2 or 3.' };
  }
  const explanation = String(input.explanation ?? '').trim();
  if (explanation.length < 10 || explanation.length > 1500) return { error: 'explanation must be 10 to 1500 characters.' };
  const section = String(input.section ?? '').trim().slice(0, 60);
  return { value: { standard, edition, question, options, correctIndex, explanation, ...(section ? { section } : {}) } };
}
