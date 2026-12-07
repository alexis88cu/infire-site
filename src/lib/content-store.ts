import { randomBytes, randomUUID } from 'crypto';
import { GitConflictError, HttpError } from './errors';
import { commitFiles, readText, type RepoFile, withStoreLock } from './github';
import { decodeImageBase64, downloadImage } from './images';
import { decryptJson, encryptJson } from './secrets';
import { isSlug, slugify, uniqueSlug } from './slug';
import type { Article, Project, PublishStatus, SourceRef, Subscriber, SubscriberStatus } from './types';
import type { ImportedProject } from './spreadsheet';

const PROJECTS_PATH = 'src/lib/projects.json';
const BLOG_PATH = 'src/lib/blog.json';
const SUBSCRIBERS_PATH = 'src/lib/subscribers.json';

const ACTIVE_SEND: SubscriberStatus[] = ['active'];

export function cleanEmail(value: unknown): string {
  const email = String(value || '').trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 200) {
    throw new HttpError(400, 'Correo electrónico inválido.');
  }
  return email;
}

export function cleanTags(value: unknown): string[] {
  const list = Array.isArray(value) ? value : String(value || '').split(',');
  return Array.from(new Set(list.map(tag => String(tag).trim()).filter(Boolean))).slice(0, 12).map(tag => tag.slice(0, 40));
}

export function parseSources(input: unknown): SourceRef[] {
  if (input === undefined || input === null) return [];
  if (!Array.isArray(input)) throw new HttpError(400, 'sources debe ser una lista.');
  if (input.length > 20) throw new HttpError(400, 'Máximo 20 fuentes.');
  return input.map((item, index) => {
    if (!item || typeof item !== 'object') throw new HttpError(400, `La fuente ${index + 1} no es válida.`);
    const record = item as { title?: unknown; url?: unknown };
    const title = String(record.title || '').trim();
    const url = String(record.url || '').trim();
    if (!title || !url) throw new HttpError(400, `La fuente ${index + 1} necesita título y URL.`);
    let parsed: URL;
    try { parsed = new URL(url); } catch { throw new HttpError(400, `La URL de la fuente ${index + 1} no es válida.`); }
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      throw new HttpError(400, `La fuente ${index + 1} debe usar http o https.`);
    }
    return { title: title.slice(0, 300), url: parsed.toString().slice(0, 500) };
  });
}

function requireSources(sources: SourceRef[]): void {
  if (sources.length === 0) throw new HttpError(400, 'Agrega al menos una fuente con título y URL antes de publicar.');
}

async function readJson<T>(path: string, fallback: T): Promise<T> {
  const text = await readText(path);
  if (!text || !text.trim()) return fallback;
  try {
    return JSON.parse(text) as T;
  } catch {
    throw new HttpError(500, `No se pudo leer ${path}.`);
  }
}

function jsonFile(path: string, value: unknown): RepoFile {
  return { path, bytes: Buffer.from(`${JSON.stringify(value, null, 2)}\n`) };
}

async function mutate<T>(run: () => Promise<{ files: RepoFile[]; message: string; result: T }>): Promise<T> {
  return withStoreLock(async () => {
    let last: unknown;
    for (let attempt = 0; attempt < 3; attempt++) {
      const pending = await run();
      try {
        await commitFiles(pending.files, pending.message);
        return pending.result;
      } catch (error) {
        last = error;
        if (error instanceof GitConflictError && attempt < 2) continue;
        throw error;
      }
    }
    throw last;
  });
}

function nowIso(): string {
  return new Date().toISOString();
}

function text(value: unknown, max: number): string | undefined {
  if (value === undefined || value === null) return undefined;
  const trimmed = String(value).trim();
  if (!trimmed) return '';
  return trimmed.slice(0, max);
}

function yearOf(value: unknown): number | undefined {
  if (value === undefined || value === null || value === '') return undefined;
  const year = Number(String(value).match(/\d{4}/)?.[0]);
  if (!year || year < 1900 || year > 2100) throw new HttpError(400, 'El año no es válido.');
  return year;
}

export async function listProjects(): Promise<Project[]> {
  return readJson<Project[]>(PROJECTS_PATH, []);
}

export async function getStoredProject(slug: string): Promise<Project> {
  const project = (await listProjects()).find(item => item.slug === slug);
  if (!project) throw new HttpError(404, 'Proyecto no encontrado.');
  return project;
}

