import { NextRequest, NextResponse } from 'next/server';
import { deleteArticle, getStoredArticle, saveArticle } from '@/lib/content-store';
import { readBody, requireAdmin, routeError } from '@/lib/guard';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

type Ctx = { params: { slug: string } };

export async function GET(req: NextRequest, { params }: Ctx) {
  const denied = await requireAdmin(req);
  if (denied) return denied;
  try {
    return NextResponse.json(await getStoredArticle(params.slug));
  } catch (error) {
    return routeError(error);
  }
}

export async function PATCH(req: NextRequest, { params }: Ctx) {
  const denied = await requireAdmin(req);
  if (denied) return denied;
  try {
    const body = await readBody(req);
    const article = await saveArticle(body, params.slug);
    return NextResponse.json({ article });
  } catch (error) {
    return routeError(error);
  }
}

export async function DELETE(req: NextRequest, { params }: Ctx) {
  const denied = await requireAdmin(req);
  if (denied) return denied;
  try {
    await deleteArticle(params.slug);
    return NextResponse.json({ ok: true });
  } catch (error) {
    return routeError(error);
  }
}
