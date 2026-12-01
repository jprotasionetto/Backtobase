import { describe, expect, it } from 'vitest';
import {
  areaVisivel,
  arrastar,
  caminhoSvg,
  criarProjecao,
  dentroDaCaixa,
  enquadrar,
  escalaBase,
  limitarVista,
  pontoMaisProximo,
  REGIAO_BIBLICA,
  selecionarPontos,
  semIsolados,
  transformacao,
  zoomEm,
  ZOOM_MAXIMO,
} from '../src/index.ts';

const p = criarProjecao();
const mundo = { largura: p.largura, altura: p.altura };
const tela = { largura: 360, altura: 300 };

describe('projeção', () => {
  it('põe os cantos da região nos cantos do desenho', () => {
    const [x0, y0] = p.projetar(5, 48);
    const [x1, y1] = p.projetar(60, 10);
    expect(x0).toBeCloseTo(0, 6);
    expect(y0).toBeCloseTo(0, 6);
    expect(x1).toBeCloseTo(1000, 6);
    expect(y1).toBeCloseTo(p.altura, 6);
    expect(p.altura).toBeGreaterThan(780);
    expect(p.altura).toBeLessThan(830);
  });

  it('é linear na longitude e estica a latitude para o norte (Mercator)', () => {
    expect(p.projetar(32.5, 30)[0]).toBeCloseTo(500, 6);
    const sul = p.projetar(30, 11)[1] - p.projetar(30, 12)[1];
    const norte = p.projetar(30, 46)[1] - p.projetar(30, 47)[1];
    expect(norte).toBeGreaterThan(sul * 1.3);
  });

  it('volta para a mesma coordenada ao inverter', () => {
    for (const [lon, lat] of [
      [35.23417, 31.77667], // Jerusalém
      [12.48, 41.89], // Roma
      [44.42222, 32.54333], // Babilônia
      [31.3075, 30.12944], // Egito (Heliópolis)
    ] as const) {
      const [x, y] = p.projetar(lon, lat);
      const [lon2, lat2] = p.inverter(x, y);
      expect(lon2).toBeCloseTo(lon, 8);
      expect(lat2).toBeCloseTo(lat, 8);
    }
  });

  it('mantém as posições relativas dos lugares conhecidos', () => {
    const jerusalem = p.projetar(35.23417, 31.77667);
    const roma = p.projetar(12.48, 41.89);
    const babilonia = p.projetar(44.42222, 32.54333);
    const egito = p.projetar(31.3075, 30.12944);
    // Roma fica a noroeste, Babilônia a leste e um pouco ao norte, o Egito a sudoeste.
    expect(roma[0]).toBeLessThan(jerusalem[0]);
    expect(roma[1]).toBeLessThan(jerusalem[1]);
    expect(babilonia[0]).toBeGreaterThan(jerusalem[0]);
    expect(babilonia[1]).toBeLessThan(jerusalem[1]);
    expect(egito[0]).toBeLessThan(jerusalem[0]);
    expect(egito[1]).toBeGreaterThan(jerusalem[1]);
  });

  it('diz o que está dentro da região', () => {
    expect(dentroDaCaixa(35.2, 31.8, REGIAO_BIBLICA)).toBe(true);
    expect(dentroDaCaixa(-6.9, 36.5, REGIAO_BIBLICA)).toBe(false); // Társis, na Espanha
    expect(dentroDaCaixa(67.4, 24.9, REGIAO_BIBLICA)).toBe(false);
  });
});

describe('linhas compactas', () => {
  it('soma as diferenças e projeta', () => {
    const d = caminhoSvg([500, 4800, 5500, 0, 0, -3800], 100, p, true);
    expect(d).toBe(`M0 0L1000 0L1000 ${Math.round(p.altura * 100) / 100}Z`);
  });
  it('não fecha rio e aguenta linha vazia', () => {
    expect(caminhoSvg([500, 4800, 5500, 0], 100, p, false)).toBe('M0 0L1000 0');
    expect(caminhoSvg([], 100, p, true)).toBe('');
  });
});

