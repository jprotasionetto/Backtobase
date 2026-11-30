'use client';

type Janela = Window & {
  va?: (tipo: 'event', dados: { name: string; data?: Record<string, string> }) => void;
  plausible?: (nome: string, opcoes?: { props?: Record<string, string> }) => void;
  dataLayer?: unknown[];
};

/**
 * Registra um clique importante (Começar agora, Quero para minha igreja).
 * O projeto ainda não tem ferramenta de análise: quando ela entrar (Vercel Analytics,
 * Plausible ou Google Tag Manager), os eventos já saem daqui, sem mudar a página.
 */
export function registrar(nome: string, dados: Record<string, string> = {}) {
  if (typeof window === 'undefined') return;
  const w = window as Janela;
  try {
    w.va?.('event', { name: nome, data: dados });
    w.plausible?.(nome, { props: dados });
    w.dataLayer?.push({ event: nome, ...dados });
  } catch {
    /* medição nunca quebra a navegação */
  }
}
