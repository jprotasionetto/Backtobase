/**
 * Divide raw/blivre.json em 66 arquivos (um por livro, nome = código USFM) em generated/biblia/,
 * e copia para apps/web/public/biblia/ (servidos estáticos e cacheados pelo service worker)
 * e para supabase/functions/_shared/biblia/ (usados pela Edge Function).
 */
import { cpSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const aqui = dirname(fileURLToPath(import.meta.url));
const pacote = join(aqui, '..');
const raiz = join(pacote, '..', '..');

const biblia = JSON.parse(readFileSync(join(pacote, 'raw', 'blivre.json'), 'utf8')) as Record<
  string,
  string[][]
>;
const livros = JSON.parse(readFileSync(join(pacote, 'raw', 'livros.json'), 'utf8')) as {
  antigo: { ab: string; usfm: string; caps: number }[];
  novo: { ab: string; usfm: string; caps: number }[];
};

const destinos = [
  join(pacote, 'generated', 'biblia'),
  join(raiz, 'apps', 'web', 'public', 'biblia'),
  join(raiz, 'supabase', 'functions', '_shared', 'biblia'),
];
for (const d of destinos) mkdirSync(d, { recursive: true });

let capitulos = 0;
const indice: Record<string, string> = {};
for (const livro of [...livros.antigo, ...livros.novo]) {
  const texto = biblia[livro.ab];
  if (!texto) throw new Error(`Livro ${livro.ab} ausente do blivre.json`);
  if (texto.length !== livro.caps) {
    throw new Error(
      `${livro.ab}: ${texto.length} capítulos no texto, ${livro.caps} em livros.json`,
    );
  }
  capitulos += texto.length;
  indice[livro.ab] = `${livro.usfm}.json`;
  const json = JSON.stringify(texto);
  for (const d of destinos) writeFileSync(join(d, `${livro.usfm}.json`), json);
}
if (capitulos !== 1189) throw new Error(`Esperava 1189 capítulos, achei ${capitulos}`);
for (const d of destinos) writeFileSync(join(d, 'indice.json'), JSON.stringify(indice));
console.log(`Bíblia dividida: 66 livros, ${capitulos} capítulos.`);

// Estudos escritos (um por arquivo) vão junto como arquivos estáticos do app: abrem na hora e funcionam offline.
const estudos = join(pacote, 'estudos');
if (existsSync(estudos)) {
  cpSync(estudos, join(raiz, 'apps', 'web', 'public', 'estudos'), { recursive: true });
  console.log('Estudos copiados para apps/web/public/estudos.');
}
