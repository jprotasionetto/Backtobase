import { CabecalhoPagina, ListaDestinos } from '@/components/app/Hub';

export default function Eu() {
  return (
    <main className="mx-auto max-w-4xl px-5 pb-16 pt-[max(env(safe-area-inset-top),32px)] sm:px-10">
      <CabecalhoPagina rotulo="Eu" titulo="A sua caminhada." />
      <ListaDestinos
        itens={[
          {
            href: '/progresso',
            rotulo: 'Meu progresso',
            texto: 'Os 66 livros e cada capítulo lido.',
          },
          {
            href: '/sorteio',
            rotulo: 'Passagem do dia',
            texto: 'Uma palavra para hoje, com a análise.',
          },
          {
            href: '/eu/destaques',
            rotulo: 'Destaques e anotações',
            texto: 'O que você marcou, anotou e quer memorizar.',
          },
          {
            href: '/eu/memorizar',
            rotulo: 'Memorizar',
            texto: 'Cartões de revisão dos versículos que você quer guardar no coração.',
          },
          {
            href: '/eu/diario',
            rotulo: 'Diário de oração',
            texto: 'Pedidos, agradecimentos e o que Deus já respondeu.',
          },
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
          { href: '/conta', rotulo: 'Conta', texto: 'Entrar, tema e letra, Bíblia sem internet.' },
        ]}
      />
    </main>
  );
}
