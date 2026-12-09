export function siteUrl(): string {
  const raw = process.env.NEXT_PUBLIC_SITE_URL || process.env.SITE_URL || 'https://infireinc.com';
  return raw.replace(/\/$/, '');
}

export const DEFAULT_NEWSLETTER_PRICE = '9.99';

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
