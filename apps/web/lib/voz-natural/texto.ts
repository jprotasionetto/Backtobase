import { NOMES_FALADOS } from './nomes';

/** Idioma em que o áudio é falado (o mesmo do app). */
export type IdiomaVoz = 'pt' | 'en';

const ROMANO = /^[IVXLCDM]+$/;
const escapar = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
// Abreviações mais longas primeiro, para "1Co" não casar como "Co".
const ABREVIACOES = Object.keys(NOMES_FALADOS)
  .sort((a, b) => b.length - a.length)
  .map(escapar)
  .join('|');
const REFERENCIA_PT = new RegExp(
  `(^|[^\\p{L}\\p{N}])(${ABREVIACOES})\\.?\\s+(\\d+)[.:](\\d+)(?:\\s*[-–]\\s*(\\d+))?`,
  'gu',
);

/**
 * Deixa o texto do jeito que a voz lê bem: sem colchetes dos tradutores, "SENHOR" como "Senhor",
 * referências por extenso ("Gn 1.1" vira "Gênesis 1, versículo 1"), sem aspas, travessões e
 * parênteses (viram pausa) e sem ponto de milhar. Vale para a voz natural e para a do aparelho.
 */
export function normalizarParaFala(texto: string, idioma: IdiomaVoz): string {
  let t = texto
    .replace(/https?:\/\/\S+/g, ' ')
    // Títulos que a Bíblia Livre marca com 〔 〕 viram uma frase.
    .replace(/〔(.*?)〕\s*/g, '$1. ')
    .replace(/[[\]{}]/g, '')
    .replace(/[“”"«»„‟]/g, '')
    .replace(/[‘’‚‛`´]/g, "'");

  // Palavra toda em maiúsculas (SENHOR, DEUS, LORD) é lida como palavra, não soletrada.
  t = t.replace(/\p{Lu}[\p{Lu}\p{M}]+/gu, (p) =>
    ROMANO.test(p) ? p : p.charAt(0) + p.slice(1).toLowerCase(),
  );

  if (idioma === 'pt') {
    t = t
      .replace(
        REFERENCIA_PT,
        (_m, antes: string, ab: string, cap: string, v: string, ate?: string) =>
          ate
            ? `${antes}${NOMES_FALADOS[ab] ?? ab} ${cap}, versículos ${v} a ${ate}`
            : `${antes}${NOMES_FALADOS[ab] ?? ab} ${cap}, versículo ${v}`,
      )
      .replace(/(\d)\.(\d{3})(?!\d)/g, '$1$2')
      .replace(/(\d+)[.:](\d+)\s*[-–]\s*(\d+)/g, '$1, versículos $2 a $3')
      .replace(/(\d+)[.:](\d+)/g, '$1, versículo $2')
      .replace(/(\d),(\d)/g, '$1 vírgula $2')
      // Aspas simples em português são só citação: saem.
      .replace(/(^|[^\p{L}])'|'(?![\p{L}])/gu, '$1');
  } else {
    t = t
      .replace(/(\d),(\d{3})(?!\d)/g, '$1$2')
      .replace(/(\d+):(\d+)\s*[-–]\s*(\d+)/g, '$1, verses $2 to $3')
      .replace(/(\d+):(\d+)/g, '$1, verse $2')
      .replace(/(\d)\.(\d)/g, '$1 point $2')
      // Mantém o apóstrofo de dentro da palavra (God's, don't); tira o que é só citação.
      .replace(/(^|[^\p{L}])'/gu, '$1')
      .replace(/'(?![\p{L}])/gu, '');
  }

  return (
    t
      // Travessão, hífen solto e parênteses viram pausa.
      .replace(/\s*[—–]\s*|\s+-\s+|\s*[()]\s*/g, ', ')
      .replace(/…|\.{2,}/g, '.')
      .replace(/\s+/g, ' ')
      .replace(/\s+([,;:.!?])/g, '$1')
      // Pontuação repetida ("., ," ou ",,") fica só com a mais forte.
      .replace(/[,;:]+([.!?])/g, '$1')
      .replace(/([.!?])[,;:]+/g, '$1')
      .replace(/([,;:])[,;:]+/g, '$1')
      .replace(/^[,;:\s]+/, '')
      .trim()
  );
}

/** Um pedaço entre pontuações, como o espeak-ng separa, e o sinal que o encerra. */
export interface Oracao {
  texto: string;
  /** "," ";" ":" (pausa dentro da frase) ou "." "!" "?" (fim de frase). */
  fim: string;
}

/**
 * Separa o texto (já normalizado) nas pontuações. Cada oração é fonemizada sozinha e o sinal
 * é devolvido ao modelo como "fonema", do mesmo jeito que o Piper faz.
 */
export function dividirEmOracoes(texto: string): Oracao[] {
  const saida: Oracao[] = [];
  for (const m of texto.matchAll(/([^,;:.!?]+)([,;:.!?]*)/g)) {
    const corpo = (m[1] ?? '').trim();
    const sinais = m[2] ?? '';
    if (!/[\p{L}\p{N}]/u.test(corpo)) continue;
    const fim = sinais.includes('?')
      ? '?'
      : sinais.includes('!')
        ? '!'
        : sinais.includes('.') || !sinais
          ? '.'
          : (sinais[0] ?? '.');
    saida.push({ texto: corpo, fim });
  }
  return saida;
}
