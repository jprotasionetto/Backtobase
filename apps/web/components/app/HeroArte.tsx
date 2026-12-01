'use client';

import Image from 'next/image';
import { useIdioma, type Chave } from '@/lib/i18n';

/** Fotos de topo das páginas (public/arte), com o texto alternativo no dicionário `artes`. */
const ARTES = {
  salmo: ['/arte/salmo-do-dia.webp', 'artes.salmoAlt'],
  proverbio: ['/arte/proverbio-do-dia.webp', 'artes.proverbioAlt'],
  igreja: ['/arte/igreja.webp', 'artes.igrejaAlt'],
  sermao: ['/arte/igreja-sermao.webp', 'artes.sermaoAlt'],
  celula: ['/arte/igreja-celula.webp', 'artes.celulaAlt'],
  // No celular as velas e as mãos iluminadas ficam atrás do rótulo dourado: o recorte vai
  // mais à direita e a foto escurece um pouco, para o rótulo manter o contraste de 4,5:1.
  pedidos: [
    '/arte/igreja-pedidos.webp',
    'artes.pedidosAlt',
    'object-[85%_center] brightness-75 md:object-center md:brightness-100',
  ],
  explorar: ['/arte/explorar.webp', 'artes.explorarAlt'],
  seguindo: ['/arte/seguindo.webp', 'artes.seguindoAlt'],
  busca: ['/arte/busca.webp', 'artes.buscaAlt'],
  dicionario: ['/arte/dicionario.webp', 'artes.dicionarioAlt'],
  enciclopedia: ['/arte/enciclopedia.webp', 'artes.enciclopediaAlt'],
  mapa: ['/arte/mapa.webp', 'artes.mapaAlt'],
  calculadora: ['/arte/calculadora.webp', 'artes.calculadoraAlt'],
  eu: ['/arte/eu.webp', 'artes.euAlt'],
  destaques: ['/arte/eu-destaques.webp', 'artes.destaquesAlt'],
  diario: ['/arte/eu-diario.webp', 'artes.diarioAlt'],
  conta: ['/arte/conta.webp', 'artes.contaAlt'],
} as const satisfies Record<string, readonly [string, Chave, string?]>;
export type ArteDePagina = keyof typeof ARTES;

/** Máscara escura do topo (a mesma do Progresso): sobe do preto no celular, vem da esquerda no computador. */
function MascaraPadrao() {
  return (
    <>
      <div
        aria-hidden
        className="absolute inset-0 bg-[linear-gradient(0deg,#0a0a0a_0%,rgb(10_10_10/0.85)_45%,rgb(10_10_10/0.3)_100%)] md:bg-[linear-gradient(90deg,rgb(10_10_10/0.96)_0%,rgb(10_10_10/0.75)_45%,rgb(10_10_10/0.15)_100%)]"
      />
      <div
        aria-hidden
        className="absolute inset-0 bg-[linear-gradient(0deg,#0a0a0a_0%,rgb(10_10_10/0)_45%)]"
      />
    </>
  );
}

/**
 * Banner de topo com imagem: a foto cobre a seção, a máscara escura fica por cima e o
 * conteúdo (título, botões) vai em `children`. No celular o recorte puxa para a direita
 * (70%), onde fica o assunto das fotos 21:9, para ele não sumir atrás do título.
 */
export function HeroArte({
  src,
  alt,
  rotuladoPor,
  className = 'min-h-[420px]',
  sizes = '(max-width: 768px) 100vw, 1200px',
  classeImagem = 'object-[70%_center] md:object-center',
  foco,
  mascara,
  children,
}: {
  src: string;
  alt: string;
  /** id do título que nomeia a seção. */
  rotuladoPor: string;
  /** Classes da seção (altura mínima). */
  className?: string;
  sizes?: string;
  /** Classes de recorte da imagem (object-position). */
  classeImagem?: string;
  /** Ponto de foco fixo (object-position), para as imagens que já têm o seu. */
  foco?: string;
  /** Máscara própria no lugar da padrão. */
  mascara?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <section
      aria-labelledby={rotuladoPor}
      className={`relative flex items-end overflow-hidden ${className}`}
    >
      <Image
        key={src}
        src={src}
        alt={alt}
        fill
        priority
        sizes={sizes}
        className={`object-cover ${foco ? '' : classeImagem}`}
        {...(foco ? { style: { objectPosition: foco } } : {})}
      />
      {mascara ?? <MascaraPadrao />}
      {children}
    </section>
  );
}

/**
 * Cabeçalho de página sobre a imagem: rótulo dourado, título em Cormorant e texto de apoio.
 * O texto fica sempre claro, porque o fundo é a foto escurecida nos dois temas.
 */
export function CabecalhoArte({
  arte,
  rotulo,
  titulo,
  texto,
}: {
  arte: ArteDePagina;
  rotulo: string;
  titulo: string;
  texto?: string;
}) {
  const { t } = useIdioma();
  const [src, alt, classeImagem] = ARTES[arte] as readonly [string, Chave, string?];
  return (
    <HeroArte
      src={src}
      alt={t(alt)}
      rotuladoPor="t-pagina"
      {...(classeImagem ? { classeImagem } : {})}
      className="min-h-[340px] md:min-h-[400px]"
    >
      <div className="relative w-full px-5 pb-9 pt-32 sm:px-10 md:px-16 md:pb-12 md:pt-24">
        <div className="entra max-w-[640px]">
          <p className="rotulo-ouro m-0 text-[#D4A857]">{rotulo}</p>
          <h1
            id="t-pagina"
            className="frase m-0 mt-3 text-[clamp(2.75rem,8vw,3.5rem)] leading-[1.02] text-[#F2EFE8]"
          >
            {titulo}
          </h1>
          {texto && <p className="m-0 mt-4 max-w-[52ch] text-[#D9D4CA]">{texto}</p>}
        </div>
      </div>
    </HeroArte>
  );
}
