'use client';

import { criarCliente, type ClienteBB } from '@back-to-base/api';

export const URL_SUPABASE = process.env.NEXT_PUBLIC_SUPABASE_URL ?? '';
const CHAVE = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? '';

let cliente: ClienteBB | null = null;
/** Cliente único no navegador (sessão em localStorage, fluxo PKCE). */
export function supabase(): ClienteBB {
  cliente ??= criarCliente({ url: URL_SUPABASE, chavePublica: CHAVE });
  return cliente;
}
