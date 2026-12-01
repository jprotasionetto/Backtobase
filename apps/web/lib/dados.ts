'use client';

import { livros } from '@back-to-base/data';

/**
 * Dados estáticos da Etapa 7 (Busca, Dicionário e Enciclopédia), em /dados/...
 * São gerados por scripts/import/ e servidos como arquivos: carregam sob demanda e o
 * service worker guarda o que já foi aberto, então funcionam sem internet.
 */
const memoria = new Map<string, Promise<unknown>>();

export function carregarDados<T>(caminho: string): Promise<T> {
  let p = memoria.get(caminho);
  if (!p) {
    p = fetch(`/dados/${caminho}`).then((r) => {
      if (!r.ok) throw new Error('Não deu para carregar agora.');
      return r.json() as Promise<unknown>;
    });
    p.catch(() => memoria.delete(caminho));
    memoria.set(caminho, p);
  }
  return p as Promise<T>;
}

export const mensagemDeErro = () =>
  typeof navigator !== 'undefined' && !navigator.onLine
    ? 'Sem internet, e esta parte ainda não foi guardada no aparelho. Abra de novo quando tiver conexão.'
    : 'Não deu para carregar agora.';

// ---------- referências compactas ("livro.cap.v", livro = índice 0 a 65) ----------

export interface RefCompacta {
  ab: string;
  nome: string;
  capitulo: number;
  versiculo: number;
  /** Fim do trecho no mesmo capítulo, quando houver. */
  versiculoFim?: number;
  rotulo: string;
  href: string;
}

/** "42.3.16", "42.3.16-18" ou "42.3.16-4.2" (o trecho que passa de capítulo mostra só o início). */
export function lerRef(codigo: string): RefCompacta | null {
  const [inicio = '', fim] = codigo.split('-');
  const [l, c, v] = inicio.split('.').map(Number);
  const livro = livros[l ?? -1];
  if (!livro || !c || !v) return null;
  const mesmoCapitulo = fim && !fim.includes('.') ? Number(fim) : undefined;
  const outroCapitulo = fim?.includes('.') ? fim : undefined;
  const sufixo = mesmoCapitulo ? `-${mesmoCapitulo}` : outroCapitulo ? `-${outroCapitulo}` : '';
  return {
    ab: livro.ab,
    nome: livro.nome,
    capitulo: c,
    versiculo: v,
    ...(mesmoCapitulo ? { versiculoFim: mesmoCapitulo } : {}),
    rotulo: `${livro.nome} ${c}.${v}${sufixo}`,
    href: hrefBiblia(livro.ab, c, v),
  };
}

export const hrefBiblia = (ab: string, capitulo: number, versiculo?: number) =>
  `/biblia?livro=${encodeURIComponent(ab)}&cap=${capitulo}${versiculo ? `&v=${versiculo}` : ''}`;

export const indiceDoLivro = (ab: string) => livros.findIndex((l) => l.ab === ab);

/** Minúsculas, sem acentos. */
export const semAcento = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

// ---------- tipos dos arquivos ----------

/** cruzadas/{USFM}.json */
export type Cruzadas = Record<string, [alvo: string, votos: number][]>;

/** colecoes.json */
export interface Colecao {
  id: string;
  titulo: string;
  descricao: string;
  revisado: boolean;
  itens: { titulo: string; referencia: string; resumo: string }[];
}

/** dicionario/verbetes.json */
export interface Verbete {
  id: string;
  titulo: string;
  eixo: 'expressoes' | 'teologia' | 'culto' | 'grupos';
  original: string;
  translit: string;
  lingua: string;
  strong: string[];
  texto: string;
  passagens: string[];
  revisado: boolean;
}

/** lexico/indice-{h|g}.json: [strong, lema, transliteração, glosa] */
export type LinhaLexico = [string, string, string, string];
/** lexico/{h|g}-NN.json */
export interface EntradaLexico {
  l: string;
  t: string;
  m: string;
  g: string;
  en: string;
  de?: string;
}
/** lexico/pt/{faixa}.json (só existe depois da tradução) */
export interface TraducaoLexico {
  g: string;
  pt: string;
  revisado: boolean;
}

export function faixaDoStrong(strong: string): string {
  const n = Number(/\d+/.exec(strong)?.[0] ?? 0);
  return `${strong.startsWith('G') ? 'g' : 'h'}-${String(Math.floor(n / 500)).padStart(2, '0')}`;
}

/** enciclopedia/pessoas/indice.json: [id, nome, nomePt, resumo, nRefs, tipo] */
export type LinhaPessoa = [
  string,
  string,
  string | null,
  string,
  number,
  'homem' | 'mulher' | 'grupo',
];
/** enciclopedia/lugares/indice.json: [id, nome, nomePt, resumo, nRefs, lat, lon, confiança] */
export type LinhaLugar = [
  string,
  string,
  string | null,
  string,
  number,
  number | null,
  number | null,
  'provavel' | 'incerto' | null,
];
/** enciclopedia/verbetes/indice.json: [id, tituloPt, tituloEn, tipo, pessoaId, lugarId] */
export type LinhaVerbete = [
  string,
  string,
  string,
  'pessoa' | 'lugar' | 'tema',
  string | null,
  string | null,
];

export interface Pessoa {
  n: string;
  pt?: string;
  s: string;
  nomes?: string[];
  en?: string;
  refs: string[];
  tp: 'homem' | 'mulher' | 'grupo';
  d?: string;
  tribo?: string;
  pai?: string;
  mae?: string;
  ir?: string[];
  cj?: string[];
  fi?: string[];
}
export interface Lugar {
  n: string;
  pt?: string;
  s: string;
  nomes?: string[];
  en?: string;
  refs: string[];
  area?: string;
  lat?: number;
  lon?: number;
  conf?: 'provavel' | 'incerto';
  mod?: string;
}
export interface VerbeteEaston {
  pt: string;
  en: string;
  tipo: 'pessoa' | 'lugar' | 'tema';
  texto_en: string;
  texto_pt: string | null;
  revisado: boolean;
  pessoa?: string;
  lugar?: string;
}
export interface PaginaEspecial {
  id: string;
  titulo: string;
  resumo: string;
  introducao: string;
  revisado: boolean;
  itens: {
    titulo: string;
    quando?: string;
    lugar?: string;
    texto: string;
    passagens: string[];
    lat?: number | null;
    lon?: number | null;
    confianca?: 'provavel' | 'incerto' | null;
  }[];
}
export interface NumerosLivros {
  versao: string;
  totais: Record<
    'biblia' | 'at' | 'nt',
    { livros: number; capitulos: number; versiculos: number; palavras: number }
  >;
  curiosidades: {
    maiorLivro: string;
    menorLivro: string;
    maisCapitulos: string;
    maiorCapitulo: { nome: string; maiorCapitulo: { capitulo: number; versiculos: number } };
  };
  livros: {
    ab: string;
    nome: string;
    testamento: 'at' | 'nt';
    capitulos: number;
    versiculos: number;
    palavras: number;
  }[];
}

export interface Fonte {
  id: string;
  nome: string;
  url: string;
  licenca: string;
  atribuicao: string;
  commit: string;
  importado_em: string;
  uso: string;
  ordem: number;
}

/** Letra do arquivo fatiado de pessoas, lugares e verbetes. */
export const letraDe = (id: string) => (/^[a-z]/.test(id) ? (id[0] ?? '0') : '0');

export const ROTULO_CONFIANCA = { provavel: 'Local provável', incerto: 'Local incerto' } as const;
