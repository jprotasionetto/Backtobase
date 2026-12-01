'use client';

import {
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
  ZOOM_MAXIMO,
  zoomEm,
  type Tamanho,
  type Vista,
} from '@back-to-base/core';
import {
  useCallback,
  useEffect,
  useId,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
  type Ref,
} from 'react';
import { useDados } from '@/components/app/Ferramentas';

/**
 * Mapa da região bíblica desenhado em SVG pelo próprio app: sem serviço de mapas, sem
 * blocos de imagem. A geografia vem de /dados/mapa (Natural Earth, domínio público) e o
 * service worker guarda os arquivos, então funciona sem internet depois da primeira vez.
 * As contas (projeção, zoom, escolha dos pontos) ficam em @back-to-base/core (mapa.ts).
 */

/** /dados/mapa/{geral|levante}.json (gerado por scripts/import/mapa.ts) */
interface DadosMapa {
  v: number;
  q: number;
  caixa: [oeste: number, sul: number, leste: number, norte: number];
  terra: number[][];
  lagos: number[][];
  rios: [classe: number, linha: number[]][];
}

export interface PontoMapa {
  id: string;
  nome: string;
  lat: number;
  lon: number;
  confianca?: 'provavel' | 'incerto' | null | undefined;
  /** Desenho do marcador: círculo (lugar) ou triângulo (monte). */
  forma?: 'lugar' | 'monte';
}

export interface ControleMapa {
  /** Leva a vista até o ponto, aproximando pelo menos até `zoomMinimo`. */
  irPara: (lat: number, lon: number, zoomMinimo?: number) => void;
}

const PROJ = criarProjecao(REGIAO_BIBLICA);
const MUNDO: Tamanho = { largura: PROJ.largura, altura: PROJ.altura };
/** A partir desta escala (pixels por unidade do desenho) entra o desenho mais fino do Levante. */
const ESCALA_DETALHE = 1.2;

type TipoRotulo = 'mar' | 'rio' | 'regiao';
/** Rótulos fixos: [texto, lat, lon, tipo, escala mínima, escala máxima, giro em graus]. */
const ROTULOS: readonly (readonly [string, number, number, TipoRotulo, number, number, number])[] =
  [
    ['Mar Mediterrâneo', 34.3, 21.5, 'mar', 0, 2.2, 0],
    ['Mar Mediterrâneo', 33.2, 32.6, 'mar', 2.2, 16, 0],
    ['Mar Vermelho', 20.6, 38.4, 'mar', 0, 5, 56],
    ['Mar Negro', 43.3, 34.5, 'mar', 0, 5, 0],
    ['Mar Cáspio', 41.6, 50.6, 'mar', 0.6, 5, 70],
    ['Golfo Pérsico', 27.1, 51.3, 'mar', 0.6, 5, 38],
    ['Mar da Galileia', 32.82, 35.59, 'mar', 5.6, 99, 0],
    ['Mar Morto', 31.5, 35.47, 'mar', 3, 99, 0],
    ['Rio Jordão', 32.25, 35.56, 'rio', 7, 99, 0],
    ['Nilo', 27.2, 30.75, 'rio', 0.6, 12, 0],
    ['Eufrates', 34.75, 40.55, 'rio', 0.7, 12, 24],
    ['Tigre', 34.6, 43.75, 'rio', 0.7, 12, 62],
    ['Egito', 28.6, 28.6, 'regiao', 0, 5.6, 0],
    ['Canaã', 32.05, 34.98, 'regiao', 2, 9, 0],
    ['Mesopotâmia', 36.0, 40.6, 'regiao', 0, 5.6, 0],
    ['Ásia Menor', 38.9, 32.2, 'regiao', 0, 5.6, 0],
    ['Grécia', 39.4, 22.0, 'regiao', 0.6, 5.6, 0],
    ['Itália', 42.9, 12.6, 'regiao', 0, 5.6, 0],
    ['Arábia', 24.0, 45.0, 'regiao', 0, 5.6, 0],
    ['Pérsia', 31.5, 54.0, 'regiao', 0, 5.6, 0],
  ];

