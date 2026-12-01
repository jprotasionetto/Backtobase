'use client';

import { IDIOMAS, useIdioma, type Idioma } from '@/lib/i18n';

const SIGLA: Record<Idioma, string> = { pt: 'PT', en: 'EN' };
/** O nome de cada idioma aparece sempre na própria língua. */
const NOME: Record<Idioma, string> = { pt: 'Português', en: 'English' };

/**
 * Seletor de idioma "PT | EN" do topo de todas as páginas.
 * `tom="claro"` é para ficar sobre foto ou vídeo escuro (landing); o padrão segue o tema.
 */
export function SeletorIdioma({
  tom = 'tema',
  className = '',
}: {
  tom?: 'tema' | 'claro';
  className?: string;
}) {
  const { idioma, t, definirIdioma } = useIdioma();
  const cores =
    tom === 'claro'
      ? { on: 'text-[#F2EFE8]', off: 'text-[#C9C4BA] hover:text-[#F2EFE8]', barra: 'bg-[#8A857C]' }
      : { on: 'text-ink', off: 'text-ink-muted hover:text-ink', barra: 'bg-line' };
  return (
    <div
      role="group"
      aria-label={t('comum.idioma')}
      className={`inline-flex shrink-0 items-center ${className}`}
    >
      {IDIOMAS.map((i, n) => (
        <span key={i} className="inline-flex items-center">
          {n > 0 && <span aria-hidden className={`h-3.5 w-px ${cores.barra}`} />}
          <button
            type="button"
            lang={i}
            title={NOME[i]}
            aria-pressed={idioma === i}
            onClick={() => definirIdioma(i)}
            className={`grid h-11 min-w-11 place-items-center font-display text-[0.75rem] font-semibold tracking-[0.14em] transition-colors ${idioma === i ? cores.on : cores.off}`}
          >
            <span
              className={
                idioma === i
                  ? 'border-b-2 border-[var(--btb-gold)] pb-0.5'
                  : 'border-b-2 border-transparent pb-0.5'
              }
            >
              {SIGLA[i]}
            </span>
          </button>
        </span>
      ))}
    </div>
  );
}

/**
 * Faixa fina com o seletor, para o topo das páginas que não têm cabeçalho próprio
 * (privacidade, termos, créditos, sobre, offline).
 */
export function FaixaIdioma({ className = '' }: { className?: string }) {
  return (
    <div
      className={`flex justify-end px-4 pt-[max(env(safe-area-inset-top),4px)] sm:px-8 ${className}`}
    >
      <SeletorIdioma />
    </div>
  );
}
