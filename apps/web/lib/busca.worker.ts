/// <reference lib="webworker" />
import { buscarTexto, type VersiculoIndexado } from '@back-to-base/core';
import { livros, type TextoLivro } from '@back-to-base/data';

let indice: VersiculoIndexado[] | null = null;

async function montarIndice(post: (m: unknown) => void): Promise<VersiculoIndexado[]> {
  if (indice) return indice;
  const out: VersiculoIndexado[] = [];
  let feitos = 0;
  const textos = await Promise.all(
    livros.map(async (l) => {
      const r = await fetch(`/biblia/${l.usfm}.json`);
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
  indice = out;
  return out;
}

self.onmessage = async (e: MessageEvent<{ id: number; consulta: string }>) => {
  const post = (m: unknown) => self.postMessage(m);
  try {
    const idx = await montarIndice(post);
    post({ tipo: 'resultado', id: e.data.id, ...buscarTexto(idx, e.data.consulta, 60) });
  } catch {
    post({
      tipo: 'erro',
      id: e.data.id,
      mensagem: navigator.onLine
        ? 'Não deu para carregar a Bíblia para a busca.'
        : 'Para buscar sem internet, baixe a Bíblia inteira na sua conta.',
    });
  }
};
