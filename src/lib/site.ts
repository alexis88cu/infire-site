export function siteUrl(): string {
  const raw = process.env.NEXT_PUBLIC_SITE_URL || process.env.SITE_URL || 'https://infireinc.com';
  return raw.replace(/\/$/, '');
}

/** Hosts that may receive a member sign-in link. Other hosts fall back to the public site URL. */
export function isAllowedSignInHost(hostname: string): boolean {
  const host = hostname.trim().toLowerCase().replace(/:\d+$/, '').replace(/\.$/, '');
  if (!host || host.includes('/') || host.includes('@') || host.includes(' ')) return false;
  if (host === 'infireinc.com' || host === 'www.infireinc.com') return true;
  const suffix = '.vercel.app';
  if (!host.endsWith(suffix)) return false;
  const name = host.slice(0, -suffix.length);
  if (!name || name.includes('.')) return false;
  return name === 'infire-site' || name.startsWith('infire-site-');
}

function firstHeaderValue(value: string | null | undefined): string {
  return (value || '').split(',')[0].trim();
}

/** Public origin of the login request, limited to this site and its Vercel previews. */
export function signInBaseUrl(headers: Headers, requestHost?: string | null): string {
  const forwarded = firstHeaderValue(headers.get('x-forwarded-host'));
  const hostHeader = firstHeaderValue(headers.get('host'));
  const originHeader = firstHeaderValue(headers.get('origin'));
  let originHost = '';
  if (originHeader) {
    try { originHost = new URL(originHeader).hostname; } catch { originHost = ''; }
  }
  const chosen = [forwarded, hostHeader, requestHost || '', originHost].find(candidate => isAllowedSignInHost(candidate));
  if (!chosen) return canonicalPublicOrigin(siteUrl());
  return `https://${canonicalSignInHost(chosen)}`;
}

/** Apex always becomes www so the sign-in cookie is set on the host people actually stay on. */
export function canonicalSignInHost(hostname: string): string {
  const host = hostname.trim().toLowerCase().replace(/:\d+$/, '').replace(/\.$/, '');
  return host === 'infireinc.com' ? 'www.infireinc.com' : host;
}

export function canonicalPublicOrigin(url: string): string {
  try {
    const parsed = new URL(url);
    parsed.hostname = canonicalSignInHost(parsed.hostname);
    parsed.protocol = 'https:';
    return parsed.origin;
  } catch {
    return 'https://www.infireinc.com';
  }
}

/** Only same-site paths. Anything else goes to Training. */
export function safeNextPath(value: unknown): string {
  const path = String(value || '').trim();
  if (!path.startsWith('/') || path.startsWith('//') || path.includes('\\') || path.includes('://')) return '/training';
  return path;
}

export function memberAllowlist(): Set<string> {
  return new Set(
    (process.env.MEMBER_ALLOWLIST || '')
      .split(',')
      .map(email => email.trim().toLowerCase())
      .filter(Boolean),
  );
}

export function isAllowlistedEmail(email: string): boolean {
  return memberAllowlist().has(email.trim().toLowerCase());
}

export const DEFAULT_NEWSLETTER_PRICE = '9.99';

/** Customer service address. Shown on the site and used as Reply-To when REPLY_TO_EMAIL is unset or invalid. */
export const customerServiceEmail = 'infire.inc.news@gmail.com';

export const techLevelPrepUrl = 'https://www.techlevelprep.com';
export const techLevelPrepBenefit = '5% off all TechLevelPrep courses';

/** Nav tab and /nicet-prep. Only the exact string "true" turns them on. */
export function showNicetPrep(): boolean {
  return process.env.NEXT_PUBLIC_SHOW_NICET_PREP === 'true';
}

/** Yearly price of the paid newsletter, in dollars (display only; PayPal charges the plan's price). */
export function newsletterPrice(): string {
  return parsePrice(process.env.NEXT_PUBLIC_NEWSLETTER_PRICE);
}

export function parsePrice(value: string | undefined): string {
  const raw = (value || DEFAULT_NEWSLETTER_PRICE).trim();
  return /^\d+(\.\d{1,2})?$/.test(raw) ? raw : DEFAULT_NEWSLETTER_PRICE;
}

/** Plain-English tagline for a yearly price. The math is computed, so it stays true if the price changes. */
export function priceTagline(yearly: string, issuesPerYear = 52): { perMonth: string; perIssue: string; tagline: string } {
  const price = parseFloat(yearly);
  const monthly = price / 12;
  const perIssue = price / issuesPerYear;
  const cents = Math.round(perIssue * 100);
  const perMonth = monthly < 1 ? 'Less than $1 a month' : `About $${monthly.toFixed(2)} a month`;
  const perIssueText = `about ${cents}¢ per weekly issue`;
  return { perMonth, perIssue: perIssueText, tagline: `${perMonth} — ${perIssueText}` };
}

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}
