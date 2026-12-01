import { notFound } from 'next/navigation';
import { EmBreve } from '@/components/app/Hub';

const PAGINAS = {
  sermao: {
    titulo: 'Sermão de domingo',
    texto: 'O texto da mensagem de domingo, com espaço para as suas anotações.',
  },
  celula: {
    titulo: 'Minha célula',
    texto: 'A leitura do seu grupo: cada um vê quem já leu hoje, sem cobrança e com cuidado.',
  },
  pedidos: {
    titulo: 'Pedidos de oração',
    texto: 'Ore pelos irmãos da sua igreja e compartilhe os seus pedidos.',
  },
} as const;

export function generateStaticParams() {
  return Object.keys(PAGINAS).map((pagina) => ({ pagina }));
}

export default async function PaginaIgreja({ params }: { params: Promise<{ pagina: string }> }) {
  const { pagina } = await params;
  const p = PAGINAS[pagina as keyof typeof PAGINAS];
  if (!p) notFound();
  return <EmBreve rotulo="Minha igreja" titulo={p.titulo} texto={p.texto} />;
}
