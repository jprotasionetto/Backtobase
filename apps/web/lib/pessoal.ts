'use client';

/**
 * Dados pessoais guardados no aparelho (sem mudar o banco): diário de oração, anotações por
 * versículo, versículos para memorizar, versículos salvos e passagens vistas recentemente.
 * Todos ficam em localStorage e avisam as telas abertas quando mudam.
 */

const EVENTO = 'bb-pessoal';

function ler<T>(chave: string, padrao: T): T {
  try {
    const v = localStorage.getItem(chave);
    return v ? (JSON.parse(v) as T) : padrao;
  } catch {
    return padrao;
  }
}
function gravar(chave: string, valor: unknown) {
  try {
    localStorage.setItem(chave, JSON.stringify(valor));
    window.dispatchEvent(new Event(EVENTO));
  } catch {
    /* sem armazenamento: não guarda */
  }
}
export const aoMudarPessoal = (f: () => void) => {
  window.addEventListener(EVENTO, f);
  window.addEventListener('storage', f);
  return () => {
    window.removeEventListener(EVENTO, f);
    window.removeEventListener('storage', f);
  };
};

/* ---------- diário de oração */
export interface Oracao {
  id: string;
  em: string;
  texto: string;
  /** Referência que inspirou a oração (ex.: "Salmos 23.1"). */
  ref?: string;
}
const DIARIO = 'bb-diario';
export const lerDiario = () => ler<Oracao[]>(DIARIO, []);
export function guardarOracao(texto: string, ref?: string) {
  const o: Oracao = {
    id: `${Date.now()}`,
    em: new Date().toISOString(),
    texto: texto.trim(),
    ...(ref ? { ref } : {}),
  };
  gravar(DIARIO, [o, ...lerDiario()]);
  return o;
}
export const apagarOracao = (id: string) =>
  gravar(
    DIARIO,
    lerDiario().filter((o) => o.id !== id),
  );

/* ---------- anotações por versículo ("Gn.4.4" -> texto) */
const NOTAS = 'bb-notas-versiculos';
export const lerNotas = () => ler<Record<string, { texto: string; em: string }>>(NOTAS, {});
export function anotar(chave: string, texto: string) {
  const n = Object.fromEntries(Object.entries(lerNotas()).filter(([k]) => k !== chave));
  if (texto.trim()) n[chave] = { texto: texto.trim(), em: new Date().toISOString() };
  gravar(NOTAS, n);
}

/* ---------- memorizar ("Gn.4.4" com o texto) */
export interface Memorizar {
  chave: string;
  referencia: string;
  texto: string;
  em: string;
}
const MEMO = 'bb-memorizar';
export const lerMemorizar = () => ler<Memorizar[]>(MEMO, []);
export function alternarMemorizar(m: Omit<Memorizar, 'em'>): boolean {
  const l = lerMemorizar();
  const tem = l.some((x) => x.chave === m.chave);
  gravar(
    MEMO,
    tem ? l.filter((x) => x.chave !== m.chave) : [{ ...m, em: new Date().toISOString() }, ...l],
  );
  return !tem;
}

/* ---------- versículos salvos (sem login) */
const SALVOS = 'bb-salvos';
export const lerSalvos = () => ler<string[]>(SALVOS, []);
export function salvarReferencia(ref: string) {
  const l = lerSalvos();
  if (!l.includes(ref)) gravar(SALVOS, [ref, ...l]);
}

/* ---------- passagens vistas recentemente (ids da Passagem do dia) */
const RECENTES = 'bb-vistas-recentes';
export const lerRecentes = () => ler<string[]>(RECENTES, []);
export const registrarRecente = (id: string) =>
  gravar(RECENTES, [id, ...lerRecentes().filter((x) => x !== id)].slice(0, 8));

/* ---------- destaques sem conta ("Gn.4.4"); ao entrar, sobem para a conta como grifos */
const DESTAQUES = 'bb-destaques';
export const lerDestaquesLocais = () => ler<string[]>(DESTAQUES, []);
export function alternarDestaquesLocais(chaves: string[], ligar: boolean) {
  const atuais = new Set(lerDestaquesLocais());
  chaves.forEach((c) => (ligar ? atuais.add(c) : atuais.delete(c)));
  gravar(DESTAQUES, [...atuais]);
}
export const limparDestaquesLocais = () => gravar(DESTAQUES, []);
