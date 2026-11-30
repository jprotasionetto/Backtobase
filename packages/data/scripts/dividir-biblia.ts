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

// Versículos-chave de cada estudo do plano: viram o acervo da Passagem aleatória
// (o versículo e a análise do dia de onde ele vem), cobrindo a Bíblia inteira.
if (existsSync(estudos)) {
  const chave: { id: string; dia: number; ref: string; texto: string }[] = [];
  for (let dia = 1; dia <= 365; dia++) {
    const arq = join(estudos, `dia-${String(dia).padStart(3, '0')}.txt`);
    if (!existsSync(arq)) continue;
    const texto = readFileSync(arq, 'utf8');
    const ini = texto.search(/^\s*1\.\s*Vers[íi]culos[- ]chave/imu);
    const fim = texto.search(/^\s*2\.\s+\S/mu);
    if (ini < 0) continue;
    const bloco = texto.slice(ini, fim > ini ? fim : undefined);
    let n = 0;
    for (const linha of bloco.split('\n')) {
      // "texto" (Gênesis 50.20), "texto" (Gênesis 1:27) ou "texto" Gênesis 8.1
      const m = /^\s*["“](.+)["”]\s*\(?([^()"“”]+?\d+[.:]\d+[^()]*?)\)?\s*$/u.exec(linha);
      if (!m?.[1] || !m[2]) continue;
      n++;
      chave.push({ id: `d${dia}-${n}`, dia, ref: m[2].replace(/(\d+):(\d+)/g, '$1.$2').replace(/(\d+) (?:e|a) (\d+)/g, '$1-$2').trim(), texto: m[1].trim() });
    }
  }
  writeFileSync(join(raiz, 'apps', 'web', 'public', 'versiculos-chave.json'), JSON.stringify(chave));
  console.log(`Versículos-chave: ${chave.length} de ${new Set(chave.map((c) => c.dia)).size} estudos.`);
}
