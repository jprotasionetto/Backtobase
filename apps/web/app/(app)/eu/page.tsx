import { CabecalhoArte } from '@/components/app/HeroArte';
import { ListaDestinos } from '@/components/app/Hub';

export default function Eu() {
  return (
    <main>
      <CabecalhoArte arte="eu" rotulo="Eu" titulo="A sua caminhada." />
      <div className="mx-auto max-w-4xl px-5 pb-16 sm:px-10">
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
              href: '/ferramentas',
              rotulo: 'Ferramentas',
              texto: 'Busca, dicionário, enciclopédia, calculadora e imagem com versículo.',
            },
            {
              href: '/conta',
              rotulo: 'Conta',
              texto: 'Entrar, tema e letra, Bíblia sem internet.',
            },
          ]}
        />
      </div>
    </main>
  );
}
