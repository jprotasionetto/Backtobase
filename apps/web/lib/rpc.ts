'use client';

import { ajustarMencaoAoSuporte } from './config';
import { supabase } from './supabase';

type SemTipo = {
  rpc: (
    nome: string,
    args?: Record<string, unknown>,
  ) => PromiseLike<{ data: unknown; error: { message: string; code?: string } | null }>;
};

/**
 * Chama uma função do banco. As áreas de igreja, pastores e assinatura só leem e escrevem
 * por funções, que conferem o papel de quem chama; a mensagem de erro já vem em português.
 */
export async function rpc<T>(nome: string, args: Record<string, unknown> = {}): Promise<T> {
  const { data, error } = await (supabase() as unknown as SemTipo).rpc(nome, args);
  if (error) {
    const tecnico = /^(PGRST|42|22|23|08|XX)/.test(error.code ?? '') || !error.message;
    throw new Error(
      tecnico
        ? 'Não deu certo agora. Tente de novo em instantes.'
        : ajustarMencaoAoSuporte(error.message),
    );
  }
  return data as T;
}
