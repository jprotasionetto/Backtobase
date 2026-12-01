import { livros, type CapId, type Livro } from '@back-to-base/data';
import { LIVROS_EN } from './livros-en.ts';

/** Idioma dos nomes de livros e do formato das referências. */
export type IdiomaBiblia = 'pt' | 'en';

/** Minúsculas, sem acentos, espaços simples. */
export function normalizar(s: string): string {
  return s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/\s+/g, ' ').trim();
}

const porAb = new Map<string, Livro>(livros.map((l) => [l.ab, l]));
/** Com acento preservado (resolve "Jó" x "Jo"). */
const chaveComAcento = new Map<string, Livro>();
/** Sem acento, como fallback. */
const chaveSemAcento = new Map<string, Livro>();

const ALIAS: Record<string, string> = {
  salmo: 'Sl',
  sl: 'Sl',
  ct: 'Ct',
  canticos: 'Ct',
  'cantico dos canticos': 'Ct',
  cantico: 'Ct',
  'atos dos apostolos': 'At',
  apoc: 'Ap',
  jo: 'Jo',
  joao: 'Jo',
  job: 'Jó',
  ex: 'Êx',
  filemon: 'Fm',
  obadiaa: 'Ob',
  oseas: 'Os',
  miqueias: 'Mq',
  miqueas: 'Mq',
};

function registrar(chave: string, livro: Livro): void {
  const sem = chave.toLowerCase().replace(/\s+/g, '');
  const comAc = chave.normalize('NFC').toLowerCase().replace(/\s+/g, '');
  if (!chaveComAcento.has(comAc)) chaveComAcento.set(comAc, livro);
  const n = normalizar(sem);
  if (!chaveSemAcento.has(n)) chaveSemAcento.set(n, livro);
}

for (const l of livros) {
  registrar(l.ab, l);
  registrar(l.nome, l);
  registrar(l.usfm, l);
}
for (const [k, ab] of Object.entries(ALIAS)) {
  const l = porAb.get(ab);
  if (l) chaveSemAcento.set(normalizar(k).replace(/\s+/g, ''), l);
}
// "Jo" sem acento é João; "Jó" com acento é Jó.
chaveSemAcento.set('jo', porAb.get('Jo') as Livro);
// Nomes e abreviações em inglês entram por último e NUNCA tomam o lugar de uma forma em
// português: "Jn" continua sendo Jonas e "Jo" continua sendo João ("John" e "Jhn" são João).
for (const l of livros) for (const forma of LIVROS_EN[l.usfm] ?? []) registrar(forma, l);

export function livroPorAb(ab: string): Livro | undefined {
  return porAb.get(ab);
}

/** Acha um livro por abreviação, nome completo ou USFM, com ou sem acento. */
export function acharLivro(texto: string): Livro | undefined {
  const t = texto.normalize('NFC').toLowerCase().replace(/\s+/g, '').replace(/\.$/, '');
  return chaveComAcento.get(t) ?? chaveSemAcento.get(normalizar(t));
}

export interface Referencia {
  livro: Livro;
  capitulo: number;
  versiculoInicio?: number;
  versiculoFim?: number;
}

const RE_REF =
  /^\s*(.+?)\s*(\d+)(?:\s*[.:,]\s*(\d+)(?:\s*(?:[-–]|a|até|to|through)\s*(\d+))?)?\s*$/u;
const ROMANOS: Record<string, string> = { i: '1', ii: '2', iii: '3' };
const ORDINAIS: Record<string, string> = { first: '1', second: '2', third: '3' };

/**
 * "I Coríntios" e "1ª Pedro" viram "1 Coríntios" e "1 Pedro"; "1st John" e "First John"
 * viram "1 John"; tira o ponto final.
 */
function arrumarEntrada(entrada: string): string {
  return entrada
    .trim()
    .replace(/[.;,]+$/, '')
    .replace(/^(i{1,3})\s+(?=\p{L})/iu, (_, r: string) => `${ROMANOS[r.toLowerCase()] ?? r} `)
    .replace(/^([1-3])\s*[ªºao]\.?\s+(?=\p{L})/u, '$1 ')
    .replace(/^([1-3])\s*(?:st|nd|rd)\s+(?=\p{L})/iu, '$1 ')
    .replace(
      /^(first|second|third)\s+(?=\p{L})/iu,
      (_, o: string) => `${ORDINAIS[o.toLowerCase()] ?? o} `,
    );
}

