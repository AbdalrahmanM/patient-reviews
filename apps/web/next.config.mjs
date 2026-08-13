import { URL } from 'node:url';
import path from 'node:path';

import process from 'node:process';

import { parseWebPublicEnvironment } from '@medar/config';

const publicEnvironment = parseWebPublicEnvironment(process.env);
const apiOrigin = new URL(publicEnvironment.NEXT_PUBLIC_API_BASE_URL).origin;
const developmentScriptSource = process.env.NODE_ENV === 'development' ? " 'unsafe-eval'" : '';

const contentSecurityPolicy = [
  "default-src 'self'",
  "base-uri 'self'",
  `connect-src 'self' ${apiOrigin}`,
  "font-src 'self' data:",
  "form-action 'self' https://login.microsoftonline.com",
  "frame-ancestors 'none'",
  `img-src 'self' data: blob: ${apiOrigin}`,
  "object-src 'none'",
  `script-src 'self' 'unsafe-inline'${developmentScriptSource}`,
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
  output: 'standalone',
  outputFileTracingRoot: path.join(import.meta.dirname, '../..'),
  transpilePackages: ['@medar/localization', '@medar/types', '@medar/ui'],
};

export default nextConfig;
