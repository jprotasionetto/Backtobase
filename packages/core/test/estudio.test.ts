import { plano } from '@back-to-base/data';
import { describe, expect, it } from 'vitest';
import {
  diasDeLeitura,
  expandirLeitura,
  gerarPlano,
  gerarSlug,
  idYouTube,
  lerLeituras,
  pareceColagemBiblica,
  temPedidoDeDinheiro,
  textoDasLeituras,
  validarPlano,
} from '../src/index.ts';

describe('gerar plano a partir de modelo', () => {
  it('canônico em 365 dias cobre a Bíblia inteira, sem repetir, na ordem', () => {
    const dias = gerarPlano({ modelo: 'canonico', totalDias: 365 });
    const v = validarPlano(dias, true);
    expect(dias).toHaveLength(365);
    expect(v.cobertos).toBe(1189);
    expect(v.repetidos).toEqual([]);
    expect(v.faltando).toEqual([]);
    expect(v.impedimentos).toEqual([]);
    expect(dias[0]![0]).toBe('Gn.1');
    expect(dias.at(-1)!.at(-1)).toBe('Ap.22');
    expect(v.maximo).toBeLessThanOrEqual(4);
    expect(v.media).toBeCloseTo(1189 / 365, 5);
  });

  it('cronológico cobre os 1.189 capítulos e põe Jó depois de Gênesis', () => {
    const dias = gerarPlano({ modelo: 'cronologico', totalDias: 365 });
    const v = validarPlano(dias, true);
    expect(v.cobertos).toBe(1189);
    expect(v.repetidos).toEqual([]);
    expect(dias.flat()[50]).toBe('Jó.1');
  });

  it('dois trilhos em 365 dias é o plano do app', () => {
    const dias = gerarPlano({ modelo: 'dois-trilhos', totalDias: 365 });
    expect(dias).toEqual(plano.map((d) => d.chs));
    expect(validarPlano(dias, true).impedimentos).toEqual([]);
  });

  it('só Novo Testamento tem 260 capítulos e não pode dizer Bíblia inteira', () => {
    const dias = gerarPlano({ modelo: 'novo-testamento', totalDias: 90 });
    const v = validarPlano(dias, true);
    expect(v.cobertos).toBe(260);
    expect(v.faltando).toHaveLength(929);
    expect(v.impedimentos[0]).toMatch(/cobre 260 de 1189/);
    expect(validarPlano(dias, false).impedimentos).toEqual([]);
  });

  it('em branco vem com os dias vazios e não pode ser publicado assim', () => {
    const dias = gerarPlano({ modelo: 'em-branco', totalDias: 28 });
    expect(dias).toHaveLength(28);
    expect(dias.every((d) => d.length === 0)).toBe(true);
    expect(validarPlano(dias).impedimentos).toEqual(['Nenhum dia tem leitura.']);
  });

  it('dias de descanso ficam vazios e o resto continua cobrindo tudo', () => {
    // 2027-01-03 é domingo.
    const o = { totalDias: 364, descanso: [0], dataInicio: '2027-01-03' };
    const le = diasDeLeitura(o);
    expect(le[0]).toBe(false);
    expect(le[1]).toBe(true);
    expect(le.filter((x) => !x)).toHaveLength(52);
    const dias = gerarPlano({ modelo: 'canonico', ...o });
    expect(dias[0]).toEqual([]);
    expect(dias[7]).toEqual([]);
    const v = validarPlano(dias, true);
    expect(v.cobertos).toBe(1189);
    expect(v.diasVazios).toBe(52);
    expect(v.diasComLeitura).toBe(312);
  });

  it('descanso sem data de início é ignorado; total fora da faixa dá erro', () => {
    expect(diasDeLeitura({ totalDias: 7, descanso: [0, 6] }).every(Boolean)).toBe(true);
    expect(() => gerarPlano({ modelo: 'canonico', totalDias: 0 })).toThrow();
    expect(() => gerarPlano({ modelo: 'canonico', totalDias: 731 })).toThrow();
    expect(() =>
      gerarPlano({
        modelo: 'canonico',
        totalDias: 7,
        descanso: [0, 1, 2, 3, 4, 5, 6],
        dataInicio: '2027-01-03',
      }),
    ).toThrow(/não sobra/);
  });

  it('plano curto de 28 dias reparte o Novo Testamento por igual', () => {
    const v = validarPlano(gerarPlano({ modelo: 'novo-testamento', totalDias: 28 }));
    expect(v.cobertos).toBe(260);
    expect(v.maximo - Math.floor(v.media)).toBeLessThanOrEqual(1);
  });
});

