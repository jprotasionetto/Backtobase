/**
 * Salmo do dia e Provérbio do dia: o mesmo conteúdo para todos na mesma data.
 * A data é sempre a do fuso de São Paulo, para a igreja comentar a mesma passagem.
 * Tudo aqui é puro: recebe a data (yyyy-mm-dd) e devolve a leitura.
 */
import { dataNoFuso, diasEntre, somarDias } from './datas.ts';

export const FUSO_CONTEUDO_DO_DIA = 'America/Sao_Paulo';

/** Data de hoje (yyyy-mm-dd) em São Paulo. */
export const dataDoConteudo = (agora: Date): string => dataNoFuso(agora, FUSO_CONTEUDO_DO_DIA);

const partesDaData = (iso: string) => {
  const [ano = 0, mes = 1, dia = 1] = iso.split('-').map(Number);
  return { ano, mes, dia };
};

/** 1 a 366. */
export const diaDoAno = (iso: string): number => diasEntre(`${iso.slice(0, 4)}-01-01`, iso) + 1;

export function diasNoMes(iso: string): number {
  const { ano, mes } = partesDaData(iso);
  return new Date(Date.UTC(ano, mes, 0)).getUTCDate();
}

/* ------------------------------------------------------------------ Provérbios */

export const CAPITULOS_PROVERBIOS = 31;

export interface FaixaVersos {
  de: number;
  ate: number;
}

/** Versículo de destaque de cada capítulo de Provérbios (lista do dono do produto). */
export const PROVERBIO_DESTAQUE: Readonly<Record<number, FaixaVersos>> = {
  1: { de: 7, ate: 7 },
  2: { de: 6, ate: 6 },
  3: { de: 5, ate: 6 },
  4: { de: 23, ate: 23 },
  5: { de: 21, ate: 21 },
  6: { de: 6, ate: 6 },
  7: { de: 2, ate: 2 },
  8: { de: 17, ate: 17 },
  9: { de: 10, ate: 10 },
  10: { de: 12, ate: 12 },
  11: { de: 25, ate: 25 },
  12: { de: 25, ate: 25 },
  13: { de: 20, ate: 20 },
  14: { de: 12, ate: 12 },
  15: { de: 1, ate: 1 },
  16: { de: 3, ate: 3 },
  17: { de: 17, ate: 17 },
  18: { de: 10, ate: 10 },
  19: { de: 21, ate: 21 },
  20: { de: 7, ate: 7 },
  21: { de: 21, ate: 21 },
  22: { de: 6, ate: 6 },
  23: { de: 26, ate: 26 },
  24: { de: 16, ate: 16 },
  25: { de: 11, ate: 11 },
  26: { de: 20, ate: 20 },
  27: { de: 17, ate: 17 },
  28: { de: 13, ate: 13 },
  29: { de: 25, ate: 25 },
  30: { de: 5, ate: 5 },
  31: { de: 30, ate: 30 },
};

export interface ProverbioDoDia {
  /** Capítulo do dia = dia do mês. */
  capitulo: number;
  destaque: FaixaVersos;
  /**
   * Capítulos que o mês não alcança, oferecidos no último dia ("Ler também o 31";
   * em fevereiro, os que faltam até o 31).
   */
  tambem: number[];
}

export function proverbioDoDia(iso: string): ProverbioDoDia {
  const { dia } = partesDaData(iso);
  const ultimo = diasNoMes(iso);
  const tambem: number[] = [];
  if (dia === ultimo) for (let c = dia + 1; c <= CAPITULOS_PROVERBIOS; c++) tambem.push(c);
  return { capitulo: dia, destaque: PROVERBIO_DESTAQUE[dia] ?? { de: 1, ate: 1 }, tambem };
}

/* ------------------------------------------------------------------ Salmos */

export interface LeituraSalmo {
  /** Posição na sequência (1 a 160). */
  ordem: number;
  salmo: number;
  /** Só nas partes do Salmo 119. */
  de?: number;
  ate?: number;
}

export const VERSOS_SALMO_119 = 176;
const PARTE_119 = 16;

/**
 * Sequência fixa de 160 leituras: Salmos 1 a 150 em ordem, com o 119 em 11 partes de
 * 16 versículos (duas estrofes do alfabeto hebraico cada).
 */
export const SALMO_SEQUENCIA: readonly LeituraSalmo[] = (() => {
  const itens: LeituraSalmo[] = [];
  for (let s = 1; s <= 150; s++) {
    if (s !== 119) {
      itens.push({ ordem: itens.length + 1, salmo: s });
      continue;
    }
    for (let de = 1; de <= VERSOS_SALMO_119; de += PARTE_119)
      itens.push({ ordem: itens.length + 1, salmo: s, de, ate: de + PARTE_119 - 1 });
  }
  return itens;
})();

