/**
 * pnpm import:mapa
 *
 * Geografia do mapa da Enciclopédia, do Natural Earth (domínio público):
 * https://github.com/nvkelso/natural-earth-vector, commit fixo abaixo (etiqueta v5.1.2).
 * Nada é consultado em tempo real: os arquivos são baixados uma vez, recortados para a
 * região bíblica, simplificados e gravados em apps/web/public/dados/mapa/.
 *
 * Dois níveis de detalhe:
 *   geral.json    toda a região (longitude 5 a 60 leste, latitude 10 a 48 norte), simplificação maior
 *   levante.json  do delta do Nilo ao norte da Síria, simplificação fina
 * Os dois saem dos arquivos de escala 1:10 milhões (terra, lagos e eixos dos rios).
 *
 * Formato (enxuto): coordenadas inteiras em unidades de 1/q grau, cada linha como
 * [lon0, lat0, dLon, dLat, dLon, dLat, ...] (diferenças em relação ao ponto anterior).
 *   { v, q, caixa: [oeste, sul, leste, norte], terra: linha[], lagos: linha[], rios: [classe, linha][] }
 * `terra` e `lagos` são anéis fechados (o primeiro ponto não se repete no fim); os buracos da
 * terra (mar Cáspio) entram como anéis comuns e o desenho usa a regra par-ímpar.
 * `classe` do rio: 1 = grande (Nilo, Eufrates, Tigre, Jordão), 2 = os outros.
 *
 * Represas e canais modernos ficam de fora (lago Nasser, canal de Suez etc.): o mapa mostra
 * a geografia natural, que é a que interessa ao texto bíblico.
 */
import { readFileSync } from 'node:fs';
import { baixar, gravar, kb, registrarFonte } from './_comum.ts';

const COMMIT_NE = 'f1890d9f152c896d250a77557a5751a93d494776';
const base = `https://raw.githubusercontent.com/nvkelso/natural-earth-vector/${COMMIT_NE}/geojson`;

type Ponto = [number, number];
type Caixa = [oeste: number, sul: number, leste: number, norte: number];

/** Região do mapa. O recorte leva uma margem para a borda do recorte nunca aparecer na tela. */
const REGIAO: Caixa = [5, 10, 60, 48];
const LEVANTE: Caixa = [29, 26.5, 41, 37.5];
const MARGEM = 1.5;

interface Feicao {
  properties: Record<string, unknown>;
  geometry: { type: string; coordinates: unknown } | null;
}
const ler = (nome: string): Feicao[] =>
  (
    JSON.parse(
      readFileSync(
        baixar(`${base}/${nome}.geojson`, `${nome}-${COMMIT_NE.slice(0, 8)}.geojson`),
        'utf8',
      ),
    ) as {
      features: Feicao[];
    }
  ).features;

// ---------- geometria ----------

const margem = (c: Caixa, m: number): Caixa => [c[0] - m, c[1] - m, c[2] + m, c[3] + m];

/** Anéis de uma feição Polygon ou MultiPolygon (externos e buracos, todos juntos). */
function aneis(f: Feicao): Ponto[][] {
  const g = f.geometry;
  if (!g) return [];
  if (g.type === 'Polygon') return g.coordinates as Ponto[][];
  if (g.type === 'MultiPolygon') return (g.coordinates as Ponto[][][]).flat();
  return [];
}
function linhas(f: Feicao): Ponto[][] {
  const g = f.geometry;
  if (!g) return [];
  if (g.type === 'LineString') return [g.coordinates as Ponto[]];
  if (g.type === 'MultiLineString') return g.coordinates as Ponto[][];
  return [];
}

