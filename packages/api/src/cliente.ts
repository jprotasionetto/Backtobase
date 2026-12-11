import { createClient, type SupabaseClient, type SupportedStorage } from '@supabase/supabase-js';
import type { Database } from './database.types.ts';

export type ClienteBB = SupabaseClient<Database>;

export interface OpcoesCliente {
  url: string;
  /** Chave pública (anon/publishable). Nunca a service role. */
  chavePublica: string;
  /** Web: omitir (localStorage). Expo: SecureStore/AsyncStorage. */
  armazenamento?: SupportedStorage;
  /** Web: true. Nativo: false (o deep link trata o retorno do login). */
  detectarSessaoNaUrl?: boolean;
}

/** Depois deste tempo sem resposta, a chamada ao banco ou ao login desiste e a tela avisa. */
export const PRAZO_DA_REDE_MS = 12_000;

/**
 * fetch com prazo para o banco (/rest/v1) e o login (/auth/v1). Sem isto, uma rede que aceita a
 * conexão e não responde deixava a tela em "Carregando" para sempre. Envio de arquivos e funções
 * demoradas ficam de fora.
 */
export function buscarComPrazo(prazoMs = PRAZO_DA_REDE_MS): typeof fetch {
  return (entrada, opcoes) => {
    const url =
      typeof entrada === 'string' ? entrada : entrada instanceof URL ? entrada.href : entrada.url;
    if (!/\/(rest|auth)\/v1\//.test(url)) return fetch(entrada, opcoes);
    const controle = new AbortController();
    const relogio = setTimeout(() => controle.abort(), prazoMs);
    const deFora = opcoes?.signal;
    if (deFora) {
      if (deFora.aborted) controle.abort();
      else deFora.addEventListener('abort', () => controle.abort(), { once: true });
    }
    return fetch(entrada, { ...opcoes, signal: controle.signal }).finally(() =>
      clearTimeout(relogio),
    );
  };
}

export function criarCliente(o: OpcoesCliente): ClienteBB {
  return createClient<Database>(o.url, o.chavePublica, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: o.detectarSessaoNaUrl ?? true,
      flowType: 'pkce',
      ...(o.armazenamento ? { storage: o.armazenamento } : {}),
    },
    global: { fetch: buscarComPrazo() },
  });
}
