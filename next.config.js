/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    unoptimized: true,
    domains: ['images.unsplash.com', 'sprinklermatic.com'],
  },
  async rewrites() {
    return [
      { source: '/icon', destination: '/icon.svg' },
    ];
  },
}
module.exports = nextConfig
