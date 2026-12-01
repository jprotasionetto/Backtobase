import { describe, expect, it } from 'vitest';
import { buscarVersiculos, distanciaEdicao, parseReferencia } from '../src/index.ts';

const idx = [
  { ab: 'Gn', capitulo: 6, versiculo: 8, texto: 'Noé, porém, achou graça aos olhos do SENHOR.' },
  {
    ab: 'Gn',
    capitulo: 15,
    versiculo: 16,
    texto: 'a maldade dos amorreus ainda não está completa',
  },
  { ab: 'Sl', capitulo: 103, versiculo: 8, texto: 'Misericordioso e piedoso é o SENHOR' },
  { ab: 'Jo', capitulo: 3, versiculo: 16, texto: 'Porque Deus amou o mundo de tal maneira' },
  { ab: 'Ef', capitulo: 2, versiculo: 8, texto: 'Porque pela graça sois salvos, por meio da fé' },
  {
    ab: '1Jo',
    capitulo: 4,
    versiculo: 8,
    texto: 'Aquele que não ama não conhece a Deus, porque Deus é amor.',
  },
  { ab: 'Lm', capitulo: 3, versiculo: 22, texto: 'As misericórdias do SENHOR não têm fim' },
];

describe('busca por palavra', () => {
  it('sem acento: "graca" acha "graça" e destaca no texto original', () => {
    const r = buscarVersiculos(idx, 'graca');
    expect(r.total).toBe(2);
    expect(r.modo).toBe('exata');
    const [a, b] = r.resultados[0]!.destaques[0]!;
    expect(r.resultados[0]!.texto.slice(a, b)).toBe('graça');
  });
  it('palavra inteira: "amor" não acha "amorreus"', () => {
    const r = buscarVersiculos(idx, 'amor');
    expect(r.resultados.map((v) => v.ab)).toEqual(['1Jo']);
  });
  it('contagem por livro e filtros', () => {
    const r = buscarVersiculos(idx, 'graça');
    expect(r.porLivro).toEqual({ Gn: 1, Ef: 1 });
    expect(buscarVersiculos(idx, 'graça', { testamento: 'at' }).resultados[0]!.ab).toBe('Gn');
    expect(buscarVersiculos(idx, 'graça', { testamento: 'nt' }).porLivro).toEqual({ Ef: 1 });
    const soEf = buscarVersiculos(idx, 'graça', { livro: 'Ef' });
    expect(soEf.total).toBe(1);
    expect(soEf.porLivro).toEqual({ Gn: 1, Ef: 1 });
  });
  it('frase exata, depois todas as palavras em qualquer ordem', () => {
    expect(buscarVersiculos(idx, 'amou o mundo').modo).toBe('exata');
    const r = buscarVersiculos(idx, 'fé graça');
    expect(r.modo).toBe('palavras');
    expect(r.resultados[0]!.ab).toBe('Ef');
    expect(r.resultados[0]!.destaques).toHaveLength(2);
  });
  it('tolera erro de digitação quando não há resultado exato', () => {
    const r = buscarVersiculos(idx, 'misericordeas');
    expect(r.modo).toBe('aproximada');
    expect(r.sugestoes).toContain('misericordias');
    expect(r.resultados[0]!.ab).toBe('Lm');
    expect(buscarVersiculos(idx, 'grasa').resultados).toHaveLength(2);
  });
  it('nada parecido: vazio', () => {
    expect(buscarVersiculos(idx, 'xyzwq').total).toBe(0);
    expect(buscarVersiculos(idx, 'a').total).toBe(0);
  });
  it('limite corta a lista, não o total', () => {
    const r = buscarVersiculos(idx, 'senhor', { limite: 1 });
    expect(r.total).toBe(3);
    expect(r.resultados).toHaveLength(1);
  });
  it('distância de edição', () => {
    expect(distanciaEdicao('graca', 'grasa')).toBe(1);
    expect(distanciaEdicao('amor', 'amorreus')).toBe(3);
  });
});

describe('busca por referência (formatos do prompt da Etapa 7)', () => {
  const casos: [string, string, number, number?, number?][] = [
    ['Jo 3:16', 'Jo', 3, 16, 16],
    ['João 3.16', 'Jo', 3, 16, 16],
    ['Sl 23', 'Sl', 23],
    ['1 Co 13:4-7', '1Co', 13, 4, 7],
    ['Rm 8', 'Rm', 8],
    ['1Co 13.4–7', '1Co', 13, 4, 7],
    ['I Coríntios 13', '1Co', 13],
    ['II Tm 3:16', '2Tm', 3, 16, 16],
    ['1ª Pedro 5.7', '1Pe', 5, 7, 7],
    ['Salmo 119:105', 'Sl', 119, 105, 105],
    ['Salmos 23', 'Sl', 23],
    ['Gênesis 1:1', 'Gn', 1, 1, 1],
    ['ap 22,20', 'Ap', 22, 20, 20],
    ['Mt 5:3 a 12', 'Mt', 5, 3, 12],
    ['Jo 3:16.', 'Jo', 3, 16, 16],
  ];
  for (const [texto, ab, cap, ini, fim] of casos)
    it(texto, () => {
      const r = parseReferencia(texto);
      expect(r, texto).not.toBeNull();
      expect([r!.livro.ab, r!.capitulo, r!.versiculoInicio, r!.versiculoFim]).toEqual([
        ab,
        cap,
        ini,
        fim,
      ]);
    });
  it('palavras comuns não viram referência', () => {
    expect(parseReferencia('amor')).toBeNull();
    expect(parseReferencia('fé 2')).toBeNull();
    expect(parseReferencia('graça 10')).toBeNull();
  });
});
