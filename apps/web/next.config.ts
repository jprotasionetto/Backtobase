import withSerwistInit from '@serwist/next';
import type { NextConfig } from 'next';

const withSerwist = withSerwistInit({
  swSrc: 'app/sw.ts',
  swDest: 'public/sw.js',
  disable: process.env.NODE_ENV === 'development',
  // A Bíblia por livro não entra no precache: é cacheada sob demanda (ou "Baixar a Bíblia inteira").
  globPublicPatterns: ['icons/**/*', 'manifest.webmanifest'],
});

const config: NextConfig = {
  reactStrictMode: true,
  transpilePackages: ['@back-to-base/core', '@back-to-base/data', '@back-to-base/api'],
  typedRoutes: false,
};

export default withSerwist(config);
