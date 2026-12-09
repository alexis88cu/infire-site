import { NextRequest, NextResponse } from 'next/server';
import { cleanEmail } from '@/lib/content-store';
import { PersistenceError } from '@/lib/errors';
import { readBody, routeError } from '@/lib/guard';
import { SIGN_IN_MESSAGE, issueMagicLink } from '@/lib/member';
import { safeNextPath, signInBaseUrl } from '@/lib/site';
import { clientIp, rateLimit } from '@/lib/rate-limit';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  if (!rateLimit(`login:ip:${clientIp(req.headers)}`, 8, 15 * 60 * 1000)) {
    return NextResponse.json({ message: 'Too many attempts. Try again later.' }, { status: 429 });
  }
  let email = '';
  let next = '/training';
  try {
    const body = await readBody(req);
    email = cleanEmail(body.email);
    next = safeNextPath(body.next);
  } catch {
    return NextResponse.json({ message: SIGN_IN_MESSAGE });
  }
  if (!rateLimit(`login:email:${email}`, 4, 15 * 60 * 1000)) {
    return NextResponse.json({ message: 'Too many attempts. Try again later.' }, { status: 429 });
  }
  try {
    await issueMagicLink(email, signInBaseUrl(req.headers, req.nextUrl.host), next);
  } catch (error) {
    if (error instanceof PersistenceError) return routeError(error);
    console.error('[infire] sign-in link');
  }
  return NextResponse.json({ message: SIGN_IN_MESSAGE });
}
