type Bucket = { count: number; reset: number };

const buckets = new Map<string, Bucket>();

export function blocked(key: string, limit: number): boolean {
  const row = buckets.get(key);
  if (!row || row.reset < Date.now()) return false;
  return row.count >= limit;
}

export function rateLimit(key: string, limit: number, windowMs: number): boolean {
  const now = Date.now();
  const row = buckets.get(key);
  if (!row || row.reset < now) {
    buckets.set(key, { count: 1, reset: now + windowMs });
    return true;
  }
  row.count += 1;
  return row.count <= limit;
}

export function clientIp(headers: Headers): string {
  const forwarded = headers.get('x-forwarded-for') || '';
  const ip = forwarded.split(',')[0]?.trim() || headers.get('x-real-ip') || 'unknown';
  return ip.slice(0, 80);
}
