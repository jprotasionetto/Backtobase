/**
 * Contas do mapa da Enciclopédia, sem nada de tela: projeção, vista (centro e zoom),
 * leitura das linhas compactas de /dados/mapa e escolha dos pontos que cabem em cada zoom.
 * O componente (apps/web/components/mapa) só desenha o que estas funções devolvem.
 */

export interface CaixaGeo {
  oeste: number;
  sul: number;
  leste: number;
  norte: number;
}

/** Região bíblica: da Itália à Pérsia, do sul da Arábia ao mar Negro. */
export const REGIAO_BIBLICA: CaixaGeo = { oeste: 5, sul: 10, leste: 60, norte: 48 };

export const dentroDaCaixa = (lon: number, lat: number, c: CaixaGeo) =>
  lon >= c.oeste && lon <= c.leste && lat >= c.sul && lat <= c.norte;

const RAD = Math.PI / 180;
/** Ordenada de Mercator (em radianos) de uma latitude em graus. */
export const mercatorY = (lat: number) => Math.log(Math.tan(Math.PI / 4 + (lat * RAD) / 2));

export interface Projecao {
  caixa: CaixaGeo;
  /** Tamanho do "mundo" em unidades do desenho. */
  largura: number;
  altura: number;
  /** Longitude e latitude (graus) para x, y do desenho (y cresce para o sul). */
  projetar: (lon: number, lat: number) => [number, number];
  inverter: (x: number, y: number) => [lon: number, lat: number];
}

/**
 * Projeção de Mercator recortada na caixa: o canto noroeste vira (0, 0) e a caixa inteira
 * ocupa `largura` unidades. Mantém as formas (um círculo continua círculo), o que basta
 * para um mapa de consulta entre as latitudes 10 e 48.
 */
export function criarProjecao(caixa: CaixaGeo = REGIAO_BIBLICA, largura = 1000): Projecao {
  const porRadiano = largura / ((caixa.leste - caixa.oeste) * RAD);
  const topo = mercatorY(caixa.norte);
  const altura = (topo - mercatorY(caixa.sul)) * porRadiano;
  return {
    caixa,
    largura,
    altura,
    projetar: (lon, lat) => [
      (lon - caixa.oeste) * RAD * porRadiano,
      (topo - mercatorY(lat)) * porRadiano,
    ],
    inverter: (x, y) => [
      caixa.oeste + x / porRadiano / RAD,
      (2 * Math.atan(Math.exp(topo - y / porRadiano)) - Math.PI / 2) / RAD,
    ],
  };
}

// ---------- linhas compactas ----------

/**
 * Linha de /dados/mapa: [lon0, lat0, dLon, dLat, ...] em inteiros de 1/q grau, cada par
 * como diferença do anterior. Devolve o trecho de caminho SVG ("M x y L x y ...", com "Z"
 * se for anel), já projetado, com uma casa decimal.
 */
export function caminhoSvg(linha: readonly number[], q: number, p: Projecao, fechado: boolean) {
  let lon = 0;
  let lat = 0;
  let d = '';
  for (let i = 0; i + 1 < linha.length; i += 2) {
    lon += linha[i] ?? 0;
    lat += linha[i + 1] ?? 0;
    const [x, y] = p.projetar(lon / q, lat / q);
    d += `${i === 0 ? 'M' : 'L'}${Math.round(x * 100) / 100} ${Math.round(y * 100) / 100}`;
  }
  return fechado && d ? `${d}Z` : d;
}

// ---------- vista ----------

/** Centro da tela em unidades do desenho e zoom (1 = o mapa inteiro cobre a tela). */
export interface Vista {
  cx: number;
  cy: number;
  k: number;
}
export interface Tamanho {
  largura: number;
  altura: number;
}
/** tela = desenho * e + (tx, ty) */
export interface Transformacao {
  e: number;
  tx: number;
  ty: number;
}

export const ZOOM_MAXIMO = 48;

/** Escala (pixels por unidade) em que o mundo cobre a tela sem sobrar borda. */
export const escalaBase = (tela: Tamanho, mundo: Tamanho) =>
  Math.max(tela.largura / mundo.largura, tela.altura / mundo.altura);

const entre = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));

