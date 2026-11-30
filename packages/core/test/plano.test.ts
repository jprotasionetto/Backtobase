import { plano } from '@back-to-base/data';
import { describe, expect, it } from 'vitest';
import {
  calcularSequencia,
  dataNoFuso,
  dataPrevista,
  diaAtual,
  diaCalendario,
  estadoLeitor,
  formatarNumero,
  formatarPercentual,
  marcoDoDia,
  mensagemRitmo,
  proximoMarco,
  resumoProgresso,
} from '../src/index.ts';

const todos = new Set(plano.flatMap((d) => d.chs));
const ate = (n: number) => new Set(plano.slice(0, n).flatMap((d) => d.chs));

describe('dia atual (D) só avança marcando', () => {
  it('vazio = dia 1', () => expect(diaAtual(new Set())).toBe(1));
  it('dias posteriores marcados não contam', () => {
    const l = new Set([...ate(2), ...plano[9]!.chs]);
    expect(diaAtual(l)).toBe(3);
  });
  it('tudo marcado = concluído', () => expect(diaAtual(todos)).toBeNull());
  it('dia parcialmente marcado continua atual', () =>
    expect(diaAtual(new Set(['Gn.1', 'Gn.2']))).toBe(1));
});

describe('calendário individual', () => {
  it('DC depende da data de início de cada leitor', () => {
    expect(diaCalendario('2026-11-30', '2026-10-15')).toBe(47);
    expect(diaCalendario('2026-11-30', '2026-11-30')).toBe(1);
    expect(diaCalendario('2026-11-30', '2027-01-01')).toBeLessThan(1);
  });
  it('data prevista = início + dia - 1', () => {
    expect(dataPrevista('2027-01-01', 1)).toBe('2027-01-01');
    expect(dataPrevista('2027-01-01', 365)).toBe('2027-12-31');
  });
  it('antes do início mostra quando começa', () => {
    const e = estadoLeitor({
      lidos: new Set(),
      dataInicio: '2027-01-01',
      fuso: 'America/Araguaina',
      agora: new Date('2026-12-01T12:00:00Z'),
    });
    expect(e.comecou).toBe(false);
    expect(e.mensagem).toBe('Seu plano começa em 1 de janeiro de 2027.');
  });
  it('em dia', () => expect(mensagemRitmo(10, 10)).toBe('Você está em dia com o calendário.'));
  it('fuso America/Araguaina (UTC-3) na virada do dia', () => {
    expect(dataNoFuso(new Date('2026-12-01T02:30:00Z'), 'America/Araguaina')).toBe('2026-11-30');
  });
  it('plano concluído', () => {
    const e = estadoLeitor({
      lidos: todos,
      dataInicio: '2026-10-15',
      fuso: 'America/Araguaina',
      agora: new Date(),
    });
    expect(e.concluido).toBe(true);
    expect(e.progresso.percentualTexto).toBe('100,0%');
  });
});

describe('progresso e marcos', () => {
  it('totais AT/NT e livros', () => {
    const r = resumoProgresso(todos);
    expect([r.at, r.nt, r.livrosConcluidos]).toEqual([929, 260, 66]);
  });
  it('status do livro', () => {
    const r = resumoProgresso(new Set(['Ob.1', 'Gn.1']));
    expect(r.porLivro['Ob']?.status).toBe('concluido');
    expect(r.porLivro['Gn']?.status).toBe('em-andamento');
    expect(r.porLivro['Êx']?.status).toBe('nao-iniciado');
  });
  it('percentual com vírgula', () => {
    expect(formatarPercentual(0)).toBe('0,0%');
    expect(formatarPercentual(595)).toBe('50,0%');
  });
  it('formatar número', () => expect(formatarNumero(1189)).toBe('1.189'));
  it('próximo marco e marco do dia', () => {
    expect(proximoMarco(24)?.texto).toBe('fim de Gênesis na leitura de hoje');
    expect(proximoMarco(25)?.descricao).toBe('fim de Levítico');
    expect(proximoMarco(365)?.descricao).toBe('Bíblia completa');
    expect(marcoDoDia(175)?.descricao).toBe('metade da Bíblia');
  });
  it('marcos batem com o fim dos livros', () => {
    const fim = (dia: number) => plano[dia - 1]!.chs;
    expect(fim(24)).toContain('Gn.50');
    expect(fim(87)).toContain('Dt.34');
    expect(fim(125)).toContain('Jo.21');
    expect(fim(364)).toContain('Ap.22');
  });
});

describe('sequência de dias', () => {
  const fuso = 'America/Araguaina';
  const marcar = (dias: number[], datas: string[]) =>
    new Map(
      dias.flatMap((d, i) => plano[d - 1]!.chs.map((c) => [c, `${datas[i]}T12:00:00Z`] as const)),
    );
  it('conta dias seguidos até hoje', () => {
    const s = calcularSequencia(
      marcar([1, 2, 3], ['2026-11-28', '2026-11-29', '2026-11-30']),
      fuso,
      new Date('2026-11-30T20:00:00Z'),
    );
    expect(s).toEqual({ dias: 3, feitaHoje: true, quebrou: false });
  });
  it('segue viva se a última foi ontem', () => {
    const s = calcularSequencia(
      marcar([1, 2], ['2026-11-28', '2026-11-29']),
      fuso,
      new Date('2026-11-30T20:00:00Z'),
    );
    expect(s.dias).toBe(2);
    expect(s.feitaHoje).toBe(false);
  });
  it('quebrou', () => {
    const s = calcularSequencia(
      marcar([1], ['2026-11-20']),
      fuso,
      new Date('2026-11-30T20:00:00Z'),
    );
    expect(s).toEqual({ dias: 0, feitaHoje: false, quebrou: true });
  });
});
