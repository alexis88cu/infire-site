import { NextRequest, NextResponse } from 'next/server';
import { updateSubscribers } from '@/lib/content-store';
import { HttpError } from '@/lib/errors';
import { routeError } from '@/lib/guard';

export const dynamic = 'force-dynamic';

async function tokenFrom(req: NextRequest): Promise<string> {
  const query = req.nextUrl.searchParams.get('token') || '';
  const contentType = req.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    const body = await req.json().catch(() => ({}));
    return String((body as { token?: string }).token || query).trim();
  }
  if (contentType.includes('form')) {
    const form = await req.formData();
    return String(form.get('token') || query).trim();
  }
  return query.trim();
}

export async function POST(req: NextRequest) {
  const wantsJson = (req.headers.get('content-type') || '').includes('application/json')
    || req.headers.get('accept')?.includes('application/json');
  try {
    const token = await tokenFrom(req);
    if (!/^[a-f0-9]{64}$/i.test(token)) throw new HttpError(400, 'This unsubscribe link is not valid.');
    let found = false;
    await updateSubscribers(subscribers => {
      const subscriber = subscribers.find(item => item.unsubscribeToken === token);
      if (!subscriber) return subscribers;
      found = true;
      subscriber.status = 'unsubscribed';
      subscriber.updatedAt = new Date().toISOString();
      return subscribers;
    }, 'Update subscribers');
    if (!found) throw new HttpError(404, 'This unsubscribe link is not valid.');
    if (wantsJson) return NextResponse.json({ ok: true });
    const done = req.nextUrl.clone();
    done.pathname = '/unsubscribe';
    done.search = '?done=1';
    return NextResponse.redirect(done, 303);
  } catch (error) {
    if (!wantsJson && (error instanceof HttpError)) {
      const failed = req.nextUrl.clone();
      failed.pathname = '/unsubscribe';
      failed.search = '?error=1';
      return NextResponse.redirect(failed, 303);
    }
    return routeError(error);
  }
}
