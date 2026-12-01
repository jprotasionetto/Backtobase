/**
 * Bíblia em inglês: King James Version (domínio público).
 *
 * Fonte: https://github.com/aruljohn/Bible-kjv (um JSON por livro), no commit fixo abaixo.
 * Saída: apps/web/public/biblia-en/{USFM}.json, no MESMO formato de apps/web/public/biblia/
 * (string[][]: capítulos > versículos), com a mesma quantidade de capítulos e de versículos
 * que a Bíblia Livre, para que destaques, anotações e progresso (chave livro.capítulo.versículo)
 * valham nos dois idiomas. O script PARA com erro se alguma contagem for diferente.
 *
 * Uso: pnpm import:kjv
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { LIVROS, RAIZ, baixar, blivre, kb, registrarFonte } from './_comum.ts';
import { COMMIT_KJV } from './commits.ts';

const BASE = `https://raw.githubusercontent.com/aruljohn/Bible-kjv/${COMMIT_KJV}`;
const DESTINO = join(RAIZ, 'apps', 'web', 'public', 'biblia-en');

interface LivroKjv {
  book: string;
  chapters: { chapter: string; verses: { verse: string; text: string }[] }[];
}

/** Arruma espaços e tira o travessão (regra do projeto: nenhum travessão em texto do app). */
function limpar(texto: string): string {
  return texto
    .replace(/\s*—\s*/g, ' - ')
    .replace(/\s+/g, ' ')
    .trim();
}

const nomes = JSON.parse(
  readFileSync(baixar(`${BASE}/Books.json`, 'kjv-Books.json'), 'utf8'),
) as string[];
if (nomes.length !== 66) throw new Error(`Esperava 66 livros na fonte, vieram ${nomes.length}`);

mkdirSync(DESTINO, { recursive: true });
const pt = blivre();
let capitulos = 0;
let versiculos = 0;
let bytes = 0;
const diferencas: string[] = [];

LIVROS.forEach((livro, i) => {
  const nome = nomes[i] ?? '';
  const arquivo = nome.replace(/\s+/g, '');
  const bruto = JSON.parse(
    readFileSync(baixar(`${BASE}/${arquivo}.json`, `kjv-${livro.usfm}.json`), 'utf8'),
  ) as LivroKjv;
  const texto = bruto.chapters.map((c, ci) => {
    if (Number(c.chapter) !== ci + 1)
      throw new Error(`${nome}: capítulo fora de ordem (${c.chapter} na posição ${ci + 1})`);
    return c.verses.map((v, vi) => {
      if (Number(v.verse) !== vi + 1)
        throw new Error(`${nome} ${c.chapter}: versículo fora de ordem (${v.verse})`);
      const t = limpar(v.text);
      if (!t) throw new Error(`${nome} ${c.chapter}.${v.verse}: versículo vazio`);
      return t;
    });
  });

  const ref = pt[livro.ab] ?? [];
  if (texto.length !== livro.caps || texto.length !== ref.length)
    diferencas.push(`${livro.usfm}: ${texto.length} capítulos na KJV, ${ref.length} na BLIVRE`);
  texto.forEach((cap, ci) => {
    const esperado = ref[ci]?.length ?? 0;
    if (cap.length !== esperado)
      diferencas.push(
        `${livro.usfm} ${ci + 1}: ${cap.length} versículos na KJV, ${esperado} na BLIVRE`,
      );
  });

  capitulos += texto.length;
  versiculos += texto.reduce((s, c) => s + c.length, 0);
  const json = JSON.stringify(texto);
  bytes += Buffer.byteLength(json);
  writeFileSync(join(DESTINO, `${livro.usfm}.json`), json);
});

if (diferencas.length) {
  console.error('Numeração diferente entre a KJV e a BLIVRE:');
  for (const d of diferencas) console.error(`  ${d}`);
  throw new Error(`${diferencas.length} diferença(s) de numeração: trate antes de publicar.`);
}
if (capitulos !== 1189 || versiculos !== 31102)
  throw new Error(`Contagem inesperada: ${capitulos} capítulos, ${versiculos} versículos`);

registrarFonte({
  id: 'kjv',
  nome: 'King James Version (KJV)',
  url: 'https://github.com/aruljohn/Bible-kjv',
  licenca: 'Domínio público (public domain)',
  atribuicao: 'Bible text in English: King James Version (public domain).',
  commit: COMMIT_KJV,
  uso: `Texto bíblico em inglês (quando o idioma do app é inglês): 66 livros, ${capitulos} capítulos e ${versiculos} versículos, com a mesma numeração da Bíblia Livre (conferido por script).`,
  ordem: 11,
});

console.log(
  `KJV: 66 livros, ${capitulos} capítulos, ${versiculos} versículos (${kb(bytes)}), numeração igual à da BLIVRE.`,
);
