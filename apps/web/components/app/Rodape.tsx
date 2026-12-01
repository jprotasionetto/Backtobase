'use client';

import Link from 'next/link';
import { useIdioma } from '@/lib/i18n';

/** Rodapé obrigatório em todas as telas (brief). */
export const CREDITO_TEXTO_BIBLICO =
  'Texto bíblico: Bíblia Livre (BLIVRE), Copyright Diego Santos, Mario Sérgio e Marco Teles, licença Creative Commons Atribuição 3.0 Brasil.';

/**
 * Crédito do texto bíblico no idioma atual: Bíblia Livre em português,
 * World English Bible (domínio público) em inglês.
 */
export function CreditoTextoBiblico() {
  return useIdioma().t('comum.creditoTextoBiblico');
}

export function Rodape({ className = '' }: { className?: string }) {
  const { t } = useIdioma();
  return (
    <footer
      className={`border-t border-line px-4 py-6 text-[0.75rem] leading-relaxed text-ink-muted sm:px-8 ${className}`}
    >
      <p className="mx-auto max-w-5xl">
        {t('comum.creditoTextoBiblico')}{' '}
        <Link
          href="/creditos"
          className="inline-block py-2 font-semibold text-ink-suave underline underline-offset-4 hover:text-ink"
        >
          {t('comum.creditosELicencas')}
        </Link>
      </p>
    </footer>
  );
}
