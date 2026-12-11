import type { Metadata } from 'next';

/** Public canonical origin. Apex hosts redirect here. */
export const CANONICAL_ORIGIN = 'https://www.infireinc.com';

export function canonicalUrl(path: string): string {
  if (!path || path === '/') return CANONICAL_ORIGIN;
  return `${CANONICAL_ORIGIN}${path.startsWith('/') ? path : `/${path}`}`;
}

/** Title, description, canonical URL, Open Graph, and Twitter card for one public route. */
export function pageMetadata({
  title,
  description,
  path,
}: {
  title: string;
  description: string;
  path: string;
}): Metadata {
  const url = canonicalUrl(path);
  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: {
      type: 'website',
      locale: 'en_US',
      url,
      siteName: 'Infire Inc.',
      title,
      description,
      images: [{ url: '/images/infire-logo.png', alt: 'Infire Inc.' }],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: ['/images/infire-logo.png'],
    },
  };
}
