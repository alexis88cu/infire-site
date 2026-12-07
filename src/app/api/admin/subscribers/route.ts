import { NextRequest, NextResponse } from 'next/server';
import { cleanEmail, listSubscribers, newSubscriber, subscriberView, updateSubscribers } from '@/lib/content-store';
import { HttpError } from '@/lib/errors';
import { readBody, requireAdmin, routeError } from '@/lib/guard';
import type { SubscriberStatus } from '@/lib/types';

export const dynamic = 'force-dynamic';

const STATUSES: SubscriberStatus[] = ['active', 'free', 'pending', 'cancelled', 'expired', 'suspended', 'unsubscribed'];

export async function GET(req: NextRequest) {
  const denied = await requireAdmin(req);
  if (denied) return denied;
  try {
    const subscribers = await listSubscribers();
    return NextResponse.json(subscribers.map(subscriberView));
  } catch (error) {
    return routeError(error);
  }
}

export async function POST(req: NextRequest) {
  const denied = await requireAdmin(req);
  if (denied) return denied;
  try {
    const body = await readBody(req);
    const email = cleanEmail(body.email);
    const name = String(body.name || '').trim().slice(0, 120);
    const status = STATUSES.includes(body.status as SubscriberStatus) ? body.status as SubscriberStatus : 'free';
    if (status === 'active' && !name) throw new HttpError(400, 'Escribe un nombre para el suscriptor.');
    const subscribers = await updateSubscribers(current => {
      const existing = current.find(subscriber => subscriber.email === email);
      if (existing) {
        existing.name = name || existing.name;
        existing.industry = String(body.industry || existing.industry || '').slice(0, 80);
        existing.status = status;
        existing.updatedAt = new Date().toISOString();
        return current;
      }
      return [newSubscriber({
        email,
        name: name || email,
        industry: String(body.industry || ''),
        status,
      }), ...current];
    }, 'Update subscribers');
    const saved = subscribers.find(subscriber => subscriber.email === email);
    return NextResponse.json({ subscriber: saved ? subscriberView(saved) : null }, { status: 201 });
  } catch (error) {
    return routeError(error);
  }
}
