import { formatarDataCurta, formatarDataExtenso, formatarNumero } from '@back-to-base/core';
import { LOCALES, type Idioma } from './idiomas';

/**
 * Datas e números no idioma atual. Em português usamos as funções de sempre do
 * `@back-to-base/core` (o texto em português não muda); em inglês, o `Intl`.
 */

const MEIO_DIA_UTC = 'T12:00:00Z';

/** Data ISO (aaaa-mm-dd) como instante, sem escorregar de dia por causa do fuso. */
function instante(iso: string): Date {
  return new Date(`${iso.slice(0, 10)}${MEIO_DIA_UTC}`);
}

/** `Intl.DateTimeFormat` no idioma atual, sempre em UTC (para datas ISO). */
export function formatarData(
  iso: string,
  idioma: Idioma,
  opcoes: Intl.DateTimeFormatOptions,
): string {
  return new Intl.DateTimeFormat(LOCALES[idioma], { timeZone: 'UTC', ...opcoes }).format(
    instante(iso),
  );
}

/** "15 de outubro de 2026" | "October 15, 2026" (ou sem o ano). */
export function dataExtenso(iso: string, idioma: Idioma, comAno = true): string {
  if (idioma === 'pt') return formatarDataExtenso(iso, comAno);
  return formatarData(iso, idioma, {
    day: 'numeric',
    month: 'long',
    ...(comAno ? { year: 'numeric' } : {}),
  });
}

/** "18/10" | "10/18". */
export function dataCurta(iso: string, idioma: Idioma): string {
  if (idioma === 'pt') return formatarDataCurta(iso);
  return formatarData(iso, idioma, { day: '2-digit', month: '2-digit' });
}

/** 0 = domingo. "domingo" | "Sunday". */
export function diaDaSemanaPorExtenso(indice: number, idioma: Idioma): string {
  // 2023-01-01 foi um domingo.
  return formatarData(`2023-01-0${(((indice % 7) + 7) % 7) + 1}`, idioma, { weekday: 'long' });
}

/** 1189 -> "1.189" | "1,189". */
export function numero(n: number, idioma: Idioma): string {
  if (idioma === 'pt') return formatarNumero(n);
  return Math.trunc(n).toLocaleString(LOCALES[idioma]);
}

/** 1.25 -> "1,3" | "1.3". */
export function decimal(n: number, idioma: Idioma, casas = 1): string {
  return n.toLocaleString(LOCALES[idioma], {
    minimumFractionDigits: casas,
    maximumFractionDigits: casas,
  });
}

/** Percentual que o core entrega em português ("1,2%") no idioma atual ("1.2%"). */
export function percentualNoIdioma(textoEmPortugues: string, idioma: Idioma): string {
  return idioma === 'pt' ? textoEmPortugues : textoEmPortugues.replace(',', '.');
}
