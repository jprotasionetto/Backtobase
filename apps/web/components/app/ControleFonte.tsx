'use client';

import { useIdioma } from '@/lib/i18n';
import { useLeitor } from '@/lib/leitor';

const MIN = 16;
const MAX = 26;

/** A- / A+ do leitor: muda na hora e guarda no perfil (ou no aparelho, sem conta). */
export function ControleFonte() {
  const { perfil, atualizarPerfil } = useLeitor();
  const { t } = useIdioma();
  const atual = perfil?.fonte_leitura ?? 21;
  const mudar = (d: number) => {
    const v = Math.min(MAX, Math.max(MIN, atual + d));
    if (v === atual) return;
    document.documentElement.style.setProperty('--fs-read', `${v / 16}rem`);
    void atualizarPerfil({ fonte_leitura: v }).catch(() => undefined);
  };
  const base =
    'grid h-11 w-11 place-items-center font-display font-semibold text-ink-muted hover:text-ink disabled:opacity-30';
  return (
    <div role="group" aria-label={t('leitura.tamanhoDaLetra')} className="flex items-center">
      <button
        type="button"
        onClick={() => mudar(-1)}
        disabled={atual <= MIN}
        aria-label={t('leitura.diminuirLetra')}
        className={`${base} text-[0.75rem]`}
      >
        A
      </button>
      <span className="h-4 w-px bg-line" aria-hidden />
      <button
        type="button"
        onClick={() => mudar(1)}
        disabled={atual >= MAX}
        aria-label={t('leitura.aumentarLetra')}
        className={`${base} text-[1.0625rem]`}
      >
        A
      </button>
    </div>
  );
}
