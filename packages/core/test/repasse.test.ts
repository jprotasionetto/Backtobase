import { describe, expect, it } from 'vitest';
import {
  calcularPagamento,
  campoCsv,
  errosDaConta,
  fecharMes,
  formatarReais,
  mascararCep,
  mascararCnpj,
  mascararPix,
  mascararTelefone,
  mesDeCompetencia,
  mesmaRazaoSocial,
  mesSeguinte,
  montarCsv,
  normalizarPix,
  normalizarRazaoSocial,
  parte,
  prazoDoRepasse,
  reaisCsv,
  validarCnpj,
  validarTelefone,
  type StatusRepasseIgreja,
} from '../src/index.ts';

const REGRAS = { taxaPct: 3.49, taxaFixaCentavos: 39, impostosPct: 6, igrejaPct: 30 };

describe('CNPJ', () => {
  it('aceita CNPJ com dígitos certos, com ou sem máscara', () => {
    expect(validarCnpj('11.222.333/0001-81')).toBe(true);
    expect(validarCnpj('11222333000181')).toBe(true);
    expect(validarCnpj('00.000.000/0001-91')).toBe(true);
  });
  it('recusa dígito errado, tamanho errado e sequência repetida', () => {
    expect(validarCnpj('11.222.333/0001-82')).toBe(false);
    expect(validarCnpj('1122233300018')).toBe(false);
    expect(validarCnpj('11111111111111')).toBe(false);
    expect(validarCnpj('')).toBe(false);
  });
  it('aceita o CNPJ alfanumérico (exemplo oficial da Receita)', () => {
    expect(validarCnpj('12.ABC.345/01DE-35')).toBe(true);
    expect(validarCnpj('12.ABC.345/01DE-36')).toBe(false);
  });
  it('máscara acompanha a digitação', () => {
    expect(mascararCnpj('11222')).toBe('11.222');
    expect(mascararCnpj('11222333000181')).toBe('11.222.333/0001-81');
    expect(mascararCnpj('11.222.333/0001-81999')).toBe('11.222.333/0001-81');
  });
});

describe('telefone, CEP e chave PIX', () => {
  it('máscaras', () => {
    expect(mascararCep('77001000')).toBe('77001-000');
    expect(mascararTelefone('63999990000')).toBe('(63) 99999-0000');
    expect(mascararTelefone('6332220000')).toBe('(63) 3222-0000');
    expect(mascararTelefone('+55 63 99999-0000')).toBe('(63) 99999-0000');
    expect(mascararPix('aleatoria', '123E4567E89B12D3A456426614174000')).toBe(
      '123e4567-e89b-12d3-a456-426614174000',
    );
  });
  it('telefone exige DDD e formato de celular ou fixo', () => {
    expect(validarTelefone('(63) 99999-0000')).toBe(true);
    expect(validarTelefone('(63) 3222-0000')).toBe(true);
    expect(validarTelefone('(03) 99999-0000')).toBe(false);
    expect(validarTelefone('99999-0000')).toBe(false);
  });
  it('chave aleatória é um UUID', () => {
    expect(normalizarPix('aleatoria', '123e4567-e89b-12d3-a456-426614174000')).toBe(
      '123e4567-e89b-12d3-a456-426614174000',
    );
    expect(normalizarPix('aleatoria', '123e4567')).toBeNull();
  });
  it('chave de telefone é celular com +55', () => {
    expect(normalizarPix('telefone', '(63) 99999-0000')).toBe('+5563999990000');
    expect(normalizarPix('telefone', '(63) 3222-0000')).toBeNull();
  });
  it('chave CNPJ precisa ser o CNPJ da própria igreja', () => {
    expect(normalizarPix('cnpj', '11.222.333/0001-81', '11222333000181')).toBe('11222333000181');
    expect(normalizarPix('cnpj', '11.222.333/0001-81', '00000000000191')).toBeNull();
    expect(normalizarPix('cnpj', '11.222.333/0001-82')).toBeNull();
  });
});