export function projectLite(project: Project) {
  return {
    slug: project.slug,
    projectName: project.projectName,
    address: project.address || '',
    city: project.city || '',
    state: project.state || '',
    zipCode: project.zipCode || '',
    projectType: project.projectType || '',
    sector: project.sector || '',
    year: project.year || null,
    publishStatus: project.publishStatus === 'draft' || project.publishedOnSite === false ? 'draft' : 'published',
    needsResearch: project.needsResearch === true,
    featuredImage: project.featuredImage || '',
    updatedAt: project.updatedAt || '',
  };
}

type ImageInput = { url?: string; dataBase64?: string };

async function collectImages(slug: string, images: ImageInput[] | undefined, existing: string[] = []) {
  const files: RepoFile[] = [];
  const paths: string[] = [];
  const sources = [...existing];
  const errors: string[] = [];
  const batch = (images || []).slice(0, 8);
  for (let index = 0; index < batch.length; index++) {
    const image = batch[index];
    try {
      if (image.url && sources.includes(image.url)) continue;
      const decoded = image.dataBase64
        ? decodeImageBase64(image.dataBase64)
        : image.url
          ? await downloadImage(image.url)
          : null;
      if (!decoded) throw new HttpError(400, 'Cada imagen necesita url o dataBase64.');
      const path = `public/images/projects/${slug}-${Date.now()}-${index}.${decoded.ext}`;
      files.push({ path, bytes: decoded.bytes });
      paths.push(`/${path.slice('public/'.length)}`);
      if (image.url) sources.push(image.url);
    } catch (error) {
      errors.push(error instanceof Error ? error.message : 'No se pudo guardar una imagen.');
    }
  }
  return { files, paths, sources, errors };
}

function locationOf(input: Record<string, unknown>): Record<string, unknown> {
  return input.location && typeof input.location === 'object' ? input.location as Record<string, unknown> : {};
}

function applyProjectFields(project: Project, input: Record<string, unknown>, images?: { paths: string[]; sources: string[] }) {
  const location = locationOf(input);
  const assign = (key: keyof Project, value: string | undefined) => {
    if (value !== undefined) (project as unknown as Record<string, unknown>)[key] = value;
  };
  if (input.projectName !== undefined) {
    const name = text(input.projectName, 160);
    if (!name) throw new HttpError(400, 'El proyecto necesita un nombre.');
    project.projectName = name;
  }
  if (input.address !== undefined || location.address !== undefined) {
    const address = text(input.address ?? location.address, 240);
    if (!address) throw new HttpError(400, 'El proyecto necesita una dirección.');
    project.address = address;
  }
  assign('city', text(input.city ?? location.city, 80));
  assign('state', text(input.state ?? location.state, 40));
  assign('zipCode', text(input.zipCode ?? location.zipCode, 20));
  assign('projectType', text(input.projectType ?? input.buildingType, 80));
  assign('sector', text(input.sector, 80));
  assign('systemsScope', text(input.systemsScope ?? input.scope, 1000));
  assign('description', text(input.description, 4000));
  assign('narrative', text(input.narrative, 20000));
  if (input.year !== undefined) project.year = yearOf(input.year);
  if (input.sources !== undefined) project.sources = parseSources(input.sources);
  if (input.needsResearch !== undefined) project.needsResearch = Boolean(input.needsResearch);
  if (input.tags !== undefined) project.tags = cleanTags(input.tags);
  if (images && images.paths.length) {
    project.galleryImages = [...(project.galleryImages || []), ...images.paths];
    project.imageSources = images.sources;
    if (!project.featuredImage) project.featuredImage = images.paths[0];
  }
  if (typeof input.featuredImage === 'string' && input.featuredImage.startsWith('/images/')) {
    project.featuredImage = input.featuredImage.slice(0, 300);
  }
  if (input.publishStatus === 'published' || input.publishStatus === 'draft') {
    setPublish(project, input.publishStatus);
  }
  project.updatedAt = nowIso();
}

function setPublish(project: Project, status: PublishStatus) {
  project.publishStatus = status;
  project.publishedOnSite = status === 'published';
}