/**
 * "Jo 3.16", "jo 3:16-18", "Sl 23", "1 Coríntios 13", "1co13", "I Co 13", "Mt 5.3 a 12".
 * Também em inglês: "John 3:16", "Gen 1:1", "1 Cor 13", "Ps 23", "Rev 21:1-4", "Matt 5:3 to 12".
 * Devolve null se o livro não existe ou o capítulo está fora do livro.
 */
export function parseReferencia(entrada: string): Referencia | null {
  const m = RE_REF.exec(arrumarEntrada(entrada));
  if (!m) return null;
  const livro = acharLivro(m[1] ?? '');
  if (!livro) return null;
  const capitulo = Number(m[2]);
  if (capitulo < 1 || capitulo > livro.caps) return null;
  const ref: Referencia = { livro, capitulo };
  if (m[3]) {
    ref.versiculoInicio = Number(m[3]);
    ref.versiculoFim = m[4] ? Number(m[4]) : Number(m[3]);
    if (ref.versiculoFim < ref.versiculoInicio) return null;
  }
  return ref;
}

/** "Gn 50; Êx 1-2" -> ["Gn.50", "Êx.1", "Êx.2"]. Aceita também "Sl 3, 5". */
export function expandirLeitura(texto: string): CapId[] {
  const out: CapId[] = [];
  for (const parte of texto.split(';')) {
    const m = /^\s*(.+?)\s*(\d+(?:\s*[-,]\s*\d+)*)\s*$/u.exec(parte);
    if (!m) continue;
    const livro = acharLivro(m[1] ?? '');
    if (!livro) throw new Error(`Livro desconhecido em "${parte.trim()}"`);
    for (const faixa of (m[2] ?? '').split(',')) {
      const [a, b] = faixa.split('-').map((x) => Number(x.trim()));
      if (a === undefined) continue;
      for (let c = a; c <= (b ?? a); c++) {
        if (c < 1 || c > livro.caps) throw new Error(`${livro.ab} não tem capítulo ${c}`);
        out.push(`${livro.ab}.${c}`);
      }
    }
  }
  return out;
}

export function separarCapId(id: string): { ab: string; capitulo: number } {
  const i = id.lastIndexOf('.');
  return { ab: id.slice(0, i), capitulo: Number(id.slice(i + 1)) };
}

/** Nome do livro no idioma: "Gênesis" | "Genesis". */
export function nomeLivro(livro: Livro, idioma: IdiomaBiblia = 'pt'): string {
  return idioma === 'en' ? (LIVROS_EN[livro.usfm]?.[0] ?? livro.nome) : livro.nome;
}

/** Abreviação do livro no idioma: "Gn" | "Gen". (A chave interna continua sendo `livro.ab`.) */
export function abLivro(livro: Livro, idioma: IdiomaBiblia = 'pt'): string {
  return idioma === 'en' ? (LIVROS_EN[livro.usfm]?.[1] ?? livro.ab) : livro.ab;
}

/** Rótulo legível: "Jo 3.16", "Sl 23", "Jo 3.16-18". Em inglês: "John 3:16", "Ps 23". */
export function rotuloReferencia(
  r: Referencia,
  porExtenso = false,
  idioma: IdiomaBiblia = 'pt',
): string {
  const nome = porExtenso ? nomeLivro(r.livro, idioma) : abLivro(r.livro, idioma);
  if (!r.versiculoInicio) return `${nome} ${r.capitulo}`;
  const fim = r.versiculoFim && r.versiculoFim !== r.versiculoInicio ? `-${r.versiculoFim}` : '';
  return `${nome} ${r.capitulo}${idioma === 'en' ? ':' : '.'}${r.versiculoInicio}${fim}`;
}

/**
 * Passa para o idioma um rótulo escrito em português nos dados do app:
 * "Gn 50; Êx 1-2" -> "Gen 50; Exod 1-2", "Sl 15.1-2" -> "Ps 15:1-2", "Jo 3.16" -> "John 3:16".
 * Em português (ou quando não reconhece o livro) devolve o texto como veio.
 */
export function rotuloNoIdioma(texto: string, idioma: IdiomaBiblia, porExtenso = false): string {
  if (idioma === 'pt') return texto;
  return texto
    .split(';')
    .map((parte) => {
      const m = /^(\s*)(.+?)(\s*)(\d[\d\s.,:–-]*)?$/u.exec(parte);
      const livro = m ? acharLivro(m[2] ?? '') : undefined;
      if (!m || !livro) return parte;
      const nome = porExtenso ? nomeLivro(livro, idioma) : abLivro(livro, idioma);
      const numeros = (m[4] ?? '').replace(/(\d)\.(\d)/g, '$1:$2');
      return `${m[1] ?? ''}${nome}${numeros ? ' ' : ''}${numeros}`;
    })
    .join(';');
}