describe('razão social e conta', () => {
  it('ignora acentos, maiúsculas e pontuação', () => {
    expect(normalizarRazaoSocial('  Igreja Batista  Central de Palmas. ')).toBe(
      'IGREJA BATISTA CENTRAL DE PALMAS',
    );
    expect(
      mesmaRazaoSocial('Associação Evangélica Água Viva', 'ASSOCIACAO EVANGELICA AGUA VIVA'),
    ).toBe(true);
    expect(mesmaRazaoSocial('Igreja A', 'Igreja B')).toBe(false);
    expect(mesmaRazaoSocial('', '')).toBe(false);
  });
  it('formato da conta corrente', () => {
    expect(
      errosDaConta({ banco_codigo: '001', agencia: '1234', conta: '56789', digito: 'X' }),
    ).toEqual([]);
    expect(
      errosDaConta({ banco_codigo: '1', agencia: '12', conta: '', digito: '10' }),
    ).toHaveLength(4);
  });
});

describe('cálculo de cada pagamento', () => {
  it('parcela de R$ 14,99 no cartão recorrente', () => {
    // taxa: 1499 x 3,49% = 52,3151 -> 52, mais 39 fixos = 91; impostos: 1499 x 6% = 89,94 -> 90
    expect(calcularPagamento(1499, REGRAS)).toEqual({
      bruto: 1499,
      taxa: 91,
      impostos: 90,
      liquido: 1318,
      igreja: 395, // 1318 x 30% = 395,4
    });
  });
  it('R$ 149,90 à vista no PIX', () => {
    const r = calcularPagamento(14990, { ...REGRAS, taxaPct: 0.99, taxaFixaCentavos: 0 });
    expect(r).toEqual({ bruto: 14990, taxa: 148, impostos: 899, liquido: 13943, igreja: 4183 });
    expect(r.taxa + r.impostos + r.liquido).toBe(r.bruto);
  });
  it('meio centavo arredonda para cima', () => {
    expect(parte(50, 100)).toBe(1); // 0,5 centavo
    expect(parte(49, 100)).toBe(0);
    expect(parte(1000, 3000)).toBe(300);
  });
  it('percentuais configuráveis e líquido nunca negativo', () => {
    expect(
      calcularPagamento(1000, { taxaPct: 0, taxaFixaCentavos: 0, impostosPct: 0, igrejaPct: 30 })
        .igreja,
    ).toBe(300);
    const r = calcularPagamento(30, { ...REGRAS, taxaFixaCentavos: 100 });
    expect(r).toMatchObject({ taxa: 30, impostos: 0, liquido: 0, igreja: 0 });
    expect(() => calcularPagamento(14.99, REGRAS)).toThrow();
  });
});

describe('mês de competência e prazo', () => {
  it('usa o fuso de Brasília', () => {
    expect(mesDeCompetencia('2026-12-15T12:00:00Z')).toBe('2026-12');
    // 1h da manhã de 1º de janeiro em UTC ainda é 31 de dezembro em Brasília
    expect(mesDeCompetencia('2027-01-01T01:00:00Z')).toBe('2026-12');
    expect(mesDeCompetencia('2027-01-01T04:00:00Z')).toBe('2027-01');
  });
  it('mês seguinte vira o ano', () => {
    expect(mesSeguinte('2026-11')).toBe('2026-12');
    expect(mesSeguinte('2026-12')).toBe('2027-01');
  });
  it('10º dia útil do mês seguinte', () => {
    // janeiro de 2027 começa numa sexta: 1, 4-8, 11-14 -> dia 14
    expect(prazoDoRepasse('2026-12')).toBe('2027-01-14');
    // dezembro de 2026 começa numa terça: 1-4, 7-11, 14 -> dia 14
    expect(prazoDoRepasse('2026-11')).toBe('2026-12-14');
  });
});