export async function createProject(input: Record<string, unknown>, needsResearch = true): Promise<Project> {
  const projectName = text(input.projectName ?? input.name, 160);
  const address = text(input.address, 240);
  if (!projectName || !address) throw new HttpError(400, 'El proyecto necesita nombre y dirección.');
  return mutate(async () => {
    const projects = await listProjects();
    const slug = uniqueSlug(String(input.slug || projectName), new Set(projects.map(project => project.slug)));
    const project: Project = {
      _id: slug,
      slug,
      projectName,
      address,
      city: text(input.city, 80) || '',
      state: text(input.state, 40) || '',
      zipCode: text(input.zipCode, 20) || '',
      projectType: text(input.projectType ?? input.buildingType, 80) || '',
      sector: text(input.sector, 80) || '',
      deliveryStatus: text(input.deliveryStatus, 40) || '',
      description: text(input.description, 4000) || '',
      systemsScope: text(input.systemsScope ?? input.scope, 1000) || '',
      narrative: text(input.narrative, 20000) || '',
      year: input.year ? yearOf(input.year) : undefined,
      estimatedSprinklers: 0,
      featuredImage: '',
      galleryImages: [],
      tags: input.tags ? cleanTags(input.tags) : [],
      sources: input.sources ? parseSources(input.sources) : [],
      imageSources: [],
      publishedOnSite: false,
      publishStatus: 'draft',
      needsResearch,
      featured: false,
      seoTitle: `${projectName} — Fire Protection | Infire Inc.`.slice(0, 70),
      seoDescription: '',
      createdAt: nowIso(),
      updatedAt: nowIso(),
    };
    projects.unshift(project);
    return {
      files: [jsonFile(PROJECTS_PATH, projects)],
      message: `Add draft project ${slug}`,
      result: project,
    };
  });
}

export async function importProjects(rows: ImportedProject[]) {
  return mutate(async () => {
    const projects = await listProjects();
    const taken = new Set(projects.map(project => project.slug));
    const created: Project[] = [];
    const skipped: { name: string; message: string }[] = [];
    for (const row of rows) {
      const base = slugify(row.name);
      if (base && taken.has(base)) {
        skipped.push({ name: row.name, message: 'Ya existe un proyecto con ese nombre.' });
        continue;
      }
      const slug = uniqueSlug(row.name, taken);
      taken.add(slug);
      const project: Project = {
        _id: slug,
        slug,
        projectName: row.name,
        address: row.address,
        city: row.city || '',
        state: row.state || '',
        zipCode: row.zipCode || '',
        projectType: row.projectType || '',
        sector: row.sector || '',
        description: row.description || '',
        systemsScope: row.systemsScope || '',
        narrative: row.narrative || '',
        year: row.year,
        estimatedSprinklers: 0,
        featuredImage: '',
        galleryImages: [],
        tags: [],
        sources: [],
        imageSources: [],
        publishedOnSite: false,
        publishStatus: 'draft',
        needsResearch: true,
        featured: false,
        seoTitle: `${row.name} — Fire Protection | Infire Inc.`.slice(0, 70),
        seoDescription: '',
        createdAt: nowIso(),
        updatedAt: nowIso(),
      };
      created.push(project);
    }
    if (created.length === 0) {
      throw new HttpError(400, skipped[0]?.message || 'No se creó ningún proyecto.');
    }
    projects.unshift(...[...created].reverse());
    return {
      files: [jsonFile(PROJECTS_PATH, projects)],
      message: `Add ${created.length} draft projects from spreadsheet`,
      result: { created, skipped },
    };
  });
}

export async function updateProject(slug: string, input: Record<string, unknown>, images?: ImageInput[]) {
  if (!isSlug(slug)) throw new HttpError(400, 'Slug inválido.');
  return mutate(async () => {
    const projects = await listProjects();
    const project = projects.find(item => item.slug === slug);
    if (!project) throw new HttpError(404, 'Proyecto no encontrado.');
    const stored = await collectImages(slug, images, project.imageSources || []);
    const researchSubmitted = input.description !== undefined || input.narrative !== undefined || input.sources !== undefined || (images && images.length > 0);
    applyProjectFields(project, input, stored);
    if (researchSubmitted && input.needsResearch === undefined) project.needsResearch = false;
    return {
      files: [...stored.files, jsonFile(PROJECTS_PATH, projects)],
      message: `Update project ${slug}`,
      result: { project, imageErrors: stored.errors, imagesStored: stored.paths },
    };
  });
}

