'use client';

import { parseReferencia, rotuloReferencia } from '@back-to-base/core';
import { useEffect, useState } from 'react';
import { buscarEstudo, partesDoEstudo } from '@/lib/estudos';
import { compartilharImagem, gerarImagemVersiculo } from '@/lib/imagem-compartilhar';
import { useAviso } from './Avisos';
import { IconeCompartilhar } from './Icones';

/** O primeiro versículo-chave do estudo do dia, para levar e compartilhar. */
export function VersiculoParaLevar({ dia }: { dia: number }) {
  const avisar = useAviso();
  const [v, setV] = useState<{ texto: string; referencia: string } | null>(null);
  useEffect(() => {
    let vivo = true;
    setV(null);
    void buscarEstudo('dia', dia).then((t) => {
      const p = t ? partesDoEstudo(t).versiculo : undefined;
      if (!vivo || !p) return;
      const ref = parseReferencia(p.ref);
      setV({ texto: p.texto, referencia: ref ? rotuloReferencia(ref, true) : p.ref });
    });
    return () => {
      vivo = false;
    };
  }, [dia]);
  if (!v) return null;

  async function compartilhar() {
    if (!v) return;
    try {
      const blob = await gerarImagemVersiculo(v);
      const r = await compartilharImagem(
        blob,
        `back-to-base-dia-${dia}.png`,
        `${v.referencia} (BLIVRE)`,
      );
      if (r === 'baixado') avisar('Imagem salva no aparelho.', 'sucesso');
    } catch {
      avisar('Não deu para gerar a imagem agora.', 'erro');
    }
  }

  return (
    <section aria-labelledby="t-levar" className="mt-14">
      <h2 id="t-levar" className="sobrelinha text-ink-muted">
        Para levar hoje
      </h2>
      <figure className="mt-5">
        <blockquote className="frase text-[1.75rem] leading-[1.4] text-ink">“{v.texto}”</blockquote>
        <figcaption className="mt-5 flex flex-wrap items-center justify-between gap-4">
          <span className="flex items-center gap-3 text-ink">
            <span className="soleira w-8" aria-hidden />
            {v.referencia}
          </span>
          <button
            type="button"
            onClick={() => void compartilhar()}
            className="flex min-h-11 items-center gap-2 text-[0.875rem] text-ink-muted hover:text-ink"
          >
            <IconeCompartilhar className="h-5 w-5" /> Compartilhar
          </button>
        </figcaption>
      </figure>
    </section>
  );
}
