import { scryptSync, timingSafeEqual } from 'crypto';

export function passwordMatches(submitted: string, expected: string, sessionSecret: string): boolean {
  const salt = `infire-admin-v1:${sessionSecret}`;
  const left = scryptSync(submitted, salt, 32);
  const right = scryptSync(expected, salt, 32);
  return timingSafeEqual(left, right);
}
