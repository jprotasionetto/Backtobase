'use client';

import { leituraDoDia } from '@back-to-base/core';
import { useEffect, useState } from 'react';
import type { Faixa } from '@/lib/audio';
import { buscarConteudoDia } from '@/lib/estudos';
import { trechosDoDia, vozSuportada } from '@/lib/voz';
import { PlayerAudio } from './PlayerAudio';

/**
 * Áudio do dia: o MP3 publicado (url_audio) quando existe; senão, a leitura e o estudo
 * pela voz do próprio aparelho (Web Speech API), sem arquivo nenhum.
 */
export function AudioDia({ dia }: { dia: number }) {
  const [faixa, setFaixa] = useState<Faixa | null | undefined>(undefined);
  const [pronta, setPronta] = useState(false);
  useEffect(() => {
    let vivo = true;
    setFaixa(undefined);
    setPronta(false);
    const titulo = `Dia ${dia} · ${leituraDoDia(dia)}`;
    void buscarConteudoDia(dia).then(async (c) => {
      if (!vivo) return;
      if (c.audio) {
        setFaixa({ dia, titulo, url: c.audio });
        setPronta(true);
        return;
      }
      if (!vozSuportada()) return setFaixa(null);
      setFaixa({ dia, titulo, trechos: [] });
      try {
        const trechos = await trechosDoDia(dia, c.texto);
        if (vivo) {
          setFaixa({ dia, titulo, trechos });
          setPronta(true);
        }
      } catch {
        if (vivo) setFaixa(null);
      }
    });
    return () => {
      vivo = false;
    };
  }, [dia]);
  if (faixa === undefined) return null;
  if (!faixa) return <p className="mt-3 text-ink-muted">O áudio deste dia chega em breve.</p>;
  return <PlayerAudio faixa={faixa} pronta={pronta} />;
}
