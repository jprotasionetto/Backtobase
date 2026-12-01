/// <reference lib="webworker" />
import {
  buscarTexto,
  buscarVersiculos,
  type OpcoesBusca,
  type VersiculoIndexado,
} from '@back-to-base/core';
import { livros, type TextoLivro } from '@back-to-base/data';
import { biblia } from './i18n/dicionarios/biblia';
import type { Idioma } from './i18n/idiomas';
import { traduzir } from './i18n/traduzir';

/** Onde fica o texto de cada idioma (o mesmo de lib/biblia.ts). */
const PASTA: Record<Idioma, string> = { pt: '/biblia', en: '/biblia-en' };

/** Um índice por idioma, montado na primeira busca. */
const indices: Partial<Record<Idioma, VersiculoIndexado[]>> = {};

async function montarIndice(
  idioma: Idioma,
  post: (m: unknown) => void,
): Promise<VersiculoIndexado[]> {
  const pronto = indices[idioma];
  if (pronto) return pronto;
  const out: VersiculoIndexado[] = [];
  let feitos = 0;
  const textos = await Promise.all(
    livros.map(async (l) => {
      const r = await fetch(`${PASTA[idioma]}/${l.usfm}.json`);
      if (!r.ok) throw new Error('falha');
      const t = (await r.json()) as TextoLivro;
      post({ tipo: 'progresso', feitos: ++feitos, total: livros.length });
      return t;
    }),
  );
  livros.forEach((l, i) =>
    (textos[i] ?? []).forEach((cap, c) =>
      cap.forEach((texto, v) =>
        out.push({
          ab: l.ab,
          capitulo: c + 1,
          versiculo: v + 1,
          texto: texto.replace(/^〔.*?〕\s*/u, ''),
        }),
      ),
    ),
  );
  indices[idioma] = out;
  return out;
}

/**
 * Sem `opcoes`: busca simples por trecho (barra da Bíblia completa).
 * Com `opcoes`: Busca na Bíblia (palavra inteira, filtros, contagem por livro, tolerância a erro).
 */
self.onmessage = async (
  e: MessageEvent<{ id: number; consulta: string; opcoes?: OpcoesBusca; idioma?: Idioma }>,
) => {
  const post = (m: unknown) => self.postMessage(m);
  const idioma = e.data.idioma ?? 'pt';
  try {
    const idx = await montarIndice(idioma, post);
    const r = e.data.opcoes
      ? buscarVersiculos(idx, e.data.consulta, e.data.opcoes)
      : buscarTexto(idx, e.data.consulta, 60);
    post({ tipo: 'resultado', id: e.data.id, ...r });
  } catch {
    post({
      tipo: 'erro',
      id: e.data.id,
      mensagem: traduzir(
        { biblia },
        idioma,
        navigator.onLine ? 'biblia.erroCarregarBusca' : 'biblia.erroBuscaOffline',
      ),
    });
  }
};
