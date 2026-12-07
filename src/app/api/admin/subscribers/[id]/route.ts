import { NextRequest, NextResponse } from 'next/server';
import { updateSubscribers } from '@/lib/content-store';
import { HttpError } from '@/lib/errors';
import { requireAdmin, routeError } from '@/lib/guard';

export const dynamic = 'force-dynamic';

export async function DELETE(req: NextRequest, { params }: { params: { id: string } }) {
  const denied = await requireAdmin(req);
  if (denied) return denied;
  try {
    if (!/^[0-9a-f-]{36}$/i.test(params.id)) throw new HttpError(400, 'Identificador inválido.');
    await updateSubscribers(subscribers => {
      const next = subscribers.filter(subscriber => subscriber.id !== params.id);
      if (next.length === subscribers.length) throw new HttpError(404, 'Suscriptor no encontrado.');
      return next;
    }, 'Update subscribers');
    return NextResponse.json({ ok: true });
  } catch (error) {
    return routeError(error);
  }
}
