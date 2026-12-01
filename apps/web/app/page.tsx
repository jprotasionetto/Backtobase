import type { Metadata } from 'next';
import { Abertura } from '@/components/landing/Abertura';

export const dynamic = 'force-static';

const DESCRICAO = 'A Palavra é a BASE. Leia a Bíblia inteira em 365 dias, um dia de cada vez.';

export const metadata: Metadata = {
  title: { absolute: 'Back to Base · Volte à BASE' },
  description: DESCRICAO,
};

/** Landing. O conteúdo fica em components/landing/Abertura.tsx (componente cliente, por causa do idioma). */
export default function PaginaAbertura() {
  return <Abertura />;
}
