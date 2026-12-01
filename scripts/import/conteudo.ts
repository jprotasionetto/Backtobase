/**
 * pnpm import:conteudo     (rode depois de import:lexico e import:pessoas)
 *
 * Publica o conteúdo ESCRITO PARA O APP (com apoio de IA, tudo `revisado: false`), que fica
 * em scripts/import/conteudo/*.json, conferindo antes:
 *  - toda passagem citada existe no texto BLIVRE (o parser é o do próprio app);
 *  - todo número de Strong citado existe no léxico importado;
 *  - todo lugar citado existe na Enciclopédia.
 *
 * Saída em apps/web/public/dados/:
 *   dicionario/verbetes.json       verbetes A a Z em português
 *   colecoes.json                  Parábolas, Milagres, Nomes e títulos de Deus
 *   enciclopedia/paginas.json      Templos de Jerusalém e Montes da Bíblia
 */
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parseReferencia } from '../../packages/core/src/referencias.ts';
import { blivre, DADOS, gravar, lerConteudo, registrarFonte, slug } from './_comum.ts';

const texto = blivre();
const erros: string[] = [];

function conferir(ref: string, onde: string): void {
  const r = parseReferencia(ref);
  if (!r) return void erros.push(`${onde}: referência inválida "${ref}"`);
  const cap = texto[r.livro.ab]?.[r.capitulo - 1] ?? [];
  const fim = r.versiculoFim ?? r.versiculoInicio ?? 1;
  if (fim > cap.length)
    erros.push(`${onde}: "${ref}" passa do fim do capítulo (${cap.length} versículos)`);
}

// ---------- Dicionário: verbetes A a Z ----------
const EIXOS = {
  E: 'expressoes',
  T: 'teologia',
  C: 'culto',
  G: 'grupos',
} as const;
type Linha = [string, keyof typeof EIXOS, string, string, string, string, string, string[]];
const lexico = new Map<string, string>();
for (const lingua of ['h', 'g']) {
  const arq = join(DADOS, 'lexico', `indice-${lingua}.json`);
  if (!existsSync(arq)) continue;
  for (const [id, , , glosa] of JSON.parse(readFileSync(arq, 'utf8')) as [
    string,
    string,
    string,
    string,
  ][])
    if (!lexico.has(id.replace(/[A-Za-z]$/, ''))) lexico.set(id.replace(/[A-Za-z]$/, ''), glosa);
}

const brutos = lerConteudo<{ verbetes: Linha[] }>('verbetes.json').verbetes;
const vistos = new Set<string>();
const verbetes = brutos
  .map(([titulo, eixo, original, translit, lingua, strong, significado, passagens]) => {
    const id = slug(titulo);
    if (vistos.has(id)) erros.push(`verbete repetido: ${titulo}`);
    vistos.add(id);
    const numeros = strong ? strong.split(',').map((s) => s.trim()) : [];
    for (const n of numeros)
      if (lexico.size && !lexico.has(n)) erros.push(`${titulo}: Strong ${n} não existe no léxico`);
    if (passagens.length !== 3) erros.push(`${titulo}: precisa de 3 passagens`);
    passagens.forEach((p) => conferir(p, titulo));
    const frases = significado.split(/(?<=[.!?"])\s+(?=\p{Lu}|")/u).length;
    if (frases < 2 || frases > 5)
      erros.push(`${titulo}: ${frases} frases (o combinado é de 2 a 4)`);
    return {
      id,
      titulo,
      eixo: EIXOS[eixo],
      original,
      translit,
      lingua,
      strong: numeros,
      texto: significado,
      passagens,
      revisado: false,
    };
  })
  .sort((a, b) => a.titulo.localeCompare(b.titulo, 'pt-BR'));

// ---------- Coleções ----------
interface ColecaoBruta {
  id: string;
  titulo: string;
  descricao: string;
  itens: [string, string, string][];
}
const colecoes = lerConteudo<{ colecoes: ColecaoBruta[] }>('colecoes.json').colecoes.map((c) => ({
  id: c.id,
  titulo: c.titulo,
  descricao: c.descricao,
  revisado: false,
  itens: c.itens.map(([titulo, referencia, resumo]) => {
    conferir(referencia, `${c.titulo} / ${titulo}`);
    return { titulo, referencia, resumo };
  }),
}));

// ---------- Páginas especiais ----------
interface ItemPagina {
  titulo: string;
  quando?: string;
  lugar?: string;
  texto: string;
  passagens: string[];
}
interface PaginaBruta {
  id: string;
  titulo: string;
  resumo: string;
  introducao: string;
  itens: ItemPagina[];
}
type LinhaLugar = [
  string,
  string,
  string | null,
  string,
  number,
  number | null,
  number | null,
  string | null,
];
const arqLugares = join(DADOS, 'enciclopedia', 'lugares', 'indice.json');
const lugares = new Map(
  (existsSync(arqLugares)
    ? (JSON.parse(readFileSync(arqLugares, 'utf8')) as LinhaLugar[])
    : []
  ).map((l) => [l[0], l]),
);
const paginas = lerConteudo<{ paginas: PaginaBruta[] }>('paginas.json').paginas.map((p) => ({
  ...p,
  revisado: false,
  itens: p.itens.map((i) => {
    i.passagens.forEach((r) => conferir(r, `${p.titulo} / ${i.titulo}`));
    if (!i.lugar) return i;
    const l = lugares.get(i.lugar);
    if (!l) {
      erros.push(`${p.titulo} / ${i.titulo}: lugar "${i.lugar}" não existe`);
      return i;
    }
    return { ...i, lat: l[5], lon: l[6], confianca: l[7] };
  }),
}));

if (erros.length) {
  console.error(`Conteúdo com ${erros.length} problema(s):\n - ${erros.join('\n - ')}`);
  process.exit(1);
}

gravar('dicionario/verbetes.json', verbetes);
gravar('colecoes.json', colecoes);
gravar('enciclopedia/paginas.json', paginas);

registrarFonte({
  id: 'openstreetmap',
  nome: 'OpenStreetMap',
  url: 'https://www.openstreetmap.org/copyright',
  licenca: 'Open Database License (ODbL) 1.0',
  atribuicao: '© colaboradores do OpenStreetMap',
  commit: 'não se aplica (nenhum dado do mapa é copiado para o app)',
  uso: 'Enciclopédia: o botão "Ver no mapa" de cada lugar abre o OpenStreetMap na coordenada. Parte das geometrias do Bible Geocoding Data também vem do OpenStreetMap.',
  ordem: 50,
});

const porEixo = Object.values(EIXOS).map(
  (e) => `${e} ${verbetes.filter((v) => v.eixo === e).length}`,
);
console.log(`Verbetes A a Z: ${verbetes.length} (${porEixo.join(', ')}), todos em revisão.`);
console.log(`Coleções: ${colecoes.map((c) => `${c.titulo} ${c.itens.length}`).join(', ')}.`);
console.log(
  `Páginas especiais: ${paginas.map((p) => `${p.titulo} ${p.itens.length}`).join(', ')}.`,
);
if (process.argv.includes('--strong'))
  for (const v of verbetes)
    console.log(`${v.titulo}: ${v.strong.map((s) => `${s}=${lexico.get(s)}`).join(' | ')}`);