/** Recorte de um anel por um retângulo (Sutherland-Hodgman). */
function recortarAnel(anel: Ponto[], [o, s, l, n]: Caixa): Ponto[] {
  const bordas: { dentro: (p: Ponto) => boolean; corta: (a: Ponto, b: Ponto) => Ponto }[] = [
    {
      dentro: (p) => p[0] >= o,
      corta: (a, b) => [o, a[1] + ((b[1] - a[1]) * (o - a[0])) / (b[0] - a[0])],
    },
    {
      dentro: (p) => p[0] <= l,
      corta: (a, b) => [l, a[1] + ((b[1] - a[1]) * (l - a[0])) / (b[0] - a[0])],
    },
    {
      dentro: (p) => p[1] >= s,
      corta: (a, b) => [a[0] + ((b[0] - a[0]) * (s - a[1])) / (b[1] - a[1]), s],
    },
    {
      dentro: (p) => p[1] <= n,
      corta: (a, b) => [a[0] + ((b[0] - a[0]) * (n - a[1])) / (b[1] - a[1]), n],
    },
  ];
  let saida = anel;
  for (const b of bordas) {
    const entrada = saida;
    saida = [];
    for (let i = 0; i < entrada.length; i++) {
      const atual = entrada[i] as Ponto;
      const anterior = entrada[(i + entrada.length - 1) % entrada.length] as Ponto;
      if (b.dentro(atual)) {
        if (!b.dentro(anterior)) saida.push(b.corta(anterior, atual));
        saida.push(atual);
      } else if (b.dentro(anterior)) saida.push(b.corta(anterior, atual));
    }
    if (saida.length === 0) break;
  }
  return saida;
}

/** Recorte de uma linha por um retângulo: devolve os trechos de dentro (corta nos cruzamentos). */
function recortarLinha(linha: Ponto[], [o, s, l, n]: Caixa): Ponto[][] {
  const dentro = (p: Ponto) => p[0] >= o && p[0] <= l && p[1] >= s && p[1] <= n;
  // Liang-Barsky: parte do segmento a-b que fica no retângulo, como [t0, t1], ou nulo.
  const trecho = (a: Ponto, b: Ponto): [number, number] | null => {
    let t0 = 0;
    let t1 = 1;
    const dx = b[0] - a[0];
    const dy = b[1] - a[1];
    const testes: [number, number][] = [
      [-dx, a[0] - o],
      [dx, l - a[0]],
      [-dy, a[1] - s],
      [dy, n - a[1]],
    ];
    for (const [p, q] of testes) {
      if (p === 0) {
        if (q < 0) return null;
      } else {
        const r = q / p;
        if (p < 0) t0 = Math.max(t0, r);
        else t1 = Math.min(t1, r);
      }
    }
    return t0 <= t1 ? [t0, t1] : null;
  };
  const em = (a: Ponto, b: Ponto, t: number): Ponto => [
    a[0] + (b[0] - a[0]) * t,
    a[1] + (b[1] - a[1]) * t,
  ];
  const partes: Ponto[][] = [];
  let atual: Ponto[] = [];
  for (let i = 1; i < linha.length; i++) {
    const a = linha[i - 1] as Ponto;
    const b = linha[i] as Ponto;
    const t = trecho(a, b);
    if (!t) {
      if (atual.length > 1) partes.push(atual);
      atual = [];
      continue;
    }
    if (atual.length === 0) atual.push(em(a, b, t[0]));
    atual.push(em(a, b, t[1]));
    if (!dentro(b)) {
      if (atual.length > 1) partes.push(atual);
      atual = [];
    }
  }
  if (atual.length > 1) partes.push(atual);
  return partes;
}

/** Simplificação de Douglas-Peucker (tolerância em graus), sem recursão. */
function simplificar(pts: Ponto[], tol: number): Ponto[] {
  if (pts.length < 3) return pts;
  const manter = new Uint8Array(pts.length);
  manter[0] = 1;
  manter[pts.length - 1] = 1;
  const pilha: [number, number][] = [[0, pts.length - 1]];
  while (pilha.length) {
    const [i, j] = pilha.pop() as [number, number];
    const a = pts[i] as Ponto;
    const b = pts[j] as Ponto;
    const dx = b[0] - a[0];
    const dy = b[1] - a[1];
    const comp = dx * dx + dy * dy;
    let pior = 0;
    let onde = -1;
    for (let k = i + 1; k < j; k++) {
      const p = pts[k] as Ponto;
      let d: number;
      if (comp === 0) d = Math.hypot(p[0] - a[0], p[1] - a[1]);
      else {
        const t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / comp));
        d = Math.hypot(p[0] - (a[0] + t * dx), p[1] - (a[1] + t * dy));
      }
      if (d > pior) {
        pior = d;
        onde = k;
      }
    }
    if (pior > tol && onde > 0) {
      manter[onde] = 1;
      pilha.push([i, onde], [onde, j]);
    }
  }
  return pts.filter((_, k) => manter[k] === 1);
}