function caminhos(d: DadosMapa) {
  const juntar = (linhas: number[][], fechado: boolean) =>
    linhas.map((l) => caminhoSvg(l, d.q, PROJ, fechado)).join('');
  const [x0, y0] = PROJ.projetar(d.caixa[0], d.caixa[3]);
  const [x1, y1] = PROJ.projetar(d.caixa[2], d.caixa[1]);
  return {
    terra: juntar(d.terra, true),
    lagos: juntar(d.lagos, true),
    riosGrandes: juntar(
      d.rios.filter(([c]) => c === 1).map(([, l]) => l),
      false,
    ),
    riosMenores: juntar(
      d.rios.filter(([c]) => c !== 1).map(([, l]) => l),
      false,
    ),
    caixa: { x: x0, y: y0, largura: x1 - x0, altura: y1 - y0 },
  };
}

function Camada({ c, fino }: { c: ReturnType<typeof caminhos>; fino: boolean }) {
  const traco = { vectorEffect: 'non-scaling-stroke' as const, fill: 'none' };
  return (
    <>
      <path
        d={c.terra}
        fill="var(--mapa-terra)"
        fillRule="evenodd"
        stroke="var(--mapa-costa)"
        strokeWidth={fino ? 1 : 0.75}
        strokeLinejoin="round"
        vectorEffect="non-scaling-stroke"
      />
      <path
        d={c.riosMenores}
        {...traco}
        stroke="var(--mapa-agua)"
        strokeWidth={fino ? 1.1 : 0.7}
        strokeLinecap="round"
        strokeLinejoin="round"
        opacity={0.8}
      />
      <path
        d={c.riosGrandes}
        {...traco}
        stroke="var(--mapa-agua)"
        strokeWidth={fino ? 1.8 : 1.3}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d={c.lagos}
        fill="var(--mapa-mar)"
        stroke="var(--mapa-agua)"
        strokeWidth={0.75}
        vectorEffect="non-scaling-stroke"
      />
    </>
  );
}

/**
 * Marcador de um lugar. O grau de confiança não depende só da cor: local provável é cheio
 * com contorno contínuo; local incerto é vazado, com contorno tracejado.
 */
export function Marcador({
  x,
  y,
  confianca,
  forma = 'lugar',
  aberto = false,
}: {
  x: number;
  y: number;
  confianca: 'provavel' | 'incerto' | null | undefined;
  forma?: 'lugar' | 'monte' | undefined;
  aberto?: boolean;
}) {
  const provavel = confianca === 'provavel';
  const r = aberto ? 7 : 5;
  const comum = {
    fill: provavel ? 'var(--mapa-ponto)' : 'var(--mapa-halo)',
    stroke: provavel ? 'var(--mapa-halo)' : 'var(--mapa-ponto)',
    strokeWidth: provavel ? 1.5 : 2,
    ...(provavel ? {} : { strokeDasharray: '3 2.2' }),
  };
  return (
    <g transform={`translate(${x.toFixed(1)} ${y.toFixed(1)})`}>
      {aberto && (
        <circle r={r + 6} fill="none" stroke="var(--mapa-ponto)" strokeWidth={1.5} opacity={0.9} />
      )}
      {forma === 'monte' ? (
        <path
          d={`M0 ${-r - 2}L${r + 1.5} ${r - 0.5}L${-r - 1.5} ${r - 0.5}Z`}
          strokeLinejoin="round"
          {...comum}
        />
      ) : (
        <circle r={r} {...comum} />
      )}
    </g>
  );
}

/** Legenda dos dois marcadores, para pôr embaixo do mapa. */
export function LegendaConfianca({ forma = 'lugar' }: { forma?: 'lugar' | 'monte' }) {
  const item = (confianca: 'provavel' | 'incerto', texto: string) => (
    <li className="flex items-center gap-2">
      <svg
        aria-hidden
        width="22"
        height="22"
        viewBox="-11 -11 22 22"
        className="mapa shrink-0 rounded-full"
      >
        <Marcador x={0} y={0} confianca={confianca} forma={forma} />
      </svg>
      {texto}
    </li>
  );
  return (
    <ul
      aria-label="Legenda do mapa"
      className="flex flex-wrap gap-x-5 gap-y-1 text-[0.8125rem] text-ink-suave"
    >
      {item('provavel', 'Local provável (marcador cheio)')}
      {item('incerto', 'Local incerto (marcador vazado e tracejado)')}
    </ul>
  );
}

