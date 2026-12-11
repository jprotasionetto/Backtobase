/// <reference lib="webworker" />
import { defaultCache } from '@serwist/next/worker';
import type { PrecacheEntry, SerwistGlobalConfig } from 'serwist';
import { CacheFirst, ExpirationPlugin, NetworkFirst, NetworkOnly, Serwist } from 'serwist';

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

/**
 * Páginas do app (o HTML de cada tela). Troque o número se a lista ou o formato mudar.
 * As telas são cascas iguais para todo mundo (os dados vêm depois, pelo navegador), então a
 * busca da URL ("?dia=3", "?livro=Jo") não muda o HTML e é ignorada na hora de achar a cópia.
 */
export const CACHE_PAGINAS = 'paginas-app-v1';
/**
 * Telas guardadas assim que o app é instalado, para ele abrir sem internet já na segunda vez
 * (antes só abria offline a tela que a pessoa tivesse recarregado com internet).
 */
const PAGINAS_DO_APP = [
  '/hoje',
  '/leitura',
  '/biblia',
  '/jornadas',
  '/igreja',
  '/eu',
  '/eu/destaques',
  '/eu/diario',
  '/eu/memorizar',
  '/progresso',
  '/sorteio',
  '/salmo-do-dia',
  '/proverbio-do-dia',
  '/oracao',
  '/busca',
  '/dicionario',
  '/enciclopedia',
  '/enciclopedia/mapa',
  '/ferramentas',
  '/ferramentas/calculadora',
  '/ferramentas/imagem',
  '/conta',
];

const serwist = new Serwist({
  precacheEntries: self.__SW_MANIFEST ?? [],
  skipWaiting: true,
  clientsClaim: true,
  navigationPreload: true,
  runtimeCaching: [
    // Abrir ou recarregar uma tela: primeiro a rede (para pegar a versão nova depois de uma
    // publicação); sem resposta em 4 s, ou sem internet, vale a cópia guardada.
    {
      matcher: ({ request, sameOrigin, url }) =>
        sameOrigin && request.mode === 'navigate' && !url.pathname.startsWith('/auth/'),
      handler: new NetworkFirst({
        cacheName: CACHE_PAGINAS,
        networkTimeoutSeconds: 4,
        matchOptions: { ignoreSearch: true },
        plugins: [new ExpirationPlugin({ maxEntries: 120 })],
      }),
    },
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

self.addEventListener('install', (evento) => {
  evento.waitUntil(
    caches
      .open(CACHE_PAGINAS)
      .then((cache) =>
        Promise.allSettled(
          PAGINAS_DO_APP.map(async (caminho) => {
            const resposta = await fetch(caminho, { cache: 'reload', credentials: 'same-origin' });
            if (resposta.ok && !resposta.redirected) await cache.put(caminho, resposta);
          }),
        ),
      )
      .catch(() => undefined),
  );
});

serwist.addEventListeners();
