import type { Metadata } from 'next';
import { ParaPastores } from '@/components/landing/ParaPastores';

export const dynamic = 'force-static';
export const metadata: Metadata = {
  title: 'Para pastores · Back to Base',
  description:
    'Crie seu perfil de pastor, monte seu plano de 365 dias e publique devocionais, pregações e reflexões. Grátis para pastores.',
};

/** O conteúdo fica em components/landing/ParaPastores.tsx (componente cliente, por causa do idioma). */
export default function PaginaParaPastores() {
  return <ParaPastores />;
}
