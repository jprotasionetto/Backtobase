import { describe, expect, it } from 'vitest';
import {
  calcularExemplo,
  contarPalavras,
  converterUnidade,
  dataDoConteudo,
  destaqueDoSalmo,
  diaDoAno,
  diariaPadrao,
  dividirEmPartes,
  EXEMPLOS_CALCULADORA,
  formatarMedida,
  PROVERBIO_DESTAQUE,
  proverbioDoDia,
  refProverbio,
  refSalmo,
  rotuloSalmo,
  SALARIO_MINIMO_REAIS,
  SALMO_SEQUENCIA,
  salmoDoDia,
  salmosEm30Dias,
  sequenciaAvulsa,
  UNIDADES,
  unidadePorId,
} from '../src/index.ts';

describe('Provérbio do dia', () => {
  it('no dia 1 de qualquer mês é o capítulo 1', () => {
    for (let ano = 2026; ano <= 2029; ano++)
      for (let mes = 1; mes <= 12; mes++) {
        const iso = `${ano}-${String(mes).padStart(2, '0')}-01`;
        expect(proverbioDoDia(iso).capitulo).toBe(1);
        expect(proverbioDoDia(iso).destaque).toEqual({ de: 7, ate: 7 });
      }
  });
  it('capítulo = dia do mês', () => {
    expect(proverbioDoDia('2026-12-17').capitulo).toBe(17);
    expect(proverbioDoDia('2026-12-31')).toEqual({
      capitulo: 31,
      destaque: { de: 30, ate: 30 },
      tambem: [],
    });
  });
  it('mês de 30 dias: no dia 30 oferece também o 31', () => {
    expect(proverbioDoDia('2026-11-30').tambem).toEqual([31]);
    expect(proverbioDoDia('2026-11-29').tambem).toEqual([]);
  });
  it('fevereiro: no último dia oferece os capítulos que faltam', () => {
    expect(proverbioDoDia('2027-02-28').tambem).toEqual([29, 30, 31]);
    expect(proverbioDoDia('2027-02-27').tambem).toEqual([]);
    expect(proverbioDoDia('2028-02-29').tambem).toEqual([30, 31]);
    expect(proverbioDoDia('2028-02-28').tambem).toEqual([]);
  });
  it('tem destaque para os 31 capítulos', () => {
    expect(Object.keys(PROVERBIO_DESTAQUE)).toHaveLength(31);
    expect(PROVERBIO_DESTAQUE[3]).toEqual({ de: 5, ate: 6 });
  });
});

describe('Salmo do dia', () => {
  it('a sequência tem 160 leituras: 149 salmos e o 119 em 11 partes', () => {
    expect(SALMO_SEQUENCIA).toHaveLength(160);
    const partes = SALMO_SEQUENCIA.filter((l) => l.salmo === 119);
    expect(partes).toHaveLength(11);
    expect(partes[0]).toMatchObject({ de: 1, ate: 16 });
    expect(partes[10]).toMatchObject({ de: 161, ate: 176 });
    expect(new Set(SALMO_SEQUENCIA.map((l) => l.salmo)).size).toBe(150);
    expect(SALMO_SEQUENCIA.map((l) => l.ordem)).toEqual(
      Array.from({ length: 160 }, (_, i) => i + 1),
    );
  });
  it('item = ((dia do ano - 1) mod 160) + 1', () => {
    expect(diaDoAno('2026-01-01')).toBe(1);
    expect(diaDoAno('2026-12-31')).toBe(365);
    expect(diaDoAno('2028-12-31')).toBe(366);
    expect(salmoDoDia('2026-01-01')).toMatchObject({ ordem: 1, salmo: 1 });
    expect(salmoDoDia('2026-01-23')).toMatchObject({ ordem: 23, salmo: 23 });
    // dia 119 do ano: primeira parte do 119; dia 129: a última; dia 130: Salmo 120.
    expect(rotuloSalmo(salmoDoDia('2026-04-29'))).toBe('Salmo 119.1-16');
    expect(rotuloSalmo(salmoDoDia('2026-05-09'))).toBe('Salmo 119.161-176');
    expect(rotuloSalmo(salmoDoDia('2026-05-10'))).toBe('Salmo 120');
    expect(salmoDoDia('2026-06-09')).toMatchObject({ ordem: 160, salmo: 150 });
    expect(salmoDoDia('2026-06-10')).toMatchObject({ ordem: 1, salmo: 1 });
  });
  it('a mesma data dá o mesmo salmo para todos, em qualquer fuso do aparelho', () => {
    // 23h em São Paulo do dia 1º e 2h em Lisboa do dia 2 são o mesmo instante.
    const instante = new Date('2026-12-02T02:00:00Z');
    expect(dataDoConteudo(instante)).toBe('2026-12-01');
    expect(salmoDoDia(dataDoConteudo(instante))).toEqual(salmoDoDia('2026-12-01'));
    expect(proverbioDoDia(dataDoConteudo(instante)).capitulo).toBe(1);
    // Passou da meia-noite em São Paulo: vira para todos juntos.
    expect(dataDoConteudo(new Date('2026-12-02T03:00:00Z'))).toBe('2026-12-02');
  });
  it('destaque padrão: os dois primeiros versículos do salmo ou da parte', () => {
    expect(destaqueDoSalmo({ ordem: 23, salmo: 23 })).toEqual({ de: 1, ate: 2 });
    expect(destaqueDoSalmo({ ordem: 120, salmo: 119, de: 17, ate: 32 })).toEqual({
      de: 17,
      ate: 18,
    });
  });
  it('referências guardadas', () => {
    expect(refSalmo({ ordem: 23, salmo: 23 })).toBe('Sl.23');
    expect(refSalmo({ ordem: 119, salmo: 119, de: 1, ate: 16 })).toBe('Sl.119.1-16');
    expect(refProverbio(3)).toBe('Pv.3');
  });
});

