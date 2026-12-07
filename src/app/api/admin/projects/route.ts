import { NextRequest, NextResponse } from 'next/server';
import { createProject, listProjects, projectLite } from '@/lib/content-store';
import { readBody, requireAdmin, routeError } from '@/lib/guard';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const denied = await requireAdmin(req);
  if (denied) return denied;
  try {
    const projects = await listProjects();
    return NextResponse.json(projects.map(projectLite));
  } catch (error) {
    return routeError(error);
  }
}

export async function POST(req: NextRequest) {
  const denied = await requireAdmin(req);
  if (denied) return denied;
  try {
    const body = await readBody(req);
    const project = await createProject({
      ...body,
      projectName: body.projectName ?? body.name,
    }, body.needsResearch !== false);
    return NextResponse.json({ project: projectLite(project) }, { status: 201 });
  } catch (error) {
    return routeError(error);
  }
}
