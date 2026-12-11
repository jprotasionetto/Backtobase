import withSerwistInit from '@serwist/next';
import type { NextConfig } from 'next';

const withSerwist = withSerwistInit({
  swSrc: 'app/sw.ts',
  swDest: 'public/sw.js',
  disable: process.env.NODE_ENV === 'development',
  // A Bíblia por livro não entra no precache: é cacheada sob demanda (ou "Baixar a Bíblia inteira").
  globPublicPatterns: ['icons/**/*', 'manifest.webmanifest'],
  // A tela "sem conexão" precisa estar guardada desde a instalação, senão o navegador mostra a
  // página de erro dele quando falta internet. A revisão muda a cada build.
  additionalPrecacheEntries: [{ url: '/offline', revision: String(Date.now()) }],
});

const config: NextConfig = {
  reactStrictMode: true,
  transpilePackages: ['@back-to-base/core', '@back-to-base/data', '@back-to-base/api'],
  typedRoutes: false,
  experimental: {
    // As telas do app são cascas estáticas (os dados vêm depois, pelo navegador): a rota buscada
    // com antecedência vale por meia hora, em vez de 5 minutos, e a troca de aba não volta à rede.
    staleTimes: { static: 1800 },
  },
};

export default withSerwist(config);