function area(anel: Ponto[]): number {
  let a = 0;
  for (let i = 0; i < anel.length; i++) {
    const p = anel[i] as Ponto;
    const q = anel[(i + 1) % anel.length] as Ponto;
    a += p[0] * q[1] - q[0] * p[1];
  }
  return Math.abs(a) / 2;
}

/** Inteiros em 1/q grau, sem pontos repetidos, em diferenças. Devolve nulo se a linha some. */
function codificar(pts: Ponto[], q: number, fechado: boolean): number[] | null {
  const inteiros: Ponto[] = [];
  for (const p of pts) {
    const x = Math.round(p[0] * q);
    const y = Math.round(p[1] * q);
    const u = inteiros[inteiros.length - 1];
    if (!u || u[0] !== x || u[1] !== y) inteiros.push([x, y]);
  }
  if (fechado) {
    const p = inteiros[0];
    const u = inteiros[inteiros.length - 1];
    if (p && u && inteiros.length > 1 && p[0] === u[0] && p[1] === u[1]) inteiros.pop();
    if (inteiros.length < 3) return null;
  } else if (inteiros.length < 2) return null;
  const saida: number[] = [];
  let ax = 0;
  let ay = 0;
  for (const [x, y] of inteiros) {
    saida.push(x - ax, y - ay);
    ax = x;
    ay = y;
  }
  return saida;
}

function prepararAneis(
  bruto: Ponto[][],
  caixa: Caixa,
  tol: number,
  areaMinima: number,
  q: number,
): number[][] {
  const saida: number[][] = [];
  for (const anel of bruto) {
    // O GeoJSON repete o primeiro ponto no fim: tira antes de recortar.
    const aberto = anel.slice(0, -1);
    const recortado = recortarAnel(aberto, caixa);
    if (recortado.length < 3 || area(recortado) < areaMinima) continue;
    // Douglas-Peucker precisa de pontas fixas: fecha o anel, simplifica e reabre.
    const simples = simplificar([...recortado, recortado[0] as Ponto], tol).slice(0, -1);
    const cod = codificar(simples, q, true);
    if (cod) saida.push(cod);
  }
  return saida;
}

// ---------- o que entra ----------

/** Lagos artificiais ou criados por obras modernas, que não existiam nos tempos bíblicos. */
const LAGO_MODERNO = /razaz|razzaz|tharthar|habbaniyah|kakhovka|tsimlyansk/i;
const lagoNatural = (f: Feicao) =>
  f.properties.featurecla !== 'Reservoir' && !LAGO_MODERNO.test(String(f.properties.name ?? ''));

const CANAL = /canal|csatorna|channel|branch|bratul|borcea|soroksari/i;
/** Nomes (como aparecem no Natural Earth) dos trechos dos quatro rios com rótulo no mapa. */
const RIO_GRANDE =
  /^(nile|el bahr el abyad|euphrates|al furat|firat|tigris|dicle|shatt al arab|jordan)$/i;
/** Rios menores que entram na visão geral além dos de classe até 6. */
const RIO_EXTRA =
  /^(tevere|kiz.lirmak|karkheh|aras|kura|murat|evros|b.*k menderes|ceyhan|sakarya|haliacmon|strymnas)$/i;
/** Os braços do delta do Nilo são rio de verdade, apesar de "Branch" no nome. */
const DELTA = /^(damietta|rosetta) branch$/i;

