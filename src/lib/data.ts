import { readFileSync } from 'fs';
import { join } from 'path';
import { isPublicArticle, isPublicProject, type Article, type Project } from './types';

export type { Article, Project };

const PROJECTS_PATH = join(process.cwd(), 'src/lib/projects.json');
const BLOG_PATH = join(process.cwd(), 'src/lib/blog.json');

function readProjects(): Project[] {
  return JSON.parse(readFileSync(PROJECTS_PATH, 'utf8')) as Project[];
}

function readArticles(): Article[] {
  return JSON.parse(readFileSync(BLOG_PATH, 'utf8')) as Article[];
}

export function getProjects(): Project[] {
  return readProjects().filter(isPublicProject).sort((a, b) => (b.estimatedSprinklers || 0) - (a.estimatedSprinklers || 0));
}

export function getProject(slug: string): Project | undefined {
  const project = readProjects().find(p => p.slug === slug);
  if (!project || !isPublicProject(project)) return undefined;
  return project;
}

export function getFeaturedProjects(): Project[] {
  return readProjects().filter(p => p.featured && isPublicProject(p)).slice(0, 6);
}

export function getArticles(): Article[] {
  // Newest first, always. Posts with a missing or invalid date go last; ties break on slug for a stable order.
  const time = (a: Article) => {
    const t = new Date(a.publishDate || 0).getTime();
    return Number.isNaN(t) ? 0 : t;
  };
  return readArticles().filter(isPublicArticle).sort((a, b) => time(b) - time(a) || a.slug.localeCompare(b.slug));
}

export function getArticle(slug: string): Article | undefined {
  const article = readArticles().find(a => a.slug === slug);
  if (!article || !isPublicArticle(article)) return undefined;
  return article;
}

export function getSiteMetrics() {
  const projects = getProjects();
  const total = projects.reduce((sum, p) => sum + (p.estimatedSprinklers || 0), 0);
  const cities = new Set(projects.map(p => p.city).filter(Boolean)).size;
  return {
    totalSprinklers: Math.round(total),
    totalProjects: projects.length,
    cities,
    yearsActive: new Date().getFullYear() - 2016,
  };
}

export function fmtDate(dateStr?: string): string {
  if (!dateStr) return '';
  try {
    return new Date(dateStr).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
  } catch { return dateStr.slice(0, 10); }
}
