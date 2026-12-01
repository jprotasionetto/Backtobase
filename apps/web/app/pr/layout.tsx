import type { Metadata } from 'next';
import Link from 'next/link';
import { AvisoSoPortugues } from '@/components/app/AvisoSoPortugues';
import { Provedores } from '@/components/app/Provedores';
import { Rodape } from '@/components/app/Rodape';
import { Assinatura } from '@/components/marca/Logo';
import { SeletorIdioma } from '@/components/SeletorIdioma';

export const metadata: Metadata = {
  title: 'Pastor no Back to Base',
  description:
    'Planos de leitura, devocionais, reflexões e pregações de pastores verificados no Back to Base.',
};

/** Páginas públicas de pastores (/pr/...): abrem pelo link, com ou sem conta. */
export default function LayoutPastorPublico({ children }: { children: React.ReactNode }) {
  return (
    <Provedores>
      <header className="flex items-center justify-between gap-4 border-b border-line px-4 py-3 sm:px-8">
        <Link href="/" aria-label="Back to Base: página inicial" className="text-ink">
          <Assinatura />
        </Link>
        <nav aria-label="Atalhos" className="flex items-center gap-1 text-[0.875rem]">
          <SeletorIdioma />
          <Link
            href="/explorar"
            className="hidden min-h-11 content-center px-3 text-ink-suave hover:text-ink sm:block"
          >
            Explorar
          </Link>
          <Link
            href="/hoje"
            className="min-h-11 content-center whitespace-nowrap px-3 font-semibold text-ink"
          >
            Abrir o app
          </Link>
        </nav>
      </header>
      <AvisoSoPortugues className="px-4 pt-3 sm:px-8" />
      {children}
      <Rodape />
    </Provedores>
  );
}
