/// <reference lib="webworker" />
import { defaultCache } from '@serwist/next/worker';
import type { PrecacheEntry, SerwistGlobalConfig } from 'serwist';
import { CacheFirst, ExpirationPlugin, Serwist } from 'serwist';

declare global {
  interface WorkerGlobalScope extends SerwistGlobalConfig {
    __SW_MANIFEST: (PrecacheEntry | string)[] | undefined;
  }
}
declare const self: ServiceWorkerGlobalScope;

export const CACHE_BIBLIA = 'biblia-blivre-v1';
/** Texto em inglês (King James Version), em /biblia-en/. O nome é o mesmo de lib/biblia.ts. */
export const CACHE_BIBLIA_EN = 'biblia-kjv-v1';
/** Troque o número quando rodar de novo os scripts de importação (scripts/import). */
export const CACHE_DADOS = 'dados-ferramentas-v1';

const serwist = new Serwist({
  precacheEntries: self.__SW_MANIFEST ?? [],
  skipWaiting: true,
  clientsClaim: true,
  navigationPreload: true,
  runtimeCaching: [
    // Texto bíblico por livro: guardado conforme é aberto, e não muda.
    {
      matcher: ({ url }) =>
        url.pathname.startsWith('/biblia/') || url.pathname.startsWith('/estudos/'),
      handler: new CacheFirst({
        cacheName: CACHE_BIBLIA,
        plugins: [new ExpirationPlugin({ maxEntries: 80 })],
      }),
    },
    // Texto bíblico em inglês (KJV) por livro: mesmo esquema, em cache próprio.
    {
      matcher: ({ url }) => url.pathname.startsWith('/biblia-en/'),
      handler: new CacheFirst({
        cacheName: CACHE_BIBLIA_EN,
        plugins: [new ExpirationPlugin({ maxEntries: 80 })],
      }),
    },
    // Dados das ferramentas (referências cruzadas, léxico, pessoas, lugares): por arquivo, sob demanda.
    {
      matcher: ({ url }) => url.pathname.startsWith('/dados/'),
      handler: new CacheFirst({
        cacheName: CACHE_DADOS,
        plugins: [new ExpirationPlugin({ maxEntries: 240 })],
      }),
    },
    ...defaultCache,
  ],
  fallbacks: {
    entries: [{ url: '/offline', matcher: ({ request }) => request.destination === 'document' }],
  },
});

serwist.addEventListeners();
