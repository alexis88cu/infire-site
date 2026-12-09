import { NextRequest, NextResponse } from 'next/server';
import { consumeMagicLink } from '@/lib/member';
import { MEMBER_COOKIE, sessionCookieOptions, signMemberSession } from '@/lib/session';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const token = req.nextUrl.searchParams.get('token') || '';
  const failed = req.nextUrl.clone();
  failed.pathname = '/account/login';
  failed.search = '?error=1';
  const secret = process.env.SESSION_SECRET || '';
  if (secret.length < 16) return NextResponse.redirect(failed);
  const member = await consumeMagicLink(token);
  if (!member) return NextResponse.redirect(failed);
  const session = await signMemberSession(secret, member.id);
  const ok = req.nextUrl.clone();
  ok.pathname = '/account';
  ok.search = '';
  const res = NextResponse.redirect(ok);
  res.cookies.set(MEMBER_COOKIE, session, sessionCookieOptions(60 * 60 * 24 * 30));
  return res;
}
