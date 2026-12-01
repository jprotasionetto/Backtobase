import { abLivro, livroPorAb, nomeLivro, rotuloNoIdioma } from '@back-to-base/core';
import type { Chave } from './dicionarios';
import type { Idioma } from './idiomas';
import type { Tradutor } from './provedor';

/**
 * Livros da Bíblia no idioma atual. A chave interna de um livro é sempre a abreviação em
 * português (`ab`: "Gn", "Êx"...), usada em progresso, destaques e anotações; só o que
 * aparece na tela muda.
 */

/** "Gênesis" | "Genesis" a partir da abreviação interna ("Gn"). */
export function nomeDoLivro(ab: string, idioma: Idioma): string {
  const livro = livroPorAb(ab);
  return livro ? nomeLivro(livro, idioma) : ab;
}

/** "Gn" | "Gen" a partir da abreviação interna. */
export function abDoLivro(ab: string, idioma: Idioma): string {
  const livro = livroPorAb(ab);
  return livro ? abLivro(livro, idioma) : ab;
}

/** "Gn 1-2; Mt 1" -> "Gen 1-2; Matt 1" (rótulos de leitura escritos em português nos dados). */
export function leituraNoIdioma(texto: string, idioma: Idioma, porExtenso = false): string {
  return rotuloNoIdioma(texto, idioma, porExtenso);
}

/** Título curto do livro (topo da Hoje): "No princípio." | "In the beginning." */
export function tituloDoLivro(ab: string, t: Tradutor): string | null {
  const usfm = livroPorAb(ab)?.usfm;
  return usfm ? t(`livros.titulo_${usfm}` as Chave) : null;
}

/** Tema do livro, começando em minúscula: "a criação e as promessas aos patriarcas". */
export function temaDoLivro(ab: string, t: Tradutor): string | null {
  const usfm = livroPorAb(ab)?.usfm;
  return usfm ? t(`livros.tema_${usfm}` as Chave) : null;
}

/** Grupos de livros de packages/data (livros.json), pelo nome em português. */
const CHAVE_GRUPO: Record<string, Chave> = {
  Pentateuco: 'biblia.grupoPentateuco',
  'Livros históricos': 'biblia.grupoHistoricos',
  'Poéticos e sapienciais': 'biblia.grupoPoeticos',
  'Profetas maiores': 'biblia.grupoProfetasMaiores',
  'Profetas menores': 'biblia.grupoProfetasMenores',
  Evangelhos: 'biblia.grupoEvangelhos',
  Histórico: 'biblia.grupoAtos',
  'Cartas de Paulo': 'biblia.grupoCartasDePaulo',
  'Cartas gerais': 'biblia.grupoCartasGerais',
  Profecia: 'biblia.grupoApocalipse',
};

/** Nome curto do grupo no idioma: "Históricos" | "History". */
export function nomeDoGrupo(nomeEmPortugues: string, t: Tradutor): string {
  const chave = CHAVE_GRUPO[nomeEmPortugues];
  return chave ? t(chave) : nomeEmPortugues;
}
