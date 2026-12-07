import { NextRequest, NextResponse } from 'next/server';
import { listProjects, projectLite } from '@/lib/content-store';
import { requireAssistant, routeError } from '@/lib/guard';
import type { Project } from '@/lib/types';

export const dynamic = 'force-dynamic';

function isDraft(project: Project): boolean {
  return project.publishStatus === 'draft' || project.publishedOnSite === false;
}

export async function GET(req: NextRequest) {
  const denied = await requireAssistant(req);
  if (denied) return denied;
  try {
    const status = req.nextUrl.searchParams.get('status');
    const needs = req.nextUrl.searchParams.get('needsResearch');
    let projects = await listProjects();
    if (!status && needs === null) {
      projects = projects.filter(project => isDraft(project) && project.needsResearch === true);
    } else {
      if (status === 'draft') projects = projects.filter(isDraft);
      else if (status === 'published') projects = projects.filter(project => !isDraft(project));
      if (needs === 'true' || needs === '1') projects = projects.filter(project => project.needsResearch === true);
      if (needs === 'false' || needs === '0') projects = projects.filter(project => project.needsResearch !== true);
    }

    return NextResponse.json({ projects: projects.map(projectLite) });
  } catch (error) {
    return routeError(error);
  }
}