describe('Salmos em 30 dias', () => {
  it('cinco salmos por dia: dia, +30, +60, +90, +120', () => {
    expect(salmosEm30Dias('2026-12-01').salmos).toEqual([1, 31, 61, 91, 121]);
    expect(salmosEm30Dias('2026-12-29').salmos).toEqual([29, 59, 89, 119, 149]);
    expect(salmosEm30Dias('2026-12-30').salmos).toEqual([30, 60, 90, 120, 150]);
  });
  it('em 30 dias passa pelos 150, uma vez cada', () => {
    const todos = Array.from(
      { length: 30 },
      (_, i) => salmosEm30Dias(`2026-11-${String(i + 1).padStart(2, '0')}`).salmos,
    ).flat();
    expect([...todos].sort((a, b) => a - b)).toEqual(Array.from({ length: 150 }, (_, i) => i + 1));
  });
  it('dia 31 não tem leitura nova; fevereiro oferece o que falta no último dia', () => {
    expect(salmosEm30Dias('2026-12-31')).toEqual({ salmos: [], tambem: [] });
    expect(salmosEm30Dias('2027-02-28').tambem).toEqual([
      29, 59, 89, 119, 149, 30, 60, 90, 120, 150,
    ]);
    expect(salmosEm30Dias('2026-11-30').tambem).toEqual([]);
  });
});

describe('Sequência das leituras avulsas', () => {
  it('conta dias seguidos até hoje ou ontem', () => {
    expect(sequenciaAvulsa([], '2026-12-10')).toEqual({ dias: 0, feitaHoje: false });
    expect(sequenciaAvulsa(['2026-12-08', '2026-12-09', '2026-12-10'], '2026-12-10')).toEqual({
      dias: 3,
      feitaHoje: true,
    });
    expect(sequenciaAvulsa(['2026-12-08', '2026-12-09'], '2026-12-10')).toEqual({
      dias: 2,
      feitaHoje: false,
    });
    expect(sequenciaAvulsa(['2026-12-07'], '2026-12-10').dias).toBe(0);
    expect(sequenciaAvulsa(['2026-11-30', '2026-12-01'], '2026-12-01').dias).toBe(2);
  });
});

describe('Imagem com versículo: limite de palavras', () => {
  const palavras = (n: number) => Array.from({ length: n }, (_, i) => `p${i + 1}`).join(' ');
  it('até 60 palavras fica numa imagem', () => {
    expect(contarPalavras('  O SENHOR é meu pastor,  nada me faltará. ')).toBe(8);
    expect(contarPalavras('')).toBe(0);
    expect(dividirEmPartes(palavras(60))).toHaveLength(1);
    expect(dividirEmPartes('')).toEqual([]);
  });
  it('acima disso divide em partes de até 60, sem perder palavra', () => {
    for (const n of [61, 100, 120, 121, 250]) {
      const partes = dividirEmPartes(palavras(n));
      expect(partes).toHaveLength(Math.ceil(n / 60));
      for (const p of partes) expect(contarPalavras(p)).toBeLessThanOrEqual(60);
      expect(partes.join(' ')).toBe(palavras(n));
    }
  });
  it('prefere cortar depois de pontuação', () => {
    const a = `${palavras(33)}.`;
    const texto = `${a} ${palavras(37)}`;
    expect(dividirEmPartes(texto)[0]).toBe(a);
  });
});

