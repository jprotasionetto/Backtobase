/**
 * Cálculo do repasse às igrejas. Tudo em centavos inteiros e percentuais em centésimos
 * de por cento ("pontos": 30% = 3000), para que a conta feita aqui e a feita no banco
 * (funções bb_parte, bb_calcular_pagamento e repasse_fechar_mes) deem exatamente o mesmo resultado.
 */

/** 3.49 (%) -> 349 pontos. */
export const pontos = (percentual: number) => Math.round(percentual * 100);

/** Parte de um valor, arredondando meio centavo para cima: parte(1499, 349) = 52. */
export function parte(centavos: number, pts: number): number {
  return Math.floor((centavos * pts + 5000) / 10000);
}

export interface RegrasPagamento {
  /** Taxa percentual do meio de pagamento, em % (ex.: 3.49). */
  taxaPct: number;
  /** Taxa fixa do meio de pagamento por cobrança, em centavos. */
  taxaFixaCentavos: number;
  /** Impostos sobre o valor bruto, em %. */
  impostosPct: number;
  /** Parte da igreja sobre o líquido, em % (30). */
  igrejaPct: number;
}
export interface PagamentoCalculado {
  bruto: number;
  taxa: number;
  impostos: number;
  liquido: number;
  /** Parte da igreja (fica com a plataforma quando a pessoa é Fiel individual). */
  igreja: number;
}

/**
 * Líquido = bruto menos a taxa do meio de pagamento e os impostos (os dois sobre o bruto).
 * A igreja recebe o percentual configurado do líquido. O líquido nunca fica negativo.
 */
export function calcularPagamento(brutoCentavos: number, r: RegrasPagamento): PagamentoCalculado {
  if (!Number.isInteger(brutoCentavos) || brutoCentavos < 0)
    throw new Error('O valor bruto precisa ser um número inteiro de centavos.');
  const taxa = Math.min(
    brutoCentavos,
    parte(brutoCentavos, pontos(r.taxaPct)) + r.taxaFixaCentavos,
  );
  const impostos = Math.min(brutoCentavos - taxa, parte(brutoCentavos, pontos(r.impostosPct)));
  const liquido = brutoCentavos - taxa - impostos;
  return {
    bruto: brutoCentavos,
    taxa,
    impostos,
    liquido,
    igreja: parte(liquido, pontos(r.igrejaPct)),
  };
}

/** Mês de competência ("2026-12") de um pagamento, no fuso de Brasília por padrão. */
export function mesDeCompetencia(pagoEm: Date | string, fuso = 'America/Sao_Paulo'): string {
  const d = typeof pagoEm === 'string' ? new Date(pagoEm) : pagoEm;
  const p = new Intl.DateTimeFormat('en-CA', {
    timeZone: fuso,
    year: 'numeric',
    month: '2-digit',
  }).formatToParts(d);
  const ano = p.find((x) => x.type === 'year')?.value ?? '';
  const mes = p.find((x) => x.type === 'month')?.value ?? '';
  return `${ano}-${mes}`;
}

function anoMes(competencia: string): [number, number] {
  const m = /^(\d{4})-(\d{2})/.exec(competencia);
  if (!m) throw new Error('Mês de competência inválido.');
  return [Number(m[1]), Number(m[2])];
}

/** "2026-12" -> "2027-01". */
export function mesSeguinte(competencia: string): string {
  const [a, m] = anoMes(competencia);
  return m === 12 ? `${a + 1}-01` : `${a}-${String(m + 1).padStart(2, '0')}`;
}

/**
 * Prazo do repasse: 10º dia útil do mês seguinte ao da competência (data ISO).
 * Conta de segunda a sexta; feriados não entram na conta (pendência documentada).
 */
