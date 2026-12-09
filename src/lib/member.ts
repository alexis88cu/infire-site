import { createHash, randomBytes, timingSafeEqual } from 'crypto';
import { cookies } from 'next/headers';
import { hasMemberAccess, listSubscribers, newSubscriber, updateSubscribers } from './content-store';
import { sendSignInLink } from './newsletter';
import { ADMIN_COOKIE, MEMBER_COOKIE, verifyMemberSession, verifySession } from './session';
import { canonicalSignInHost, isAllowlistedEmail, safeNextPath, signInBaseUrl } from './site';
import type { Subscriber } from './types';

export const SIGN_IN_MESSAGE = 'If that email is subscribed, we sent a sign-in link.';
const LINK_TTL_MS = 20 * 60 * 1000;

function tokenHash(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

function hashesMatch(stored: string, incoming: string): boolean {
  if (stored.length !== incoming.length) return false;
  return timingSafeEqual(Buffer.from(stored), Buffer.from(incoming));
}

function withoutLoginToken(subscriber: Subscriber, extra: Partial<Subscriber> = {}): Subscriber {
  const next: Subscriber = { ...subscriber, ...extra };
  delete next.loginTokenHash;
  delete next.loginTokenExpiresAt;
  return next;
}

/** Public view of a subscriber. Omits the unsubscribe token and the sign-in hash. */
export function memberProfile(subscriber: Subscriber) {
  return {
    id: subscriber.id,
    email: subscriber.email,
    name: subscriber.name && subscriber.name !== subscriber.email ? subscriber.name : '',
    status: subscriber.status,
    plan: subscriber.paypalSubscriptionId ? 'paid' as const : 'free' as const,
    paypalSubscriptionId: subscriber.paypalSubscriptionId || '',
    createdAt: subscriber.createdAt,
    access: hasMemberAccess(subscriber),
  };
}

export async function isAdminViewer(): Promise<boolean> {
  const token = cookies().get(ADMIN_COOKIE)?.value;
  return verifySession(token, process.env.SESSION_SECRET);
}

/** Active paid members, and a signed-in admin reviewing the site, can open Training. */
export async function canViewTraining(): Promise<boolean> {
  if (await isAdminViewer()) return true;
  const member = await currentMember();
  return Boolean(member && hasMemberAccess(member));
}

export async function currentMember(): Promise<Subscriber | null> {
  const token = cookies().get(MEMBER_COOKIE)?.value;
  const session = await verifyMemberSession(token, process.env.SESSION_SECRET);
  if (!session) return null;
  try {
    const rows = await listSubscribers();
    const row = rows.find(item => item.id === session.sub);
    return row ? withoutLoginToken(row) : null;
  } catch {
    return null;
  }
}

/** Store a one-time link when the email belongs to a subscriber, then send it. Never says whether the email matched. */
export async function issueMagicLink(email: string, baseUrl?: string, nextPath?: string): Promise<void> {
  const rows = await listSubscribers();
  const existing = rows.find(item => item.email === email);
  if (!existing && !isAllowlistedEmail(email)) return;
  const token = randomBytes(32).toString('base64url');
  const hash = tokenHash(token);
  const expiresAt = new Date(Date.now() + LINK_TTL_MS).toISOString();
  const stamp = new Date().toISOString();
  await updateSubscribers(current => {
    const row = current.find(item => item.email === email);
    if (row) {
      return current.map(item => item.id === row.id
        ? { ...item, loginTokenHash: hash, loginTokenExpiresAt: expiresAt, updatedAt: stamp }
        : item);
    }
    if (!isAllowlistedEmail(email)) return current;
    const created = newSubscriber({ email, name: email, status: 'active' });
    created.loginTokenHash = hash;
    created.loginTokenExpiresAt = expiresAt;
    return [created, ...current];
  }, 'Issue member sign-in link');
  try {
    const base = (baseUrl || signInBaseUrl(new Headers())).replace(/\/$/, '');
    const next = encodeURIComponent(safeNextPath(nextPath));
    const url = `${base}/api/account/verify?token=${encodeURIComponent(token)}&next=${next}`;
    await sendSignInLink(email, url);
  } catch {
    console.error('[infire] sign-in email failed');
  }
}

/** Accept a sign-in link once. An expired link is cleared and rejected. */
export async function consumeMagicLink(token: string): Promise<Subscriber | null> {
  if (!/^[A-Za-z0-9_-]{20,200}$/.test(token)) return null;
  const hash = tokenHash(token);
  const existing = await listSubscribers();
  if (!existing.some(item => item.loginTokenHash && hashesMatch(item.loginTokenHash, hash))) return null;
  let signedIn: Subscriber | null = null;
  await updateSubscribers(rows => {
    const row = rows.find(item => item.loginTokenHash && hashesMatch(item.loginTokenHash, hash));
    if (!row) return rows;
    const expired = !row.loginTokenExpiresAt || Date.parse(row.loginTokenExpiresAt) < Date.now();
    const updated = withoutLoginToken(row, { updatedAt: new Date().toISOString() });
    if (!expired) {
      updated.lastLoginAt = updated.updatedAt;
      signedIn = updated;
    }
    return rows.map(item => item.id === row.id ? updated : item);
  }, 'Use member sign-in link');
  return signedIn;
}
