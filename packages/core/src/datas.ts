/** Datas como strings ISO (yyyy-mm-dd), sem depender do fuso da máquina. */

const RE_ISO = /^(\d{4})-(\d{2})-(\d{2})$/;

function paraUTC(iso: string): number {
  const m = RE_ISO.exec(iso);
  if (!m) throw new Error(`Data inválida: ${iso}`);
  return Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
}

function deUTC(ms: number): string {
  return new Date(ms).toISOString().slice(0, 10);
}

/** Data de hoje (yyyy-mm-dd) no fuso indicado. */
export function dataNoFuso(instante: Date, fuso: string): string {
  const partes = new Intl.DateTimeFormat('en-CA', {
    timeZone: fuso,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(instante);
  const get = (t: string) => partes.find((p) => p.type === t)?.value ?? '';
  return `${get('year')}-${get('month')}-${get('day')}`;
}

/** Quantos dias de `de` até `ate` (pode ser negativo). */
export function diasEntre(de: string, ate: string): number {
  return Math.round((paraUTC(ate) - paraUTC(de)) / 86_400_000);
}

export function somarDias(iso: string, n: number): string {
  return deUTC(paraUTC(iso) + n * 86_400_000);
}

/** 0 = domingo ... 6 = sábado. */
export function diaDaSemana(iso: string): number {
  return new Date(paraUTC(iso)).getUTCDay();
}

export function ehDataISO(s: string): boolean {
  return RE_ISO.test(s) && !Number.isNaN(paraUTC(s)) && deUTC(paraUTC(s)) === s;
}
