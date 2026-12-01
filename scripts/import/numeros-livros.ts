/**
 * pnpm import:numeros
 *
 * "Números dos 66 livros": capítulos, versículos e palavras de cada livro, CALCULADOS do
 * próprio texto da Bíblia Livre (packages/data/raw/blivre.json), não copiados de nenhum site.
 * Palavra = sequência de letras ou números (hífen e apóstrofo no meio contam como a mesma
 * palavra). Os títulos dos Salmos entram na contagem; os colchetes dos tradutores também.
 *
 * Saída: apps/web/public/dados/enciclopedia/numeros-livros.json
 */
import { blivre, gravar, LIVROS, registrarFonte } from './_comum.ts';

const texto = blivre();
const RE_PALAVRA = /[\p{L}\p{N}]+(?:[-'’][\p{L}\p{N}]+)*/gu;

interface Linha {
  ab: string;
  nome: string;
  testamento: 'at' | 'nt';
  capitulos: number;
  versiculos: number;
  palavras: number;
  /** Capítulo com mais versículos. */
  maiorCapitulo: { capitulo: number; versiculos: number };
}

const livros: Linha[] = LIVROS.map((l, i) => {
  const caps = texto[l.ab] ?? [];
  let versiculos = 0;
  let palavras = 0;
  let maior = { capitulo: 1, versiculos: 0 };
  caps.forEach((cap, c) => {
    versiculos += cap.length;
    if (cap.length > maior.versiculos) maior = { capitulo: c + 1, versiculos: cap.length };
    for (const v of cap) palavras += v.match(RE_PALAVRA)?.length ?? 0;
  });
  return {
    ab: l.ab,
    nome: l.nome,
    testamento: i < 39 ? 'at' : 'nt',
    capitulos: caps.length,
    versiculos,
    palavras,
    maiorCapitulo: maior,
  };
});

const soma = (ls: Linha[]) => ({
  livros: ls.length,
  capitulos: ls.reduce((n, l) => n + l.capitulos, 0),
  versiculos: ls.reduce((n, l) => n + l.versiculos, 0),
  palavras: ls.reduce((n, l) => n + l.palavras, 0),
});
const totais = {
  biblia: soma(livros),
  at: soma(livros.filter((l) => l.testamento === 'at')),
  nt: soma(livros.filter((l) => l.testamento === 'nt')),
};
const por = (k: 'palavras' | 'versiculos' | 'capitulos') => [...livros].sort((a, b) => b[k] - a[k]);
const curiosidades = {
  maiorLivro: por('palavras')[0]?.nome,
  menorLivro: por('palavras').at(-1)?.nome,
  maisCapitulos: por('capitulos')[0]?.nome,
  maiorCapitulo: [...livros].sort(
    (a, b) => b.maiorCapitulo.versiculos - a.maiorCapitulo.versiculos,
  )[0],
};

gravar('enciclopedia/numeros-livros.json', { versao: 'BLIVRE', totais, curiosidades, livros });

registrarFonte({
  id: 'blivre',
  nome: 'Bíblia Livre (BLIVRE)',
  url: 'https://sites.google.com/site/biblialivre/',
  licenca: 'Creative Commons Atribuição 3.0 Brasil (CC BY 3.0 BR)',
  atribuicao:
    'Texto bíblico: Bíblia Livre (BLIVRE), Copyright Diego Santos, Mario Sérgio e Marco Teles, licença Creative Commons Atribuição 3.0 Brasil.',
  commit: 'texto do kit do projeto (packages/data/raw/blivre.json)',
  uso: `Todo o texto bíblico do app: ${totais.biblia.livros} livros, ${totais.biblia.capitulos} capítulos, ${totais.biblia.versiculos} versículos e ${totais.biblia.palavras} palavras (contagem feita por script).`,
  ordem: 10,
});

console.log(
  `Números dos 66 livros: ${totais.biblia.capitulos} capítulos, ${totais.biblia.versiculos} versículos, ${totais.biblia.palavras} palavras.`,
);
console.log(`AT ${JSON.stringify(totais.at)} · NT ${JSON.stringify(totais.nt)}`);
console.log(`Maior livro: ${curiosidades.maiorLivro}; menor: ${curiosidades.menorLivro}.`);
