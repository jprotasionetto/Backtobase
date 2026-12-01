import { livros, type CapId, type Livro } from '@back-to-base/data';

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

const RE_REF = /^\s*(.+?)\s*(\d+)(?:\s*[.:,]\s*(\d+)(?:\s*(?:[-–]|a|até)\s*(\d+))?)?\s*$/u;
const ROMANOS: Record<string, string> = { i: '1', ii: '2', iii: '3' };

/** "I Coríntios" e "1ª Pedro" viram "1 Coríntios" e "1 Pedro"; tira o ponto final. */
function arrumarEntrada(entrada: string): string {
  return entrada
    .trim()
    .replace(/[.;,]+$/, '')
    .replace(/^(i{1,3})\s+(?=\p{L})/iu, (_, r: string) => `${ROMANOS[r.toLowerCase()] ?? r} `)
    .replace(/^([1-3])\s*[ªºao]\.?\s+(?=\p{L})/u, '$1 ');
}

/**
 * "Jo 3.16", "jo 3:16-18", "Sl 23", "1 Coríntios 13", "1co13", "I Co 13", "Mt 5.3 a 12".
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

/** Rótulo legível: "Jo 3.16", "Sl 23", "Jo 3.16-18". */
export function rotuloReferencia(r: Referencia, porExtenso = false): string {
  const nome = porExtenso ? r.livro.nome : r.livro.ab;
  if (!r.versiculoInicio) return `${nome} ${r.capitulo}`;
  const fim = r.versiculoFim && r.versiculoFim !== r.versiculoInicio ? `-${r.versiculoFim}` : '';
  return `${nome} ${r.capitulo}.${r.versiculoInicio}${fim}`;
}
