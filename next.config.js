const createNextIntlPlugin = require('next-intl/plugin');
const withNextIntl = createNextIntlPlugin('./i18n.ts');

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  experimental: {
    outputFileTracingIncludes: {
      '/[locale]/article/[slug]/opengraph-image': ['./node_modules/next/dist/compiled/@vercel/og/noto-sans-v27-latin-regular.ttf', './node_modules/next/dist/compiled/@vercel/og/resvg.wasm', './node_modules/next/dist/compiled/@vercel/og/yoga.wasm'],
      '/*': ['./node_modules/next/dist/compiled/@vercel/og/noto-sans-v27-latin-regular.ttf', './node_modules/next/dist/compiled/@vercel/og/resvg.wasm', './node_modules/next/dist/compiled/@vercel/og/yoga.wasm']
    }
  },
  poweredByHeader: false,
  eslint: {
    ignoreDuringBuilds: true
  },
  images: {
    remotePatterns: [{ protocol: 'https', hostname: '**' }]
  },
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'X-Frame-Options', value: 'SAMEORIGIN' }
        ]
      }
    ];
  }
};

module.exports = withNextIntl(nextConfig);
