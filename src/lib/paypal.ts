import { HttpError } from './errors';

export type PaypalSubscription = {
  id: string;
  status: string;
  planId?: string;
  email?: string;
  customId?: string;
};

function paypalBase(): string {
  return process.env.PAYPAL_ENV === 'sandbox'
    ? 'https://api-m.sandbox.paypal.com'
    : 'https://api-m.paypal.com';
}

export function paypalClientId(): string {
  return (process.env.PAYPAL_CLIENT_ID || process.env.NEXT_PUBLIC_PAYPAL_CLIENT_ID || '').trim();
}

export function paypalPlanId(): string {
  return (process.env.PAYPAL_PLAN_ID || process.env.NEXT_PUBLIC_PAYPAL_PLAN_ID || '').trim();
}

export function paypalConfigured(): boolean {
  return Boolean(paypalClientId() && process.env.PAYPAL_CLIENT_SECRET && paypalPlanId() && process.env.PAYPAL_WEBHOOK_ID);
}

export function paypalMissing(): string[] {
  const missing: string[] = [];
  if (!paypalClientId()) missing.push('PAYPAL_CLIENT_ID');
  if (!process.env.PAYPAL_CLIENT_SECRET) missing.push('PAYPAL_CLIENT_SECRET');
  if (!paypalPlanId()) missing.push('PAYPAL_PLAN_ID');
  if (!process.env.PAYPAL_WEBHOOK_ID) missing.push('PAYPAL_WEBHOOK_ID');
  return missing;
}

async function accessToken(): Promise<string> {
  const id = paypalClientId();
  const secret = process.env.PAYPAL_CLIENT_SECRET || '';
  if (!id || !secret) {
    throw new HttpError(503, `PayPal no está configurado. Faltan: ${paypalMissing().join(', ')}.`);
  }
  const res = await fetch(`${paypalBase()}/v1/oauth2/token`, {
    method: 'POST',
    headers: {
      Authorization: `Basic ${Buffer.from(`${id}:${secret}`).toString('base64')}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: 'grant_type=client_credentials',
    cache: 'no-store',
  });
  if (!res.ok) throw new HttpError(502, 'PayPal rechazó las credenciales. Revisa el client id, el secret y PAYPAL_ENV.');
  const data = await res.json();
  if (!data.access_token) throw new HttpError(502, 'PayPal no devolvió un token de acceso.');
  return data.access_token as string;
}

export function assertSubscriptionId(id: string): void {
  if (!/^I-[A-Z0-9]{8,24}$/i.test(id)) {
    throw new HttpError(400, 'El identificador de suscripción de PayPal no es válido.');
  }
}

export type PaypalBilling = {
  status: string;
  startTime?: string;
  nextBillingTime?: string;
};

/** Read billing dates for the account page. Returns null when PayPal cannot be reached. */
export async function fetchSubscriptionBilling(subscriptionId: string): Promise<PaypalBilling | null> {
  try {
    assertSubscriptionId(subscriptionId);
    const token = await accessToken();
    const res = await fetch(`${paypalBase()}/v1/billing/subscriptions/${encodeURIComponent(subscriptionId)}`, {
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      cache: 'no-store',
    });
    if (!res.ok) return null;
    const data = await res.json();
    const next = data.billing_info?.next_billing_time;
    return {
      status: String(data.status || ''),
      startTime: typeof data.start_time === 'string' ? data.start_time : undefined,
      nextBillingTime: typeof next === 'string' ? next : undefined,
    };
  } catch {
    return null;
  }
}

/**
 * POST /v1/billing/subscriptions/{id}/cancel.
 * `already_cancelled` means PayPal says it is no longer active, so the local record should be closed too.
 */
export async function cancelSubscription(
  subscriptionId: string,
  reason = 'Cancelled by the subscriber on infireinc.com',
  fetcher: typeof fetch = fetch,
): Promise<'cancelled' | 'already_cancelled'> {
  assertSubscriptionId(subscriptionId);
  const token = await accessToken();
  const res = await fetcher(`${paypalBase()}/v1/billing/subscriptions/${encodeURIComponent(subscriptionId)}/cancel`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ reason: reason.slice(0, 127) }),
    cache: 'no-store',
  });
  if (res.status === 204 || res.status === 200) return 'cancelled';
  const detail = await res.text();
  if (res.status === 422 && /CANCEL|STATUS/i.test(detail)) return 'already_cancelled';
  throw new HttpError(502, 'PayPal could not cancel the subscription. Nothing was changed, and your access is unchanged.');
}

export async function fetchSubscription(subscriptionId: string): Promise<PaypalSubscription> {
  assertSubscriptionId(subscriptionId);
  const token = await accessToken();
  const res = await fetch(`${paypalBase()}/v1/billing/subscriptions/${encodeURIComponent(subscriptionId)}`, {
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    cache: 'no-store',
  });
  if (res.status === 404) throw new HttpError(400, 'PayPal no reconoce esa suscripción.');
  if (!res.ok) throw new HttpError(502, 'No se pudo verificar la suscripción con PayPal.');
  const data = await res.json();
  const planId = typeof data.plan_id === 'string' ? data.plan_id : undefined;
  const expected = paypalPlanId();
  if (expected && planId && planId !== expected) {
    throw new HttpError(400, 'La suscripción no corresponde al plan de Infire.');
  }
  return {
    id: subscriptionId,
    status: String(data.status || 'UNKNOWN'),
    planId,
    email: data.subscriber?.email_address ? String(data.subscriber.email_address) : undefined,
    customId: data.custom_id ? String(data.custom_id) : undefined,
  };
}

export function paypalCertAllowed(certUrl: string | null): boolean {
  if (!certUrl) return false;
  try {
    const url = new URL(certUrl);
    return url.protocol === 'https:' && [
      'api.paypal.com',
      'api.sandbox.paypal.com',
      'api-m.paypal.com',
      'api-m.sandbox.paypal.com',
    ].includes(url.hostname);
  } catch {
    return false;
  }
}

export async function verifyWebhook(headers: Headers, event: unknown): Promise<boolean> {
  const webhookId = process.env.PAYPAL_WEBHOOK_ID || '';
  if (!webhookId) throw new HttpError(503, 'PAYPAL_WEBHOOK_ID no está configurado.');
  const certUrl = headers.get('paypal-cert-url');
  if (!paypalCertAllowed(certUrl)) return false;
  const token = await accessToken();
  const res = await fetch(`${paypalBase()}/v1/notifications/verify-webhook-signature`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      auth_algo: headers.get('paypal-auth-algo'),
      cert_url: certUrl,
      transmission_id: headers.get('paypal-transmission-id'),
      transmission_sig: headers.get('paypal-transmission-sig'),
      transmission_time: headers.get('paypal-transmission-time'),
      webhook_id: webhookId,
      webhook_event: event,
    }),
  });
  if (!res.ok) return false;
  const data = await res.json();
  return data.verification_status === 'SUCCESS';
}
