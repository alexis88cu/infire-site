import { NextRequest, NextResponse } from 'next/server';
import { HttpError, PersistenceError } from './errors';
import { ADMIN_COOKIE, secretEqual, verifySession } from './session';

export async function requireAdmin(req: NextRequest): Promise<NextResponse | null> {
  const ok = await verifySession(req.cookies.get(ADMIN_COOKIE)?.value, process.env.SESSION_SECRET);
  if (!ok) return NextResponse.json({ error: 'No autorizado.' }, { status: 401 });
  return null;
}

export async function requireAssistant(req: NextRequest): Promise<NextResponse | null> {
  const header = req.headers.get('authorization') || '';
  const token = header.startsWith('Bearer ') ? header.slice(7).trim() : '';
  if (!(await secretEqual(token, process.env.ASSISTANT_API_TOKEN || ''))) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  return null;
}

export async function readBody(req: NextRequest): Promise<Record<string, unknown>> {
  try {
    const body = await req.json();
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      throw new HttpError(400, 'El cuerpo JSON no es válido.');
    }
    return body as Record<string, unknown>;
  } catch (error) {
    if (error instanceof HttpError) throw error;
    throw new HttpError(400, 'El cuerpo JSON no es válido.');
  }
}

export function routeError(error: unknown): NextResponse {
  if (error instanceof HttpError) return NextResponse.json({ error: error.message }, { status: error.status });
  if (error instanceof PersistenceError) return NextResponse.json({ error: error.message }, { status: 503 });
  console.error('[infire]', error instanceof Error ? error.name : 'error');
  return NextResponse.json({ error: 'Error del servidor.' }, { status: 500 });
}
