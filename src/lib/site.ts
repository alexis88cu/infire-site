export function siteUrl(): string {
  const raw = process.env.NEXT_PUBLIC_SITE_URL || process.env.SITE_URL || 'https://infireinc.com';
  return raw.replace(/\/$/, '');
}

export function newsletterPrice(): string {
  const raw = (process.env.NEXT_PUBLIC_NEWSLETTER_PRICE || '5').trim();
  return /^\d+(\.\d{1,2})?$/.test(raw) ? raw : '5';
}

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}
