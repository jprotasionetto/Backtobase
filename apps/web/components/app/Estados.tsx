'use client';

import { useIdioma } from '@/lib/i18n';

/** Estados obrigatórios em toda tela: carregando, vazio, erro com tentar de novo, offline. */
export function Carregando({ texto }: { texto?: string }) {
  const { t } = useIdioma();
  return (
    <main className="flex min-h-[40vh] flex-col items-center justify-center gap-4 text-ink-muted">
      <h1 className="sr-only">Back to Base</h1>
      <div role="status" className="flex flex-col items-center gap-4">
        <span
          className="h-8 w-8 animate-spin rounded-full border-2 border-line border-t-accent motion-reduce:animate-none"
          aria-hidden
        />
        <span className="text-[0.9375rem]">{texto ?? t('comum.carregando')}</span>
      </div>
    </main>
  );
}

export function Esqueleto({ linhas = 6 }: { linhas?: number }) {
  return (
    <div className="space-y-3" aria-hidden>
      {Array.from({ length: linhas }, (_, i) => (
        <div
          key={i}
          className="h-4 animate-pulse rounded-sm bg-surface-2 motion-reduce:animate-none"
          style={{ width: `${70 + ((i * 37) % 30)}%` }}
        />
      ))}
    </div>
  );
}

/**
 * Tela de espera de uma página que ainda não chegou: o título de destino (quando conhecido) e
 * linhas de esqueleto no lugar do conteúdo.
 */
export function EsqueletoDePagina({ titulo }: { titulo?: string | undefined }) {
  const { t } = useIdioma();
  return (
    <main
      aria-busy
      className="mx-auto max-w-3xl px-5 pb-16 pt-[max(env(safe-area-inset-top),32px)] sm:px-10"
    >
      <header className="pr-28 md:pr-0">
        <p className="rotulo-ouro">Back to Base</p>
        <h1 className="frase mt-3 text-[clamp(2.75rem,8vw,3.5rem)] leading-[1.02] text-ink">
          {titulo ?? <span className="sr-only">{t('comum.carregando')}</span>}
        </h1>
      </header>
      <div role="status" className="mt-10">
        <span className="sr-only">{t('comum.carregando')}</span>
        <Esqueleto linhas={8} />
      </div>
    </main>
  );
}

export function ErroComTentar({ mensagem, aoTentar }: { mensagem: string; aoTentar: () => void }) {
  const { t } = useIdioma();
  return (
    <div
      role="alert"
      className="mx-auto flex max-w-md flex-col items-start gap-4 rounded-md border border-line bg-surface p-6"
    >
      <p className="sobrelinha text-accent-text">{t('comum.erroTitulo')}</p>
      <p className="text-ink">{mensagem}</p>
      <button type="button" onClick={aoTentar} className="botao-principal">
        {t('comum.tentarDeNovo')}
      </button>
    </div>
  );
}

export function Vazio({
  titulo,
  texto,
  acao,
}: {
  titulo: string;
  texto: string;
  acao?: React.ReactNode;
}) {
  return (
    <div className="mx-auto flex max-w-md flex-col items-start gap-3 py-10">
      <h2 className="font-ui text-h3 font-semibold text-ink">{titulo}</h2>
      <p className="text-ink-muted">{texto}</p>
      {acao}
    </div>
  );
}

export function FaixaOffline() {
  const { t } = useIdioma();
  return (
    <div role="status" className="bg-surface-2 px-4 py-2 text-center text-[0.8125rem] text-ink">
      {t('comum.offlineFaixa')}
    </div>
  );
}
