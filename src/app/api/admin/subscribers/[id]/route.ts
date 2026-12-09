import { NextRequest, NextResponse } from 'next/server';
import { cleanEmail, subscriberView, updateSubscribers } from '@/lib/content-store';
import { HttpError } from '@/lib/errors';
import { readBody, requireAdmin, routeError } from '@/lib/guard';
import type { Subscriber, SubscriberStatus } from '@/lib/types';

export const dynamic = 'force-dynamic';

const STATUSES: SubscriberStatus[] = ['active', 'free', 'pending', 'cancelled', 'expired', 'suspended', 'unsubscribed'];

function checkId(id: string) {
  if (!/^[0-9a-f-]{36}$/i.test(id)) throw new HttpError(400, 'Identificador inválido.');
}

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  const denied = await requireAdmin(req);
  if (denied) return denied;
  try {
    checkId(params.id);
    const body = await readBody(req);
    const saved: Subscriber[] = [];
    await updateSubscribers(subscribers => {
      const row = subscribers.find(subscriber => subscriber.id === params.id);
      if (!row) throw new HttpError(404, 'Suscriptor no encontrado.');
      if (body.email !== undefined) {
        const email = cleanEmail(body.email);
        if (subscribers.some(other => other.id !== row.id && other.email === email)) throw new HttpError(409, 'Ese correo ya está en la lista.');
        row.email = email;
      }
      if (body.name !== undefined) row.name = String(body.name).trim().slice(0, 120) || row.name;
      if (body.industry !== undefined) row.industry = String(body.industry).trim().slice(0, 80);
      if (body.status !== undefined) {
        if (!STATUSES.includes(body.status as SubscriberStatus)) throw new HttpError(400, 'Estado inválido.');
        row.status = body.status as SubscriberStatus;
      }
      if (body.paypalSubscriptionId !== undefined) {
        const id = String(body.paypalSubscriptionId).trim().slice(0, 80);
        row.paypalSubscriptionId = id || undefined;
      }
      row.updatedAt = new Date().toISOString();
      saved.push(row);
      return subscribers;
    }, 'Update subscribers');
    return NextResponse.json({ subscriber: saved[0] ? subscriberView(saved[0]) : null });
  } catch (error) {
    return routeError(error);
  }
}

export async function DELETE(req: NextRequest, { params }: { params: { id: string } }) {
  const denied = await requireAdmin(req);
  if (denied) return denied;
  try {
    checkId(params.id);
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
