import { NextRequest, NextResponse } from 'next/server';
import { consumeMagicLink } from '@/lib/member';
import { MEMBER_COOKIE, memberCookieOptions, signMemberSession } from '@/lib/session';
import { safeNextPath, signInBaseUrl } from '@/lib/site';

export const dynamic = 'force-dynamic';

function requestHost(req: NextRequest): string {
  const forwarded = (req.headers.get('x-forwarded-host') || '').split(',')[0].trim();
  return (forwarded || req.nextUrl.host).trim().toLowerCase().replace(/:\d+$/, '').replace(/\.$/, '');
}

export async function GET(req: NextRequest) {
  const host = requestHost(req);
  // The apex domain redirects to www before this app runs. If a request still
  // arrives on the apex, send the token onward and set the cookie only on www.
  if (host === 'infireinc.com') {
    const dest = new URL(req.nextUrl.pathname + req.nextUrl.search, 'https://www.infireinc.com');
    return NextResponse.redirect(dest, 307);
  }

  const token = req.nextUrl.searchParams.get('token') || '';
  const base = signInBaseUrl(req.headers, host);
  const failed = new URL('/account/login?error=1', base);
  const secret = process.env.SESSION_SECRET || '';
  if (secret.length < 16) return NextResponse.redirect(failed);
  const member = await consumeMagicLink(token);
  if (!member) return NextResponse.redirect(failed);
  const session = await signMemberSession(secret, member.id);
  const dest = new URL(safeNextPath(req.nextUrl.searchParams.get('next')), base);
  if (dest.origin !== new URL(base).origin) {
    dest.pathname = '/training';
    dest.search = '';
  }
  const res = NextResponse.redirect(dest);
  res.cookies.set(MEMBER_COOKIE, session, memberCookieOptions(host));
  return res;
}
