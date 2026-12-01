/**
 * pnpm import:easton     (rode depois de import:pessoas, para ligar verbetes a pessoas e lugares)
 *
 * Easton's Bible Dictionary (M. G. Easton, 1897), domínio público.
 * Origem: o ThML da CCEL guardado no repositório neuu-org/bible-dictionary-dataset
 * (o repositório é CC BY 4.0; o texto do Easton é de domínio público), em commit fixo.
 *
 * Entram só os verbetes principais listados em conteudo/easton-principais.json (cerca de 240),
 * com o título em português e o TEXTO ORIGINAL EM INGLÊS: `texto_pt: null`, `revisado: false`.
 * Nada é traduzido em massa aqui; a tela mostra o aviso "Tradução em revisão".
 *
 * Saída em apps/web/public/dados/enciclopedia/verbetes/:
 *   indice.json    [[id, tituloPt, tituloEn, tipo, pessoaId, lugarId], ...]
 *   {letra}.json   { id: { pt, en, tipo, texto_en, texto_pt, revisado, pessoa?, lugar? } }
 */
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { baixar, DADOS, gravar, kb, lerConteudo, registrarFonte, slug } from './_comum.ts';

const COMMIT = 'b8e82aa7ca847f4d97fb432cd965e398a111333c';
const URL_XML = `https://raw.githubusercontent.com/neuu-org/bible-dictionary-dataset/${COMMIT}/data/00_raw/ccel/xml/easton_ebd2.xml`;
/** Títulos que estão com erro de digitação ou grafia antiga na edição da CCEL. */
const GRAFIA: Record<string, string> = {
  Bathsheba: 'Bath-sheba',
  'Olives, Mount of': 'Olves, Mount of',
};

type Tipo = 'pessoa' | 'lugar' | 'tema';
const lista =
  lerConteudo<Record<'pessoas' | 'lugares' | 'temas', Record<string, string>>>(
    'easton-principais.json',
  );

const limpar = (s: string) =>
  s
    .replace(/<[^>]+>/g, '')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&#(\d+);/g, (_, n: string) => String.fromCodePoint(Number(n)))
    .replace(/\s+/g, ' ')
    .trim();

const xml = readFileSync(baixar(URL_XML, `easton-${COMMIT.slice(0, 7)}.xml`), 'utf8');
const verbetes = new Map<string, string>();
for (const m of xml.matchAll(/<term[^>]*>([\s\S]*?)<\/term>\s*<def[^>]*>([\s\S]*?)<\/def>/g)) {
  const titulo = limpar(m[1] ?? '');
  const paragrafos = (m[2] ?? '').split(/<\/p>/).map(limpar).filter(Boolean);
  if (titulo && !verbetes.has(titulo)) verbetes.set(titulo, paragrafos.join('\n\n'));
}

type Indice = [string, string, string, number][];
const lerIndice = (pasta: string): Indice => {
  const arq = join(DADOS, 'enciclopedia', pasta, 'indice.json');
  return existsSync(arq) ? (JSON.parse(readFileSync(arq, 'utf8')) as Indice) : [];
};
/** A pessoa ou o lugar do TIPNR mais citado com esse nome em inglês. */
function maisCitado(
  indice: [string, string, unknown, unknown, number][],
  nome: string,
): string | null {
  const base = nome.split(',')[0]?.trim() ?? nome;
  const achados = indice.filter((x) => x[1] === base).sort((a, b) => b[4] - a[4]);
  return achados[0]?.[0] ?? null;
}
const pessoas = lerIndice('pessoas') as unknown as [string, string, unknown, unknown, number][];
const lugares = lerIndice('lugares') as unknown as [string, string, unknown, unknown, number][];

