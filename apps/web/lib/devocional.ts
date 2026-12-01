'use client';

import { lerDevocional } from '@back-to-base/api';
import { livroPorAb, secoesEstudo, separarCapId } from '@back-to-base/core';
import { plano } from '@back-to-base/data';
import { buscarEstudo } from './estudos';
import { supabase } from './supabase';

/**
 * Devocional do dia. O que foi importado e publicado na administração (tabela devocionais)
 * tem prioridade; sem ele, o devocional é montado com as seções do estudo que o app já tem,
 * sem perder nem alterar texto (o estudo completo continua em "Ler o estudo completo").
 */
export interface DevocionalDia {
  dia: number;
  titulo: string;
  leituras: string;
  contexto: string;
  diz: string;
  cristo: string;
  paraHoje: string;
  oracao: string;
  audio: string | null;
  autor: string;
  origem: 'publicado' | 'estudo';
}

/** "Gênesis 1-2; Mateus 1" a partir dos capítulos do plano. */
export function leiturasPorExtenso(dia: number): string {
  const grupos: { ab: string; caps: number[] }[] = [];
  for (const id of plano[dia - 1]?.chs ?? []) {
    const { ab, capitulo } = separarCapId(id);
    const ultimo = grupos.at(-1);
    if (ultimo?.ab === ab) ultimo.caps.push(capitulo);
    else grupos.push({ ab, caps: [capitulo] });
  }
  return grupos
    .map((g) => {
      const a = g.caps[0];
      const b = g.caps.at(-1);
      return `${livroPorAb(g.ab)?.nome ?? g.ab} ${a === b ? a : `${a}-${b}`}`;
    })
    .join('; ');
}

const cache = new Map<number, Promise<DevocionalDia | null>>();
export const esquecerDevocional = (dia: number) => cache.delete(dia);

export function buscarDevocional(dia: number): Promise<DevocionalDia | null> {
  let p = cache.get(dia);
  if (!p) {
    p = carregar(dia);
    cache.set(dia, p);
  }
  return p;
}

async function carregar(dia: number): Promise<DevocionalDia | null> {
  try {
    const d = await lerDevocional(supabase(), dia);
    if (d)
      return {
        dia,
        titulo: d.titulo,
        leituras: d.leituras,
        contexto: d.contexto,
        diz: d.o_que_o_texto_diz,
        cristo: d.cristo_em_toda_a_biblia,
        paraHoje: d.para_hoje,
        oracao: d.oracao,
        audio: d.audio_url,
        autor: d.autor,
        origem: 'publicado',
      };
  } catch {
    /* sem internet: vale o estudo guardado no aparelho */
  }
  const texto = await buscarEstudo('dia', dia);
  if (!texto) return null;
  const secoes = secoesEstudo(texto);
  const corpo = (re: RegExp) => secoes.find((s) => re.test(s.titulo))?.corpo.trim() ?? '';
  const leituras = leiturasPorExtenso(dia);
  return {
    dia,
    titulo: leituras,
    leituras,
    contexto: corpo(/^contexto/i),
    diz: corpo(/texto diz/i),
    cristo: corpo(/cristo/i),
    paraHoje: [corpo(/aplica/i), corpo(/pergunta/i)].filter(Boolean).join('\n\n'),
    oracao: corpo(/^ora[çc][ãa]o/i),
    audio: null,
    autor: 'Back to Base',
    origem: 'estudo',
  };
}
