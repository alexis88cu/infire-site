import { NextRequest, NextResponse } from 'next/server';
import { cleanEmail, newSubscriber, updateSubscribers } from '@/lib/content-store';
import { HttpError } from '@/lib/errors';
import { readBody, routeError } from '@/lib/guard';
import { sendWelcome } from '@/lib/newsletter';
import { fetchSubscription } from '@/lib/paypal';
import { clientIp, rateLimit } from '@/lib/rate-limit';
import type { Subscriber, SubscriberStatus } from '@/lib/types';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  try {
    if (!rateLimit(`subscribe:${clientIp(req.headers)}`, 12, 60 * 60 * 1000)) {
      return NextResponse.json({ error: 'Too many attempts. Try again later.' }, { status: 429 });
    }
    const body = await readBody(req);
    const email = cleanEmail(body.email);
    const name = String(body.name || '').trim().slice(0, 120);
    const industry = String(body.industry || '').trim().slice(0, 80);
    if (!name) throw new HttpError(400, 'Name is required.');
    const free = body.plan === 'free' || body.newsletter === false;

    if (free) {
      const saved = await updateSubscribers(subscribers => {
        const existing = subscribers.find(subscriber => subscriber.email === email);
        if (existing?.status === 'active' || existing?.status === 'pending') return subscribers;
        if (existing) {
          existing.status = 'free';
          existing.name = name;
          existing.industry = industry;
          existing.updatedAt = new Date().toISOString();
          return subscribers;
        }
        return [newSubscriber({ email, name, industry, status: 'free' }), ...subscribers];
      }, 'Update subscribers');
      const row = saved.find(subscriber => subscriber.email === email);
      return NextResponse.json({ success: true, status: row?.status || 'free', newsletter: false });
    }

    const remote = await fetchSubscription(String(body.paypalSubscriptionId || ''));
    if (remote.customId && remote.customId.toLowerCase() !== email) {
      throw new HttpError(400, 'The PayPal subscription does not match this email.');
    }
    if (remote.email && remote.email.toLowerCase() !== email) {
      throw new HttpError(400, 'The PayPal account email does not match this form.');
    }
    const status: SubscriberStatus | null = remote.status === 'ACTIVE'
      ? 'active'
      : remote.status === 'APPROVED'
        ? 'pending'
        : null;
    if (!status) {
      throw new HttpError(400, `PayPal reported ${remote.status}. The newsletter starts only when the subscription is ACTIVE.`);
    }

    const saved = await updateSubscribers(subscribers => upsertPaid(subscribers, {
      email, name, industry, status, paypalSubscriptionId: remote.id, paypalPlanId: remote.planId,
    }), 'Update subscribers');
    const row = saved.find(subscriber => subscriber.email === email);
    if (!row) throw new HttpError(500, 'Could not save the subscriber.');

    let emailSent = false;
    let warning: string | undefined;
    if (row.status === 'pending') {
      warning = 'PayPal has not marked the subscription ACTIVE yet. The newsletter starts when it does.';
    } else if (!row.welcomeEmailSentAt) {
      try {
        emailSent = await sendWelcome(row);
        if (emailSent) {
          await updateSubscribers(subscribers => subscribers.map(subscriber =>
            subscriber.email === email ? { ...subscriber, welcomeEmailSentAt: new Date().toISOString() } : subscriber
          ), 'Update subscribers');
        } else {
          warning = 'The subscription is saved, but the welcome email was not sent because email is not configured.';
        }
      } catch (error) {
        warning = error instanceof HttpError ? error.message : 'The subscription is saved, but the welcome email failed.';
      }
    }
    return NextResponse.json({ success: true, status: row.status, emailSent, warning });
  } catch (error) {
    return routeError(error);
  }
}

function upsertPaid(subscribers: Subscriber[], input: {
  email: string;
  name: string;
  industry: string;
  status: SubscriberStatus;
  paypalSubscriptionId: string;
  paypalPlanId?: string;
}): Subscriber[] {
  const existing = subscribers.find(subscriber => subscriber.email === input.email);
  if (!existing) {
    return [newSubscriber(input), ...subscribers];
  }
  existing.name = input.name;
  existing.industry = input.industry;
  existing.status = input.status;
  existing.paypalSubscriptionId = input.paypalSubscriptionId;
  existing.paypalPlanId = input.paypalPlanId;
  existing.updatedAt = new Date().toISOString();
  return subscribers;
}
