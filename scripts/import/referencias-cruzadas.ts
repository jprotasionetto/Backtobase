/**
 * pnpm import:cruzadas
 *
 * Referências cruzadas da OpenBible.info (CC BY 4.0), baseadas no Treasury of Scripture
 * Knowledge (domínio público). https://www.openbible.info/labs/cross-references/
 *
 * A OpenBible.info publica um único arquivo zip, sem repositório: não existe commit.
 * O "commit fixo" aqui é a data que vem na primeira linha do arquivo mais o sha256 do zip,
 * conferido abaixo. Se a OpenBible publicar outra versão, o script avisa e para: troque
 * VERSAO e SHA256 de propósito, rode de novo e revise a diferença.
 *
 * Saída: apps/web/public/dados/cruzadas/{USFM}.json, um arquivo por livro (como a Bíblia):
 *   { "cap.v": [[alvo, votos], ...] }  com as 10 mais votadas de cada versículo,
 *   alvo = "livro.cap.v", "livro.cap.v-v2" ou "livro.cap.v-cap2.v2" (livro = índice 0 a 65).
 * Só entram ligações com voto positivo cujos dois lados existem no texto BLIVRE.
 */
import { execFileSync } from 'node:child_process';
import {
  baixar,
  existeVersiculo,
  gravar,
  idxOsis,
  kb,
  LIVROS,
  registrarFonte,
  sha256,
} from './_comum.ts';

const URL_ZIP = 'https://a.openbible.info/data/cross-references.zip';
const VERSAO = '2026-11-30';
const SHA256 = 'bae14b4b409c00551173115e44c0376611739849a74f3837517a7792ec7141d9';
const POR_VERSICULO = 10;

function ponto(osis: string): [number, number, number] | null {
  const [l = '', c = '', v = ''] = osis.split('.');
  const i = idxOsis.get(l);
  if (i === undefined) return null;
  return [i, Number(c), Number(v)];
}

const zip = baixar(URL_ZIP, `cross-references-${VERSAO}.zip`);
const hash = sha256(zip);
if (SHA256 && hash !== SHA256) {
  console.error(`O zip mudou (sha256 ${hash}). Confira a versão e atualize VERSAO e SHA256.`);
  process.exit(1);
}
const texto = execFileSync('unzip', ['-p', zip, 'cross_references.txt'], {
  maxBuffer: 64 * 1024 * 1024,
}).toString('utf8');
const linhas = texto.split('\n');
const cabecalho = linhas.shift() ?? '';
const dataArquivo = /(\d{4}-\d{2}-\d{2})/.exec(cabecalho)?.[1] ?? '';
if (dataArquivo !== VERSAO) {
  console.error(`Versão do arquivo: "${dataArquivo}", esperada "${VERSAO}".`);
  process.exit(1);
}

type Ligacao = [alvo: string, votos: number];
const porLivro: Record<string, Ligacao[]>[] = LIVROS.map(() => ({}));
let lidas = 0;
let semVoto = 0;
let foraDoTexto = 0;

for (const linha of linhas) {
  const [de = '', para = '', votosTxt = ''] = linha.split('\t');
  if (!de || !para) continue;
  lidas++;
  const votos = Number(votosTxt);
  if (!(votos > 0)) {
    semVoto++;
    continue;
  }
  const origem = ponto(de);
  const [ini = '', fim] = para.split('-');
  const a = ponto(ini);
  const b = fim ? ponto(fim) : null;
  if (!origem || !a || !existeVersiculo(...origem) || !existeVersiculo(...a)) {
    foraDoTexto++;
    continue;
  }
  let alvo = `${a[0]}.${a[1]}.${a[2]}`;
  if (b && b[0] === a[0] && existeVersiculo(...b))
    alvo += b[1] === a[1] ? `-${b[2]}` : `-${b[1]}.${b[2]}`;
  ((porLivro[origem[0]] ??= {})[`${origem[1]}.${origem[2]}`] ??= []).push([alvo, votos]);
}

let total = 0;
let bytes = 0;
let versiculos = 0;
const resumo: string[] = [];
LIVROS.forEach((l, i) => {
  const mapa = porLivro[i] ?? {};
  let n = 0;
  for (const k of Object.keys(mapa)) {
    const lista = (mapa[k] ?? []).sort((x, y) => y[1] - x[1]).slice(0, POR_VERSICULO);
    mapa[k] = lista;
    n += lista.length;
    versiculos++;
  }
  total += n;
  bytes += gravar(`cruzadas/${l.usfm}.json`, mapa);
  resumo.push(`${l.usfm} ${n}`);
});

registrarFonte({
  id: 'openbible-cruzadas',
  nome: 'OpenBible.info · Referências cruzadas',
  url: 'https://www.openbible.info/labs/cross-references/',
  licenca: 'CC BY 4.0',
  atribuicao: 'Referências cruzadas: OpenBible.info, CC BY',
  commit: `arquivo de ${VERSAO}, sha256 ${hash}`,
  uso: `Passagens relacionadas: ${total} referências (as ${POR_VERSICULO} mais votadas de ${versiculos} versículos), em 66 arquivos por livro.`,
  ordem: 20,
});

console.log(
  `Linhas lidas: ${lidas}; sem voto positivo: ${semVoto}; fora do texto BLIVRE: ${foraDoTexto}`,
);
console.log(
  `Gravadas: ${total} referências de ${versiculos} versículos, ${kb(bytes)} em 66 arquivos.`,
);
console.log(`sha256 do zip: ${hash}`);
console.log(resumo.join(' · '));