function rioEntra(f: Feicao, geral: boolean): 0 | 1 | 2 {
  const nome = String(f.properties.name ?? '');
  const classe = Number(f.properties.scalerank ?? 99);
  if (DELTA.test(nome)) return 2;
  if (!nome || CANAL.test(nome)) return 0;
  if (RIO_GRANDE.test(nome)) return 1;
  if (!geral) return 2;
  return classe <= 6 || RIO_EXTRA.test(nome) ? 2 : 0;
}

interface Nivel {
  arquivo: string;
  caixa: Caixa;
  /** Unidades por grau. */
  q: number;
  tolTerra: number;
  tolRio: number;
  areaMinima: number;
  terra: Feicao[];
  lagos: Feicao[];
  rios: Feicao[];
  geral: boolean;
}

function gerar(n: Nivel): { bytes: number; pontos: number } {
  const caixa = margem(n.caixa, MARGEM);
  const terra = prepararAneis(n.terra.flatMap(aneis), caixa, n.tolTerra, n.areaMinima, n.q);
  const lagos = prepararAneis(
    n.lagos.filter(lagoNatural).flatMap(aneis),
    caixa,
    n.tolTerra / 2,
    n.areaMinima / 4,
    n.q,
  );
  const rios: [number, number[]][] = [];
  for (const f of n.rios) {
    const classe = rioEntra(f, n.geral);
    if (!classe) continue;
    for (const linha of linhas(f)) {
      for (const parte of recortarLinha(linha, caixa)) {
        const cod = codificar(simplificar(parte, n.tolRio), n.q, false);
        if (cod) rios.push([classe, cod]);
      }
    }
  }
  rios.sort((a, b) => b[0] - a[0]);
  const pontos =
    [...terra, ...lagos].reduce((s, a) => s + a.length / 2, 0) +
    rios.reduce((s, [, a]) => s + a.length / 2, 0);
  const bytes = gravar(`mapa/${n.arquivo}`, { v: 1, q: n.q, caixa: n.caixa, terra, lagos, rios });
  console.log(
    `  ${n.arquivo}: ${terra.length} anéis de terra, ${lagos.length} lagos, ${rios.length} trechos de rio, ${pontos} pontos, ${kb(bytes)}`,
  );
  return { bytes, pontos };
}

console.log('Mapa (Natural Earth)');
const terra10 = ler('ne_10m_land');
const lagos10 = ler('ne_10m_lakes');
const rios10 = ler('ne_10m_rivers_lake_centerlines');
const geral = gerar({
  arquivo: 'geral.json',
  caixa: REGIAO,
  q: 100,
  tolTerra: 0.012,
  tolRio: 0.012,
  areaMinima: 0.002,
  terra: terra10,
  lagos: lagos10,
  rios: rios10,
  geral: true,
});
const levante = gerar({
  arquivo: 'levante.json',
  caixa: LEVANTE,
  q: 1000,
  tolTerra: 0.002,
  tolRio: 0.002,
  areaMinima: 0.00005,
  terra: terra10,
  lagos: lagos10,
  rios: rios10,
  geral: false,
});
const total = geral.bytes + levante.bytes;
console.log(`  total: ${kb(total)}`);
if (total > 400 * 1024) throw new Error('O mapa passou de 400 KB: aumente a simplificação.');

registrarFonte({
  id: 'natural-earth',
  nome: 'Natural Earth',
  url: 'https://www.naturalearthdata.com/',
  licenca: 'Domínio público',
  atribuicao: 'Made with Natural Earth. Free vector and raster map data @ naturalearthdata.com.',
  commit: `${COMMIT_NE} (nvkelso/natural-earth-vector, v5.1.2)`,
  uso: `Mapa da Enciclopédia: terra, costa, lagos e rios da região bíblica (longitude 5 a 60 leste, latitude 10 a 48 norte), em dois níveis de detalhe (${geral.pontos + levante.pontos} pontos, ${kb(total)}). Desenho próprio em SVG, sem serviço de mapas.`,
  ordem: 22,
});
