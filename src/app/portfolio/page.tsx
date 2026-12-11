import { getProjects, type Project } from '@/lib/data';
import PortfolioGrid from '@/components/PortfolioGrid';
import { pageMetadata } from '@/lib/metadata';

export const dynamic = 'force-dynamic';

export const metadata = pageMetadata({
  title: 'Project Portfolio | Infire Inc.',
  description: 'Browse Infire fire protection projects across South Florida: residential towers, commercial buildings, and institutional facilities.',
  path: '/portfolio',
});

export default function PortfolioPage() {
  const projects = getProjects();
  return <PortfolioGrid projects={projects} />;
}
