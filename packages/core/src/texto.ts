import { SIGLA_VERSAO, type TextoLivro } from '@back-to-base/data';
import type { Referencia } from './referencias.ts';

const RE_TITULO = /^〔(.*?)〕\s*/u;

/** Separa o título de salmo (entre 〔 〕) do versículo. */
export function separarTituloSalmo(versiculo: string): { titulo?: string; texto: string } {
  const m = RE_TITULO.exec(versiculo);
  if (!m) return { texto: versiculo };
  return { titulo: m[1] ?? '', texto: versiculo.slice(m[0].length) };
}

/** Linhas "n texto" de um trecho, no formato enviado ao modelo (títulos de salmo entre colchetes). */
export function textoDoTrecho(
  livro: TextoLivro,
  capitulo: number,
  de?: number,
  ate?: number,
): string {
  const cap = livro[capitulo - 1] ?? [];
  const a = de ?? 1;
  const b = Math.min(ate ?? cap.length, cap.length);
  const linhas: string[] = [];
  for (let v = a; v <= b; v++)
    linhas.push(`${v} ${(cap[v - 1] ?? '').replace(RE_TITULO, '[$1] ')}`);
  return linhas.join('\n');
}

/** Bloco "Nome capítulo\n1 ...\n2 ..." de uma referência, como a página antiga montava. */
export function blocoDaReferencia(livro: TextoLivro, ref: Referencia): string {
  return `${ref.livro.nome} ${ref.capitulo}\n${textoDoTrecho(livro, ref.capitulo, ref.versiculoInicio, ref.versiculoFim)}`;
}

/** Texto para copiar ou compartilhar: “...” Jo 3.16 (BLIVRE). */
export function textoParaCopiar(versiculos: string[], rotulo: string): string {
  const corpo = versiculos.map((v) => separarTituloSalmo(v).texto.trim()).join(' ');
  return `“${corpo}” ${rotulo} (${SIGLA_VERSAO})`;
}
