'use client';

import { useEffect, useState } from 'react';
import { buscarConteudoDia } from '@/lib/estudos';

/** Áudio do dia (url_audio da tabela estudos). O player completo chega na etapa 6. */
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
  return (
    <audio controls preload="none" src={url} className="mt-4 w-full">
      Seu navegador não toca este áudio.
    </audio>
  );
}