/** Prende o zoom entre 1 e o máximo e o centro de modo que a tela nunca saia do mundo. */
export function limitarVista(
  v: Vista,
  tela: Tamanho,
  mundo: Tamanho,
  kMax: number = ZOOM_MAXIMO,
): Vista {
  const k = entre(v.k, 1, kMax);
  const e = escalaBase(tela, mundo) * k;
  const meiaL = tela.largura / e / 2;
  const meiaA = tela.altura / e / 2;
  return {
    k,
    cx: entre(v.cx, meiaL, Math.max(meiaL, mundo.largura - meiaL)),
    cy: entre(v.cy, meiaA, Math.max(meiaA, mundo.altura - meiaA)),
  };
}

export function transformacao(v: Vista, tela: Tamanho, mundo: Tamanho): Transformacao {
  const e = escalaBase(tela, mundo) * v.k;
  return { e, tx: tela.largura / 2 - v.cx * e, ty: tela.altura / 2 - v.cy * e };
}

/** Multiplica o zoom por `fator` mantendo parado o ponto da tela (px, py). */
export function zoomEm(
  v: Vista,
  tela: Tamanho,
  mundo: Tamanho,
  fator: number,
  px: number = tela.largura / 2,
  py: number = tela.altura / 2,
  kMax: number = ZOOM_MAXIMO,
): Vista {
  const k = entre(v.k * fator, 1, kMax);
  const antes = transformacao(v, tela, mundo);
  // Ponto do desenho que está sob (px, py) agora; ele tem de continuar ali depois.
  const mx = (px - antes.tx) / antes.e;
  const my = (py - antes.ty) / antes.e;
  const e = escalaBase(tela, mundo) * k;
  return limitarVista(
    {
      k,
      cx: mx - (px - tela.largura / 2) / e,
      cy: my - (py - tela.altura / 2) / e,
    },
    tela,
    mundo,
    kMax,
  );
}

/** Move a vista pelo arrasto de (dx, dy) pixels na tela (o mapa acompanha o dedo). */
export function arrastar(v: Vista, tela: Tamanho, mundo: Tamanho, dx: number, dy: number): Vista {
  const e = escalaBase(tela, mundo) * v.k;
  return limitarVista({ k: v.k, cx: v.cx - dx / e, cy: v.cy - dy / e }, tela, mundo);
}

const mediana = (v: number[]) => {
  const o = [...v].sort((a, b) => a - b);
  const m = Math.floor(o.length / 2);
  return o.length % 2 ? (o[m] ?? 0) : ((o[m - 1] ?? 0) + (o[m] ?? 0)) / 2;
};

/**
 * Tira os pontos isolados, muito longe do grupo principal (o Ararate entre os montes de
 * Israel): ficam os que estão a até `fator` vezes a distância mediana do centro do grupo.
 * Serve para a vista inicial não encolher o grupo inteiro por causa de um ponto distante.
 */
export function semIsolados<P extends PontoNoMapa>(pontos: readonly P[], fator = 8): P[] {
  if (pontos.length < 4) return [...pontos];
  const cx = mediana(pontos.map((p) => p.x));
  const cy = mediana(pontos.map((p) => p.y));
  const d = pontos.map((p) => Math.hypot(p.x - cx, p.y - cy));
  const limite = Math.max(mediana(d), 1e-6) * fator;
  return pontos.filter((_, i) => (d[i] ?? 0) <= limite);
}

/**
 * Vista que mostra todos os pontos de uma vez, com folga (em pixels) nas bordas para os
 * nomes e os botões. Com um ponto só, ou pontos muito juntos, para em `kMax`.
 */
export function enquadrar(
  pontos: readonly PontoNoMapa[],
  tela: Tamanho,
  mundo: Tamanho,
  folgaX = 64,
  folgaY = 48,
  kMax = 12,
): Vista {
  if (pontos.length === 0)
    return limitarVista({ cx: mundo.largura / 2, cy: mundo.altura / 2, k: 1 }, tela, mundo);
  const xs = pontos.map((p) => p.x);
  const ys = pontos.map((p) => p.y);
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const e = Math.min(
    Math.max(1, tela.largura - 2 * folgaX) / Math.max(x1 - x0, 1e-6),
    Math.max(1, tela.altura - 2 * folgaY) / Math.max(y1 - y0, 1e-6),
  );
  return limitarVista(
    { cx: (x0 + x1) / 2, cy: (y0 + y1) / 2, k: Math.min(kMax, e / escalaBase(tela, mundo)) },
    tela,
    mundo,
  );
}

