/**
 * pnpm import:lexico
 *
 * Léxico do STEPBible Data (CC BY 4.0), https://github.com/STEPBible/STEPBible-Data
 *  - TBESH: hebraico e aramaico (BDB resumido)
 *  - TBESG: grego (Abbott-Smith)
 *
 * As definições vêm em INGLÊS. Entram como `en`, com `pt: null` e `revisado: false`
 * (implícitos: o arquivo só guarda `pt` quando existir tradução). A tradução é feita depois
 * por scripts/import/traduzir-lexico.ts, que grava apps/web/public/dados/lexico/pt/*.json.
 *
 * Saída em apps/web/public/dados/lexico/:
 *   h-00.json, h-01.json ... g-00.json ...  faixas de 500 números de Strong:
 *       { "H0001G": { l: lema, t: transliteração, m: classe, g: glosa, en: definição, de?: principal } }
 *   indice-h.json, indice-g.json  para a busca: [[strong, lema, transliteração, glosa], ...]
 */
import { readFileSync } from 'node:fs';
import { baixar, gravar, kb, registrarFonte } from './_comum.ts';

import { COMMIT_STEP } from './commits.ts';
const BASE = `https://raw.githubusercontent.com/STEPBible/STEPBible-Data/${COMMIT_STEP}/Lexicons/`;
const ARQUIVOS = {
  h: 'TBESH - Translators Brief lexicon of Extended Strongs for Hebrew - STEPBible.org CC BY.txt',
  g: 'TBESG - Translators Brief lexicon of Extended Strongs for Greek - STEPBible.org CC BY.txt',
} as const;
const FAIXA = 500;

interface Entrada {
  l: string;
  t: string;
  m: string;
  g: string;
  en: string;
  de?: string;
}

/** Tira a marcação do arquivo e deixa texto puro com quebras de linha. */
export function limparDefinicao(html: string): string {
  return html
    .replace(/<\s*(br|lb)\s*\/?\s*>/gi, '\n')
    .replace(/<[^>]*>/g, '')
    .replace(/__/g, '  ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .replace(/^[\s:]+/, '')
    .trim();
}

const contagem: Record<string, number> = {};
let bytes = 0;
let arquivos = 0;

for (const [lingua, nome] of Object.entries(ARQUIVOS)) {
  const caminho = baixar(
    BASE + encodeURIComponent(nome),
    `${lingua === 'h' ? 'TBESH' : 'TBESG'}-${COMMIT_STEP.slice(0, 7)}.txt`,
  );
  const faixas = new Map<number, Record<string, Entrada>>();
  const indice: [string, string, string, string][] = [];
  for (const linha of readFileSync(caminho, 'utf8').split(/\r?\n/)) {
    const col = linha.split('\t');
    const numero = /^[HG](\d{4,5})[a-zA-Z]?$/.exec(col[0] ?? '');
    if (!numero || col.length < 8) continue;
    const id = (col[1] ?? '').split('=')[0]?.trim() ?? '';
    if (!/^[HG]\d{4,5}[a-zA-Z]?$/.test(id)) continue;
    const principal = (col[2] ?? '').replace(/[,\s]+$/g, '').trim();
    const e: Entrada = {
      l: (col[3] ?? '').replace(/^\//, '').trim(),
      t: (col[4] ?? '').trim(),
      m: (col[5] ?? '').trim(),
      g: (col[6] ?? '').trim(),
      en: limparDefinicao(col[7] ?? ''),
    };
    if (principal && principal !== id && /^[HG]\d{4,5}[a-zA-Z]?$/.test(principal)) e.de = principal;
    const f = Math.floor(Number(numero[1]) / FAIXA);
    let mapa = faixas.get(f);
    if (!mapa) faixas.set(f, (mapa = {}));
    if (mapa[id]) continue;
    mapa[id] = e;
    indice.push([id, e.l, e.t, e.g]);
  }
  for (const [f, mapa] of [...faixas].sort((a, b) => a[0] - b[0])) {
    bytes += gravar(`lexico/${lingua}-${String(f).padStart(2, '0')}.json`, mapa);
    arquivos++;
  }
  bytes += gravar(`lexico/indice-${lingua}.json`, indice);
  arquivos++;
  contagem[lingua] = indice.length;
}

registrarFonte({
  id: 'stepbible-lexico',
  nome: 'STEPBible Data · Léxico TBESH e TBESG',
  url: 'https://github.com/STEPBible/STEPBible-Data',
  licenca: 'CC BY 4.0',
  atribuicao: 'STEPBible.org, com base em trabalho da Tyndale House, Cambridge, CC BY 4.0',
  commit: COMMIT_STEP,
  uso: `Dicionário (léxico original): ${contagem.h} entradas de hebraico e aramaico (TBESH) e ${contagem.g} de grego (TBESG), definições em inglês aguardando tradução revisada.`,
  ordem: 30,
});

console.log(
  `Léxico: hebraico/aramaico ${contagem.h}, grego ${contagem.g}; ${arquivos} arquivos, ${kb(bytes)}.`,
);
