'use client';

import { livroPorAb } from '@back-to-base/core';
import { livros, type TextoLivro } from '@back-to-base/data';
import { idiomaAtual, tradutor, type Idioma } from './i18n';

/**
 * Onde fica o texto de cada idioma. Os dois têm o mesmo formato e a mesma numeração
 * (livro.capítulo.versículo), então destaques, anotações e progresso valem nos dois.
 *  - pt: Bíblia Livre (BLIVRE), em /biblia/{USFM}.json
 *  - en: World English Bible (WEB, domínio público), em /biblia-en/{USFM}.json (scripts/import/web.ts)
 */
const PASTA: Record<Idioma, string> = { pt: '/biblia', en: '/biblia-en' };
/** Nomes dos caches do service worker (os mesmos de app/sw.ts). */
const CACHE: Record<Idioma, string> = { pt: 'biblia-blivre-v1', en: 'biblia-web-v1' };

const memoria = new Map<string, Promise<TextoLivro>>();

/**
 * Carrega um livro no idioma pedido (padrão: o idioma atual do app). Um arquivo por livro;
 * o service worker guarda para ler offline.
 */
export function carregarLivro(ab: string, idioma: Idioma = idiomaAtual()): Promise<TextoLivro> {
  const livro = livroPorAb(ab);
  if (!livro) return Promise.reject(new Error(`Livro desconhecido: ${ab}`));
  const chave = `${idioma}:${ab}`;
  let p = memoria.get(chave);
  if (!p) {
    p = fetch(`${PASTA[idioma]}/${livro.usfm}.json`).then((r) => {
      if (!r.ok) throw new Error(tradutor(idioma)('biblia.erroAbrirLivro'));
      return r.json() as Promise<TextoLivro>;
    });
    p.catch(() => memoria.delete(chave));
    memoria.set(chave, p);
  }
  return p;
}

/** Baixa os 66 livros (no idioma atual) para leitura offline. */
export async function baixarBibliaInteira(
  aoProgredir: (feitos: number, total: number) => void,
  idioma: Idioma = idiomaAtual(),
): Promise<void> {
  let feitos = 0;
  const fila = [...livros];
  const trabalhar = async () => {
    for (let l = fila.shift(); l; l = fila.shift()) {
      await carregarLivro(l.ab, idioma);
      aoProgredir(++feitos, livros.length);
    }
  };
  await Promise.all([trabalhar(), trabalhar(), trabalhar(), trabalhar()]);
}

/** Quantos arquivos do texto (no idioma atual) já estão guardados no aparelho. */
export async function bibliaJaBaixada(idioma: Idioma = idiomaAtual()): Promise<number> {
  if (typeof caches === 'undefined') return 0;
  const cache = await caches.open(CACHE[idioma]);
  return (await cache.keys()).length;
}