const semMovimento = () =>
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const classeBotao =
  'grid h-11 w-11 place-items-center rounded-full border border-line bg-surface text-[1.25rem] font-semibold leading-none text-ink shadow-[0_1px_4px_rgb(0_0_0/0.25)] hover:border-ink-muted disabled:opacity-45';

export function MapaBiblico({
  rotulo,
  pontos,
  centro,
  zoom = 1,
  escala,
  enquadrado = false,
  selecionado = null,
  aoSelecionar,
  rotularPontos = true,
  distancia = 26,
  className = 'h-[min(62vh,560px)] min-h-[300px]',
  controle,
  children,
}: {
  /** Nome do mapa para leitores de tela. */
  rotulo: string;
  /** Do mais para o menos importante (mais citado primeiro). */
  pontos: readonly PontoMapa[];
  /** Vista inicial; sem centro, mostra a região inteira. */
  centro?: { lat: number; lon: number } | undefined;
  /** Zoom inicial, em vezes sobre a região inteira. */
  zoom?: number;
  /** Ou a escala inicial em pixels por unidade do desenho (igual em qualquer tela). */
  escala?: number;
  /** Ou a vista que mostra os pontos de uma vez (menos algum isolado, muito longe do grupo). */
  enquadrado?: boolean;
  selecionado?: string | null;
  /** Toque num ponto (id) ou fora de todos (null). Sem isso, os pontos não são clicáveis. */
  aoSelecionar?: ((id: string | null) => void) | undefined;
  rotularPontos?: boolean;
  /** Distância mínima, em pixels, entre dois pontos mostrados ao mesmo tempo. */
  distancia?: number;
  /** Classes de altura da moldura. */
  className?: string;
  controle?: Ref<ControleMapa>;
  /** Conteúdo por cima do mapa (cartão do lugar aberto). */
  children?: React.ReactNode;
}) {
  const idAjuda = useId();
  const geral = useDados<DadosMapa>('mapa/geral.json');
  const levante = useDados<DadosMapa>('mapa/levante.json');
  const cGeral = useMemo(() => (geral.dados ? caminhos(geral.dados) : null), [geral.dados]);
  const cLevante = useMemo(() => (levante.dados ? caminhos(levante.dados) : null), [levante.dados]);
  const idRecorte = `mapa${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`;

  // ----- tamanho da moldura -----
  const area = useRef<HTMLDivElement>(null);
  const [tela, setTela] = useState<Tamanho | null>(null);
  useEffect(() => {
    const el = area.current;
    if (!el) return;
    const medir = () => {
      const r = el.getBoundingClientRect();
      if (r.width > 0 && r.height > 0) setTela({ largura: r.width, altura: r.height });
    };
    medir();
    const obs = new ResizeObserver(medir);
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  // ----- vista -----
  const [vistaLivre, setVistaLivre] = useState<Vista | null>(null);
  const medida = useMemo(() => tela ?? { largura: 360, altura: 300 }, [tela]);
  const projetados = useMemo(
    () =>
      pontos
        .filter((p) => dentroDaCaixa(p.lon, p.lat, REGIAO_BIBLICA))
        .map((p) => {
          const [x, y] = PROJ.projetar(p.lon, p.lat);
          return { ...p, x, y };
        }),
    [pontos],
  );
  const inicial = useMemo<Vista>(() => {
    if (enquadrado) return enquadrar(semIsolados(projetados), medida, MUNDO);
    const [cx, cy] = centro
      ? PROJ.projetar(centro.lon, centro.lat)
      : [MUNDO.largura / 2, MUNDO.altura / 2];
    return limitarVista(
      { cx, cy, k: escala ? escala / escalaBase(medida, MUNDO) : zoom },
      medida,
      MUNDO,
    );
  }, [centro, zoom, escala, enquadrado, projetados, medida]);
  const vista = limitarVista(vistaLivre ?? inicial, medida, MUNDO);
  const t = transformacao(vista, medida, MUNDO);

  const animacao = useRef(0);
  const parar = () => cancelAnimationFrame(animacao.current);
  useEffect(() => () => cancelAnimationFrame(animacao.current), []);

  /** Aplica uma mudança sobre a vista atual (sempre dentro dos limites). */
  const mudar = useCallback(
    (f: (v: Vista) => Vista) =>
      setVistaLivre((antes) => f(limitarVista(antes ?? inicial, medida, MUNDO))),
    [inicial, medida],
  );

  /** Vai até a vista pedida; com "reduzir movimento" ligado, troca de uma vez. */
  const irAte = useCallback(
    (alvoPedido: Vista) => {
      parar();
      const alvo = limitarVista(alvoPedido, medida, MUNDO);
      if (semMovimento()) {
        setVistaLivre(alvo);
        return;
      }
      const de = limitarVista(vistaLivre ?? inicial, medida, MUNDO);
      const comeco = performance.now();
      const passo = (agora: number) => {
        const p = Math.min(1, (agora - comeco) / 320);
        const s = 1 - (1 - p) ** 3;
        setVistaLivre({
          cx: de.cx + (alvo.cx - de.cx) * s,
          cy: de.cy + (alvo.cy - de.cy) * s,
          k: de.k * (alvo.k / de.k) ** s,
        });
        if (p < 1) animacao.current = requestAnimationFrame(passo);
      };
      animacao.current = requestAnimationFrame(passo);
    },
    [inicial, vistaLivre, medida],
  );

  useImperativeHandle(
    controle,
    () => ({
      irPara: (lat, lon, zoomMinimo = 6) => {
        const [cx, cy] = PROJ.projetar(lon, lat);
        irAte({ cx, cy, k: Math.max(vista.k, zoomMinimo) });
      },
    }),
    [irAte, vista.k],
  );

  // ----- pontos -----
  const iAberto = selecionado ? projetados.findIndex((p) => p.id === selecionado) : -1;
  const sempre = iAberto >= 0 ? [iAberto] : [];
  const visiveis = tela
    ? selecionarPontos(projetados, t, tela, { distancia, maximo: 260, folga: 14, sempre })
    : [];
  const comNome = rotularPontos
    ? new Set(
        selecionarPontos(
          visiveis.map((i) => projetados[i] ?? { x: 0, y: 0 }),
          t,
          medida,
          { distancia: 104, distanciaY: 24, maximo: 36, sempre: iAberto >= 0 ? [0] : [] },
        ).map((j) => visiveis[j]),
      )
    : new Set<number>();

  // ----- rótulos fixos (mares, rios, regiões) -----
  const rotulos = ROTULOS.flatMap(([texto, lat, lon, tipo, min, max, giro]) => {
    if (!tela || t.e < min || t.e >= max) return [];
    const [mx, my] = PROJ.projetar(lon, lat);
    const x = mx * t.e + t.tx;
    const y = my * t.e + t.ty;
    if (x < -80 || y < -20 || x > tela.largura + 80 || y > tela.altura + 20) return [];
    return [{ texto, tipo, giro, x, y, meia: texto.length * (tipo === 'regiao' ? 4.8 : 3.8) }];
  });
  /** O nome do ponto `i` cairia em cima de um rótulo fixo? (os girados não entram na conta) */
  const sobreRotulo = (i: number, r: (typeof rotulos)[number]) => {
    const p = projetados[i];
    if (!p || r.giro) return false;
    const nx = p.x * t.e + t.tx;
    const ny = p.y * t.e + t.ty - 9;
    return Math.abs(ny - r.y) < 18 && Math.abs(nx - r.x) < p.nome.length * 3.4 + 4 + r.meia;
  };
  // Mar, rio e região ficam; o nome do ponto que cairia em cima some (o ponto continua lá).
  // A exceção é o ponto aberto: o nome dele fica e o rótulo fixo é que cede o lugar.
  const rotulosNaTela = rotulos.filter((r) => iAberto < 0 || !sobreRotulo(iAberto, r));
  for (const i of [...comNome]) {
    if (i !== undefined && i !== iAberto && rotulos.some((r) => sobreRotulo(i, r)))
      comNome.delete(i);
  }

  // ----- gestos -----
  const dedos = useRef(new Map<number, { x: number; y: number }>());
  const toque = useRef<{ x: number; y: number; andou: boolean } | null>(null);
  const posicao = (e: { clientX: number; clientY: number }) => {
    const r = area.current?.getBoundingClientRect();
    return { x: e.clientX - (r?.left ?? 0), y: e.clientY - (r?.top ?? 0) };
  };

  const aoApertar = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    parar();
    e.currentTarget.setPointerCapture(e.pointerId);
    const p = posicao(e);
    dedos.current.set(e.pointerId, p);
    toque.current = dedos.current.size === 1 ? { ...p, andou: false } : null;
  };
  const aoMover = (e: React.PointerEvent<HTMLDivElement>) => {
    const antes = dedos.current.get(e.pointerId);
    if (!antes) return;
    const agora = posicao(e);
    const outros = [...dedos.current.entries()].filter(([id]) => id !== e.pointerId);
    dedos.current.set(e.pointerId, agora);
    const outro = outros[0]?.[1];
    if (!outro) {
      const inicio = toque.current;
      if (inicio && !inicio.andou && Math.hypot(agora.x - inicio.x, agora.y - inicio.y) < 6) return;
      if (inicio) inicio.andou = true;
      mudar((v) => arrastar(v, medida, MUNDO, agora.x - antes.x, agora.y - antes.y));
      return;
    }
    // Pinça: o zoom segue a distância entre os dedos e o mapa acompanha o ponto do meio.
    const d0 = Math.hypot(antes.x - outro.x, antes.y - outro.y);
    const d1 = Math.hypot(agora.x - outro.x, agora.y - outro.y);
    const m0 = { x: (antes.x + outro.x) / 2, y: (antes.y + outro.y) / 2 };
    const m1 = { x: (agora.x + outro.x) / 2, y: (agora.y + outro.y) / 2 };
    mudar((v) =>
      arrastar(
        zoomEm(v, medida, MUNDO, d0 > 0 ? d1 / d0 : 1, m0.x, m0.y),
        medida,
        MUNDO,
        m1.x - m0.x,
        m1.y - m0.y,
      ),
    );
  };
  const aoSoltar = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dedos.current.delete(e.pointerId)) return;
    const inicio = toque.current;
    toque.current = null;
    if (e.type !== 'pointerup' || !inicio || inicio.andou || !aoSelecionar) return;
    const i = pontoMaisProximo(projetados, visiveis, t, inicio.x, inicio.y);
    aoSelecionar(i === null ? null : (projetados[i]?.id ?? null));
  };

  // A roda só aproxima depois de um clique no mapa (ou com Ctrl); antes disso rola a página.
  useEffect(() => {
    const el = area.current;
    if (!el) return;
    const aoRodar = (e: WheelEvent) => {
      const pinca = e.ctrlKey || e.metaKey;
      if (!pinca && document.activeElement !== el) return;
      e.preventDefault();
      cancelAnimationFrame(animacao.current);
      const p = el.getBoundingClientRect();
      const passo = e.deltaMode === 1 ? e.deltaY * 16 : e.deltaY;
      const fator = Math.exp(-passo * (pinca ? 0.01 : 0.0018));
      mudar((v) => zoomEm(v, medida, MUNDO, fator, e.clientX - p.left, e.clientY - p.top));
    };
    el.addEventListener('wheel', aoRodar, { passive: false });
    return () => el.removeEventListener('wheel', aoRodar);
  }, [mudar, medida]);

  const aoTeclar = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const passo = 64;
    const setas: Record<string, [number, number]> = {
      ArrowLeft: [passo, 0],
      ArrowRight: [-passo, 0],
      ArrowUp: [0, passo],
      ArrowDown: [0, -passo],
    };
    const seta = setas[e.key];
    if (seta) mudar((v) => arrastar(v, medida, MUNDO, seta[0], seta[1]));
    else if (e.key === '+' || e.key === '=') irAte(zoomEm(vista, medida, MUNDO, 1.6));
    else if (e.key === '-' || e.key === '_') irAte(zoomEm(vista, medida, MUNDO, 1 / 1.6));
    else if (e.key === '0' || e.key === 'Home') irAte(inicial);
    else return;
    e.preventDefault();
  };

  const detalhe = cLevante && t.e >= ESCALA_DETALHE ? cLevante : null;
  /** Sobra de dois pixels (em unidades do desenho) do recorte fino sobre o geral. */
  const sobra = 2 / t.e;
  const noInicio =
    Math.abs(vista.k - inicial.k) < 0.01 &&
    Math.abs(vista.cx - inicial.cx) < 0.5 &&
    Math.abs(vista.cy - inicial.cy) < 0.5;

  return (
    <div className="flex flex-col gap-2">
      <div className={`mapa relative overflow-hidden rounded-md border border-line ${className}`}>
        <div
          ref={area}
          role="group"
          aria-roledescription="mapa"
          aria-label={rotulo}
          aria-describedby={idAjuda}
          tabIndex={0}
          className="mapa-area absolute inset-0 rounded-md focus-visible:outline-offset-[-3px]"
          onPointerDown={aoApertar}
          onPointerMove={aoMover}
          onPointerUp={aoSoltar}
          onPointerCancel={aoSoltar}
          onDoubleClick={(e) => {
            const p = posicao(e);
            irAte(zoomEm(vista, medida, MUNDO, 2, p.x, p.y));
          }}
          onKeyDown={aoTeclar}
        >
          {tela && (
            <svg
              aria-hidden
              width={tela.largura}
              height={tela.altura}
              viewBox={`0 0 ${tela.largura} ${tela.altura}`}
              className="block"
            >
              <g
                transform={`translate(${t.tx.toFixed(2)} ${t.ty.toFixed(2)}) scale(${t.e.toFixed(5)})`}
              >
                {/* Com o detalhe do Levante na tela, o desenho geral é recortado FORA da caixa do
                    Levante e o fino DENTRO dela (com dois pixels de sobra, para não ficar emenda). */}
                {detalhe && (
                  <defs>
                    <clipPath id={`${idRecorte}-fora`}>
                      <path
                        clipRule="evenodd"
                        d={`M-200 -200H${MUNDO.largura + 200}V${MUNDO.altura + 200}H-200ZM${detalhe.caixa.x} ${detalhe.caixa.y}h${detalhe.caixa.largura}v${detalhe.caixa.altura}h${-detalhe.caixa.largura}Z`}
                      />
                    </clipPath>
                    <clipPath id={`${idRecorte}-dentro`}>
                      <rect
                        x={detalhe.caixa.x - sobra}
                        y={detalhe.caixa.y - sobra}
                        width={detalhe.caixa.largura + 2 * sobra}
                        height={detalhe.caixa.altura + 2 * sobra}
                      />
                    </clipPath>
                  </defs>
                )}
                {cGeral && (
                  <g {...(detalhe ? { clipPath: `url(#${idRecorte}-fora)` } : {})}>
                    <Camada c={cGeral} fino={false} />
                  </g>
                )}
                {detalhe && (
                  <g clipPath={`url(#${idRecorte}-dentro)`}>
                    <Camada c={detalhe} fino />
                  </g>
                )}
              </g>
              <g>
                {rotulosNaTela.map(({ texto, tipo, giro, x, y }) => {
                  const agua = tipo !== 'regiao';
                  return (
                    <text
                      key={`${texto}${giro}${tipo}`}
                      x={x}
                      y={y}
                      textAnchor="middle"
                      {...(giro
                        ? { transform: `rotate(${giro} ${x.toFixed(1)} ${y.toFixed(1)})` }
                        : {})}
                      className={agua ? 'mapa-rotulo-mar' : 'mapa-rotulo-terra'}
                      fill={agua ? 'var(--mapa-rotulo-mar)' : 'var(--mapa-rotulo-terra)'}
                      style={
                        agua
                          ? {
                              fontFamily: 'var(--font-accent)',
                              fontStyle: 'italic',
                              fontSize: tipo === 'rio' ? 14 : 16,
                              strokeWidth: tipo === 'rio' ? 3 : 0,
                              stroke: tipo === 'rio' ? 'var(--mapa-terra)' : undefined,
                            }
                          : {
                              fontFamily: 'var(--font-ui)',
                              fontSize: 10.5,
                              fontWeight: 600,
                              letterSpacing: '0.16em',
                              textTransform: 'uppercase',
                              strokeWidth: 0,
                            }
                      }
                    >
                      {texto}
                    </text>
                  );
                })}
              </g>
              <g>
                {[...visiveis].reverse().map((i) => {
                  const p = projetados[i];
                  if (!p) return null;
                  const x = p.x * t.e + t.tx;
                  const y = p.y * t.e + t.ty;
                  const aberto = i === iAberto;
                  return (
                    <g key={p.id} data-ponto={p.id}>
                      <Marcador
                        x={x}
                        y={y}
                        confianca={p.confianca}
                        forma={p.forma}
                        aberto={aberto}
                      />
                      {comNome.has(i) && (
                        <text
                          x={x}
                          y={y - (aberto ? 12 : 9)}
                          textAnchor="middle"
                          fill="var(--text)"
                          style={{
                            fontFamily: 'var(--font-ui)',
                            fontSize: aberto ? 13 : 12,
                            fontWeight: aberto ? 700 : 600,
                          }}
                        >
                          {p.nome}
                        </text>
                      )}
                    </g>
                  );
                })}
              </g>
            </svg>
          )}
          {!cGeral && (
            <p
              role="status"
              className="absolute inset-x-0 top-1/2 -translate-y-1/2 px-6 text-center text-[0.875rem] text-ink-suave"
            >
              {geral.erro ? '' : 'Desenhando o mapa…'}
            </p>
          )}
        </div>
        {geral.erro && (
          <div className="absolute inset-x-3 top-3 flex flex-wrap items-center gap-3 rounded-md border border-line bg-surface p-3 text-[0.875rem] text-ink">
            <span>{geral.erro} Os pontos continuam nos lugares certos, só falta o desenho.</span>
            <button type="button" onClick={geral.tentar} className="botao-secundario min-h-11">
              Tentar de novo
            </button>
          </div>
        )}
        <div className="absolute right-2 top-2 flex flex-col gap-2">
          <button
            type="button"
            aria-label="Aproximar"
            title="Aproximar"
            disabled={vista.k >= ZOOM_MAXIMO}
            onClick={() => irAte(zoomEm(vista, medida, MUNDO, 1.8))}
            className={classeBotao}
          >
            +
          </button>
          <button
            type="button"
            aria-label="Afastar"
            title="Afastar"
            disabled={vista.k <= 1}
            onClick={() => irAte(zoomEm(vista, medida, MUNDO, 1 / 1.8))}
            className={classeBotao}
          >
            −
          </button>
          <button
            type="button"
            aria-label="Voltar ao início"
            title="Voltar ao início"
            disabled={noInicio}
            onClick={() => irAte(inicial)}
            className={classeBotao}
          >
            <svg
              aria-hidden
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M3 12a9 9 0 1 0 3-6.7" />
              <path d="M3 4v5h5" />
            </svg>
          </button>
        </div>
        {children}
      </div>
      <p id={idAjuda} className="text-[0.75rem] leading-relaxed text-ink-muted">
        Arraste para mover. Para aproximar: pinça, botões ou roda do mouse (depois de clicar no
        mapa). No teclado: setas, + e -, e 0 para voltar ao início.
      </p>
    </div>
  );
}
