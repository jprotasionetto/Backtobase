'use client';

import Link from 'next/link';
import { useEffect } from 'react';
import { useIdioma } from '@/lib/i18n';

/**
 * Erro inesperado numa tela: em vez da página em branco "Application error", a pessoa vê o que
 * aconteceu e pode tentar de novo ou voltar para o início. Usado por app/error.tsx (páginas
 * públicas) e app/(app)/error.tsx (dentro do app, onde a navegação continua na tela).
 */
export function ErroDeTela({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const { t } = useIdioma();
  useEffect(() => {
    console.error(error);
  }, [error]);
  return (
    <main className="mx-auto flex min-h-[60svh] max-w-md flex-col justify-center px-4 py-16">
      <div role="alert">
        <p className="sobrelinha text-accent-text">{t('comum.erroTitulo')}</p>
        <h1 className="sr-only">{t('comum.erroTitulo')}</h1>
        <p className="mt-3 text-ink">{t('comum.erroTelaTexto')}</p>
      </div>
      <div className="mt-8 flex flex-wrap gap-3">
        <button type="button" onClick={reset} className="botao-principal">
          {t('comum.tentarDeNovo')}
        </button>
        <Link href="/hoje" className="botao-secundario">
          {t('comum.offlineVoltar')}
        </Link>
      </div>
    </main>
  );
}
