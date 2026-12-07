import { NextRequest, NextResponse } from 'next/server';
import { ADMIN_COOKIE, secretEqual, verifySession } from './lib/session';

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  if (pathname === '/api/admin/login') return NextResponse.next();

  if (pathname.startsWith('/api/admin/')) {
    const ok = await verifySession(req.cookies.get(ADMIN_COOKIE)?.value, process.env.SESSION_SECRET);
    if (!ok) return NextResponse.json({ error: 'No autorizado.' }, { status: 401 });
  }

  if (pathname.startsWith('/api/assistant/')) {
    const header = req.headers.get('authorization') || '';
    const token = header.startsWith('Bearer ') ? header.slice(7).trim() : '';
    if (!(await secretEqual(token, process.env.ASSISTANT_API_TOKEN || ''))) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/api/admin/:path*', '/api/assistant/:path*'],
};
