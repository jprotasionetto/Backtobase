'use client';

import { leituraDoDia } from '@back-to-base/core';
import { useEffect, useState } from 'react';
import { buscarConteudoDia } from '@/lib/estudos';
import { PlayerAudio } from './PlayerAudio';

/** Áudio do dia (url_audio da tabela estudos). */
export function AudioDia({ dia }: { dia: number }) {
  const [url, setUrl] = useState<string | null | undefined>(undefined);
  useEffect(() => {
    let vivo = true;
    setUrl(undefined);
    void buscarConteudoDia(dia).then((c) => vivo && setUrl(c.audio));
    return () => {
      vivo = false;
    };
  }, [dia]);
  if (url === undefined) return null;
  if (!url) return <p className="mt-3 text-ink-muted">O áudio deste dia chega em breve.</p>;
  return <PlayerAudio faixa={{ dia, url, titulo: `Dia ${dia} · ${leituraDoDia(dia)}` }} />;
}
