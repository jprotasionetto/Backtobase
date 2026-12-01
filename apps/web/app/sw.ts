/// <reference lib="webworker" />
import { defaultCache } from '@serwist/next/worker';
import type { PrecacheEntry, SerwistGlobalConfig } from 'serwist';
import { CacheFirst, ExpirationPlugin, NetworkOnly, Serwist } from 'serwist';

declare global {
  interface WorkerGlobalScope extends SerwistGlobalConfig {
    __SW_MANIFEST: (PrecacheEntry | string)[] | undefined;
  }
}
declare const self: ServiceWorkerGlobalScope;

export const CACHE_BIBLIA = 'biblia-blivre-v1';
/**
 * Texto em inglês (World English Bible), em /biblia-en/. O nome é o mesmo de lib/biblia.ts.
 * Troque o nome quando o texto mudar: os arquivos têm o mesmo endereço, e o cache é CacheFirst.
 */
export const CACHE_BIBLIA_EN = 'biblia-web-v1';
/** Caches de versões anteriores do texto em inglês, apagados quando este service worker ativa. */
export const CACHES_ANTIGOS = ['biblia-kjv-v1'];
/** Troque o número quando rodar de novo os scripts de importação (scripts/import). */
export const CACHE_DADOS = 'dados-ferramentas-v1';

/**
 * Motor da voz natural (onnxruntime-web e espeak-ng em WebAssembly, em /voz/): guardado quando a
 * pessoa usa a voz natural pela primeira vez, para funcionar offline. Troque o número quando
 * esses arquivos mudarem (nova versão do onnxruntime-web ou dos dados do espeak-ng).
 */
export const CACHE_VOZ_MOTOR = 'voz-motor-v1';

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
    // Texto bíblico em inglês (WEB) por livro: mesmo esquema, em cache próprio.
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
    // Motor da voz natural: só é pedido quando a pessoa usa a voz natural.
    {
      matcher: ({ url, sameOrigin }) => sameOrigin && url.pathname.startsWith('/voz/'),
      handler: new CacheFirst({ cacheName: CACHE_VOZ_MOTOR }),
    },
    // Modelos de voz (cerca de 60 MB, do Hugging Face): quem guarda é o próprio app, no cache
    // "voz-natural-v1" (lib/voz-natural/motor.ts). Aqui passam direto, para não guardar duas vezes.
    {
      matcher: ({ url }) => /(^|\.)(huggingface\.co|hf\.co)$/.test(url.hostname),
      handler: new NetworkOnly(),
    },
    ...defaultCache,
  ],
  fallbacks: {
    entries: [{ url: '/offline', matcher: ({ request }) => request.destination === 'document' }],
  },
});

// O texto em inglês mudou de tradução: sem isto, quem já tinha livros guardados continuaria
// lendo a versão antiga (mesmo endereço, cache CacheFirst).
self.addEventListener('activate', (evento) => {
  evento.waitUntil(Promise.all(CACHES_ANTIGOS.map((nome) => caches.delete(nome))));
});

serwist.addEventListeners();
