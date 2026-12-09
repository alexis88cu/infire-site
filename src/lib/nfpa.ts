import type { Article, SourceRef } from './types';

/**
 * Current editions of the NFPA standards this site cites.
 * Source of truth: the "Current Edition" line on each standard's page at nfpa.org
 * (https://www.nfpa.org/codes-and-standards/nfpa-<n>-standard-development/<n>).
 * Last verified: 2026-12-08. Update this file (and re-verify) whenever NFPA issues a new edition.
 */
export const NFPA_VERIFIED_ON = '2026-12-08';

export interface NfpaStandard {
  id: string; // "13", "13R", "88A"
  title: string;
  edition: number;
}

const LIST: NfpaStandard[] = [
  { id: '1', title: 'Fire Code', edition: 2027 },
  { id: '3', title: 'Standard for Commissioning of Fire Protection and Life Safety Systems', edition: 2027 },
  { id: '4', title: 'Standard for Integrated Fire Protection and Life Safety System Testing', edition: 2027 },
  { id: '13', title: 'Standard for the Installation of Sprinkler Systems', edition: 2025 },
  { id: '13R', title: 'Standard for the Installation of Sprinkler Systems in Low-Rise Residential Occupancies', edition: 2025 },
  { id: '13D', title: 'Standard for the Installation of Sprinkler Systems in One- and Two-Family Dwellings and Manufactured Homes', edition: 2025 },
  { id: '14', title: 'Standard for the Installation of Standpipe and Hose Systems', edition: 2024 },
  { id: '20', title: 'Standard for the Installation of Stationary Pumps for Fire Protection', edition: 2025 },
  { id: '22', title: 'Standard for Water Tanks for Private Fire Protection', edition: 2023 },
  { id: '24', title: 'Standard for the Installation of Private Fire Service Mains and Their Appurtenances', edition: 2025 },
  { id: '25', title: 'Standard for the Inspection, Testing, and Maintenance of Water-Based Fire Protection Systems', edition: 2026 },
  { id: '72', title: 'National Fire Alarm and Signaling Code', edition: 2025 },
  { id: '88A', title: 'Standard for Parking Structures', edition: 2027 },
  { id: '92', title: 'Standard for Smoke Control Systems', edition: 2024 },
  { id: '96', title: 'Standard for Ventilation Control and Fire Protection of Commercial Cooking Operations', edition: 2027 },
  { id: '101', title: 'Life Safety Code', edition: 2027 },
  { id: '170', title: 'Standard for Fire Safety and Emergency Symbols', edition: 2024 },
  { id: '241', title: 'Standard for Safeguarding Construction, Alteration, and Demolition Operations', edition: 2027 },
  { id: '291', title: 'Recommended Practice for Water Flow Testing and Marking of Hydrants', edition: 2025 },
  { id: '409', title: 'Standard on Aircraft Hangars', edition: 2026 },
];

export const NFPA_STANDARDS: Record<string, NfpaStandard> = Object.fromEntries(LIST.map(s => [s.id, s]));

export function nfpaUrl(id: string): string {
  const k = id.toLowerCase();
  return `https://www.nfpa.org/codes-and-standards/nfpa-${k}-standard-development/${k}`;
}

export function nfpaLabel(id: string): string {
  const s = NFPA_STANDARDS[id.toUpperCase()];
  return s ? `NFPA ${s.id}, ${s.title} (${s.edition} Edition)` : `NFPA ${id}`;
}

/** NFPA standard ids named in a piece of text ("NFPA 13", "NFPA 13R", "13R or 13D"). */
export function findNfpaIds(text: string): string[] {
  const found = new Set<string>();
  const re = /NFPA\s+(\d{1,4}[A-Z]?)\b/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text))) found.add(m[1].toUpperCase());
  if (/\b13R\b/.test(text)) found.add('13R');
  if (/\b13D\b/.test(text)) found.add('13D');
  return Array.from(found).filter(id => NFPA_STANDARDS[id]);
}

const NFPA_PAGE = /nfpa\.org\/codes-and-standards\/(?:nfpa-([0-9]+[a-z]?)(?:-standard-development\/[0-9a-z]+)?|nfpa\/([0-9]+[a-z]?))\/?$/i;

/**
 * Sources to show under an article. Every NFPA standard the article mentions links to its
 * official nfpa.org page and names the current edition; other sources are kept as written.
 */
export function articleSources(article: Pick<Article, 'title' | 'subtitle' | 'hook' | 'body' | 'takeaway' | 'tags' | 'sources'>): SourceRef[] {
  const tags = Array.isArray(article.tags) ? article.tags.join(' ') : article.tags || '';
  const text = [article.title, article.subtitle, article.hook, article.body, article.takeaway, tags].filter(Boolean).join('\n');
  const ids: string[] = [];
  const others: SourceRef[] = [];
  for (const s of article.sources || []) {
    const m = s.url.match(NFPA_PAGE);
    const id = (m?.[1] || m?.[2] || '').toUpperCase();
    if (id && NFPA_STANDARDS[id]) { if (!ids.includes(id)) ids.push(id); } else others.push(s);
  }
  for (const id of findNfpaIds(text)) if (!ids.includes(id)) ids.push(id);
  const nfpaSources = ids.map(id => ({ title: nfpaLabel(id), url: nfpaUrl(id) }));
  return [...nfpaSources, ...others];
}
