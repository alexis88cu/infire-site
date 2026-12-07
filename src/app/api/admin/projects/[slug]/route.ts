import { NextRequest, NextResponse } from 'next/server';
import { deleteProject, getStoredProject, updateProject } from '@/lib/content-store';
import { readBody, requireAdmin, routeError } from '@/lib/guard';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

type Ctx = { params: { slug: string } };

export async function GET(req: NextRequest, { params }: Ctx) {
  const denied = await requireAdmin(req);
  if (denied) return denied;
  try {
    return NextResponse.json(await getStoredProject(params.slug));
  } catch (error) {
    return routeError(error);
  }
}

export async function PATCH(req: NextRequest, { params }: Ctx) {
  const denied = await requireAdmin(req);
  if (denied) return denied;
  try {
    const body = await readBody(req);
    const images = [];
    if (typeof body.imageUrl === 'string' && body.imageUrl.startsWith('/images/')) body.featuredImage = body.imageUrl;
    else if (typeof body.imageUrl === 'string' && body.imageUrl.trim()) images.push({ url: body.imageUrl.trim() });
    if (typeof body.imageBase64 === 'string' && body.imageBase64.trim()) images.push({ dataBase64: body.imageBase64.trim() });
    const result = await updateProject(params.slug, body, images);
    return NextResponse.json(result);
  } catch (error) {
    return routeError(error);
  }
}

export async function DELETE(req: NextRequest, { params }: Ctx) {
  const denied = await requireAdmin(req);
  if (denied) return denied;
  try {
    await deleteProject(params.slug);
    return NextResponse.json({ ok: true });
  } catch (error) {
    return routeError(error);
  }
}