describe('vista', () => {
  const inicio = { cx: 500, cy: p.altura / 2, k: 1 };

  it('no zoom 1 o mundo cobre a tela inteira', () => {
    const t = transformacao(limitarVista(inicio, tela, mundo), tela, mundo);
    const [x0, y0, x1, y1] = areaVisivel(t, tela);
    expect(x0).toBeGreaterThanOrEqual(-1e-9);
    expect(y0).toBeGreaterThanOrEqual(-1e-9);
    expect(x1).toBeLessThanOrEqual(mundo.largura + 1e-9);
    expect(y1).toBeLessThanOrEqual(mundo.altura + 1e-9);
    expect(t.e).toBeCloseTo(escalaBase(tela, mundo), 9);
  });

  it('nunca deixa a tela sair do mundo nem o zoom passar dos limites', () => {
    const v = limitarVista({ cx: -500, cy: 99999, k: 1000 }, tela, mundo);
    expect(v.k).toBe(ZOOM_MAXIMO);
    const [x0, , , y1] = areaVisivel(transformacao(v, tela, mundo), tela);
    expect(x0).toBeCloseTo(0, 6);
    expect(y1).toBeCloseTo(mundo.altura, 6);
    expect(limitarVista({ cx: 500, cy: 400, k: 0.1 }, tela, mundo).k).toBe(1);
  });

  it('o zoom mantém parado o ponto sob o cursor', () => {
    const v0 = limitarVista({ cx: 550, cy: 420, k: 4 }, tela, mundo);
    const t0 = transformacao(v0, tela, mundo);
    const [px, py] = [100, 220];
    const alvo = [(px - t0.tx) / t0.e, (py - t0.ty) / t0.e] as const;
    const t1 = transformacao(zoomEm(v0, tela, mundo, 2, px, py), tela, mundo);
    expect(alvo[0] * t1.e + t1.tx).toBeCloseTo(px, 6);
    expect(alvo[1] * t1.e + t1.ty).toBeCloseTo(py, 6);
    expect(t1.e).toBeCloseTo(t0.e * 2, 9);
  });

  it('o arrasto leva o mapa junto com o dedo', () => {
    const v0 = limitarVista({ cx: 550, cy: 420, k: 4 }, tela, mundo);
    const t0 = transformacao(v0, tela, mundo);
    const t1 = transformacao(arrastar(v0, tela, mundo, 30, -12), tela, mundo);
    expect(t1.tx - t0.tx).toBeCloseTo(30, 6);
    expect(t1.ty - t0.ty).toBeCloseTo(-12, 6);
  });
});

