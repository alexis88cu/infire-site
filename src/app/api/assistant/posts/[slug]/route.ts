import { NextRequest, NextResponse } from 'next/server';
import { getStoredArticle, saveArticle } from '@/lib/content-store';
import { readBody, requireAssistant, routeError } from '@/lib/guard';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

type Ctx = { params: { slug: string } };

export async function GET(req: NextRequest, { params }: Ctx) {
  const denied = await requireAssistant(req);
  if (denied) return denied;
  try {
    return NextResponse.json({ post: await getStoredArticle(params.slug) });
  } catch (error) {
    return routeError(error);
  }
}

export async function PATCH(req: NextRequest, { params }: Ctx) {
  const denied = await requireAssistant(req);
  if (denied) return denied;
  try {
    const body = await readBody(req);
    const article = await saveArticle(body, params.slug);
    return NextResponse.json({ post: article });
  } catch (error) {
    return routeError(error);
  }
}
