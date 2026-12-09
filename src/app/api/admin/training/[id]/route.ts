import { NextRequest, NextResponse } from 'next/server';
import { deleteQuestion, updateQuestion } from '@/lib/content-store';
import { HttpError } from '@/lib/errors';
import { readBody, requireAdmin, routeError } from '@/lib/guard';

export const dynamic = 'force-dynamic';

type Ctx = { params: { id: string } };

function checkId(id: string) {
  if (!/^[\w-]{1,60}$/.test(id)) throw new HttpError(400, 'Identificador inválido.');
}

export async function PATCH(req: NextRequest, { params }: Ctx) {
  const denied = await requireAdmin(req);
  if (denied) return denied;
  try {
    checkId(params.id);
    const body = await readBody(req);
    return NextResponse.json({ question: await updateQuestion(params.id, body) });
  } catch (error) {
    return routeError(error);
  }
}

export async function DELETE(req: NextRequest, { params }: Ctx) {
  const denied = await requireAdmin(req);
  if (denied) return denied;
  try {
    checkId(params.id);
    await deleteQuestion(params.id);
    return NextResponse.json({ ok: true });
  } catch (error) {
    return routeError(error);
  }
}
