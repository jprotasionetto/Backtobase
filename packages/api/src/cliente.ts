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

export function criarCliente(o: OpcoesCliente): ClienteBB {
  return createClient<Database>(o.url, o.chavePublica, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: o.detectarSessaoNaUrl ?? true,
      flowType: 'pkce',
      ...(o.armazenamento ? { storage: o.armazenamento } : {}),
    },
  });
}