interface Verbete {
  pt: string;
  en: string;
  tipo: Tipo;
  texto_en: string;
  texto_pt: null;
  revisado: false;
  pessoa?: string;
  lugar?: string;
}
const saida = new Map<string, Verbete>();
const faltando: string[] = [];
const grupos: [Tipo, Record<string, string>][] = [
  ['pessoa', lista.pessoas],
  ['lugar', lista.lugares],
  ['tema', lista.temas],
];
const EM_REVISAO = new Set<string>(
  JSON.parse(
    readFileSync(new URL('./conteudo/easton-em-revisao.json', import.meta.url), 'utf8'),
  ) as string[],
);
const traducoes = new Map<string, string>();
const PASTA_TRADUCOES = new URL('./conteudo/traducoes/easton/', import.meta.url);
if (existsSync(PASTA_TRADUCOES))
  for (const arq of readdirSync(PASTA_TRADUCOES).filter((a) => a.endsWith('.json')))
    for (const [id, t] of Object.entries(
      JSON.parse(readFileSync(new URL(arq, PASTA_TRADUCOES), 'utf8')) as Record<
        string,
        { texto_pt: string }
      >,
    ))
      if (t.texto_pt.trim()) traducoes.set(id, t.texto_pt);

for (const [tipo, itens] of grupos)
  for (const [en, pt] of Object.entries(itens)) {
    // Verbetes que ficam fora do app até a revisão do pastor (conteudo/easton-em-revisao.json).
    if (EM_REVISAO.has(slug(en))) continue;
    const texto = verbetes.get(GRAFIA[en] ?? en);
    if (!texto) {
      faltando.push(en);
      continue;
    }
    const pessoa = tipo === 'pessoa' ? maisCitado(pessoas, en) : null;
    const lugar = tipo === 'lugar' ? maisCitado(lugares, en) : null;
    saida.set(slug(en), {
      pt,
      en,
      tipo,
      texto_en: texto,
      // Tradução feita para o app (scripts/import/conteudo/traducoes/easton); entra sem revisão.
      texto_pt: traducoes.get(slug(en)) ?? null,
      revisado: false,
      ...(pessoa ? { pessoa } : {}),
      ...(lugar ? { lugar } : {}),
    });
  }
if (faltando.length) {
  console.error(`Verbetes não encontrados no Easton: ${faltando.join('; ')}`);
  process.exit(1);
}

const porLetra = new Map<string, Record<string, Verbete>>();
for (const [id, v] of saida) {
  const letra = id[0] ?? '0';
  let m = porLetra.get(letra);
  if (!m) porLetra.set(letra, (m = {}));
  m[id] = v;
}
let bytes = 0;
for (const [letra, m] of porLetra) bytes += gravar(`enciclopedia/verbetes/${letra}.json`, m);
bytes += gravar(
  'enciclopedia/verbetes/indice.json',
  [...saida]
    .map(([id, v]) => [id, v.pt, v.en, v.tipo, v.pessoa ?? null, v.lugar ?? null])
    .sort((a, b) => String(a[1]).localeCompare(String(b[1]), 'pt-BR')),
);

const conta = (t: Tipo) => [...saida.values()].filter((v) => v.tipo === t).length;
registrarFonte({
  id: 'easton',
  nome: "Easton's Bible Dictionary (M. G. Easton, 1897)",
  url: 'https://github.com/neuu-org/bible-dictionary-dataset',
  licenca:
    'Domínio público (edição digital: CCEL; arquivo: NEUU bible-dictionary-dataset, CC BY 4.0)',
  atribuicao:
    "Textos de verbetes: Easton's Bible Dictionary, de M. G. Easton (1897), domínio público. Edição digital da Christian Classics Ethereal Library (CCEL).",
  commit: COMMIT,
  uso: `Enciclopédia: ${saida.size} verbetes principais (${conta('pessoa')} pessoas, ${conta('lugar')} lugares, ${conta('tema')} temas) no original em inglês, aguardando tradução revisada. O dicionário completo tem ${verbetes.size} verbetes.`,
  ordem: 40,
});

console.log(
  `Easton: ${saida.size} verbetes de ${verbetes.size} (${conta('pessoa')} pessoas, ${conta('lugar')} lugares, ${conta('tema')} temas), ${kb(bytes)}.`,
);
console.log(`Ligados ao TIPNR: ${[...saida.values()].filter((v) => v.pessoa ?? v.lugar).length}.`);
