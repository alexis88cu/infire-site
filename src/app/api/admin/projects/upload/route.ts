import { NextRequest, NextResponse } from 'next/server';
import { importProjects, projectLite } from '@/lib/content-store';
import { HttpError } from '@/lib/errors';
import { requireAdmin, routeError } from '@/lib/guard';
import { parseSpreadsheet } from '@/lib/spreadsheet';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

export async function POST(req: NextRequest) {
  const denied = await requireAdmin(req);
  if (denied) return denied;
  try {
    const form = await req.formData();
    const file = form.get('file');
    if (!(file instanceof File)) throw new HttpError(400, 'Sube un archivo .xlsx o .csv.');
    const parsed = parseSpreadsheet(Buffer.from(await file.arrayBuffer()), file.name || 'projects.xlsx');
    const result = await importProjects(parsed.projects);
    return NextResponse.json({
      created: result.created.length,
      projects: result.created.map(projectLite),
      skipped: result.skipped,
      issues: parsed.issues,
    });
  } catch (error) {
    return routeError(error);
  }
}
