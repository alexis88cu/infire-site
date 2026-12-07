import { NextRequest, NextResponse } from 'next/server';
import { subscribersCsv } from '@/lib/content-store';
import { requireAdmin, routeError } from '@/lib/guard';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const denied = await requireAdmin(req);
  if (denied) return denied;
  try {
    const csv = await subscribersCsv();
    return new NextResponse(csv, {
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': 'attachment; filename="suscriptores.csv"',
        'Cache-Control': 'no-store',
      },
    });
  } catch (error) {
    return routeError(error);
  }
}