export function prazoDoRepasse(competencia: string): string {
  const [a, m] = anoMes(mesSeguinte(competencia));
  let uteis = 0;
  for (let dia = 1; dia <= 28; dia++) {
    const semana = new Date(Date.UTC(a, m - 1, dia)).getUTCDay();
    if (semana !== 0 && semana !== 6) uteis++;
    if (uteis === 10) return `${a}-${String(m).padStart(2, '0')}-${String(dia).padStart(2, '0')}`;
  }
  throw new Error('Mês sem dez dias úteis.');
}

export type StatusRepasseIgreja = 'retido' | 'liberado' | 'bloqueado';
/** Situação do extrato de um mês. `a_pagar` vira `pago` quando o administrador registra o comprovante. */
export type StatusExtrato = 'retido' | 'bloqueado' | 'acumulado' | 'a_pagar' | 'pago';

export interface EntradaFechamento {
  /** Soma da parte da igreja nos pagamentos confirmados do mês. */
  parteDoMes: number;
  /** Parte da igreja em pagamentos de meses já fechados que foram estornados depois. */
  estornos: number;
  /** Saldo que veio do fechamento anterior (retido, bloqueado ou abaixo do mínimo). Pode ser negativo. */
  saldoAnterior: number;
  minimoCentavos: number;
  statusIgreja: StatusRepasseIgreja;
}
export interface ResultadoFechamento {
  /** Saldo anterior + parte do mês - estornos. */
  devido: number;
  /** Valor a transferir neste fechamento. */
  aPagar: number;
  /** O que fica para o fechamento seguinte. */
  saldoFinal: number;
  status: StatusExtrato;
}

/**
 * Fechamento de um mês para uma igreja.
 * - Repasse retido ou bloqueado: nada é pago, o valor acumula.
 * - Liberado: paga tudo o que está acumulado (inclusive os meses retidos) se alcançar o mínimo;
 *   abaixo do mínimo, acumula para o mês seguinte.
 * - Estornos de meses já fechados entram descontando; saldo negativo segue para o mês seguinte.
 */
export function fecharMes(e: EntradaFechamento): ResultadoFechamento {
  const devido = e.saldoAnterior + e.parteDoMes - e.estornos;
  if (e.statusIgreja !== 'liberado')
    return { devido, aPagar: 0, saldoFinal: devido, status: e.statusIgreja };
  if (devido > 0 && devido >= e.minimoCentavos)
    return { devido, aPagar: devido, saldoFinal: 0, status: 'a_pagar' };
  return { devido, aPagar: 0, saldoFinal: devido, status: 'acumulado' };
}

/** 1499 -> "R$ 14,99"; -250 -> "-R$ 2,50". */
export function formatarReais(centavos: number): string {
  const abs = Math.abs(Math.trunc(centavos));
  const inteiro = String(Math.floor(abs / 100)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return `${centavos < 0 ? '-' : ''}R$ ${inteiro},${String(abs % 100).padStart(2, '0')}`;
}

/** Centavos como número decimal para a planilha: 1499 -> "14,99". */
export function reaisCsv(centavos: number): string {
  const abs = Math.abs(Math.trunc(centavos));
  return `${centavos < 0 ? '-' : ''}${Math.floor(abs / 100)},${String(abs % 100).padStart(2, '0')}`;
}

/** Campo de CSV no padrão das planilhas em português: ponto e vírgula e aspas dobradas. */
export function campoCsv(v: string | number | null | undefined): string {
  const s = v === null || v === undefined ? '' : String(v);
  // Texto começando com =, +, - ou @ viraria fórmula na planilha: ganha um apóstrofo na frente.
  const seguro = typeof v === 'string' && /^[=+\-@\t\r]/.test(s) ? `'${s}` : s;
  return /[";\n\r]/.test(seguro) ? `"${seguro.replace(/"/g, '""')}"` : seguro;
}
export function montarCsv(
  cabecalho: string[],
  linhas: (string | number | null | undefined)[][],
): string {
  return [cabecalho, ...linhas].map((l) => l.map(campoCsv).join(';')).join('\r\n') + '\r\n';
}
