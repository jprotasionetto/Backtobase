import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { estadoLeitor, leituraDoDia, type Lidos } from '../src/index.ts';

const exp = JSON.parse(
  readFileSync(new URL('../../../migration/export-atual.json', import.meta.url), 'utf8'),
) as {
  progresso: { lidos: Record<string, number[]> };
};
const lidos: Lidos = new Set(
  Object.entries(exp.progresso.lidos).flatMap(([ab, cs]) => cs.map((c) => `${ab}.${c}`)),
);

describe('teste de aceitação (export-atual.json em 30/11/2026)', () => {
  // 30/11/2026 ao meio-dia em Araguaína (UTC-3).
  const e = estadoLeitor({
    lidos,
    dataInicio: '2026-10-15',
    fuso: 'America/Araguaina',
    agora: new Date('2026-11-30T15:00:00Z'),
  });
  it('D = 4 (Gn 8-9 · Sl 3-4)', () => {
    expect(e.D).toBe(4);
    expect(leituraDoDia(4)).toBe('Gn 8-9 · Sl 3-4');
  });
  it('DC = 47', () => expect(e.DC).toBe(47));
  it('T = 14, 1,2%, faltam 1175', () => {
    expect(e.progresso.total).toBe(14);
    expect(e.progresso.percentualTexto).toBe('1,2%');
    expect(e.progresso.faltam).toBe(1175);
  });
  it('próximo marco: fim de Gênesis em 21 leituras', () =>
    expect(e.proximoMarco?.texto).toBe('fim de Gênesis em 21 leituras'));
  it('mensagem de ritmo sem cobrança', () =>
    expect(e.mensagem).toBe(
      'Pelo calendário hoje seria o dia 47. Sem pressa: o plano segue de onde você parou.',
    ));
});