describe('validar plano', () => {
  it('aponta repetidos, faltando, inválidos, máximo e dias pesados', () => {
    const v = validarPlano(
      [
        ['Gn.1', 'Gn.2'],
        ['Gn.2', 'Gn.99'],
        [],
        ['Sl.1', 'Sl.2', 'Sl.3', 'Sl.4', 'Sl.5', 'Sl.6', 'Sl.7', 'Sl.8', 'Sl.9', 'Sl.10'],
      ],
      false,
    );
    expect(v.cobertos).toBe(12);
    expect(v.repetidos).toEqual([{ cap: 'Gn.2', dias: [1, 2] }]);
    expect(v.invalidos).toEqual([{ cap: 'Gn.99', dia: 2 }]);
    expect(v.faltando).toHaveLength(1189 - 12);
    expect(v.maximo).toBe(10);
    expect(v.diasDoMaximo).toEqual([4]);
    expect(v.diasPesados).toEqual([4]);
    expect(v.diasVazios).toBe(1);
    expect(v.impedimentos).toHaveLength(1);
    expect(v.minutosMaximo).toBeCloseTo(34, 0);
  });

  it('bloqueia "Bíblia inteira" quando falta um único capítulo', () => {
    const dias = gerarPlano({ modelo: 'canonico', totalDias: 365 });
    dias[364] = dias[364]!.filter((c) => c !== 'Ap.22');
    const v = validarPlano(dias, true);
    expect(v.cobertos).toBe(1188);
    expect(v.faltando).toEqual(['Ap.22']);
    expect(v.impedimentos[0]).toMatch(/Falta 1 capítulo/);
  });
});

describe('campo de leituras do dia', () => {
  it('vai e volta', () => {
    const caps = ['Gn.1', 'Gn.2', 'Gn.3', 'Sl.3', 'Sl.5', 'Mt.1'];
    expect(textoDasLeituras(caps)).toBe('Gn 1-3; Sl 3, 5; Mt 1');
    expect(expandirLeitura(textoDasLeituras(caps))).toEqual(caps);
    for (const d of plano) expect(expandirLeitura(textoDasLeituras(d.chs))).toEqual(d.chs);
  });
  it('vazio é descanso; erro vem em português', () => {
    expect(lerLeituras('  ')).toEqual({ caps: [], erro: null });
    expect(lerLeituras('Gn 1-2; Mt 1').caps).toEqual(['Gn.1', 'Gn.2', 'Mt.1']);
    expect(lerLeituras('Gn 51').erro).toMatch(/não tem capítulo 51/);
    expect(lerLeituras('Xyz 1').erro).toMatch(/Livro desconhecido/);
    expect(lerLeituras('Gênesis').erro).toMatch(/Não entendi/);
  });
});

describe('regras de conteúdo', () => {
  const longo =
    '16 Porque Deus amou o mundo de tal maneira que deu o seu Filho unigênito, para que todo aquele que nele crê não pereça, mas tenha a vida eterna. 17 Porque Deus enviou o seu Filho ao mundo, não para que condenasse o mundo, mas para que o mundo fosse salvo por ele. 18 Quem crê nele não é condenado; mas quem não crê já está condenado, porquanto não crê no nome do unigênito Filho de Deus.';
  it('avisa colagem longa com numeração de versículos', () => {
    expect(pareceColagemBiblica(longo)).toBe(true);
    expect(pareceColagemBiblica(longo.slice(0, 200))).toBe(false);
    expect(
      pareceColagemBiblica(
        'Hoje quero conversar com a igreja sobre perseverança. '.repeat(8) +
          'Em 2020 aprendemos muito.',
      ),
    ).toBe(false);
  });
  it('barra PIX e venda, sem barrar texto comum', () => {
    expect(temPedidoDeDinheiro('Contribua pelo PIX 123')).toBe(true);
    expect(temPedidoDeDinheiro('Mande sua oferta pelo aplicativo')).toBe(true);
    expect(temPedidoDeDinheiro('A oferta da viúva em Marcos 12 ensina a confiar.')).toBe(false);
  });
  it('reconhece links do YouTube e nada além', () => {
    expect(idYouTube('https://www.youtube.com/watch?v=dQw4w9WgXcQ')).toBe('dQw4w9WgXcQ');
    expect(idYouTube('https://youtu.be/dQw4w9WgXcQ?t=10')).toBe('dQw4w9WgXcQ');
    expect(idYouTube('https://www.youtube.com/live/dQw4w9WgXcQ')).toBe('dQw4w9WgXcQ');
    expect(idYouTube('https://vimeo.com/123')).toBeNull();
    expect(idYouTube('http://youtube.com/watch?v=dQw4w9WgXcQ')).toBeNull();
  });
  it('gera o endereço público do perfil', () => {
    expect(gerarSlug('Pr. João da Silva')).toBe('pr-joao-da-silva');
    expect(gerarSlug('  Ângela  Conceição!! ')).toBe('angela-conceicao');
  });
});
