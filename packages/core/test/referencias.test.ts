import { passagens, plano } from '@back-to-base/data';
import { describe, expect, it } from 'vitest';
import { expandirLeitura, parseReferencia, rotuloReferencia } from '../src/index.ts';

describe('expandir leituras', () => {
  it('Gn 50; Êx 1-2', () =>
    expect(expandirLeitura('Gn 50; Êx 1-2')).toEqual(['Gn.50', 'Êx.1', 'Êx.2']));
  it('todos os 365 dias do plano batem com chs', () => {
    for (const d of plano) expect(expandirLeitura(`${d.at}; ${d.t2}`)).toEqual(d.chs);
  });
  it('capítulo inexistente', () => expect(() => expandirLeitura('Ob 2')).toThrow());
});

describe('parseReferencia', () => {
  it('Jo 3.16', () => {
    const r = parseReferencia('Jo 3.16')!;
    expect([r.livro.ab, r.capitulo, r.versiculoInicio, r.versiculoFim]).toEqual(['Jo', 3, 16, 16]);
  });
  it('Sl 23', () => expect(parseReferencia('Sl 23')?.livro.nome).toBe('Salmos'));
  it('1 Coríntios 13 e variações', () => {
    for (const s of ['1 Coríntios 13', '1 corintios 13', '1Co 13', '1co13'])
      expect(parseReferencia(s)?.livro.ab).toBe('1Co');
  });
  it('Jó x João', () => {
    expect(parseReferencia('Jó 1')?.livro.ab).toBe('Jó');
    expect(parseReferencia('jo 1')?.livro.ab).toBe('Jo');
    expect(parseReferencia('João 1:1-3')?.versiculoFim).toBe(3);
  });
  it('nomes por extenso', () => {
    expect(parseReferencia('Gênesis 1')?.livro.ab).toBe('Gn');
    expect(parseReferencia('exodo 20')?.livro.ab).toBe('Êx');
    expect(parseReferencia('Cantares 2')?.livro.ab).toBe('Ct');
  });
  it('inválidas', () => {
    expect(parseReferencia('Xyz 1')).toBeNull();
    expect(parseReferencia('Jd 2')).toBeNull();
    expect(parseReferencia('')).toBeNull();
  });
  it('todas as referências das 72 passagens são válidas', () => {
    for (const p of passagens)
      for (const [rot] of p.refs) expect(parseReferencia(rot), rot).not.toBeNull();
  });
  it('rótulo', () => expect(rotuloReferencia(parseReferencia('jo 3:16')!, true)).toBe('João 3.16'));
});
