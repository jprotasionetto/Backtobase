'use client';

import { separarCapId, diaDoPlano } from '@back-to-base/core';

/**
 * Cenas da Bíblia em traço fino, que se desenham na tela e depois respiram devagar.
 * Deus aparece pelos símbolos da própria Escritura (luz, fogo, porta), nunca como figura humana.
 */
export type Cena =
  | 'criacao'
  | 'patriarcas'
  | 'exodo'
  | 'lei'
  | 'historicos'
  | 'poeticos'
  | 'profetas'
  | 'evangelhos'
  | 'atos'
  | 'cartas'
  | 'porta'
  | 'noite';

export const LEGENDA: Record<Cena, string> = {
  criacao: 'Haja luz',
  patriarcas: 'Olha para o céu e conta as estrelas',
  exodo: 'O mar se abriu',
  lei: 'As tábuas no monte',
  historicos: 'As portas da cidade',
  poeticos: 'A harpa de Davi',
  profetas: 'A brasa sobre os lábios',
  evangelhos: 'Um barco na Galileia',
  atos: 'Línguas como de fogo',
  cartas: 'Cartas às igrejas',
  porta: 'A porta aberta',
  noite: 'Lâmpada para os meus pés',
};

const HISTORICOS = ['Js', 'Jz', 'Rt', '1Sm', '2Sm', '1Rs', '2Rs', '1Cr', '2Cr', 'Ed', 'Ne', 'Et'];
const POETICOS = ['Jó', 'Sl', 'Pv', 'Ec', 'Ct'];
const PROFETAS = [
  'Is',
  'Jr',
  'Lm',
  'Ez',
  'Dn',
  'Os',
  'Jl',
  'Am',
  'Ob',
  'Jn',
  'Mq',
  'Na',
  'Hc',
  'Sf',
  'Ag',
  'Zc',
  'Ml',
];
const EVANGELHOS = ['Mt', 'Mc', 'Lc', 'Jo'];

/** A cena do livro e capítulo: Gênesis 1 a 11 é a criação, Êxodo 19 em diante é a Lei, e assim por diante. */
export function cenaDoCapitulo(ab: string, cap: number): Cena {
  if (ab === 'Gn') return cap <= 11 ? 'criacao' : 'patriarcas';
  if (ab === 'Êx') return cap <= 18 ? 'exodo' : 'lei';
  if (['Lv', 'Nm', 'Dt'].includes(ab)) return 'lei';
  if (HISTORICOS.includes(ab)) return 'historicos';
  if (POETICOS.includes(ab)) return 'poeticos';
  if (PROFETAS.includes(ab)) return 'profetas';
  if (EVANGELHOS.includes(ab)) return 'evangelhos';
  if (ab === 'At') return 'atos';
  if (ab === 'Ap') return 'porta';
  return 'cartas';
}

/** A cena do dia: o primeiro texto da leitura. */
export function cenaDoDia(dia: number): Cena {
  const id = diaDoPlano(dia).chs[0];
  if (!id) return 'porta';
  const { ab, capitulo } = separarCapId(id);
  return cenaDoCapitulo(ab, capitulo);
}

type P = { i?: number; c?: string; d: string; soleira?: boolean };
/** Um traço que se desenha (pathLength 1). */
function T({ d, i = 0, c = '', soleira = false }: P) {
  return (
    <path
      d={d}
      pathLength={1}
      className={`traco ${c}`}
      style={{ ['--i' as string]: i }}
      {...(soleira ? { stroke: 'var(--detalhe)', strokeWidth: 2.5 } : {})}
    />
  );
}

/** Estrela de quatro pontas que pisca. */
function Estrela({ x, y, i, r = 3 }: { x: number; y: number; i: number; r?: number }) {
  return <T d={`M${x - r} ${y}H${x + r}M${x} ${y - r}V${y + r}`} i={i} c="brilho" />;
}

/** Chama que tremula. */
function Chama({ x, y, s = 1, i = 0 }: { x: number; y: number; s?: number; i?: number }) {
  return (
    <g className="chama" style={{ transformOrigin: `${x}px ${y}px`, ['--i' as string]: i }}>
      <T
        i={i}
        d={`M${x} ${y}c${-9 * s} ${-6 * s} ${-10 * s} ${-16 * s} ${-3 * s} ${-26 * s}c${1 * s} ${8 * s} ${6 * s} ${9 * s} ${7 * s} ${2 * s}c${6 * s} ${8 * s} ${6 * s} ${18 * s} ${-4 * s} ${24 * s}`}
      />
    </g>
  );
}

const ondas = (y: number, i: number, x0 = 20, x1 = 300, passo = 20) => {
  let d = `M${x0} ${y}`;
  for (let x = x0; x < x1; x += passo) d += `q${passo / 4} -4 ${passo / 2} 0t${passo / 2} 0`;
  return <T d={d} i={i} c="onda" />;
};

