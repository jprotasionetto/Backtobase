'use client';

import { livroPorAb } from '@back-to-base/core';
import { livros, type TextoLivro } from '@back-to-base/data';

const memoria = new Map<string, Promise<TextoLivro>>();

/** Carrega um livro (um arquivo por livro; o service worker guarda para ler offline). */
export function carregarLivro(ab: string): Promise<TextoLivro> {
  const livro = livroPorAb(ab);
  if (!livro) return Promise.reject(new Error(`Livro desconhecido: ${ab}`));
  let p = memoria.get(ab);
  if (!p) {
    p = fetch(`/biblia/${livro.usfm}.json`).then((r) => {
      if (!r.ok) throw new Error('Não deu para abrir este livro agora.');
      return r.json() as Promise<TextoLivro>;
    });
    p.catch(() => memoria.delete(ab));
    memoria.set(ab, p);
  }
  return p;
}

/** Baixa os 66 livros para leitura offline. */
export async function baixarBibliaInteira(
  aoProgredir: (feitos: number, total: number) => void,
): Promise<void> {
  let feitos = 0;
  const fila = [...livros];
  const trabalhar = async () => {
    for (let l = fila.shift(); l; l = fila.shift()) {
      await carregarLivro(l.ab);
      aoProgredir(++feitos, livros.length);
    }
  };
  await Promise.all([trabalhar(), trabalhar(), trabalhar(), trabalhar()]);
}

export async function bibliaJaBaixada(): Promise<number> {
  if (typeof caches === 'undefined') return 0;
  const cache = await caches.open('biblia-blivre-v1');
  return (await cache.keys()).length;
}
