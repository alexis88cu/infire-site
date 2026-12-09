import { NextRequest, NextResponse } from 'next/server';
import { addQuestions, listQuestions } from '@/lib/content-store';
import { readBody, requireAdmin, routeError } from '@/lib/guard';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const denied = await requireAdmin(req);
  if (denied) return denied;
  try {
    return NextResponse.json(await listQuestions());
  } catch (error) {
    return routeError(error);
  }
}

export async function POST(req: NextRequest) {
  const denied = await requireAdmin(req);
  if (denied) return denied;
  try {
    const body = await readBody(req);
    const { created } = await addQuestions([body]);
    return NextResponse.json({ question: created[0] }, { status: 201 });
  } catch (error) {
    return routeError(error);
  }
}
