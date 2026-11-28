import type { NextConfig } from 'next';

// Locally the API runs on port 4000. On Vercel nothing is proxied until API_INTERNAL_URL is set.
const API_URL = process.env.API_INTERNAL_URL || (process.env.VERCEL ? null : 'http://localhost:4000');

const nextConfig: NextConfig = {
  turbopack: { root: process.cwd() },
  poweredByHeader: false,
  async headers() {
    return [{ source: '/:path*', headers: [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }] }];
  },
  async rewrites() {
    return API_URL ? [{ source: '/api/v1/:path*', destination: `${API_URL}/api/v1/:path*` }] : [];
  },
};

export default nextConfig;
