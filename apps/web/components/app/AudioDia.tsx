'use client';

import { useFaixaDoDia } from '@/lib/faixa-dia';
import { PlayerAudio } from './PlayerAudio';

/** Áudio do dia na tela Hoje (MP3 publicado ou voz do aparelho). */
export function AudioDia({ dia }: { dia: number }) {
  const { faixa, pronta } = useFaixaDoDia(dia);
  if (faixa === undefined)
    return (
      <p className="mt-3 text-ink-muted" role="status">
        Preparando o áudio…
      </p>
    );
  if (!faixa) return <p className="mt-3 text-ink-muted">O áudio deste dia chega em breve.</p>;
  return <PlayerAudio faixa={faixa} pronta={pronta} />;
}
