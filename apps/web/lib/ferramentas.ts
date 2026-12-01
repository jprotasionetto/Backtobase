/**
 * Ferramentas da Bíblia. Esta lista alimenta o grupo "Ferramentas" do menu lateral e a
 * página /ferramentas (central no celular). Para acrescentar uma ferramenta (Busca na
 * Bíblia, Dicionário, Enciclopédia), basta incluir um item aqui, na ordem em que deve aparecer.
 */
export interface Ferramenta {
  href: string;
  rotulo: string;
  texto: string;
}

export const FERRAMENTAS: readonly Ferramenta[] = [
  {
    href: '/busca',
    rotulo: 'Busca na Bíblia',
    texto: 'Palavras, referências e coleções de passagens.',
  },
  {
    href: '/dicionario',
    rotulo: 'Dicionário',
    texto: 'Palavras da Bíblia e o léxico do hebraico e do grego.',
  },
  {
    href: '/enciclopedia',
    rotulo: 'Enciclopédia',
    texto: 'Pessoas, lugares e temas, com as passagens.',
  },
  {
    href: '/enciclopedia/mapa',
    rotulo: 'Mapa da Bíblia',
    texto: 'Os lugares da Bíblia no mapa, mesmo sem internet.',
  },
  {
    href: '/ferramentas/calculadora',
    rotulo: 'Calculadora bíblica',
    texto: 'Côvados, talentos e denários em metros, quilos e reais.',
  },
  {
    href: '/ferramentas/imagem',
    rotulo: 'Imagem com versículo',
    texto: 'Escolha um versículo e crie a imagem para Stories, Feed ou Status.',
  },
];
