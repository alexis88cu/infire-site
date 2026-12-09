import { NextResponse } from 'next/server';
import { hasMemberAccess, updateSubscribers } from '@/lib/content-store';
import { HttpError } from '@/lib/errors';
import { routeError } from '@/lib/guard';
import { currentMember } from '@/lib/member';
import { cancelSubscription, paypalClientId } from '@/lib/paypal';
import { rateLimit } from '@/lib/rate-limit';

export const dynamic = 'force-dynamic';

const DONE = 'Your subscription is cancelled. You will not be charged again, and access to Training and the weekly email has ended.';

export async function POST() {
  try {
    const member = await currentMember();
    if (!member) return NextResponse.json({ error: 'Sign in to cancel.' }, { status: 401 });
    if (!rateLimit(`cancel:${member.id}`, 5, 60 * 60 * 1000)) {
      return NextResponse.json({ error: 'Too many attempts. Try again later.' }, { status: 429 });
    }
    if (!hasMemberAccess(member) || !member.paypalSubscriptionId) {
      return NextResponse.json({ error: 'There is no active paid subscription to cancel.' }, { status: 400 });
    }
    if (!paypalClientId() || !process.env.PAYPAL_CLIENT_SECRET) {
      return NextResponse.json({ error: 'PayPal is not configured, so the subscription was not cancelled. Your access is unchanged.' }, { status: 503 });
    }
    await cancelSubscription(member.paypalSubscriptionId);
    try {
      await updateSubscribers(rows => rows.map(row => (
        row.id === member.id ? { ...row, status: 'cancelled', updatedAt: new Date().toISOString() } : row
      )), 'Cancel subscription from account');
    } catch (error) {
      if (error instanceof HttpError) throw error;
      return NextResponse.json({
        ok: true,
        pending: true,
        message: 'PayPal accepted the cancellation, so you will not be charged again. The site will finish closing access when PayPal confirms. If Training is still open, it will end shortly.',
      });
    }
    return NextResponse.json({ ok: true, message: DONE });
  } catch (error) {
    return routeError(error);
  }
}
