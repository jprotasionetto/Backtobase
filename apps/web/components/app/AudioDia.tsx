'use client';

import { useFaixaDoDia } from '@/lib/faixa-dia';
import { useIdioma } from '@/lib/i18n';
import { PlayerAudio } from './PlayerAudio';

/** Áudio do dia na tela Hoje (MP3 publicado ou voz do aparelho). */
export function AudioDia({ dia }: { dia: number }) {
  const { faixa, pronta } = useFaixaDoDia(dia);
  const { t } = useIdioma();
  if (faixa === undefined)
    return (
      <p className="mt-3 text-ink-muted" role="status">
        {t('leitura.preparandoAudio')}
      </p>
    );
  if (!faixa) return <p className="mt-3 text-ink-muted">{t('leitura.audioEmBreve')}</p>;
  return <PlayerAudio faixa={faixa} pronta={pronta} />;
}
