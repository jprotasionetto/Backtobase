/**
 * Bíblia em inglês: World English Bible (WEB), domínio público.
 *
 * Fonte: https://github.com/seven1m/open-bibles, arquivo eng-web.usfx.xml (USFX gerado pelo
 * eBible.org), no commit fixo de commits.ts. O README da fonte lista o arquivo como
 * "World English Bible | WEB | Public Domain" (a edição britânica, WEBBE, é outro arquivo:
 * eng-gb-webbe.usfx.xml, que NÃO usamos). O arquivo traz também os deuterocanônicos como livros
 * separados; aqui entram só os 66 livros do cânon protestante, escolhidos pelo código USFM, e
 * o script confere que cada um se identifica como "World English Bible (WEB)".
 *
 * Saída: apps/web/public/biblia-en/{USFM}.json, no MESMO formato de apps/web/public/biblia/
 * (string[][]: capítulos > versículos), com a mesma quantidade de capítulos e de versículos
 * que a Bíblia Livre, para que destaques, anotações, progresso e o plano (chave
 * livro.capítulo.versículo) valham nos dois idiomas. O script PARA com erro, listando cada
 * capítulo divergente, se alguma contagem for diferente.
 *
 * Limpeza (o texto da WEB não é alterado, só a marcação sai):
 *  - saem notas de rodapé (<f>), referências cruzadas (<x>), títulos do livro (mt, ms), nomes
 *    de quem fala em Cantares (sp), introduções e marcas de parágrafo, poesia e linha em branco;
 *  - ficam, como texto corrido, as palavras de Jesus (<wj>), as palavras supridas (<add>) e
 *    "Selah" (<qs>);
 *  - o travessão vira " - " (regra do projeto: nenhum travessão em texto do app; os outros
 *    importadores fazem o mesmo em _comum.ts).
 *
 * Diferenças de numeração entre a WEB e a BLIVRE, tratadas caso a caso (ver AJUSTES abaixo):
 *  1. Romanos 14.24-26 da WEB (doxologia, que o texto majoritário põe no fim do capítulo 14)
 *     é o mesmo trecho de Romanos 16.25-27 da BLIVRE. A WEB deixa 16.25 vazio, só com a nota
 *     "TR places Romans 14:24-26 at the end of Romans [...] and numbers these verses 16:25-27".
 *     Os três versículos são MOVIDOS para 16.25-27, sem mudar o texto.
 *  2. Versículos que a WEB traz vazios, só com nota de rodapé (ausentes do texto que ela segue):
 *     Lucas 17.36, Atos 8.37, Atos 15.34 e Atos 24.7. O versículo recebe o texto da própria
 *     nota da WEB, entre colchetes (o leitor mostra colchetes com menos peso), por exemplo
 *     "[TR adds Philip said, ...]". Se aparecer um versículo vazio SEM nota, o script para.
 *  3. Títulos dos salmos e letras hebraicas do Salmo 119 (<d>): na WEB ficam fora do
 *     versículo; aqui entram no começo do versículo seguinte entre 〔 〕, a mesma convenção da
 *     BLIVRE (packages/core separarTituloSalmo), que o leitor mostra como título e a busca,
 *     a voz e os destaques já sabem tirar.
 *  Sem diferença (conferido): 3 João tem 14 versículos e Apocalipse 12 tem 17 nas duas.
 *
 * Uso: pnpm import:web
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { LIVROS, RAIZ, baixar, blivre, kb, registrarFonte } from './_comum.ts';
import { COMMIT_WEB } from './commits.ts';

const REPO = 'https://github.com/seven1m/open-bibles';
const URL_USFX = `https://raw.githubusercontent.com/seven1m/open-bibles/${COMMIT_WEB}/eng-web.usfx.xml`;
const DESTINO = join(RAIZ, 'apps', 'web', 'public', 'biblia-en');

/** Marca o lugar de uma nota de rodapé dentro do texto (o número é o índice em `notas`). */
const NOTA = /\u0001(\d+)\u0002/g;
const TRAVESSAO = /\s*—\s*/g;

const semTags = (s: string) => s.replace(/<[^>]+>/g, '');
const enxugar = (s: string) => s.replace(TRAVESSAO, ' - ').replace(/\s+/g, ' ').trim();

interface Lido {
  /** capítulos > versículos, já limpos. */
  texto: string[][];
  /** "capítulo.versículo" dos versículos que vieram vazios e receberam o texto da nota. */
  daNota: string[];
  titulos: number;
}

