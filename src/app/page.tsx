import { getFeaturedProjects, getArticles, getSiteMetrics, fmtDate } from '@/lib/data';
import HomeExperience from '@/components/studio/HomeExperience';

export const dynamic = 'force-dynamic';

export default function HomePage() {
  const metrics = getSiteMetrics();
  const projects = getFeaturedProjects().map(project => ({
    slug: project.slug,
    projectName: project.projectName,
    city: project.city,
    sector: project.sector,
    description: project.description,
    featuredImage: project.featuredImage,
    estimatedSprinklers: project.estimatedSprinklers,
    deliveryStatus: project.deliveryStatus,
  }));
  const articles = getArticles().slice(0, 3).map(article => ({
    slug: article.slug,
    title: article.title,
    hook: article.hook,
    category: article.category,
    date: fmtDate(article.publishDate),
    readTime: article.readTime || 5,
  }));

  return (
    <HomeExperience
      metrics={metrics}
      projects={projects}
      articles={articles}
      totalProjects={metrics.totalProjects}
    />
  );
}
