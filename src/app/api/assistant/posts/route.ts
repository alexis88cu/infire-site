import { NextRequest, NextResponse } from 'next/server';
import { listArticles, saveArticle } from '@/lib/content-store';
import { HttpError, PersistenceError } from '@/lib/errors';
import { readBody, requireAssistant, routeError } from '@/lib/guard';
import { sendArticleNewsletter } from '@/lib/newsletter';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

export async function GET(req: NextRequest) {
  const denied = await requireAssistant(req);
  if (denied) return denied;
  try {
    const articles = await listArticles();
    return NextResponse.json({
      posts: articles.map(article => ({
        slug: article.slug,
        title: article.title,
        summary: article.summary || article.hook || '',
        status: article.publishStatus === 'draft' || article.publishedOnSite === false ? 'draft' : 'published',
        publishDate: article.publishDate || null,
        sources: article.sources || [],
        newsletterSentAt: article.newsletterSentAt || null,
      })),
    });
  } catch (error) {
    return routeError(error);
  }
}

export async function POST(req: NextRequest) {
  const denied = await requireAssistant(req);
  if (denied) return denied;
  try {
    const body = await readBody(req);
    const status = body.status === 'published' || body.publishStatus === 'published' ? 'published' : 'draft';
    if (body.sendNewsletter === true && status !== 'published') {
      throw new HttpError(400, 'sendNewsletter requires status "published".');
    }
    const article = await saveArticle({ ...body, status });
    let newsletter = null;
    if (body.sendNewsletter === true) {
      try {
        newsletter = { ok: true, ...(await sendArticleNewsletter(article.slug)) };
      } catch (error) {
        const message = error instanceof HttpError || error instanceof PersistenceError
          ? error.message
          : 'Newsletter send failed.';
        newsletter = { ok: false, error: message };
      }
    }
    return NextResponse.json({
      post: article,
      newsletter,
    }, { status: 201 });
  } catch (error) {
    return routeError(error);
  }
}
