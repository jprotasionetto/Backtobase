'use client';

import { salvarReferencia } from './pessoal';

/**
 * Salvar um versículo: com conta, vira destaque (grifo) na Bíblia; sem conta, fica na lista
 * de salvos deste aparelho. Devolve a mensagem para o aviso.
 */
export async function salvarVersiculo(
  v: { ab: string; cap: number; v: number; referencia: string },
  local: boolean,
): Promise<{ ok: boolean; mensagem: string }> {
  if (local) {
    salvarReferencia(v.referencia);
    return { ok: true, mensagem: 'Versículo salvo neste aparelho. Entre para destacar na sua Bíblia.' };
  }
  try {
    const { grifar } = await import('@back-to-base/api');
    const { supabase } = await import('./supabase');
    await grifar(supabase(), v.ab, v.cap, [v.v], 'laranja');
    return { ok: true, mensagem: 'Versículo destacado na sua Bíblia.' };
  } catch {
    return { ok: false, mensagem: 'Não deu para salvar agora.' };
  }
}
