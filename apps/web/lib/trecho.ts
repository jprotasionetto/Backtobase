'use client';

import { livroPorAb, nomeLivro, separarTituloSalmo, type IdiomaBiblia } from '@back-to-base/core';
import type { TextoLivro } from '@back-to-base/data';
import { useEffect, useState } from 'react';
import { carregarLivro } from './biblia';
import { useIdioma } from './i18n';

/** Texto corrido de um trecho, sem o título do salmo e sem os colchetes dos tradutores. */
export function textoDosVersos(livro: TextoLivro, capitulo: number, de: number, ate: number) {
  return (livro[capitulo - 1] ?? [])
    .slice(de - 1, ate)
    .map((v) =>
      separarTituloSalmo(v)
        .texto.replace(/\[([^\]]+)\]/g, '$1')
        .trim(),
    )
    .join(' ');
}

/** "Salmos 23.1-2", "Provérbios 1.7". Em inglês: "Psalms 23:1-2". */
export function rotuloTrecho(
  ab: string,
  capitulo: number,
  de: number,
  ate: number,
  idioma: IdiomaBiblia = 'pt',
) {
  const livro = livroPorAb(ab);
  const nome = livro ? nomeLivro(livro, idioma) : ab;
  return `${nome} ${capitulo}${idioma === 'en' ? ':' : '.'}${de === ate ? de : `${de}-${ate}`}`;
}

/** Carrega o texto de um trecho no idioma atual. `null` enquanto carrega; `erro` quando não deu. */
export function useTrecho(ab: string, capitulo: number, de: number, ate: number) {
  const { idioma } = useIdioma();
  const [estado, setEstado] = useState<{ chave: string; texto: string; erro: boolean } | null>(
    null,
  );
  const chave = `${idioma}:${ab}.${capitulo}.${de}-${ate}`;
  useEffect(() => {
    let vivo = true;
    carregarLivro(ab, idioma)
      .then((l) => {
        if (vivo) setEstado({ chave, texto: textoDosVersos(l, capitulo, de, ate), erro: false });
      })
      .catch(() => vivo && setEstado({ chave, texto: '', erro: true }));
    return () => {
      vivo = false;
    };
  }, [ab, capitulo, de, ate, chave, idioma]);
  return estado?.chave === chave ? estado : null;
}
