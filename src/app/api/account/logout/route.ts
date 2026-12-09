import { NextRequest, NextResponse } from 'next/server';
import { MEMBER_COOKIE, sessionCookieOptions } from '@/lib/session';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  const dest = req.nextUrl.clone();
  dest.pathname = '/account/login';
  dest.search = '';
  const res = NextResponse.redirect(dest, 303);
  res.cookies.set(MEMBER_COOKIE, '', { ...sessionCookieOptions(0), maxAge: 0 });
  return res;
}
