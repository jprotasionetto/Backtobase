'use client';

import { leituraDoDia } from '@back-to-base/core';
import { useEffect, useState } from 'react';
import type { Faixa } from './audio';
import { buscarConteudoDia } from './estudos';
import { leituraNoIdioma, useIdioma } from './i18n';
import { trechosDoDia, vozSuportada } from './voz';
import { naturalSuportada } from './voz-natural/motor';

/**
 * Faixa de áudio do dia: o MP3 publicado (url_audio) quando existe; senão, a leitura (e, em
 * português, o estudo) falada no idioma do app, pela voz natural ou pela voz do aparelho.
 * undefined: carregando; null: sem áudio possível.
 */
export function useFaixaDoDia(dia: number): { faixa: Faixa | null | undefined; pronta: boolean } {
  const [faixa, setFaixa] = useState<Faixa | null | undefined>(undefined);
  const [pronta, setPronta] = useState(false);
  const { idioma, t } = useIdioma();
  useEffect(() => {
    let vivo = true;
    setFaixa(undefined);
    setPronta(false);
    const titulo = `${t('comum.diaN', { n: dia })} · ${leituraNoIdioma(leituraDoDia(dia), idioma)}`;
    void buscarConteudoDia(dia).then(async (c) => {
      if (!vivo) return;
      if (c.audio) {
        setFaixa({ dia, titulo, url: c.audio });
        setPronta(true);
        return;
      }
      if (!vozSuportada() && !naturalSuportada()) return setFaixa(null);
      setFaixa({ dia, titulo, trechos: [], idioma });
      try {
        const trechos = await trechosDoDia(dia, c.texto, idioma);
        if (vivo) {
          setFaixa({ dia, titulo, trechos, idioma });
          setPronta(true);
        }
      } catch {
        if (vivo) setFaixa(null);
      }
    });
    return () => {
      vivo = false;
    };
  }, [dia, idioma, t]);
  return { faixa, pronta };
}
