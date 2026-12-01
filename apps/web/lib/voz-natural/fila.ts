/** Quantos trechos ficam prontos na frente do que está tocando. */
export const ADIANTAR = 2;

/** Identifica o áudio de um trecho: muda quando muda a faixa, a voz ou o trecho. */
export const chaveDoTrecho = (faixa: string, voz: string, indice: number) =>
  `${faixa}|${voz}|${indice}`;

/** Ordem de síntese: o trecho que vai tocar e os próximos, sem passar do fim. */
export function planoDeSintese(atual: number, total: number, adiantar = ADIANTAR): number[] {
  const plano: number[] = [];
  for (let i = Math.max(0, atual); i <= atual + adiantar && i < total; i++) plano.push(i);
  return plano;
}

/**
 * Áudios guardados que já não servem: de outra faixa, de outra voz, ou longe do trecho atual.
 * Fica o trecho anterior (para "voltar um trecho" sem esperar) e os adiantados.
 */
export function trechosADescartar(
  guardados: string[],
  faixa: string,
  voz: string,
  atual: number,
  adiantar = ADIANTAR,
): string[] {
  const manter = new Set<string>();
  for (let i = Math.max(0, atual - 1); i <= atual + adiantar; i++)
    manter.add(chaveDoTrecho(faixa, voz, i));
  return guardados.filter((c) => !manter.has(c));
}

/** Acima disto a síntese é mais lenta que a fala por uma margem grande: avisamos a pessoa. */
export const LIMITE_LENTO = 1.5;
/** Só julgamos depois de alguns segundos de áudio (o primeiro trecho costuma ser um título curto). */
export const MINIMO_PARA_JULGAR = 4;

export interface Medida {
  /** Tempo gasto para gerar o áudio, em milissegundos. */
  ms: number;
  /** Duração do áudio gerado, em segundos. */
  segundos: number;
}

/** Fator de tempo real: 1 = leva para gerar o mesmo tempo que leva para ouvir; menor é melhor. */
export function fatorTempoReal(ms: number, segundos: number): number {
  return segundos > 0 ? ms / 1000 / segundos : Infinity;
}

/** "lento" ou "ok" quando já há áudio suficiente para julgar; antes disso, null. */
export function avaliarDesempenho(
  medidas: Medida[],
  limite = LIMITE_LENTO,
  minimo = MINIMO_PARA_JULGAR,
): 'ok' | 'lento' | null {
  const ms = medidas.reduce((s, m) => s + m.ms, 0);
  const segundos = medidas.reduce((s, m) => s + m.segundos, 0);
  if (segundos < minimo) return null;
  return fatorTempoReal(ms, segundos) > limite ? 'lento' : 'ok';
}
