'use client';

import { useIdioma } from '@/lib/i18n';

/**
 * Aviso curto para conteúdo que só existe em português (estudos, devocionais, jornadas,
 * dicionário, enciclopédia, publicações de pastores). Só aparece quando o idioma é inglês;
 * o conteúdo continua sendo mostrado em português logo abaixo.
 */
export function AvisoSoPortugues({ className = '' }: { className?: string }) {
  const { idioma, t } = useIdioma();
  if (idioma === 'pt') return null;
  return (
    <p role="note" className={`text-[0.8125rem] italic text-ink-muted ${className}`}>
      {t('comum.soEmPortugues')}
    </p>
  );
}
