'use client';

import { lerEstudo, lerEstudoDia, type TipoEstudo } from '@back-to-base/api';
import { supabase } from './supabase';

/** Nome do arquivo do estudo: dia-007, p-12. */
export function arquivoEstudo(tipo: TipoEstudo, id: number | string): string {
  return tipo === 'dia' ? `dia-${String(id).padStart(3, '0')}` : String(id);
}

async function arquivo(tipo: TipoEstudo, id: number | string): Promise<string | null> {
  try {
    const r = await fetch(`/estudos/${arquivoEstudo(tipo, id)}.txt`);
    if (!r.ok) return null;
    return (await r.text()).trim() || null;
  } catch {
    return null; // offline e ainda não guardado
  }
}

export interface ConteudoDia {
  texto: string | null;
  audio: string | null;
}

const cacheDia = new Map<number, Promise<ConteudoDia>>();

/**
 * Estudo e áudio do dia. A tabela estudos (editada pelos administradores) tem prioridade;
 * sem linha no banco, ou offline, vale o texto que vem dentro do app.
 */
export function buscarConteudoDia(dia: number): Promise<ConteudoDia> {
  let p = cacheDia.get(dia);
  if (!p) {
    p = Promise.all([
      arquivo('dia', dia),
      // O banco tem prioridade, mas não segura a tela: sem resposta em 3 s, vale o texto do app.
      Promise.race([
        lerEstudoDia(supabase(), dia).catch(() => null),
        new Promise<null>((r) => setTimeout(() => r(null), 3000)),
      ]),
    ]).then(([local, banco]) => ({
      texto: banco?.texto?.trim() || local,
      audio: banco?.url_audio || null,
    }));
    cacheDia.set(dia, p);
  }
  return p;
}

/** Depois que um administrador salva, a próxima leitura busca de novo. */
export function esquecerDia(dia: number) {
  cacheDia.delete(dia);
}

/** Estudo pronto (null quando ainda não existe). */
export async function buscarEstudo(tipo: TipoEstudo, id: number | string): Promise<string | null> {
  if (tipo === 'dia') return (await buscarConteudoDia(Number(id))).texto;
  const local = await arquivo(tipo, id);
  if (local) return local;
  try {
    return (await lerEstudo(supabase(), tipo, id))?.texto ?? null;
  } catch {
    return null;
  }
}
