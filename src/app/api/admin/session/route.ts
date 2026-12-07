import { NextRequest, NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/guard';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const denied = await requireAdmin(req);
  if (denied) return denied;
  return NextResponse.json({ ok: true });
}