const raios = (
  cx: number,
  cy: number,
  r0: number,
  r1: number,
  n: number,
  de: number,
  ate: number,
  i: number,
) =>
  Array.from({ length: n }, (_, k) => {
    const a = ((de + ((ate - de) * k) / (n - 1)) * Math.PI) / 180;
    return (
      <T
        key={k}
        i={i + k * 0.3}
        c="raio"
        d={`M${(cx + r0 * Math.cos(a)).toFixed(1)} ${(cy - r0 * Math.sin(a)).toFixed(1)}L${(cx + r1 * Math.cos(a)).toFixed(1)} ${(cy - r1 * Math.sin(a)).toFixed(1)}`}
      />
    );
  });

function Cena({ cena }: { cena: Cena }) {
  switch (cena) {
    case 'criacao':
      return (
        <>
          <T d="M10 130H310" i={0} />
          <T d="M122 130A38 38 0 0 1 198 130" i={1} />
          {raios(160, 130, 50, 74, 11, 10, 170, 2)}
          {ondas(144, 4, 30, 290)}
          {ondas(154, 5, 60, 260, 24)}
          <T d="M58 58q7-7 14 0q7-7 14 0" i={6} c="voo" />
          <T d="M236 40q5-5 10 0q5-5 10 0" i={6.5} c="voo" />
          <Estrela x={40} y={28} i={7} />
          <Estrela x={282} y={70} i={7.5} />
        </>
      );
    case 'patriarcas':
      return (
        <>
          <T d="M14 140H306" i={0} />
          <T d="M112 140L160 86L208 140" i={1} />
          <T d="M160 86L146 140M160 86L174 140" i={2} />
          <T d="M160 86V76" i={2.5} />
          <T
            d="M236 140V104M236 104c-8-10-20-12-30-8M236 104c8-10 20-12 30-8M236 104c-4-12-2-22 6-28"
            i={3}
          />
          {[
            [36, 30],
            [70, 52],
            [104, 22],
            [140, 44],
            [186, 20],
            [220, 48],
            [258, 28],
            [292, 54],
            [54, 84],
            [276, 86],
          ].map(([x, y], k) => (
            <Estrela key={k} x={x ?? 0} y={y ?? 0} i={4 + k * 0.4} r={k % 3 === 0 ? 4 : 2.5} />
          ))}
        </>
      );
    case 'exodo':
      return (
        <>
          <T d="M20 140C40 96 70 70 128 58" i={0} />
          <T d="M300 140C280 96 250 70 192 58" i={0.5} />
          <T d="M36 140C54 106 80 86 128 76M52 140C68 114 90 100 128 94" i={1} c="onda" />
          <T d="M284 140C266 106 240 86 192 76M268 140C252 114 230 100 192 94" i={1.5} c="onda" />
          <T d="M128 140L148 64M192 140L172 64" i={2} />
          <T d="M156 140v-6M160 124v-6M164 108v-5M160 94v-4" i={3} />
          <Chama x={160} y={46} s={1.2} i={4} />
          {ondas(150, 5, 10, 120, 18)}
          {ondas(150, 5.5, 200, 310, 18)}
        </>
      );
    case 'lei':
      return (
        <>
          <T d="M10 140L96 70L130 94L170 46L210 86L240 66L310 140" i={0} />
          <T d="M128 128V96a16 16 0 0 1 32 0V128ZM164 128V96a16 16 0 0 1 32 0V128Z" i={1.5} />
          <T d="M136 104h16M136 112h16M136 120h12M172 104h16M172 112h16M172 120h12" i={2.5} />
          {raios(170, 40, 10, 26, 7, 30, 150, 3.5)}
          <T d="M40 38h40M54 30h34M230 30h44M244 22h30" i={4.5} c="onda" />
        </>
      );
    case 'historicos':
      return (
        <>
          <T d="M20 140V92H300V140" i={0} />
          <T
            d="M20 92v-10h12v10h12v-10h12v10h12v-10h12v10M252 92v-10h12v10h12v-10h12v10h12v-10"
            i={1}
          />
          <T d="M60 92V60h28v32M232 92V60h28v32M60 60l14-12l14 12M232 60l14-12l14 12" i={1.5} />
          <T d="M140 140V112a20 20 0 0 1 40 0V140" i={2} />
          <T d="M160 92V100" i={2.5} />
          <T d="M138 46L146 28L160 40L174 28L182 46Z" i={3} />
          <Estrela x={146} y={22} i={4} r={2.5} />
          <Estrela x={174} y={22} i={4.4} r={2.5} />
          <Estrela x={160} y={34} i={4.8} r={2.5} />
          <T d="M30 140h260" i={0.5} />
        </>
      );
    case 'poeticos':
      return (
        <>
          <T d="M118 142C96 104 104 62 132 36M202 142C224 104 216 62 188 36" i={0} />
          <T d="M130 44H190M116 142H204" i={1} />
          {[140, 148, 156, 164, 172, 180].map((x, k) => (
            <T key={x} d={`M${x} 44V142`} i={2 + k * 0.2} c="corda" />
          ))}
          <T d="M228 54v-20l14-4v20M228 54a4 4 0 1 1-1-1M242 50a4 4 0 1 1-1-1" i={4} c="nota" />
          <T d="M80 70v-16l10-3v16M80 70a3.5 3.5 0 1 1-1-1" i={4.6} c="nota" />
          {ondas(150, 5, 40, 280, 30)}
        </>
      );
    case 'profetas':
      return (
        <>
          <T d="M86 66h148M86 128h148" i={0} />
          <T
            d="M86 66a8 31 0 1 0 0 62a8 31 0 1 0 0-62M234 66a8 31 0 1 1 0 62a8 31 0 1 1 0-62"
            i={1}
          />
          <T d="M104 82h112M104 92h100M104 102h108M104 112h88" i={2} />
          <T d="M200 34l30-14M214 40l-6 10" i={3} />
          <Chama x={234} y={26} s={0.8} i={3.5} />
          <Estrela x={60} y={34} i={4.5} />
          <Estrela x={274} y={52} i={5} />
        </>
      );
    case 'evangelhos':
      return (
        <>
          <T d="M96 112Q160 138 224 112Z" i={0} />
          <T d="M160 116V36" i={1} />
          <T d="M160 42L206 104H160" i={1.5} />
          <T d="M164 104c10 10 4 24-6 30M174 104c12 14 2 28-10 32" i={2.5} c="rede" />
          {ondas(126, 3, 20, 300)}
          {ondas(140, 3.5, 40, 280, 24)}
          {ondas(152, 4, 70, 250, 28)}
          <T d="M262 44a12 12 0 1 1-24 0a12 12 0 1 1 24 0" i={4.5} />
          {raios(250, 44, 16, 24, 6, 0, 360, 5)}
        </>
      );
    case 'atos':
      return (
        <>
          <T d="M14 140H306" i={0} />
          <T d="M20 60q40-22 80 0t80 0t80 0M40 84q36-18 72 0t72 0t72 0" i={1} c="onda" />
          {[84, 122, 160, 198, 236].map((x, k) => (
            <Chama key={x} x={x} y={132 - (k % 2) * 8} s={0.9} i={2.5 + k * 0.4} />
          ))}
        </>
      );
    case 'cartas':
      return (
        <>
          <T d="M92 40H220L236 56V136H92Z" i={0} />
          <T d="M220 40V56H236" i={0.8} />
          <T d="M108 66h96M108 78h108M108 90h88M108 102h104M108 114h60" i={1.5} />
          <T d="M200 126a8 8 0 1 0 16 0a8 8 0 1 0-16 0" i={2.5} soleira />
          <T d="M246 24C276 40 284 70 270 96L252 120M262 70l-14 10M270 52l-16 8" i={3} />
          <Estrela x={60} y={52} i={4} />
        </>
      );
    case 'noite':
      return (
        <>
          <T d="M246 26a22 22 0 1 0 22 30a18 18 0 1 1-22-30" i={0} />
          {[
            [40, 30],
            [84, 56],
            [128, 24],
            [186, 48],
            [298, 84],
            [60, 96],
          ].map(([x, y], k) => (
            <Estrela key={k} x={x ?? 0} y={y ?? 0} i={1 + k * 0.4} r={k % 2 ? 2.5 : 3.5} />
          ))}
          <T d="M118 132Q160 150 206 126Q196 116 160 118Q132 120 118 132Z" i={3} />
          <T d="M206 126l18-6" i={3.5} />
          <Chama x={222} y={118} s={0.7} i={4} />
          <T d="M100 146H240" i={4.5} />
        </>
      );
    case 'porta':
    default:
      return (
        <>
          <T d="M130 140V40H190V140" i={0} />
          <T d="M130 40L148 50V134L130 140" i={1} />
          <T d="M143 92v6" i={1.5} />
          <T d="M158 52V136M168 50V138M178 48V138" i={2} c="raio" />
          {raios(160, 143, 4, 16, 9, 195, 345, 2.5)}
          <Estrela x={60} y={40} i={4} />
          <Estrela x={262} y={30} i={4.5} />
          <Estrela x={286} y={78} i={5} r={2.5} />
          <Estrela x={36} y={92} i={5.4} r={2.5} />
          <T d="M104 141H216" i={5.5} soleira />
        </>
      );
  }
}

export function Ilustracao({
  cena,
  className = '',
  legenda = true,
}: {
  cena: Cena;
  className?: string;
  legenda?: boolean;
}) {
  return (
    <figure className={`ilustra ${className}`}>
      <svg
        key={cena}
        viewBox="0 0 320 160"
        fill="none"
        stroke="currentColor"
        strokeWidth={1.4}
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden
        className="block h-auto w-full overflow-visible"
      >
        <Cena cena={cena} />
      </svg>
      {legenda && (
        <figcaption className="frase mt-3 text-[1rem] text-ink-muted">{LEGENDA[cena]}</figcaption>
      )}
    </figure>
  );
}
