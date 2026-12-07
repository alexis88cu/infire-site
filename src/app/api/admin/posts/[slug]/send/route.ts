import { NextRequest, NextResponse } from 'next/server';
import { requireAdmin, routeError } from '@/lib/guard';
import { sendArticleNewsletter } from '@/lib/newsletter';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

export async function POST(req: NextRequest, { params }: { params: { slug: string } }) {
  const denied = await requireAdmin(req);
  if (denied) return denied;
  try {
    const result = await sendArticleNewsletter(params.slug);
    return NextResponse.json({ ok: true, ...result });
  } catch (error) {
    return routeError(error);
  }
}
