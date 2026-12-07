import { NextRequest, NextResponse } from 'next/server';
import { routeError, readBody } from '@/lib/guard';
import { passwordMatches } from '@/lib/password';
import { blocked, clientIp, rateLimit } from '@/lib/rate-limit';
import { ADMIN_COOKIE, sessionCookieOptions, signSession } from '@/lib/session';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  try {
    const ip = clientIp(req.headers);
    if (blocked(`login:${ip}`, 8)) {
      return NextResponse.json({ error: 'Demasiados intentos. Espera 15 minutos.' }, { status: 429 });
    }
    const password = process.env.ADMIN_PASSWORD || '';
    const secret = process.env.SESSION_SECRET || '';
    if (!password || secret.length < 16) {
      return NextResponse.json({
        error: 'El acceso de administrador no está configurado. Faltan ADMIN_PASSWORD o SESSION_SECRET (mínimo 16 caracteres).',
      }, { status: 503 });
    }
    const body = await readBody(req);
    if (!passwordMatches(String(body.password || ''), password, secret)) {
      rateLimit(`login:${ip}`, 8, 15 * 60 * 1000);
      return NextResponse.json({ error: 'Contraseña incorrecta.' }, { status: 401 });
    }
    const res = NextResponse.json({ ok: true });
    res.cookies.set(ADMIN_COOKIE, await signSession(secret), sessionCookieOptions());
    return res;
  } catch (error) {
    return routeError(error);
  }
}
