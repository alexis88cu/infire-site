export function slugify(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
}

export function isSlug(value: string): boolean {
  return /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value) && value.length <= 80;
}

export function uniqueSlug(base: string, taken: Set<string>): string {
  const root = slugify(base) || 'proyecto';
  if (!taken.has(root)) return root;
  for (let n = 2; n < 500; n++) {
    const next = `${root.slice(0, 74)}-${n}`;
    if (!taken.has(next)) return next;
  }
  return `${root.slice(0, 70)}-${Date.now()}`;
}
