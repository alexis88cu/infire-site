import { NextRequest, NextResponse } from 'next/server';
import { getStoredProject, updateProject } from '@/lib/content-store';
import { readBody, requireAssistant, routeError } from '@/lib/guard';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

type Ctx = { params: { slug: string } };

function imagesFrom(body: Record<string, unknown>) {
  const groups = [body.images, body.imageFiles].flatMap(value => Array.isArray(value) ? value : []);
  return groups.map(item => {
    if (typeof item === 'string') return { url: item };
    const record = item as { url?: unknown; dataBase64?: unknown };
    return {
      url: typeof record.url === 'string' ? record.url : undefined,
      dataBase64: typeof record.dataBase64 === 'string' ? record.dataBase64 : undefined,
    };
  }).filter(item => item.url || item.dataBase64);
}

export async function GET(req: NextRequest, { params }: Ctx) {
  const denied = await requireAssistant(req);
  if (denied) return denied;
  try {
    return NextResponse.json({ project: await getStoredProject(params.slug) });
  } catch (error) {
    return routeError(error);
  }
}

async function submit(req: NextRequest, slug: string) {
  const body = await readBody(req);
  const result = await updateProject(slug, body, imagesFrom(body));
  return NextResponse.json({
    ok: true,
    project: result.project,
    imagesStored: result.imagesStored,
    imageErrors: result.imageErrors,
  });
}

export async function POST(req: NextRequest, ctx: Ctx) {
  const denied = await requireAssistant(req);
  if (denied) return denied;
  try { return await submit(req, ctx.params.slug); } catch (error) { return routeError(error); }
}

export async function PATCH(req: NextRequest, ctx: Ctx) {
  const denied = await requireAssistant(req);
  if (denied) return denied;
  try { return await submit(req, ctx.params.slug); } catch (error) { return routeError(error); }
}