/** Leitura do dia = item ((dia do ano - 1) mod 160) + 1. */
export function salmoDoDia(iso: string): LeituraSalmo {
  const i = (diaDoAno(iso) - 1) % SALMO_SEQUENCIA.length;
  return SALMO_SEQUENCIA[i] as LeituraSalmo;
}

/** Destaque padrão: os dois primeiros versículos do salmo (ou da parte do 119). */
export function destaqueDoSalmo(l: LeituraSalmo): FaixaVersos {
  const de = l.de ?? 1;
  return { de, ate: de + 1 };
}

export const rotuloSalmo = (l: LeituraSalmo): string =>
  l.de && l.ate ? `Salmo ${l.salmo}.${l.de}-${l.ate}` : `Salmo ${l.salmo}`;

export interface SalmosEm30Dias {
  /** Cinco salmos: dia, dia+30, dia+60, dia+90 e dia+120 (o 119 entra inteiro). */
  salmos: number[];
  /** No último dia de um mês curto (fevereiro): os salmos dos dias que o mês não alcança. */
  tambem: number[];
}

const cincoDoDia = (dia: number) => [0, 30, 60, 90, 120].map((n) => dia + n);

/**
 * "Salmos em 30 dias". No dia 31 não há leitura nova (os 150 já foram lidos): devolve
 * `salmos` vazio e a tela mostra o salmo da sequência comum.
 */
export function salmosEm30Dias(iso: string): SalmosEm30Dias {
  const { dia } = partesDaData(iso);
  if (dia > 30) return { salmos: [], tambem: [] };
  const ultimo = diasNoMes(iso);
  const tambem: number[] = [];
  if (dia === ultimo) for (let d = dia + 1; d <= 30; d++) tambem.push(...cincoDoDia(d));
  return { salmos: cincoDoDia(dia), tambem };
}

/* ------------------------------------------------------------------ Leituras avulsas */

export type TipoAvulsa = 'salmo' | 'proverbio';

/** Referência guardada em leituras avulsas: "Sl.23", "Sl.119.1-16", "Pv.3". */
export const refSalmo = (l: LeituraSalmo): string =>
  l.de && l.ate ? `Sl.${l.salmo}.${l.de}-${l.ate}` : `Sl.${l.salmo}`;
export const refProverbio = (capitulo: number): string => `Pv.${capitulo}`;

export interface SequenciaAvulsa {
  dias: number;
  feitaHoje: boolean;
}

/**
 * Dias seguidos com pelo menos uma leitura avulsa (Salmo ou Provérbio). É separada da
 * sequência do plano anual. Segue viva se a última leitura foi hoje ou ontem.
 */
export function sequenciaAvulsa(datas: Iterable<string>, hoje: string): SequenciaAvulsa {
  const feitas = new Set(datas);
  const feitaHoje = feitas.has(hoje);
  let cursor = feitaHoje ? hoje : somarDias(hoje, -1);
  let dias = 0;
  while (feitas.has(cursor)) {
    dias++;
    cursor = somarDias(cursor, -1);
  }
  return { dias, feitaHoje };
}

/* ------------------------------------------------------------------ Imagem com versículo */

export const LIMITE_PALAVRAS_IMAGEM = 60;

export const contarPalavras = (texto: string): number =>
  texto.trim() ? texto.trim().split(/\s+/).length : 0;

const FIM_DE_FRASE = /[.;:!?”)]$/;

/**
 * Divide um trecho longo em partes de até `limite` palavras, de tamanho parecido,
 * preferindo cortar depois de pontuação.
 */
export function dividirEmPartes(texto: string, limite = LIMITE_PALAVRAS_IMAGEM): string[] {
  const palavras = texto.trim().split(/\s+/).filter(Boolean);
  if (palavras.length <= limite) return palavras.length ? [palavras.join(' ')] : [];
  const n = Math.ceil(palavras.length / limite);
  const partes: string[] = [];
  let inicio = 0;
  for (let p = 1; p <= n; p++) {
    const restantes = n - p;
    if (!restantes) {
      partes.push(palavras.slice(inicio).join(' '));
      break;
    }
    const alvo = inicio + Math.ceil((palavras.length - inicio) / (restantes + 1));
    // O corte precisa deixar o resto caber nas partes que faltam e esta parte no limite.
    const min = Math.max(inicio + 1, palavras.length - restantes * limite);
    const max = Math.min(inicio + limite, palavras.length - restantes);
    let corte = Math.min(Math.max(alvo, min), max);
    for (let d = 0; d <= 8; d++) {
      const antes = corte - d;
      const depois = corte + d;
      if (antes >= min && antes <= max && FIM_DE_FRASE.test(palavras[antes - 1] ?? '')) {
        corte = antes;
        break;
      }
      if (depois >= min && depois <= max && FIM_DE_FRASE.test(palavras[depois - 1] ?? '')) {
        corte = depois;
        break;
      }
    }
    partes.push(palavras.slice(inicio, corte).join(' '));
    inicio = corte;
  }
  return partes;
}