export async function deleteProject(slug: string): Promise<void> {
  if (!isSlug(slug)) throw new HttpError(400, 'Slug inválido.');
  await mutate(async () => {
    const projects = await listProjects();
    const next = projects.filter(project => project.slug !== slug);
    if (next.length === projects.length) throw new HttpError(404, 'Proyecto no encontrado.');
    return { files: [jsonFile(PROJECTS_PATH, next)], message: `Delete project ${slug}`, result: undefined };
  });
}

export async function listArticles(): Promise<Article[]> {
  return readJson<Article[]>(BLOG_PATH, []);
}

export async function getStoredArticle(slug: string): Promise<Article> {
  const article = (await listArticles()).find(item => item.slug === slug);
  if (!article) throw new HttpError(404, 'Artículo no encontrado.');
  return article;
}

async function coverFile(slug: string, cover: unknown): Promise<{ image: string; file?: RepoFile }> {
  if (!cover) return { image: '' };
  if (typeof cover === 'string' && cover.startsWith('/images/')) return { image: cover.slice(0, 300) };
  const source = typeof cover === 'string' ? { url: cover } : cover as { url?: string; dataBase64?: string };
  const decoded = source.dataBase64
    ? decodeImageBase64(source.dataBase64)
    : source.url
      ? await downloadImage(source.url)
      : null;
  if (!decoded) return { image: '' };
  const path = `public/images/blog/${slug}-cover-${Date.now()}.${decoded.ext}`;
  return { image: `/${path.slice('public/'.length)}`, file: { path, bytes: decoded.bytes } };
}

function articleFromInput(input: Record<string, unknown>, slug: string, image: string, existing?: Article): Article {
  const title = text(input.title, 140) || existing?.title;
  const summary = text(input.summary ?? input.hook, 600) ?? existing?.summary ?? existing?.hook;
  const body = text(input.body, 100000) ?? existing?.body;
  if (!title || !summary || !body) throw new HttpError(400, 'El artículo necesita título, resumen y cuerpo.');
  const sources = input.sources !== undefined ? parseSources(input.sources) : (existing?.sources || []);
  const status: PublishStatus = input.status === 'published' || input.publishStatus === 'published'
    ? 'published'
    : input.status === 'draft' || input.publishStatus === 'draft'
      ? 'draft'
      : (existing?.publishStatus || (existing?.publishedOnSite === false ? 'draft' : existing ? 'published' : 'draft'));
  const legacyPublished = Boolean(existing && existing.publishedOnSite !== false && !(existing.sources || []).length && input.sources === undefined);
  if (status === 'published' && !legacyPublished) requireSources(sources);
  const words = body.split(/\s+/).filter(Boolean).length;
  const createdAt = existing?.createdAt || nowIso();
  return {
    ...(existing || {}),
    _id: existing?._id || slug.replace(/-/g, '_').slice(0, 50),
    slug,
    title,
    subtitle: text(input.subtitle, 180) || summary.slice(0, 140),
    summary,
    author: existing?.author || 'Infire Inc.',
    publishDate: status === 'published' ? (existing?.publishDate || nowIso()) : existing?.publishDate,
    category: text(input.category, 60) || existing?.category || 'Engineering Insight',
    tags: input.tags !== undefined ? cleanTags(input.tags) : (Array.isArray(existing?.tags) ? existing?.tags : cleanTags(existing?.tags)),
    readTime: Math.max(1, Math.ceil(words / 200)),
    featuredImage: image || existing?.featuredImage || '',
    seoTitle: `${title} | Infire Inc.`.slice(0, 70),
    seoDescription: summary.slice(0, 160),
    publishedOnSite: status === 'published',
    publishStatus: status,
    featured: existing?.featured || false,
    hook: summary,
    body,
    takeaway: text(input.takeaway, 400) ?? existing?.takeaway ?? '',
    sources,
    createdAt,
    updatedAt: nowIso(),
    newsletterSentAt: existing?.newsletterSentAt,
  };
}

