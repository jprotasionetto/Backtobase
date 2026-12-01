'use client';

import { dataNoFuso } from '@back-to-base/core';
import { FUSO_PADRAO } from '@back-to-base/data';
import type { ProgressoJornadaConta } from '@back-to-base/api';
import { jornadaPorId, MAX_ATIVAS, type Jornada } from './jornadas';
import { naConta } from './pessoal';

/**
 * Progresso nas jornadas. Fica no aparelho e, com conta, também no banco (privado).
 * O dia só avança quando a pessoa marca como concluído.
 */
export interface Progresso {
  entrou: string;
  concluidos: number[];
  concluida?: string;
}
type Mapa = Record<string, Progresso>;

const CHAVE = 'bb-jornadas';
const EVENTO = 'bb-jornadas';

export function lerProgresso(): Mapa {
  try {
    return JSON.parse(localStorage.getItem(CHAVE) ?? '{}') as Mapa;
  } catch {
    return {};
  }
}
function gravar(m: Mapa) {
  try {
    localStorage.setItem(CHAVE, JSON.stringify(m));
    window.dispatchEvent(new Event(EVENTO));
  } catch {
    /* sem armazenamento */
  }
}
export const aoMudarJornadas = (f: () => void) => {
  window.addEventListener(EVENTO, f);
  window.addEventListener('storage', f);
  return () => {
    window.removeEventListener(EVENTO, f);
    window.removeEventListener('storage', f);
  };
};

const paraConta = (id: string, p: Progresso): ProgressoJornadaConta => ({
  jornada_id: id,
  entrou_em: p.entrou,
  concluidos: p.concluidos,
  concluida_em: p.concluida ?? null,
});
const subir = (id: string, p: Progresso) =>
  void naConta((c, api) => api.salvarProgressoJornadas(c, [paraConta(id, p)]));

/** Jornadas em andamento (não concluídas). */
export const ativas = (m = lerProgresso()) =>
  Object.entries(m)
    .filter(([, p]) => !p.concluida)
    .map(([id]) => id);

export type ResultadoEntrar = 'ok' | 'limite' | 'ja';
export function entrar(id: string): ResultadoEntrar {
  const m = lerProgresso();
  const atual = m[id];
  if (atual && !atual.concluida) return 'ja';
  if (ativas(m).length >= MAX_ATIVAS) return 'limite';
  const p: Progresso = { entrou: new Date().toISOString(), concluidos: [] };
  gravar({ ...m, [id]: p });
  subir(id, p);
  return 'ok';
}
export function sair(id: string) {
  const m = Object.fromEntries(Object.entries(lerProgresso()).filter(([k]) => k !== id));
  gravar(m);
  void naConta((c, api) => api.apagarProgressoJornada(c, id));
}
export function alternarDia(j: Jornada, dia: number, feito: boolean) {
  const m = lerProgresso();
  const p = m[j.id];
  if (!p) return;
  const concluidos = feito
    ? [...new Set([...p.concluidos, dia])].sort((a, b) => a - b)
    : p.concluidos.filter((d) => d !== dia);
  const completa = concluidos.length >= j.duracao;
  const novo: Progresso = {
    entrou: p.entrou,
    concluidos,
    ...(completa ? { concluida: p.concluida ?? new Date().toISOString() } : {}),
  };
  gravar({ ...m, [j.id]: novo });
  subir(j.id, novo);
}

const hoje = () => dataNoFuso(new Date(), FUSO_PADRAO);
const diasEntre = (a: string, b: string) =>
  Math.round((Date.parse(`${b}T12:00:00Z`) - Date.parse(`${a}T12:00:00Z`)) / 86_400_000);

/** Campanha antes da data de início: quantos dias faltam (0 = começou). */
export function faltamDias(j: Jornada, agora = hoje()): number {
  if (j.tipo !== 'campanha' || !j.inicio) return 0;
  return Math.max(0, diasEntre(agora, j.inicio));
}

/**
 * Dia a mostrar. Campanha: quem entrou até a data de início segue o dia comum da igreja;
 * quem entrou depois começa do dia 1, no próprio ritmo. Nos outros casos: o primeiro dia
 * ainda não concluído.
 */
export function diaDaVez(j: Jornada, p: Progresso, agora = hoje()): number {
  if (
    j.tipo === 'campanha' &&
    j.inicio &&
    dataNoFuso(new Date(p.entrou), FUSO_PADRAO) <= j.inicio
  ) {
    const comum = diasEntre(j.inicio, agora) + 1;
    return Math.min(Math.max(comum, 1), j.duracao);
  }
  for (let d = 1; d <= j.duracao; d++) if (!p.concluidos.includes(d)) return d;
  return j.duracao;
}

/** Junta aparelho e conta (vale o que tiver mais dias concluídos). */
export async function sincronizarJornadas() {
  const [{ supabase }, api] = await Promise.all([
    import('./supabase'),
    import('@back-to-base/api'),
  ]);
  const c = supabase();
  const remoto = await api.lerProgressoJornadas(c);
  const m = lerProgresso();
  for (const r of remoto) {
    if (!jornadaPorId(r.jornada_id)) continue;
    const local = m[r.jornada_id];
    const concluidos = [...new Set([...(local?.concluidos ?? []), ...r.concluidos])].sort(
      (a, b) => a - b,
    );
    const concluida = local?.concluida ?? r.concluida_em ?? undefined;
    m[r.jornada_id] = {
      entrou: local && local.entrou < r.entrou_em ? local.entrou : r.entrou_em,
      concluidos,
      ...(concluida ? { concluida } : {}),
    };
  }
  gravar(m);
  await api.salvarProgressoJornadas(
    c,
    Object.entries(m).map(([id, p]) => paraConta(id, p)),
  );
}

/** Até que dia a pessoa pode abrir (dias concluídos sempre abrem). 0 = campanha ainda não começou. */
export function liberadoAte(j: Jornada, p: Progresso, agora = hoje()): number {
  if (faltamDias(j, agora) > 0) return 0;
  return diaDaVez(j, p, agora);
}
