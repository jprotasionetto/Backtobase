'use client';

import { lerEstudo, type TipoEstudo } from '@back-to-base/api';
import { supabase } from './supabase';

/** Nome do arquivo do estudo: dia-007, p-12. */
export function arquivoEstudo(tipo: TipoEstudo, id: number | string): string {
  return tipo === 'dia' ? `dia-${String(id).padStart(3, '0')}` : String(id);
}

/**
 * Estudo pronto: primeiro o arquivo do app (escrito uma vez, offline), depois o banco.
 * null quando o dia ainda não tem estudo.
 */
export async function buscarEstudo(tipo: TipoEstudo, id: number | string): Promise<string | null> {
  try {
    const r = await fetch(`/estudos/${arquivoEstudo(tipo, id)}.txt`);
    if (r.ok) {
      const texto = (await r.text()).trim();
      if (texto) return texto;
    }
  } catch {
    /* offline e ainda não guardado: tenta o banco */
  }
  try {
    const e = await lerEstudo(supabase(), tipo, id);
    return e?.texto ?? null;
  } catch {
    return null;
  }
}
