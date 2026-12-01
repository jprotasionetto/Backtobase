'use client';

type Janela = Window & {
  va?: (tipo: 'event', dados: { name: string; data?: Record<string, string> }) => void;
  plausible?: (nome: string, opcoes?: { props?: Record<string, string> }) => void;
  dataLayer?: unknown[];
  fbq?: (acao: string, nome: string, dados?: Record<string, string>) => void;
};

/**
 * Registra um momento importante (Começar agora, início do dia 1, Para pastores, formulário de pastor).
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
    w.fbq?.('trackCustom', nome, dados);
  } catch {
    /* medição nunca quebra a navegação */
  }
}

/* ---------- origem da primeira visita (UTM), para saber de qual campanha veio cada leitor */
const ORIGEM = 'bb-origem';
const CAMPOS = [
  'utm_source',
  'utm_medium',
  'utm_campaign',
  'utm_content',
  'utm_term',
  'fbclid',
  'gclid',
];

export type Origem = Record<string, string>;

/** Guarda só a primeira visita: campanhas seguintes não apagam a original. */
export function guardarOrigem() {
  try {
    if (localStorage.getItem(ORIGEM)) return;
    const q = new URLSearchParams(location.search);
    const o: Origem = {};
    for (const c of CAMPOS) {
      const v = q.get(c);
      if (v) o[c] = v.slice(0, 200);
    }
    if (document.referrer && !document.referrer.startsWith(location.origin))
      o.referrer = document.referrer.slice(0, 300);
    o.pagina = location.pathname;
    o.em = new Date().toISOString();
    localStorage.setItem(ORIGEM, JSON.stringify(o));
  } catch {
    /* sem armazenamento */
  }
}

export function lerOrigem(): Origem | null {
  try {
    const v = localStorage.getItem(ORIGEM);
    return v ? (JSON.parse(v) as Origem) : null;
  } catch {
    return null;
  }
}
