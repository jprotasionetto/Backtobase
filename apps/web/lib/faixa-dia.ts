'use client';

import { leituraDoDia } from '@back-to-base/core';
import { useEffect, useState } from 'react';
import type { Faixa } from './audio';
import { buscarConteudoDia } from './estudos';
import { trechosDoDia, vozSuportada } from './voz';

/**
 * Faixa de áudio do dia: o MP3 publicado (url_audio) quando existe; senão, a leitura e o estudo
 * pela voz do próprio aparelho. undefined: carregando; null: sem áudio possível.
 */
export function useFaixaDoDia(dia: number): { faixa: Faixa | null | undefined; pronta: boolean } {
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
  return { faixa, pronta };
}
