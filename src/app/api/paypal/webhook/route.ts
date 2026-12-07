import { NextRequest, NextResponse } from 'next/server';
import { cleanEmail, newSubscriber, updateSubscribers } from '@/lib/content-store';
import { routeError } from '@/lib/guard';
import { verifyWebhook } from '@/lib/paypal';
import type { SubscriberStatus } from '@/lib/types';

export const dynamic = 'force-dynamic';

const STATUS: Record<string, SubscriberStatus> = {
  'BILLING.SUBSCRIPTION.ACTIVATED': 'active',
  'BILLING.SUBSCRIPTION.CANCELLED': 'cancelled',
  'BILLING.SUBSCRIPTION.EXPIRED': 'expired',
  'BILLING.SUBSCRIPTION.SUSPENDED': 'suspended',
};

export async function POST(req: NextRequest) {
  try {
    const event = await req.json();
    const verified = await verifyWebhook(req.headers, event);
    if (!verified) return NextResponse.json({ error: 'Invalid webhook signature.' }, { status: 401 });

    const status = STATUS[String(event.event_type || '')];
    const resource = event.resource || {};
    const subscriptionId = String(resource.id || '');
    if (!status || !/^I-[A-Z0-9]{8,24}$/i.test(subscriptionId)) {
      return NextResponse.json({ ok: true, ignored: true });
    }

    const customEmail = typeof resource.custom_id === 'string' ? resource.custom_id : '';
    const payerEmail = typeof resource.subscriber?.email_address === 'string' ? resource.subscriber.email_address : customEmail;

    await updateSubscribers(subscribers => {
      const existing = subscribers.find(subscriber => subscriber.paypalSubscriptionId === subscriptionId)
        || subscribers.find(subscriber => customEmail && subscriber.email === customEmail.toLowerCase());
      if (!existing) {
        if (status !== 'active') return subscribers;
        let email = '';
        try { email = cleanEmail(payerEmail); } catch { return subscribers; }
        return [newSubscriber({
          email,
          name: email,
          status: 'active',
          paypalSubscriptionId: subscriptionId,
          paypalPlanId: typeof resource.plan_id === 'string' ? resource.plan_id : undefined,
        }), ...subscribers];
      }
      if (existing.status === 'unsubscribed' && status === 'active') {
        existing.paypalSubscriptionId = subscriptionId;
        existing.updatedAt = new Date().toISOString();
        return subscribers;
      }
      existing.status = status;
      existing.paypalSubscriptionId = subscriptionId;
      if (typeof resource.plan_id === 'string') existing.paypalPlanId = resource.plan_id;
      existing.updatedAt = new Date().toISOString();
      return subscribers;
    }, 'Update subscriber from PayPal webhook');

    return NextResponse.json({ ok: true });
  } catch (error) {
    return routeError(error);
  }
}
