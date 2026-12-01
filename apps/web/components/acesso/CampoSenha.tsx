'use client';

import { useState, type Ref } from 'react';
import { useIdioma } from '@/lib/i18n';

/** Campo de senha com rótulo, mostrar/ocultar, dica e erro ligados ao campo. */
export function CampoSenha({
  id,
  rotulo,
  valor,
  aoMudar,
  autoComplete,
  erro,
  dica,
  desligado = false,
  referencia,
}: {
  id: string;
  rotulo: string;
  valor: string;
  aoMudar: (v: string) => void;
  autoComplete: 'new-password' | 'current-password';
  erro?: string | undefined;
  dica?: string | undefined;
  desligado?: boolean;
  referencia?: Ref<HTMLInputElement>;
}) {
  const { t } = useIdioma();
  const [visivel, setVisivel] = useState(false);
  const descricao = [erro ? `erro-${id}` : '', dica ? `dica-${id}` : ''].filter(Boolean).join(' ');
  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={id} className="text-[0.9375rem] font-semibold text-ink">
        {rotulo}
      </label>
      <div className="relative">
        <input
          ref={referencia}
          id={id}
          name={id}
          type={visivel ? 'text' : 'password'}
          value={valor}
          onChange={(e) => aoMudar(e.target.value)}
          autoComplete={autoComplete}
          autoCapitalize="none"
          spellCheck={false}
          maxLength={72}
          required
          disabled={desligado}
          aria-invalid={erro ? true : undefined}
          aria-describedby={descricao || undefined}
          className="min-h-12 w-full rounded-sm border border-line bg-surface pl-4 pr-14 text-ink"
        />
        <button
          type="button"
          // Não tira o foco do campo: a pessoa continua digitando depois de olhar a senha.
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => setVisivel((v) => !v)}
          aria-pressed={visivel}
          aria-label={`${t('acesso.mostrarSenha')}: ${rotulo}`}
          title={visivel ? t('acesso.ocultarSenha') : t('acesso.mostrarSenha')}
          className="absolute right-0 top-0 grid h-12 w-12 place-items-center text-ink-suave hover:text-ink"
        >
          <svg
            aria-hidden
            width="22"
            height="22"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M2 12s3.6-6.5 10-6.5S22 12 22 12s-3.6 6.5-10 6.5S2 12 2 12z" />
            <circle cx="12" cy="12" r="3" />
            {visivel && <path d="M4 4l16 16" />}
          </svg>
        </button>
      </div>
      {erro && (
        <span id={`erro-${id}`} role="alert" className="text-[0.875rem] font-semibold text-ink">
          {erro}
        </span>
      )}
      {dica && (
        <span id={`dica-${id}`} className="text-[0.8125rem] text-ink-muted">
          {dica}
        </span>
      )}
    </div>
  );
}