function lerLivro(usfm: string, xml: string): Lido {
  const notas: string[] = [];
  const corpo = xml
    // Notas de rodapé: guardadas à parte (servem para os versículos vazios) e tiradas do texto.
    .replace(/<f\b[^>]*>([\s\S]*?)<\/f>/g, (_, n: string) => {
      notas.push(enxugar(semTags(n)));
      return `\u0001${notas.length - 1}\u0002`;
    })
    // Referências cruzadas e tudo o que não é texto bíblico.
    .replace(/<x\b[^>]*>[\s\S]*?<\/x>/g, '')
    .replace(/<(id|h|toc|cl|cp|vp)\b[^>]*>[\s\S]*?<\/\1>/g, '')
    .replace(/<p sfm="(mt|mte|ms|sp|is|ip)"[^>]*>[\s\S]*?<\/p>/g, '')
    // Marcas dentro da frase: saem sem deixar espaço (senão sobraria espaço antes da pontuação).
    .replace(/<\/?(wj|add|qs|k|bk|it)\b[^>]*>/g, '');

  const texto: string[][] = [];
  const daNota: string[] = [];
  let titulos = 0;
  let aberto = false;
  let bruto = '';
  let titulo = '';

  const fechar = () => {
    const cap = texto[texto.length - 1];
    if (!cap) throw new Error(`${usfm}: versículo antes do primeiro capítulo`);
    const ref = `${texto.length}.${cap.length + 1}`;
    let v = enxugar(bruto.replace(NOTA, ''));
    if (!v) {
      // AJUSTE 2: versículo ausente no texto da WEB; entra o texto da nota da própria WEB.
      const ns = [...bruto.matchAll(NOTA)].map((m) => notas[Number(m[1])] ?? '').filter(Boolean);
      if (ns.length) {
        v = `[${ns.join(' ')}]`;
        daNota.push(ref);
      }
    }
    if (titulo) {
      // AJUSTE 3: título do salmo (ou letra hebraica do Salmo 119) na convenção 〔 〕 da BLIVRE.
      v = `〔${titulo}〕 ${v}`;
      titulos++;
      titulo = '';
    }
    cap.push(v);
    aberto = false;
    bruto = '';
  };

  const RE = /<c id="(\d+)"\/>|<v id="([^"]+)"\/>|<ve\/>|<d>([\s\S]*?)<\/d>|<[^>]+>|[^<]+/g;
  for (const m of corpo.matchAll(RE)) {
    const pedaco = m[0];
    if (m[1] !== undefined) {
      if (aberto) throw new Error(`${usfm} ${texto.length}: capítulo novo com versículo aberto`);
      if (Number(m[1]) !== texto.length + 1)
        throw new Error(`${usfm}: capítulo fora de ordem (${m[1]})`);
      texto.push([]);
    } else if (m[2] !== undefined) {
      const cap = texto[texto.length - 1];
      if (aberto || !cap || Number(m[2]) !== cap.length + 1)
        throw new Error(`${usfm} ${texto.length}: versículo fora de ordem ou agrupado (${m[2]})`);
      aberto = true;
    } else if (pedaco === '<ve/>') {
      if (!aberto) throw new Error(`${usfm} ${texto.length}: fim de versículo sem começo`);
      fechar();
    } else if (m[3] !== undefined) {
      if (aberto || titulo) throw new Error(`${usfm} ${texto.length}: título em lugar inesperado`);
      titulo = enxugar(semTags(m[3]).replace(NOTA, ''));
    } else if (pedaco.startsWith('<')) {
      // Parágrafo, linha de poesia, linha em branco: viram um espaço.
      if (aberto) bruto += ' ';
    } else if (aberto) {
      bruto += pedaco;
    } else if (pedaco.replace(NOTA, '').trim()) {
      throw new Error(`${usfm} ${texto.length}: texto fora de versículo: "${pedaco.trim()}"`);
    }
  }
  if (aberto || titulo) throw new Error(`${usfm}: livro terminou com versículo ou título aberto`);
  return { texto, daNota, titulos };
}

/**
 * AJUSTE 1: a doxologia de Romanos. Na WEB está em 14.24-26 e 16.25 fica vazio (só a nota que
 * explica a troca); na BLIVRE (e na numeração tradicional) é 16.25-27.
 */