describe('pontos por zoom', () => {
  // Do mais para o menos citado: Jerusalém, Belém (8 km ao sul), Jericó, Roma, Babilônia.
  const lugares = [
    p.projetar(35.23417, 31.77667),
    p.projetar(35.20764, 31.70431),
    p.projetar(35.43624, 31.85187),
    p.projetar(12.48, 41.89),
    p.projetar(44.42222, 32.54333),
  ].map(([x, y]) => ({ x, y }));
  const desk = { largura: 1366, altura: 700 };

  it('de longe, só o mais citado de cada vizinhança aparece', () => {
    const t = transformacao(limitarVista({ cx: 500, cy: 400, k: 1 }, desk, mundo), desk, mundo);
    expect(selecionarPontos(lugares, t, desk, { distancia: 28 })).toEqual([0, 3, 4]);
  });

  it('de perto, os vizinhos menos citados entram', () => {
    const j = lugares[0] ?? { x: 0, y: 0 };
    const t = transformacao(limitarVista({ cx: j.x, cy: j.y, k: 40 }, desk, mundo), desk, mundo);
    expect(selecionarPontos(lugares, t, desk, { distancia: 28 })).toEqual([0, 1, 2]);
  });

  it('respeita o máximo, a ordem de importância e o que entra sempre', () => {
    const t = transformacao(limitarVista({ cx: 500, cy: 400, k: 1 }, desk, mundo), desk, mundo);
    expect(selecionarPontos(lugares, t, desk, { distancia: 28, maximo: 2 })).toEqual([0, 3]);
    // Belém aberta no cartão: aparece mesmo colada em Jerusalém, que então cede o lugar.
    expect(selecionarPontos(lugares, t, desk, { distancia: 28, sempre: [1] })).toEqual([1, 3, 4]);
  });

  it('deixa de fora o que não está na tela', () => {
    const j = lugares[0] ?? { x: 0, y: 0 };
    const t = transformacao(limitarVista({ cx: j.x, cy: j.y, k: 12 }, tela, mundo), tela, mundo);
    const escolhidos = selecionarPontos(lugares, t, tela, { distancia: 1 });
    expect(escolhidos).not.toContain(3);
    expect(escolhidos).not.toContain(4);
    expect(escolhidos).toContain(0);
  });

  it('enquadra todos os pontos com folga nas bordas', () => {
    // Do Sinai ao Ararate, como na página dos montes.
    const montes = [p.projetar(33.97333, 28.53972), p.projetar(44.30038, 39.70276)].map(
      ([x, y]) => ({ x, y }),
    );
    for (const medida of [tela, desk]) {
      const t = transformacao(enquadrar(montes, medida, mundo), medida, mundo);
      for (const m of montes) {
        const sx = m.x * t.e + t.tx;
        const sy = m.y * t.e + t.ty;
        expect(sx).toBeGreaterThanOrEqual(64 - 1e-6);
        expect(sx).toBeLessThanOrEqual(medida.largura - 64 + 1e-6);
        expect(sy).toBeGreaterThanOrEqual(48 - 1e-6);
        expect(sy).toBeLessThanOrEqual(medida.altura - 48 + 1e-6);
      }
    }
    expect(enquadrar([montes[0] ?? { x: 0, y: 0 }], tela, mundo).k).toBe(12);
    expect(enquadrar([], tela, mundo).k).toBe(1);
  });

  it('tira o ponto isolado antes de enquadrar', () => {
    // Montes: sete em Israel e arredores, o Sinai ao sul e o Ararate muito longe.
    const montes = (
      [
        [35.23556, 31.77778],
        [35.75, 31.76667],
        [35.27278, 32.19944],
        [35.39292, 32.68625],
        [35.41444, 32.43389],
        [35.02333, 32.6725],
        [35.85, 33.4],
        [33.97333, 28.53972],
        [44.30038, 39.70276],
      ] as const
    ).map(([lon, lat]) => {
      const [x, y] = p.projetar(lon, lat);
      return { x, y };
    });
    const grupo = semIsolados(montes);
    expect(grupo).toHaveLength(8);
    expect(grupo).not.toContain(montes[8]);
    expect(grupo).toContain(montes[7]);
    expect(semIsolados(montes.slice(0, 3))).toHaveLength(3);
    expect(enquadrar(grupo, tela, mundo).k).toBeGreaterThan(enquadrar(montes, tela, mundo).k * 2);
  });

  it('acha o ponto mais perto do toque, dentro do raio', () => {
    const j = lugares[0] ?? { x: 0, y: 0 };
    const t = transformacao(limitarVista({ cx: j.x, cy: j.y, k: 40 }, desk, mundo), desk, mundo);
    const todos = [0, 1, 2];
    expect(pontoMaisProximo(lugares, todos, t, 683 + 10, 350 - 8)).toBe(0);
    expect(pontoMaisProximo(lugares, todos, t, 683 + 200, 350)).toBeNull();
    expect(pontoMaisProximo(lugares, [1, 2], t, 683, 350)).toBeNull();
  });
});