describe('Calculadora bíblica', () => {
  const perto = (v: number, esperado: number, casas = 2) => expect(v).toBeCloseTo(esperado, casas);
  it('converte para o sistema métrico e de volta', () => {
    perto(converterUnidade(1, 'covado', 'cm').valor, 44.5);
    perto(converterUnidade(100, 'cm', 'covado').valor, 2.247, 3);
    perto(converterUnidade(1, 'talento-peso', 'kg').valor, 34.2);
    perto(converterUnidade(1, 'kg', 'siclo').valor, 87.72);
    perto(converterUnidade(1, 'bato', 'l').valor, 22);
    perto(converterUnidade(1, 'caminho-sabado', 'm').valor, 890);
    perto(converterUnidade(8, 'estadio', 'milha').valor, 1);
    const ida = converterUnidade(7, 'efa', 'l-secos').valor;
    perto(converterUnidade(ida, 'l-secos', 'efa').valor, 7);
  });
  it('mostra a faixa quando os estudiosos divergem', () => {
    const c = converterUnidade(1, 'covado', 'cm');
    perto(c.min ?? 0, 44);
    perto(c.max ?? 0, 46);
    expect(converterUnidade(2, 'm', 'cm')).toEqual({ valor: 200 });
    const volta = converterUnidade(1, 'm', 'covado');
    expect(volta.min ?? 0).toBeLessThan(volta.valor);
    expect(volta.max ?? 0).toBeGreaterThan(volta.valor);
  });
  it('moedas: reais pela diária (salário mínimo dividido por 22)', () => {
    perto(diariaPadrao(), SALARIO_MINIMO_REAIS / 22);
    perto(diariaPadrao(2200), 100);
    perto(converterUnidade(1, 'denario', 'real').valor, SALARIO_MINIMO_REAIS / 22);
    perto(converterUnidade(1, 'denario', 'real', { diaria: 100 }).valor, 100);
    perto(converterUnidade(2, 'lepto', 'real', { diaria: 128 }).valor, 2);
    perto(converterUnidade(1, 'talento-moeda', 'real', { diaria: 100 }).valor, 600_000);
    perto(converterUnidade(300, 'real', 'denario', { diaria: 100 }).valor, 3);
    perto(converterUnidade(1, 'estater', 'dracma').valor, 4);
    perto(converterUnidade(1, 'mina-moeda', 'dracma').valor, 100);
    perto(converterUnidade(1, 'quadrante', 'lepto').valor, 2);
    perto(converterUnidade(1, 'denario', 'asse').valor, 16);
    perto(converterUnidade(1, 'didracma', 'dia-trabalho').valor, 2);
  });
  it('recusa misturar categorias', () => {
    expect(() => converterUnidade(1, 'covado', 'kg')).toThrow();
    expect(() => converterUnidade(1, 'nada', 'kg')).toThrow();
  });
  it('toda unidade bíblica tem nome original e referência; ids únicos', () => {
    expect(new Set(UNIDADES.map((u) => u.id)).size).toBe(UNIDADES.length);
    for (const u of UNIDADES.filter((x) => !x.atual)) {
      expect(u.original, u.id).toBeTruthy();
      expect(u.exemplo, u.id).toBeTruthy();
      if (u.min !== undefined && u.max !== undefined) {
        expect(u.min, u.id).toBeLessThanOrEqual(u.valor);
        expect(u.max, u.id).toBeGreaterThanOrEqual(u.valor);
      }
    }
    expect(UNIDADES.filter((u) => !u.atual)).toHaveLength(34);
  });
  it('exemplos de 1 clique', () => {
    const por = (id: string, diaria = 100) => {
      const e = EXEMPLOS_CALCULADORA.find((x) => x.id === id);
      if (!e) throw new Error(id);
      return calcularExemplo(e, { diaria });
    };
    expect(EXEMPLOS_CALCULADORA).toHaveLength(8);
    for (const e of EXEMPLOS_CALCULADORA)
      for (const m of e.medidas)
        for (const p of [...m.parcelas, ...(m.ate ?? []), ...m.para.map((u) => ({ unidade: u }))])
          expect(unidadePorId(p.unidade), `${e.id}: ${p.unidade}`).toBeDefined();
    const arca = por('arca').map((m) => m.resultados[0]?.de.valor ?? 0);
    perto(arca[0] ?? 0, 133.5);
    perto(arca[1] ?? 0, 22.25);
    perto(arca[2] ?? 0, 13.35);
    perto(por('golias')[0]?.resultados[0]?.de.valor ?? 0, 2.892, 3);
    perto(por('emaus')[0]?.resultados[0]?.de.valor ?? 0, 11.1);
    const cana = por('cana')[0]?.resultados[0];
    perto(cana?.de.valor ?? 0, 78);
    perto(cana?.ate?.valor ?? 0, 117);
    perto(por('salomao')[0]?.resultados[0]?.de.valor ?? 0, 22777.2, 1);
    perto(por('viuva', 128)[0]?.resultados[0]?.de.valor ?? 0, 2);
    perto(por('mana')[0]?.resultados[0]?.de.valor ?? 0, 2.2);
    const trinta = por('trinta-moedas')[0]?.resultados ?? [];
    perto(trinta[0]?.de.valor ?? 0, 120);
    perto(trinta[1]?.de.valor ?? 0, 12_000);
  });
  it('formata em português', () => {
    expect(formatarMedida(133.5)).toBe('134');
    expect(formatarMedida(22.25)).toBe('22,3');
    expect(formatarMedida(2.892)).toBe('2,89');
    expect(formatarMedida(0.0156)).toBe('0,0156');
    expect(formatarMedida(22777.2)).toBe('22.777');
    expect(formatarMedida(73.68, true).replace(/\s/g, ' ')).toBe('R$ 73,68');
  });
});
