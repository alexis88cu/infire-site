export const ADMIN_COOKIE = 'infire_admin';
export const MEMBER_COOKIE = 'infire_member';
const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;
const MEMBER_TTL_MS = 30 * 24 * 60 * 60 * 1000;

function bytesToB64url(bytes: Uint8Array): string {
  let bin = '';
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function b64urlToBytes(value: string): Uint8Array {
  const pad = value.length % 4 === 0 ? '' : '='.repeat(4 - (value.length % 4));
  const b64 = value.replace(/-/g, '+').replace(/_/g, '/') + pad;
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return bytes;
}

function encodeJson(value: unknown): string {
  return bytesToB64url(new TextEncoder().encode(JSON.stringify(value)));
}

function decodeJson(value: string): unknown {
  return JSON.parse(new TextDecoder().decode(b64urlToBytes(value)));
}

async function hmac(secret: string, data: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  );
  const sig = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(data));
  return bytesToB64url(new Uint8Array(sig));
}

async function sha256(value: string): Promise<Uint8Array> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value));
  return new Uint8Array(digest);
}

export async function secretEqual(a: string, b: string): Promise<boolean> {
  if (!a || !b) return false;
  const [left, right] = await Promise.all([sha256(a), sha256(b)]);
  let diff = 0;
  for (let i = 0; i < left.length; i++) diff |= left[i] ^ right[i];
  return diff === 0;
}

export async function signSession(secret: string): Promise<string> {
  const payload = encodeJson({ v: 1, exp: Date.now() + SESSION_TTL_MS });
  const sig = await hmac(secret, payload);
  return `${payload}.${sig}`;
}

export async function verifySession(token: string | undefined | null, secret: string | undefined): Promise<boolean> {
  if (!token || !secret || secret.length < 16) return false;
  const parts = token.split('.');
  if (parts.length !== 2) return false;
  const [payload, sig] = parts;
  const expected = await hmac(secret, payload);
  if (!(await secretEqual(sig, expected))) return false;
  try {
    const data = decodeJson(payload) as { v?: number; exp?: number };
    return data.v === 1 && typeof data.exp === 'number' && data.exp > Date.now();
  } catch {
    return false;
  }
}

export async function signMemberSession(secret: string, subscriberId: string): Promise<string> {
  const payload = encodeJson({ v: 2, sub: subscriberId, exp: Date.now() + MEMBER_TTL_MS });
  const sig = await hmac(secret, payload);
  return `${payload}.${sig}`;
}

export async function verifyMemberSession(token: string | undefined | null, secret: string | undefined): Promise<{ sub: string } | null> {
  if (!token || !secret || secret.length < 16) return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [payload, sig] = parts;
  const expected = await hmac(secret, payload);
  if (!(await secretEqual(sig, expected))) return null;
  try {
    const data = decodeJson(payload) as { v?: number; sub?: string; exp?: number };
    if (data.v !== 2 || typeof data.sub !== 'string' || !data.sub) return null;
    if (typeof data.exp !== 'number' || data.exp <= Date.now()) return null;
    return { sub: data.sub };
  } catch {
    return null;
  }
}

export function sessionCookieOptions(maxAge = 60 * 60 * 24 * 7) {
  return {
    httpOnly: true,
    sameSite: 'lax' as const,
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge,
  };
}

/** Share the member cookie across infireinc.com and www so the apex redirect cannot drop the session. */
export function memberCookieOptions(hostname: string, maxAge = 60 * 60 * 24 * 30) {
  const host = hostname.trim().toLowerCase().replace(/:\d+$/, '').replace(/\.$/, '');
  const base = sessionCookieOptions(maxAge);
  if (host === 'infireinc.com' || host === 'www.infireinc.com') return { ...base, domain: '.infireinc.com' };
  return base;
}
