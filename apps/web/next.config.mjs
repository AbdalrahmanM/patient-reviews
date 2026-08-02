import process from 'node:process';

import { parseWebPublicEnvironment } from '@medar/config';

const publicEnvironment = parseWebPublicEnvironment(process.env);

const contentSecurityPolicy = [
  "default-src 'self'",
  "base-uri 'self'",
  "font-src 'self' data:",
  "form-action 'self'",
  "frame-ancestors 'none'",
  "img-src 'self' data:",
  "object-src 'none'",
  "script-src 'self' 'unsafe-inline'",
  "style-src 'self' 'unsafe-inline'",
].join('; ');

/** @type {import('next').NextConfig} */
const nextConfig = {
  env: {
    NEXT_PUBLIC_APP_ENV: publicEnvironment.NEXT_PUBLIC_APP_ENV,
  },
  headers: async () => [
    {
      headers: [
        { key: 'Content-Security-Policy', value: contentSecurityPolicy },
        { key: 'Permissions-Policy', value: 'camera=(), geolocation=(), microphone=()' },
        { key: 'Referrer-Policy', value: 'no-referrer' },
        { key: 'X-Content-Type-Options', value: 'nosniff' },
        { key: 'X-Frame-Options', value: 'DENY' },
      ],
      source: '/:path*',
    },
  ],
  poweredByHeader: false,
  reactStrictMode: true,
  transpilePackages: ['@medar/localization', '@medar/types', '@medar/ui'],
};

export default nextConfig;
