'use client';

import { ajustarMencaoAoSuporte } from './config';
import { supabase } from './supabase';

type SemTipo = {
  rpc: (
    nome: string,
    args?: Record<string, unknown>,
  ) => PromiseLike<{ data: unknown; error: { message: string; code?: string } | null }>;
};

/** Erros de rede (sem internet, servidor fora do ar, prazo estourado), como o navegador os descreve. */
const ERRO_DE_REDE = /failed to fetch|networkerror|load failed|abort|timed? ?out|fetch failed/i;
export const MENSAGEM_SEM_SERVIDOR =
  'Não deu para falar com o servidor agora. Confira a internet e tente de novo em instantes.';

/**
 * Chama uma função do banco. As áreas de igreja, pastores e assinatura só leem e escrevem
 * por funções, que conferem o papel de quem chama; a mensagem de erro já vem em português.
 * Falha de rede vira uma frase clara, e não o texto técnico do navegador ("Failed to fetch").
 */
export async function rpc<T>(nome: string, args: Record<string, unknown> = {}): Promise<T> {
  let resposta: Awaited<ReturnType<SemTipo['rpc']>>;
  try {
    resposta = await (supabase() as unknown as SemTipo).rpc(nome, args);
  } catch {
    throw new Error(MENSAGEM_SEM_SERVIDOR);
  }
  const { data, error } = resposta;
  if (error) {
    if (ERRO_DE_REDE.test(error.message ?? '')) throw new Error(MENSAGEM_SEM_SERVIDOR);
    const tecnico = /^(PGRST|42|22|23|08|XX)/.test(error.code ?? '') || !error.message;
    throw new Error(
      tecnico
        ? 'Não deu certo agora. Tente de novo em instantes.'
        : ajustarMencaoAoSuporte(error.message),
    );
  }
  return data as T;
}
