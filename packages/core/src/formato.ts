/** Formatação pt-BR sem depender de Intl de número (funciona igual em web, Deno e Hermes). */

const MESES = [
  'janeiro',
  'fevereiro',
  'março',
  'abril',
  'maio',
  'junho',
  'julho',
  'agosto',
  'setembro',
  'outubro',
  'novembro',
  'dezembro',
];
const DIAS_SEMANA = [
  'domingo',
  'segunda-feira',
  'terça-feira',
  'quarta-feira',
  'quinta-feira',
  'sexta-feira',
  'sábado',
];

/** 1189 -> "1.189". */
export function formatarNumero(n: number): string {
  const sinal = n < 0 ? '-' : '';
  return sinal + String(Math.abs(Math.trunc(n))).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

/** 1.1775 -> "1,2" (uma casa, vírgula decimal). */
export function formatarDecimal(n: number, casas = 1): string {
  const [int = '0', dec] = n.toFixed(casas).split('.');
  return dec ? `${formatarNumero(Number(int))},${dec}` : formatarNumero(Number(int));
}

/** "2026-10-18" -> "18/10". */
export function formatarDataCurta(iso: string): string {
  return `${iso.slice(8, 10)}/${iso.slice(5, 7)}`;
}

/** "2026-10-15" -> "15 de outubro de 2026" (ou sem ano). */
export function formatarDataExtenso(iso: string, comAno = true): string {
  const dia = Number(iso.slice(8, 10));
  const mes = MESES[Number(iso.slice(5, 7)) - 1] ?? '';
  return comAno ? `${dia} de ${mes} de ${iso.slice(0, 4)}` : `${dia} de ${mes}`;
}

export function nomeDiaSemana(indice: number): string {
  return DIAS_SEMANA[indice] ?? '';
}

/** plural(1, 'leitura', 'leituras') -> "1 leitura". */
export function plural(n: number, um: string, varios: string): string {
  return `${formatarNumero(n)} ${n === 1 ? um : varios}`;
}
