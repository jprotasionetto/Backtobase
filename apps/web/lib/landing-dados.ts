import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { MARCOS, separarCapId } from '@back-to-base/core';
import { plano, secoes, type TextoLivro } from '@back-to-base/data';

/** Grupo (seção) de cada livro: "Pentateuco", "Evangelhos"... */
const grupoDoLivro = new Map<string, { nome: string; indice: number }>();
let i = 0;
for (const t of secoes)
  for (const g of t.grupos) {
    for (const ab of g.livros) grupoDoLivro.set(ab, { nome: g.nome, indice: i });
    i++;
  }

export interface DiaTrilha {
  dia: number;
  at: string;
  t2: string;
  /** Índice do grupo do trilho 1 (AT) e do trilho 2. */
  g1: number;
  g2: number;
  salmo: boolean;
  marco?: string;
}

export function diasDaTrilha(): DiaTrilha[] {
  return plano.map((d) => {
    const primeiroAT = separarCapId(d.chs[0] ?? 'Gn.1').ab;
    const ultimo = separarCapId(d.chs[d.chs.length - 1] ?? 'Gn.1').ab;
    const marco = MARCOS.find((m) => m.dia === d.dia)?.descricao;
    return {
      dia: d.dia,
      at: d.at,
      t2: d.t2,
      g1: grupoDoLivro.get(primeiroAT)?.indice ?? 0,
      g2: grupoDoLivro.get(ultimo)?.indice ?? 0,
      salmo: ultimo === 'Sl',
      ...(marco ? { marco } : {}),
    };
  });
}

export const nomesDosGrupos: string[] = secoes.flatMap((t) => t.grupos.map((g) => g.nome));

/** Lê um versículo da BLIVRE no build (servidor). */
export function versiculo(usfm: string, cap: number, v: number): string {
  const livro = JSON.parse(
    readFileSync(
      join(process.cwd(), '../../packages/data/generated/biblia', `${usfm}.json`),
      'utf8',
    ),
  ) as TextoLivro;
  return livro[cap - 1]?.[v - 1] ?? '';
}
