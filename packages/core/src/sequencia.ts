import { plano } from '@back-to-base/data';
import { dataNoFuso, somarDias } from './datas.ts';

export interface Sequencia {
  /** Dias seguidos (no calendário do leitor) com pelo menos um dia do plano concluído. */
  dias: number;
  /** Já concluiu uma leitura hoje. */
  feitaHoje: boolean;
  /** Tinha leituras antes, mas a sequência quebrou (mostrar a mensagem sem culpa). */
  quebrou: boolean;
}

/**
 * Um dia do plano conta na data (no fuso do leitor) em que o ÚLTIMO capítulo dele foi marcado.
 * A sequência segue viva se a última data é hoje ou ontem.
 */
export function calcularSequencia(
  lidoEm: ReadonlyMap<string, string>,
  fuso: string,
  agora: Date,
): Sequencia {
  const datas = new Set<string>();
  for (const d of plano) {
    let ultimo = '';
    let completo = true;
    for (const c of d.chs) {
      const t = lidoEm.get(c);
      if (!t) {
        completo = false;
        break;
      }
      if (t > ultimo) ultimo = t;
    }
    if (completo && ultimo) datas.add(dataNoFuso(new Date(ultimo), fuso));
  }
  const hoje = dataNoFuso(agora, fuso);
  const feitaHoje = datas.has(hoje);
  let cursor = feitaHoje ? hoje : somarDias(hoje, -1);
  let dias = 0;
  while (datas.has(cursor)) {
    dias++;
    cursor = somarDias(cursor, -1);
  }
  return { dias, feitaHoje, quebrou: dias === 0 && datas.size > 0 };
}

export const FRASE_SEQUENCIA_QUEBRADA =
  'Perdeu um dia? Sem culpa. Volta pra casa e segue a trilha.';
export const FRASE_DIA_CONCLUIDO = 'Leitura de hoje feita. O céu celebra cada passo, família.';
