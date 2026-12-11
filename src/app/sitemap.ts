import type { MetadataRoute } from 'next';
import { getArticles, getProjects } from '@/lib/data';
import { CANONICAL_ORIGIN } from '@/lib/metadata';
import { TOOL_PATHS } from '@/lib/tools/catalog';

export default function sitemap(): MetadataRoute.Sitemap {
  const projects = getProjects().map((project) => ({
    url: `${CANONICAL_ORIGIN}/portfolio/${project.slug}`,
    changeFrequency: 'monthly' as const,
    priority: 0.7,
  }));
  const posts = getArticles().map((article) => ({
    url: `${CANONICAL_ORIGIN}/blog/${article.slug}`,
    changeFrequency: 'monthly' as const,
    priority: 0.6,
  }));

  return [
    { url: CANONICAL_ORIGIN, changeFrequency: 'weekly', priority: 1 },
    { url: `${CANONICAL_ORIGIN}/portfolio`, changeFrequency: 'weekly', priority: 0.9 },
    ...projects,
    { url: `${CANONICAL_ORIGIN}/blog`, changeFrequency: 'weekly', priority: 0.8 },
    ...posts,
    { url: `${CANONICAL_ORIGIN}/tools`, changeFrequency: 'monthly', priority: 0.8 },
    ...TOOL_PATHS.map((path) => ({
      url: `${CANONICAL_ORIGIN}${path}`,
      changeFrequency: 'monthly' as const,
      priority: 0.6,
    })),
    { url: `${CANONICAL_ORIGIN}/training`, changeFrequency: 'monthly', priority: 0.6 },
    { url: `${CANONICAL_ORIGIN}/subscribe`, changeFrequency: 'monthly', priority: 0.5 },
    { url: `${CANONICAL_ORIGIN}/contact`, changeFrequency: 'yearly', priority: 0.5 },
  ];
}
