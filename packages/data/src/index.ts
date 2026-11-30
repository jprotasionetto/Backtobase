/**
 * Dados estáticos do plano Back to Base (JSON do kit), tipados.
 * Sem dependência de plataforma: serve ao web, à Edge Function e, depois, ao mobile.
 * O texto bíblico completo (blivre.json, ~4 MB) NÃO é exportado aqui: ele é dividido
 * por livro em `generated/` pelo script `dividir-biblia` e carregado sob demanda.
 */
import planoJson from '../raw/plano.json' with { type: 'json' };
import livrosJson from '../raw/livros.json' with { type: 'json' };
import passagensJson from '../raw/passagens.json' with { type: 'json' };

/** "Livro.capítulo", por exemplo "Gn.1" ou "Êx.20". */
export type CapId = `${string}.${number}`;

export interface DiaPlano {
  dia: number;
  /** Data prevista no calendário oficial (início 2026-10-15), ISO yyyy-mm-dd. */
  data: string;
  /** Texto do trilho 1 (AT), por exemplo "Gn 1-2". */
  at: string;
  /** Texto do trilho 2 (NT de segunda a sexta, Salmos no fim de semana). */
  t2: string;
  chs: CapId[];
  /** Capítulos acumulados até este dia, inclusive. */
  acc: number;
}

export interface Livro {
  /** Abreviação usada em todo o app e no blivre.json (Gn, Êx, 1Sm...). */
  ab: string;
  nome: string;
  caps: number;
  /** Código USFM (GEN, EXO...), usado também como nome de arquivo. */
  usfm: string;
}

export interface GrupoLivros {
  nome: string;
  livros: string[];
}

export interface SecaoTestamento {
  testamento: 'at' | 'nt';
  titulo: string;
  grupos: GrupoLivros[];
}

export interface Passagem {
  id: string;
  /** Título. */
  t: string;
  /** Pares [rótulo, usfm], por exemplo ["Gn 50.20", "GEN.50.20"]. */
  refs: [string, string][];
  /** Ensino ("Em resumo"). */
  ens: string;
  /** Aplicação ("Para hoje"). */
  ap: string;
  /** true quando é conjunto por tema (várias referências). */
  set: boolean;
}

/** Um livro do texto bíblico: lista de capítulos, cada um uma lista de versículos (índice 0 = v. 1). */
export type TextoLivro = string[][];

export const plano = planoJson as DiaPlano[];
export const livrosAT = livrosJson.antigo as Livro[];
export const livrosNT = livrosJson.novo as Livro[];
export const livros: Livro[] = [...livrosAT, ...livrosNT];
export const secoes = livrosJson.secoes as SecaoTestamento[];
export const passagens = passagensJson as Passagem[];

export const TOTAL_CAPITULOS = 1189;
export const TOTAL_AT = 929;
export const TOTAL_NT = 260;
export const TOTAL_DIAS = 365;
/** Início do calendário oficial do plano (as datas de plano.json partem daqui). */
export const INICIO_OFICIAL = '2026-10-15';
export const FUSO_PADRAO = 'America/Araguaina';
export const SIGLA_VERSAO = 'BLIVRE';