function moverDoxologiaDeRomanos(l: Lido): void {
  const c14 = l.texto[13];
  const c16 = l.texto[15];
  const nota = c16?.[24] ?? '';
  if (
    !c14 ||
    !c16 ||
    c14.length !== 26 ||
    c16.length !== 25 ||
    !/^\[TR places Romans 14:24-26 at the end of Romans/.test(nota) ||
    !c14[23]?.startsWith('Now to him who is able to establish you')
  )
    throw new Error('ROM: a doxologia (14.24-26 / 16.25) não está como o ajuste espera.');
  c16.splice(24, 1, ...c14.splice(23, 3));
  l.daNota = l.daNota.filter((r) => r !== '16.25');
}

/** Versículos vazios na WEB que recebem o texto da nota (qualquer mudança aqui para o script). */
const VAZIOS_ESPERADOS = ['LUK 17.36', 'ACT 8.37', 'ACT 15.34', 'ACT 24.7'];

const xml = readFileSync(baixar(URL_USFX, `web-${COMMIT_WEB.slice(0, 12)}.usfx.xml`), 'utf8');
const porLivro = new Map<string, string>();
for (const m of xml.matchAll(/<book id="([A-Z0-9]+)">([\s\S]*?)<\/book>/g))
  porLivro.set(m[1] ?? '', m[2] ?? '');

mkdirSync(DESTINO, { recursive: true });
const pt = blivre();
let capitulos = 0;
let versiculos = 0;
let titulos = 0;
let bytes = 0;
const diferencas: string[] = [];
const daNota: string[] = [];
const saida: [string, string][] = [];

for (const livro of LIVROS) {
  const bruto = porLivro.get(livro.usfm);
  if (!bruto) throw new Error(`${livro.usfm}: livro ausente na fonte`);
  const id = /<id\b[^>]*>([\s\S]*?)<\/id>/.exec(bruto)?.[1] ?? '';
  if (!id.includes('World English Bible (WEB)') || /British/i.test(id))
    throw new Error(`${livro.usfm}: a fonte não se identifica como WEB ("${id.trim()}")`);

  const lido = lerLivro(livro.usfm, bruto);
  if (livro.usfm === 'ROM') moverDoxologiaDeRomanos(lido);
  daNota.push(...lido.daNota.map((r) => `${livro.usfm} ${r}`));
  titulos += lido.titulos;

  const ref = pt[livro.ab] ?? [];
  if (lido.texto.length !== livro.caps || lido.texto.length !== ref.length)
    diferencas.push(
      `${livro.usfm}: ${lido.texto.length} capítulos na WEB, ${ref.length} na BLIVRE`,
    );
  lido.texto.forEach((cap, ci) => {
    const esperado = ref[ci]?.length ?? 0;
    if (cap.length !== esperado)
      diferencas.push(
        `${livro.usfm} ${ci + 1}: ${cap.length} versículos na WEB, ${esperado} na BLIVRE`,
      );
    cap.forEach((v, vi) => {
      if (!v) diferencas.push(`${livro.usfm} ${ci + 1}.${vi + 1}: vazio na WEB e sem nota`);
      if (/[<>{}\\\u0001\u0002¶—]/.test(v))
        diferencas.push(`${livro.usfm} ${ci + 1}.${vi + 1}: sobrou marcação: "${v}"`);
    });
  });

  capitulos += lido.texto.length;
  versiculos += lido.texto.reduce((s, c) => s + c.length, 0);
  saida.push([livro.usfm, JSON.stringify(lido.texto)]);
}

if (daNota.join() !== VAZIOS_ESPERADOS.join())
  diferencas.push(
    `versículos vindos da nota mudaram: ${daNota.join(', ')} (esperado: ${VAZIOS_ESPERADOS.join(', ')})`,
  );
if (diferencas.length) {
  console.error('Numeração diferente entre a WEB e a BLIVRE (ou texto por tratar):');
  for (const d of diferencas) console.error(`  ${d}`);
  throw new Error(`${diferencas.length} diferença(s): trate antes de publicar.`);
}
if (capitulos !== 1189 || versiculos !== 31102)
  throw new Error(`Contagem inesperada: ${capitulos} capítulos, ${versiculos} versículos`);

for (const [usfm, json] of saida) {
  bytes += Buffer.byteLength(json);
  writeFileSync(join(DESTINO, `${usfm}.json`), json);
}

registrarFonte({
  id: 'web',
  nome: 'World English Bible (WEB)',
  url: REPO,
  licenca: 'Domínio público (public domain)',
  atribuicao: 'Bible text in English: World English Bible (WEB), public domain.',
  commit: COMMIT_WEB,
  uso: `Texto bíblico em inglês (quando o idioma do app é inglês): 66 livros, ${capitulos} capítulos e ${versiculos} versículos, com a mesma numeração da Bíblia Livre (conferido por script).`,
  ordem: 11,
});

console.log(
  `WEB: 66 livros, ${capitulos} capítulos, ${versiculos} versículos (${kb(bytes)}), numeração igual à da BLIVRE.`,
);
console.log(`  Romanos 14.24-26 movido para 16.25-27; ${titulos} títulos entre 〔 〕.`);
console.log(`  Versículos com o texto da nota da WEB: ${daNota.join(', ')}.`);
