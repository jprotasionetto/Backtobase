import {
  livros,
  livrosAT,
  TOTAL_AT,
  TOTAL_CAPITULOS,
  TOTAL_NT,
  type CapId,
} from '@back-to-base/data';
import { formatarDecimal } from './formato.ts';

export type Lidos = ReadonlySet<string>;
export type StatusLivro = 'nao-iniciado' | 'em-andamento' | 'concluido';

export interface ProgressoLivro {
  ab: string;
  lidos: number;
  total: number;
  status: StatusLivro;
}

export interface ResumoProgresso {
  /** T: capítulos marcados. */
  total: number;
  faltam: number;
  /** 0 a 100. */
  percentual: number;
  /** "1,2%". */
  percentualTexto: string;
  at: number;
  nt: number;
  livrosConcluidos: number;
  porLivro: Record<string, ProgressoLivro>;
}

const abAT = new Set(livrosAT.map((l) => l.ab));

export function capId(ab: string, capitulo: number): CapId {
  return `${ab}.${capitulo}`;
}

export function formatarPercentual(total: number): string {
  return `${formatarDecimal((total / TOTAL_CAPITULOS) * 100, 1)}%`;
}

export function resumoProgresso(lidos: Lidos): ResumoProgresso {
  let at = 0;
  let nt = 0;
  let livrosConcluidos = 0;
  const porLivro: Record<string, ProgressoLivro> = {};
  for (const l of livros) {
    let n = 0;
    for (let c = 1; c <= l.caps; c++) if (lidos.has(capId(l.ab, c))) n++;
    if (abAT.has(l.ab)) at += n;
    else nt += n;
    const status: StatusLivro =
      n === 0 ? 'nao-iniciado' : n === l.caps ? 'concluido' : 'em-andamento';
    if (status === 'concluido') livrosConcluidos++;
    porLivro[l.ab] = { ab: l.ab, lidos: n, total: l.caps, status };
  }
  const total = at + nt;
  return {
    total,
    faltam: TOTAL_CAPITULOS - total,
    percentual: (total / TOTAL_CAPITULOS) * 100,
    percentualTexto: formatarPercentual(total),
    at,
    nt,
    livrosConcluidos,
    porLivro,
  };
}

export { TOTAL_AT, TOTAL_NT, TOTAL_CAPITULOS };
