import { livros, passagens, plano } from '@back-to-base/data';
import { describe, expect, it } from 'vitest';
import {
  LIVROS_EN,
  abLivro,
  acharLivro,
  expandirLeitura,
  nomeLivro,
  parseReferencia,
  rotuloNoIdioma,
  rotuloReferencia,
} from '../src/index.ts';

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

describe('livros em inglês', () => {
  it('os 66 livros têm nome e abreviação em inglês', () => {
    expect(Object.keys(LIVROS_EN)).toHaveLength(66);
    for (const l of livros) {
      expect(LIVROS_EN[l.usfm], l.usfm).toBeDefined();
      expect(nomeLivro(l, 'en')).toBe(LIVROS_EN[l.usfm]![0]);
      expect(nomeLivro(l, 'pt')).toBe(l.nome);
      expect(abLivro(l, 'pt')).toBe(l.ab);
    }
    expect(nomeLivro(livros[0]!, 'en')).toBe('Genesis');
    expect(nomeLivro(livros[1]!, 'en')).toBe('Exodus');
    expect(nomeLivro(livros[65]!, 'en')).toBe('Revelation');
  });
  it('todo nome e toda abreviação em inglês levam ao livro certo', () => {
    for (const l of livros) {
      const [nome, ab] = LIVROS_EN[l.usfm]!;
      expect(acharLivro(nome)?.usfm, nome).toBe(l.usfm);
      expect(acharLivro(ab)?.usfm, ab).toBe(l.usfm);
      expect(parseReferencia(`${nome} 1:1`)?.livro.usfm, nome).toBe(l.usfm);
      expect(parseReferencia(`${ab} 1`)?.livro.usfm, ab).toBe(l.usfm);
    }
  });
  it('o inglês não muda o que já valia em português', () => {
    for (const l of livros) {
      expect(acharLivro(l.ab)?.ab, l.ab).toBe(l.ab);
      expect(acharLivro(l.nome)?.ab, l.nome).toBe(l.ab);
    }
    expect(parseReferencia('Jn 1')?.livro.ab).toBe('Jn'); // Jonas
    expect(parseReferencia('jo 1')?.livro.ab).toBe('Jo'); // João
    expect(parseReferencia('Jó 1')?.livro.ab).toBe('Jó');
    expect(parseReferencia('Am 3')?.livro.ab).toBe('Am');
  });
  it('referências escritas em inglês', () => {
    const r = parseReferencia('John 3:16')!;
    expect([r.livro.ab, r.capitulo, r.versiculoInicio, r.versiculoFim]).toEqual(['Jo', 3, 16, 16]);
    expect(parseReferencia('Gen 1:1')?.livro.ab).toBe('Gn');
    expect(parseReferencia('genesis 1')?.livro.ab).toBe('Gn');
    expect(parseReferencia('Job 1')?.livro.ab).toBe('Jó');
    expect(parseReferencia('Psalm 23')?.livro.ab).toBe('Sl');
    expect(parseReferencia('Ps 119:105')?.versiculoInicio).toBe(105);
    expect(parseReferencia('Song of Solomon 2')?.livro.ab).toBe('Ct');
    expect(parseReferencia('Revelation 21:1-4')?.versiculoFim).toBe(4);
    expect(parseReferencia('Matt 5:3 to 12')?.versiculoFim).toBe(12);
    expect(parseReferencia('Jude 2')).toBeNull();
    expect(parseReferencia('Jude 1:3')?.livro.ab).toBe('Jd');
    expect(parseReferencia('James 1:5')?.livro.ab).toBe('Tg');
    expect(parseReferencia('Acts 2')?.livro.ab).toBe('At');
    for (const s of [
      '1 Corinthians 13',
      '1 Cor 13',
      '1cor13',
      'I Corinthians 13',
      '1st Corinthians 13',
      'First Corinthians 13',
    ])
      expect(parseReferencia(s)?.livro.ab, s).toBe('1Co');
    expect(parseReferencia('2 Kings 5')?.livro.ab).toBe('2Rs');
    expect(parseReferencia('1 John 4:8')?.livro.ab).toBe('1Jo');
    expect(parseReferencia('Philippians 4:13')?.livro.ab).toBe('Fp');
    expect(parseReferencia('Philemon 1')?.livro.ab).toBe('Fm');
  });
  it('rótulos em inglês', () => {
    expect(rotuloReferencia(parseReferencia('Jo 3.16-18')!, false, 'en')).toBe('John 3:16-18');
    expect(rotuloReferencia(parseReferencia('Sl 23')!, true, 'en')).toBe('Psalms 23');
    expect(rotuloReferencia(parseReferencia('Jo 3.16-18')!)).toBe('Jo 3.16-18');
    expect(rotuloNoIdioma('Gn 50; Êx 1-2', 'en')).toBe('Gen 50; Exod 1-2');
    expect(rotuloNoIdioma('Sl 15.1-2', 'en')).toBe('Ps 15:1-2');
    expect(rotuloNoIdioma('1Co 13', 'en', true)).toBe('1 Corinthians 13');
    expect(rotuloNoIdioma('Gn 50; Êx 1-2', 'pt')).toBe('Gn 50; Êx 1-2');
    expect(rotuloNoIdioma('Mateus', 'en')).toBe('Matt');
  });
  it('os 365 dias do plano têm rótulo em inglês que volta para os mesmos capítulos', () => {
    for (const d of plano)
      expect(expandirLeitura(rotuloNoIdioma(`${d.at}; ${d.t2}`, 'en'))).toEqual(d.chs);
  });
});
