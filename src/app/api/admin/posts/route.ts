import { NextRequest, NextResponse } from 'next/server';
import { listArticles, saveArticle } from '@/lib/content-store';
import { HttpError, PersistenceError } from '@/lib/errors';
import { readBody, requireAdmin, routeError } from '@/lib/guard';
import { sendArticleNewsletter } from '@/lib/newsletter';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

export async function GET(req: NextRequest) {
  const denied = await requireAdmin(req);
  if (denied) return denied;
  try {
    const articles = await listArticles();
    return NextResponse.json(articles);
  } catch (error) {
    return routeError(error);
  }
}

export async function POST(req: NextRequest) {
  const denied = await requireAdmin(req);
  if (denied) return denied;
  try {
    const body = await readBody(req);
    if (body.sendNewsletter === true && body.status !== 'published' && body.publishStatus !== 'published') {
      throw new HttpError(400, 'Publica el artículo para poder enviarlo.');
    }
    const article = await saveArticle(body);
    let newsletter = null;
    if (body.sendNewsletter === true) {
      try {
        newsletter = { ok: true, ...(await sendArticleNewsletter(article.slug)) };
      } catch (error) {
        const message = error instanceof HttpError || error instanceof PersistenceError
          ? error.message
          : 'No se pudo enviar el boletín.';
        newsletter = { ok: false, error: message };
      }
    }
    return NextResponse.json({ article, newsletter }, { status: 201 });
  } catch (error) {
    return routeError(error);
  }
}