/** Caixa do desenho que aparece na tela: [x0, y0, x1, y1]. */
export function areaVisivel(t: Transformacao, tela: Tamanho): [number, number, number, number] {
  return [-t.tx / t.e, -t.ty / t.e, (tela.largura - t.tx) / t.e, (tela.altura - t.ty) / t.e];
}

// ---------- pontos ----------

export interface PontoNoMapa {
  /** Posição no desenho (já projetada). */
  x: number;
  y: number;
}

export interface OpcoesSelecao {
  /** Distância mínima entre dois pontos escolhidos, em pixels (na horizontal). */
  distancia: number;
  /** Distância mínima na vertical; se faltar, vale a mesma da horizontal. */
  distanciaY?: number;
  /** Quantos pontos no máximo. */
  maximo?: number;
  /** Folga em pixels além da borda da tela (para o ponto não sumir de repente). */
  folga?: number;
  /** Índices que entram sempre, antes dos outros (o ponto aberto, por exemplo). */
  sempre?: readonly number[];
}

/**
 * Escolhe os pontos que aparecem nesta vista. `pontos` deve vir do MAIS para o MENOS
 * importante (mais citado primeiro): a função percorre nessa ordem e aceita cada ponto que
 * está na tela e não fica a menos de `distancia` pixels de um já aceito. Assim, de longe só
 * aparecem os lugares mais citados; ao aproximar, os vizinhos se afastam na tela e os
 * menos citados vão entrando. Devolve os índices, na ordem em que foram aceitos.
 */
export function selecionarPontos(
  pontos: readonly PontoNoMapa[],
  t: Transformacao,
  tela: Tamanho,
  o: OpcoesSelecao,
): number[] {
  const dx = o.distancia;
  const dy = o.distanciaY ?? o.distancia;
  const folga = o.folga ?? 0;
  const maximo = o.maximo ?? Infinity;
  const grade = new Map<string, [number, number][]>();
  const aceitos: number[] = [];
  const vistos = new Set<number>();

  const tentar = (i: number, forcar: boolean) => {
    const p = pontos[i];
    if (!p || vistos.has(i)) return;
    const sx = p.x * t.e + t.tx;
    const sy = p.y * t.e + t.ty;
    if (sx < -folga || sy < -folga || sx > tela.largura + folga || sy > tela.altura + folga) return;
    const gx = Math.floor(sx / dx);
    const gy = Math.floor(sy / dy);
    if (!forcar) {
      for (let a = gx - 1; a <= gx + 1; a++) {
        for (let b = gy - 1; b <= gy + 1; b++) {
          for (const [ox, oy] of grade.get(`${a},${b}`) ?? []) {
            if (Math.abs(ox - sx) < dx && Math.abs(oy - sy) < dy) return;
          }
        }
      }
    }
    const chave = `${gx},${gy}`;
    const celula = grade.get(chave);
    if (celula) celula.push([sx, sy]);
    else grade.set(chave, [[sx, sy]]);
    vistos.add(i);
    aceitos.push(i);
  };

  for (const i of o.sempre ?? []) tentar(i, true);
  for (let i = 0; i < pontos.length && aceitos.length < maximo; i++) tentar(i, false);
  return aceitos;
}

/**
 * Entre os `candidatos` (índices de `pontos`), o mais perto do toque em (px, py), se
 * estiver dentro do `raio` em pixels. Com 22 px de raio, o alvo de toque tem 44 px.
 */
export function pontoMaisProximo(
  pontos: readonly PontoNoMapa[],
  candidatos: readonly number[],
  t: Transformacao,
  px: number,
  py: number,
  raio = 22,
): number | null {
  let melhor: number | null = null;
  let menor = raio * raio;
  for (const i of candidatos) {
    const p = pontos[i];
    if (!p) continue;
    const d = (p.x * t.e + t.tx - px) ** 2 + (p.y * t.e + t.ty - py) ** 2;
    if (d <= menor) {
      menor = d;
      melhor = i;
    }
  }
  return melhor;
}