describe('fechamento mensal', () => {
  const base = { estornos: 0, saldoAnterior: 0, minimoCentavos: 5000 };
  it('retido: nada é pago e o valor acumula', () => {
    expect(fecharMes({ ...base, parteDoMes: 7900, statusIgreja: 'retido' })).toEqual({
      devido: 7900,
      aPagar: 0,
      saldoFinal: 7900,
      status: 'retido',
    });
  });
  it('bloqueado: acumula sem pagar', () => {
    expect(
      fecharMes({ ...base, parteDoMes: 7900, saldoAnterior: 100, statusIgreja: 'bloqueado' }),
    ).toEqual({ devido: 8000, aPagar: 0, saldoFinal: 8000, status: 'bloqueado' });
  });
  it('liberado e acima do mínimo: paga tudo', () => {
    expect(fecharMes({ ...base, parteDoMes: 7900, statusIgreja: 'liberado' })).toEqual({
      devido: 7900,
      aPagar: 7900,
      saldoFinal: 0,
      status: 'a_pagar',
    });
  });
  it('abaixo do mínimo acumula e paga quando alcança', () => {
    const m1 = fecharMes({ ...base, parteDoMes: 2000, statusIgreja: 'liberado' });
    expect(m1).toMatchObject({ aPagar: 0, saldoFinal: 2000, status: 'acumulado' });
    const m2 = fecharMes({
      ...base,
      parteDoMes: 2000,
      saldoAnterior: m1.saldoFinal,
      statusIgreja: 'liberado',
    });
    expect(m2).toMatchObject({ aPagar: 0, saldoFinal: 4000, status: 'acumulado' });
    const m3 = fecharMes({
      ...base,
      parteDoMes: 2000,
      saldoAnterior: m2.saldoFinal,
      statusIgreja: 'liberado',
    });
    expect(m3).toEqual({ devido: 6000, aPagar: 6000, saldoFinal: 0, status: 'a_pagar' });
  });
  it('exatamente o mínimo já paga', () => {
    expect(fecharMes({ ...base, parteDoMes: 5000, statusIgreja: 'liberado' }).status).toBe(
      'a_pagar',
    );
  });
  it('meses retidos são pagos no primeiro repasse liberado', () => {
    let saldo = 0;
    const meses: [number, StatusRepasseIgreja][] = [
      [3950, 'retido'],
      [3950, 'retido'],
      [7900, 'liberado'],
    ];
    const pagos = meses.map(([parteDoMes, statusIgreja]) => {
      const r = fecharMes({ ...base, parteDoMes, saldoAnterior: saldo, statusIgreja });
      saldo = r.saldoFinal;
      return r.aPagar;
    });
    expect(pagos).toEqual([0, 0, 15800]);
    expect(saldo).toBe(0);
  });
  it('estorno de mês já fechado desconta no fechamento seguinte', () => {
    const r = fecharMes({ ...base, parteDoMes: 7900, estornos: 395, statusIgreja: 'liberado' });
    expect(r).toEqual({ devido: 7505, aPagar: 7505, saldoFinal: 0, status: 'a_pagar' });
  });
  it('estorno maior que o mês deixa saldo negativo para o mês seguinte', () => {
    const r = fecharMes({ ...base, parteDoMes: 0, estornos: 395, statusIgreja: 'liberado' });
    expect(r).toEqual({ devido: -395, aPagar: 0, saldoFinal: -395, status: 'acumulado' });
    const seguinte = fecharMes({
      ...base,
      parteDoMes: 7900,
      saldoAnterior: r.saldoFinal,
      statusIgreja: 'liberado',
    });
    expect(seguinte.aPagar).toBe(7505);
  });
});

describe('formatos', () => {
  it('reais', () => {
    expect(formatarReais(1499)).toBe('R$ 14,99');
    expect(formatarReais(17988)).toBe('R$ 179,88');
    expect(formatarReais(123456789)).toBe('R$ 1.234.567,89');
    expect(formatarReais(-250)).toBe('-R$ 2,50');
    expect(reaisCsv(1499)).toBe('14,99');
    expect(reaisCsv(-5)).toBe('-0,05');
  });
  it('CSV com ponto e vírgula, aspas e proteção contra fórmula', () => {
    expect(campoCsv('Igreja "Viva"; sede')).toBe('"Igreja ""Viva""; sede"');
    expect(campoCsv('=SOMA(A1)')).toBe("'=SOMA(A1)");
    expect(campoCsv(null)).toBe('');
    expect(montarCsv(['a', 'b'], [['x', 1]])).toBe('a;b\r\nx;1\r\n');
  });
});
