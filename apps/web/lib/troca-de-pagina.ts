'use client';

import { useSyncExternalStore } from 'react';

/**
 * Troca de página em andamento. O toque num link interno fica registrado aqui na hora, para a
 * barra de baixo marcar a aba nova e a tela mostrar o esqueleto da página de destino enquanto
 * ela ainda não chegou (primeira visita, rede lenta). Quando a rota muda, o registro some.
 */
interface Troca {
  /** Caminho de destino, sem busca nem âncora. */
  destino: string;
  /** O esqueleto só aparece depois de um instante, para não piscar nas trocas imediatas. */
  visivel: boolean;
}

/** Espera antes de mostrar o esqueleto (ms). */
const ESPERA_ESQUELETO = 120;
/** Se a navegação não acontecer (link cancelado por quem o desenhou), a tela anterior volta. */
const DESISTE_EM = 8000;

let atual: Troca | null = null;
let relogios: ReturnType<typeof setTimeout>[] = [];
const ouvintes = new Set<() => void>();
const avisar = () => ouvintes.forEach((f) => f());

export function encerrarTroca() {
  relogios.forEach(clearTimeout);
  relogios = [];
  if (!atual) return;
  atual = null;
  avisar();
}

export function iniciarTroca(destino: string) {
  encerrarTroca();
  atual = { destino, visivel: false };
  avisar();
  relogios = [
    setTimeout(() => {
      if (!atual) return;
      atual = { ...atual, visivel: true };
      avisar();
    }, ESPERA_ESQUELETO),
    setTimeout(encerrarTroca, DESISTE_EM),
  ];
}

/** Avisa a cada mudança (início, esqueleto visível, fim). Devolve como parar de ouvir. */
export const ouvirTroca = (f: () => void) => {
  ouvintes.add(f);
  return () => {
    ouvintes.delete(f);
  };
};
/** Estado atual (o hook usa; exportado para os testes). */
export const lerTroca = () => atual;
const noServidor = () => null;

const lerDestino = () => atual?.destino ?? null;

/**
 * Destino da troca em andamento (para marcar a aba tocada na hora). Só muda no toque e no fim da
 * troca: não redesenha nada no meio dela, o que faria o React recomeçar a página nova.
 */
export function useDestinoDaTroca(): string | null {
  return useSyncExternalStore(ouvirTroca, lerDestino, noServidor);
}

/**
 * Decide se um clique vai trocar de página dentro do app. Devolve o caminho de destino ou null
 * (clique com Ctrl ou botão do meio, link externo, download, mesma página, só âncora).
 */
export function destinoDoClique(
  evento: Pick<MouseEvent, 'button' | 'metaKey' | 'ctrlKey' | 'shiftKey' | 'altKey' | 'target'>,
  origem: string,
  caminhoAtual: string,
): string | null {
  if (evento.button !== 0 || evento.metaKey || evento.ctrlKey || evento.shiftKey || evento.altKey)
    return null;
  const alvo = evento.target instanceof Element ? evento.target.closest('a[href]') : null;
  if (!(alvo instanceof HTMLAnchorElement)) return null;
  if ((alvo.target && alvo.target !== '_self') || alvo.hasAttribute('download')) return null;
  let url: URL;
  try {
    url = new URL(alvo.href);
  } catch {
    return null;
  }
  if (url.origin !== origem || url.pathname === caminhoAtual) return null;
  return url.pathname;
}
