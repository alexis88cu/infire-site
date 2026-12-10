import { createHash } from 'crypto';
import { HttpError } from './errors';
import { emailMissing } from './status';
import { fetchSubscription, paypalClientId, paypalPlanId } from './paypal';
import { customerServiceEmail, escapeHtml, siteUrl } from './site';
import {
  getStoredArticle,
  listSubscribers,
  markNewsletterSent,
  receivesNewsletter,
  updateSubscribers,
} from './content-store';
import type { Article, Subscriber, SubscriberStatus } from './types';

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function isEmail(value: string): boolean {
  return emailPattern.test(value);
}

function fromAddress(): string {
  const from = (process.env.FROM_EMAIL || '').trim();
  if (!isEmail(from)) {
    throw new HttpError(503, 'FROM_EMAIL no es un correo válido.');
  }
  return `Infire Inc. <${from}>`;
}

function replyToAddress(): string {
  const configured = (process.env.REPLY_TO_EMAIL || '').trim();
  return isEmail(configured) ? configured : customerServiceEmail;
}

function assertEmailConfigured(): void {
  const missing = emailMissing();
  if (missing.length) {
    throw new HttpError(503, `El correo no está configurado. Faltan: ${missing.join(', ')}. El boletín no se envió.`);
  }
}

async function resend(path: string, body: unknown, idempotencyKey?: string): Promise<void> {
  const headers: Record<string, string> = {
    Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
    'Content-Type': 'application/json',
  };
  if (idempotencyKey) headers['Idempotency-Key'] = idempotencyKey;
  const res = await fetch(`https://api.resend.com${path}`, {
    method: 'POST',
    headers,
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    const detail = (await res.text()).slice(0, 180);
    throw new HttpError(502, `Resend rechazó el envío (${res.status}). ${detail}`);
  }
}

function unsubscribeUrl(token: string): string {
  return `${siteUrl()}/unsubscribe?token=${encodeURIComponent(token)}`;
}

function newsletterHtml(article: Article, token: string): string {
  const url = `${siteUrl()}/blog/${article.slug}`;
  const summary = escapeHtml(article.summary || article.hook || '');
  const sources = (article.sources || []).map(source =>
    `<li style="margin:0 0 6px;"><a href="${escapeHtml(source.url)}" style="color:#f3793d;">${escapeHtml(source.title)}</a></li>`
  ).join('');
  return `<!DOCTYPE html><html><body style="margin:0;padding:0;background:#0d1117;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;">
  <div style="max-width:600px;margin:0 auto;padding:32px 20px;">
    <div style="font-weight:900;color:#f3793d;letter-spacing:0.08em;">INFIRE</div>
    <p style="color:#8a94a6;font-size:12px;letter-spacing:0.08em;text-transform:uppercase;">Weekly briefing</p>
    <h1 style="color:#e6edf3;font-size:24px;line-height:1.3;">${escapeHtml(article.title)}</h1>
    <p style="color:#c9d1d9;line-height:1.6;">${summary}</p>
    <a href="${url}" style="display:inline-block;background:#f3793d;color:#fff;padding:12px 20px;border-radius:8px;text-decoration:none;font-weight:700;">Leer el artículo</a>
    ${sources ? `<h2 style="color:#e6edf3;font-size:16px;margin-top:28px;">Fuentes</h2><ul style="padding-left:18px;">${sources}</ul>` : ''}
    <p style="color:#8a94a6;font-size:12px;line-height:1.6;margin-top:32px;">
      Infire Inc. · <a href="${siteUrl()}" style="color:#f3793d;">infireinc.com</a><br>
      Questions? Reply to this email or write to <a href="mailto:${escapeHtml(customerServiceEmail)}" style="color:#8a94a6;">${escapeHtml(customerServiceEmail)}</a>.<br>
      <a href="${unsubscribeUrl(token)}" style="color:#8a94a6;">Unsubscribe</a>
    </p>
  </div></body></html>`;
}

function statusFromPaypal(status: string): SubscriberStatus {
  if (status === 'ACTIVE') return 'active';
  if (status === 'SUSPENDED') return 'suspended';
  if (status === 'CANCELLED') return 'cancelled';
  if (status === 'EXPIRED') return 'expired';
  return 'pending';
}

async function refreshPaidSubscribers(subscribers: Subscriber[]): Promise<Subscriber[]> {
  const paid = subscribers.filter(subscriber => subscriber.status === 'active' && subscriber.paypalSubscriptionId);
  if (paid.length === 0) return subscribers;
  if (!paypalClientId() || !process.env.PAYPAL_CLIENT_SECRET || !paypalPlanId()) {
    throw new HttpError(503, 'Hay suscriptores de pago, pero PayPal no está configurado. No envié el boletín.');
  }
  const checked = new Map<string, SubscriberStatus>();
  let cursor = 0;
  async function worker() {
    while (cursor < paid.length) {
      const subscriber = paid[cursor++];
      try {
        const remote = await fetchSubscription(subscriber.paypalSubscriptionId || '');
        checked.set(subscriber.id, statusFromPaypal(remote.status));
      } catch (error) {
        if (error instanceof HttpError && error.status === 400) {
          checked.set(subscriber.id, 'expired');
          continue;
        }
        throw error;
      }
    }
  }
  await Promise.all(Array.from({ length: Math.min(4, paid.length) }, worker));
  let changed = false;
  const next = subscribers.map(subscriber => {
    const status = checked.get(subscriber.id);
    if (!status || status === subscriber.status) return subscriber;
    changed = true;
    return { ...subscriber, status, updatedAt: new Date().toISOString() };
  });
  if (!changed) return next;
  return updateSubscribers(() => next, 'Update subscriber statuses from PayPal');
}

export async function sendArticleNewsletter(slug: string): Promise<{ sent: number; message: string }> {
  assertEmailConfigured();
  const article = await getStoredArticle(slug);
  const published = article.publishStatus === 'published' || (article.publishStatus !== 'draft' && article.publishedOnSite !== false);
  if (!published) throw new HttpError(400, 'Publica el artículo antes de enviarlo.');
  const refreshed = await refreshPaidSubscribers(await listSubscribers());
  const recipients = refreshed.filter(receivesNewsletter);
  if (recipients.length === 0) {
    return { sent: 0, message: 'No hay suscriptores activos. No se envió ningún correo.' };
  }
  const messages = recipients.map(subscriber => ({
    from: fromAddress(),
    to: [subscriber.email],
    reply_to: replyToAddress(),
    subject: `${article.title} | Infire Weekly`,
    html: newsletterHtml(article, subscriber.unsubscribeToken),
    headers: {
      'List-Unsubscribe': `<${siteUrl()}/api/unsubscribe?token=${encodeURIComponent(subscriber.unsubscribeToken)}>`,
      'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click',
    },
  }));
  for (let index = 0; index < messages.length; index += 100) {
    await resend('/emails/batch', messages.slice(index, index + 100));
  }
  await markNewsletterSent(slug);
  return { sent: recipients.length, message: `Boletín enviado a ${recipients.length} suscriptor${recipients.length === 1 ? '' : 'es'}.` };
}

export async function sendSignInLink(email: string, url: string): Promise<void> {
  assertEmailConfigured();
  const safeUrl = escapeHtml(url);
  await resend('/emails', {
    from: fromAddress(),
    to: [email],
    reply_to: replyToAddress(),
    subject: 'Your Infire sign-in link',
    html: `<!DOCTYPE html><html><body style="margin:0;background:#0d1117;font-family:sans-serif;">
      <div style="max-width:600px;margin:0 auto;padding:32px 20px;color:#c9d1d9;">
        <div style="font-weight:900;color:#f3793d;">INFIRE</div>
        <h1 style="color:#e6edf3;">Sign in to your account</h1>
        <p>Use this link to open your Infire account. It works once and expires in 20 minutes.</p>
        <a href="${safeUrl}" style="display:inline-block;background:#f3793d;color:#fff;padding:12px 20px;border-radius:8px;text-decoration:none;font-weight:700;">Sign in</a>
        <p style="color:#8a94a6;font-size:12px;line-height:1.6;">If you did not ask for this, you can ignore the email. The link cannot be used twice.</p>
        <p style="color:#8a94a6;font-size:12px;">Infire Inc. · infireinc.com</p>
      </div></body></html>`,
  }, `signin/${createHashId(url)}`);
}

function createHashId(value: string): string {
  return createHash('sha256').update(value).digest('hex').slice(0, 40);
}

export async function sendWelcome(subscriber: Subscriber): Promise<boolean> {
  if (emailMissing().length) return false;
  const first = escapeHtml(subscriber.name.split(' ')[0] || subscriber.name);
  await resend('/emails', {
    from: fromAddress(),
    to: [subscriber.email],
    reply_to: replyToAddress(),
    subject: 'Welcome to the Infire weekly briefing',
    html: `<!DOCTYPE html><html><body style="margin:0;background:#0d1117;font-family:sans-serif;">
      <div style="max-width:600px;margin:0 auto;padding:32px 20px;color:#c9d1d9;">
        <div style="font-weight:900;color:#f3793d;">INFIRE</div>
        <h1 style="color:#e6edf3;">You're subscribed, ${first}.</h1>
        <p>Your Infire Weekly subscription is active. A new fire-protection briefing will arrive when we publish one.</p>
        <a href="${siteUrl()}/blog" style="color:#f3793d;">Read the blog</a>
        <p style="color:#8a94a6;font-size:12px;">Infire Inc. · infireinc.com<br>
        <a href="${unsubscribeUrl(subscriber.unsubscribeToken)}" style="color:#8a94a6;">Unsubscribe</a></p>
      </div></body></html>`,
    headers: {
      'List-Unsubscribe': `<${siteUrl()}/api/unsubscribe?token=${encodeURIComponent(subscriber.unsubscribeToken)}>`,
    },
  });
  return true;
}

export async function notifyAdmin(subject: string, html: string): Promise<void> {
  const admin = (process.env.ADMIN_EMAIL || '').trim();
  if (!admin || emailMissing().length) return;
  await resend('/emails', { from: fromAddress(), to: [admin], reply_to: replyToAddress(), subject, html });
}