export async function saveArticle(input: Record<string, unknown>, existingSlug?: string): Promise<Article> {
  return mutate(async () => {
    const articles = await listArticles();
    const existing = existingSlug ? articles.find(article => article.slug === existingSlug) : undefined;
    if (existingSlug && !existing) throw new HttpError(404, 'Artículo no encontrado.');
    const requested = text(input.slug, 80);
    let slug = existing?.slug || '';
    if (!existing) {
      slug = requested && isSlug(requested) ? requested : uniqueSlug(String(input.title || 'articulo'), new Set(articles.map(article => article.slug)));
      if (!isSlug(slug)) throw new HttpError(400, 'El slug no es válido.');
      if (articles.some(article => article.slug === slug)) throw new HttpError(409, 'Ya existe un artículo con ese slug.');
    }
    const cover = await coverFile(slug, input.coverImage ?? input.featuredImage);
    const article = articleFromInput(input, slug, cover.image, existing);
    const next = existing
      ? articles.map(item => item.slug === existing.slug ? article : item)
      : [article, ...articles];
    return {
      files: [...(cover.file ? [cover.file] : []), jsonFile(BLOG_PATH, next)],
      message: `${existing ? 'Update' : 'Add'} blog post ${slug}`,
      result: article,
    };
  });
}

export async function markNewsletterSent(slug: string): Promise<void> {
  await mutate(async () => {
    const articles = await listArticles();
    const article = articles.find(item => item.slug === slug);
    if (!article) throw new HttpError(404, 'Artículo no encontrado.');
    article.newsletterSentAt = nowIso();
    return { files: [jsonFile(BLOG_PATH, articles)], message: `Record newsletter send ${slug}`, result: undefined };
  });
}

export async function deleteArticle(slug: string): Promise<void> {
  if (!isSlug(slug)) throw new HttpError(400, 'Slug inválido.');
  await mutate(async () => {
    const articles = await listArticles();
    const next = articles.filter(article => article.slug !== slug);
    if (next.length === articles.length) throw new HttpError(404, 'Artículo no encontrado.');
    return { files: [jsonFile(BLOG_PATH, next)], message: `Delete blog post ${slug}`, result: undefined };
  });
}

async function readSubscribers(): Promise<Subscriber[]> {
  const textValue = await readText(SUBSCRIBERS_PATH);
  if (!textValue || !textValue.trim()) return [];
  const data = decryptJson<Subscriber[]>(textValue);
  if (!Array.isArray(data)) throw new HttpError(500, 'La lista de suscriptores está dañada. No se sobrescribió.');
  return data;
}

export async function listSubscribers(): Promise<Subscriber[]> {
  return readSubscribers();
}

export function subscriberView(subscriber: Subscriber) {
  return {
    id: subscriber.id,
    email: subscriber.email,
    name: subscriber.name,
    industry: subscriber.industry || '',
    status: subscriber.status,
    paypalSubscriptionId: subscriber.paypalSubscriptionId || '',
    createdAt: subscriber.createdAt,
    updatedAt: subscriber.updatedAt,
  };
}

export async function updateSubscribers(mutator: (subscribers: Subscriber[]) => Subscriber[] | Promise<Subscriber[]>, message: string): Promise<Subscriber[]> {
  return mutate(async () => {
    const current = await readSubscribers();
    const next = await mutator(current);
    return {
      files: [{ path: SUBSCRIBERS_PATH, bytes: Buffer.from(encryptJson(next)) }],
      message,
      result: next,
    };
  });
}

export function newSubscriber(input: { email: string; name: string; industry?: string; status: SubscriberStatus; paypalSubscriptionId?: string; paypalPlanId?: string }): Subscriber {
  const stamp = nowIso();
  return {
    id: randomUUID(),
    email: input.email,
    name: input.name.slice(0, 120),
    industry: input.industry?.slice(0, 80) || '',
    status: input.status,
    paypalSubscriptionId: input.paypalSubscriptionId,
    paypalPlanId: input.paypalPlanId,
    unsubscribeToken: randomBytes(32).toString('hex'),
    createdAt: stamp,
    updatedAt: stamp,
  };
}

export function receivesNewsletter(subscriber: Subscriber): boolean {
  return ACTIVE_SEND.includes(subscriber.status);
}

export async function subscribersCsv(): Promise<string> {
  const rows = await listSubscribers();
  const header = ['email', 'name', 'industry', 'status', 'paypalSubscriptionId', 'createdAt', 'updatedAt'];
  const lines = rows.map(subscriber => [
    subscriber.email,
    subscriber.name,
    subscriber.industry || '',
    subscriber.status,
    subscriber.paypalSubscriptionId || '',
    subscriber.createdAt,
    subscriber.updatedAt,
  ].map(csvCell).join(','));
  return `\uFEFF${header.join(',')}\n${lines.join('\n')}\n`;
}

function csvCell(value: string): string {
  if (/[",\n]/.test(value)) return `"${value.replace(/"/g, '""')}"`;
  return value;
}
