import { createHash, timingSafeEqual } from 'crypto';
import { NextRequest, NextResponse } from 'next/server';
import { hasMemberAccess, listSubscribers } from '@/lib/content-store';
import { isAllowlistedEmail } from '@/lib/site';

export const dynamic = 'force-dynamic';

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function json(body: { error: string } | { active: boolean }, status: number) {
  return NextResponse.json(body, {
    status,
    headers: { 'Cache-Control': 'no-store' },
  });
}

function authorized(header: string | null): boolean {
  const secret = (process.env.INFIRE_MEMBER_CHECK_SECRET || '').trim();
  if (!secret) return false;
  const value = header || '';
  if (!value.startsWith('Bearer ')) return false;
  const token = value.slice('Bearer '.length).trim();
  if (!token) return false;
  const left = createHash('sha256').update(token).digest();
  const right = createHash('sha256').update(secret).digest();
  return timingSafeEqual(left, right);
}

function memberEmail(body: unknown): string | null {
  if (!body || typeof body !== 'object' || Array.isArray(body)) return null;
  const raw = (body as { email?: unknown }).email;
  if (typeof raw !== 'string') return null;
  const email = raw.trim().toLowerCase();
  if (!email || email.length > 200 || !EMAIL.test(email)) return null;
  return email;
}

export async function POST(req: NextRequest) {
  if (!authorized(req.headers.get('authorization'))) return json({ error: 'Unauthorized' }, 401);
  let email: string | null;
  try {
    email = memberEmail(await req.json());
  } catch {
    return json({ error: 'Invalid email' }, 400);
  }
  if (!email) return json({ error: 'Invalid email' }, 400);
  try {
    const rows = await listSubscribers();
    const row = rows.find(item => item.email.trim().toLowerCase() === email);
    const active = row ? hasMemberAccess(row) : isAllowlistedEmail(email);
    return json({ active }, 200);
  } catch {
    return json({ error: 'Unavailable' }, 503);
  }
}
