import { plano, TOTAL_DIAS, type DiaPlano } from '@back-to-base/data';
import { dataNoFuso, diasEntre, somarDias } from './datas.ts';
import { formatarDataExtenso } from './formato.ts';
import { proximoMarco, type ProximoMarco } from './marcos.ts';
import { resumoProgresso, type Lidos, type ResumoProgresso } from './progresso.ts';

export function diaDoPlano(dia: number): DiaPlano {
  const d = plano[dia - 1];
  if (!d) throw new Error(`Dia fora do plano: ${dia}`);
  return d;
}

/** "Gn 8-9 · Sl 3-4". */
export function leituraDoDia(dia: number): string {
  const d = diaDoPlano(dia);
  return `${d.at} · ${d.t2}`;
}

export function diaCompleto(dia: number, lidos: Lidos): boolean {
  return diaDoPlano(dia).chs.every((c) => lidos.has(c));
}

/**
 * D: o primeiro dia do plano, em ordem, com algum capítulo não marcado.
 * Dias posteriores já marcados não contam. null = plano concluído.
 * Só avança quando o leitor marca: o calendário nunca empurra o plano.
 */
export function diaAtual(lidos: Lidos): number | null {
  for (const d of plano) if (d.chs.some((c) => !lidos.has(c))) return d.dia;
  return null;
}

/**
 * DC: dias entre a data de início DO LEITOR e hoje, mais 1.
 * Valor < 1 significa que o plano dele ainda não começou.
 */
export function diaCalendario(hoje: string, dataInicio: string): number {
  return diasEntre(dataInicio, hoje) + 1;
}

/** Data prevista do dia no calendário individual do leitor. */
export function dataPrevista(dataInicio: string, dia: number): string {
  return somarDias(dataInicio, dia - 1);
}

export function mensagemRitmo(D: number, DC: number): string {
  if (DC > D) {
    return `Pelo calendário hoje seria o dia ${Math.min(DC, TOTAL_DIAS)}. Sem pressa: o plano segue de onde você parou.`;
  }
  return 'Você está em dia com o calendário.';
}

export interface EstadoLeitor {
  /** null quando o plano está concluído. */
  D: number | null;
  DC: number;
  comecou: boolean;
  concluido: boolean;
  /** Mensagem de ritmo ou de início do plano. */
  mensagem: string;
  leituraAtual: string | null;
  dataPrevistaAtual: string | null;
  proximoMarco: ProximoMarco | null;
  progresso: ResumoProgresso;
}

export interface EntradaEstado {
  lidos: Lidos;
  dataInicio: string;
  fuso: string;
  agora: Date;
}

export function estadoLeitor({ lidos, dataInicio, fuso, agora }: EntradaEstado): EstadoLeitor {
  const hoje = dataNoFuso(agora, fuso);
  const D = diaAtual(lidos);
  const DC = diaCalendario(hoje, dataInicio);
  const comecou = DC >= 1;
  const concluido = D === null;
  let mensagem: string;
  if (concluido) mensagem = 'Bíblia completa. Que caminhada, família!';
  else if (!comecou) mensagem = `Seu plano começa em ${formatarDataExtenso(dataInicio)}.`;
  else mensagem = mensagemRitmo(D, DC);
  return {
    D,
    DC,
    comecou,
    concluido,
    mensagem,
    leituraAtual: D === null ? null : leituraDoDia(D),
    dataPrevistaAtual: D === null ? null : dataPrevista(dataInicio, D),
    proximoMarco: D === null ? null : proximoMarco(D),
    progresso: resumoProgresso(lidos),
  };
}
