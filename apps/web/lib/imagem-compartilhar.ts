'use client';

import { ARTE, arteDoCapitulo, type IdArte } from './arte';
import { IMAGENS_LIVROS } from './arte-livros';
import { idiomaAtual, type Idioma } from './i18n';
import { rpc } from './rpc';

/**
 * Imagem com versículo, gerada no navegador (canvas), no padrão da marca: versículo em
 * Cormorant Garamond itálico, referência em Montserrat e um rodapé pequeno e fixo com a
 * referência, a tradução e a marca do app. A imagem nunca sai do aparelho.
 */
export const FORMATOS_IMAGEM = [
  { id: 'stories', nome: 'Stories e Status', largura: 1080, altura: 1920 },
  { id: 'feed', nome: 'Feed', largura: 1080, altura: 1350 },
  { id: 'quadrado', nome: 'Quadrado', largura: 1080, altura: 1080 },
] as const;
export type FormatoImagem = (typeof FORMATOS_IMAGEM)[number]['id'];

export type FundoImagem =
  | { tipo: 'cor'; cor: string; nome: string }
  | { tipo: 'imagem'; src: string; nome: string; foco?: string };

/** Cores sólidas da marca. */
export const FUNDOS_COR: readonly FundoImagem[] = [
  { tipo: 'cor', cor: '#0A0A0A', nome: 'Preto' },
  { tipo: 'cor', cor: '#7A1E3A', nome: 'Vinho' },
  { tipo: 'cor', cor: '#F2EFE8', nome: 'Claro' },
];

const GERAIS: IdArte[] = ['criacao', 'tumulo', 'ressurreicao', 'pentecostes', 'batista', 'pedro'];

/**
 * Fundos com as imagens que já estão no projeto: primeiro as do livro do versículo
 * (a do capítulo na frente), depois as fotografias realistas.
 */
export function fundosDeImagem(ab?: string, capitulo = 1): FundoImagem[] {
  const ids: IdArte[] = [];
  if (ab) {
    ids.push(arteDoCapitulo(ab, capitulo));
    ids.push(...IMAGENS_LIVROS.filter((l) => l.ab === ab).map((l) => l.id));
  }
  ids.push(...GERAIS);
  return [...new Set(ids)].slice(0, 8).flatMap((id) => {
    const a = ARTE[id];
    return a ? [{ tipo: 'imagem' as const, src: a.arquivo, nome: a.cena, foco: a.foco }] : [];
  });
}

const CLARO = '#F2EFE8';
const PRETO = '#0A0A0A';
const VINHO = '#7A1E3A';

/** Contorno do símbolo da marca (o mesmo de public/brand/svg/simbolo-*.svg, viewBox 449 x 540). */
const SIMBOLO =
  'M 0 0 H 239 C 340 0 405 46 405 114 C 405 182 351 229 279 237 C 378 241 449 301 449 386 C 449 478 389 540 289 540 H 0 V 537 C 45 522 60 499 60 443 V 98 C 60 42 44 18 0 4 Z M 168 17 H 190 C 260 17 295 48 295 102 C 295 157 258 186 190 186 H 168 Z M 168 527 V 346.80 A 53 53 0 0 1 274 346.80 V 527 Z';

function carregarImagem(src: string): Promise<HTMLImageElement | null> {
  return new Promise((ok) => {
    const img = new Image();
    img.onload = () => ok(img.naturalWidth ? img : null);
    img.onerror = () => ok(null);
    img.src = src;
  });
}

/** Desenha a imagem cobrindo a tela inteira, respeitando o ponto de foco ("30% 50%"). */
function cobrir(
  g: CanvasRenderingContext2D,
  img: HTMLImageElement,
  W: number,
  H: number,
  foco = '50% 50%',
) {
  const [fx = 50, fy = 50] = foco.split(/\s+/).map((v) => Number.parseFloat(v));
  const escala = Math.max(W / img.naturalWidth, H / img.naturalHeight);
  const w = img.naturalWidth * escala;
  const h = img.naturalHeight * escala;
  g.drawImage(img, (W - w) * (fx / 100), (H - h) * (fy / 100), w, h);
}

function quebrar(g: CanvasRenderingContext2D, texto: string, largura: number): string[] {
  const linhas: string[] = [];
  let linha = '';
  for (const p of texto.split(/\s+/)) {
    const teste = linha ? `${linha} ${p}` : p;
    if (g.measureText(teste).width > largura && linha) {
      linhas.push(linha);
      linha = p;
    } else linha = teste;
  }
  if (linha) linhas.push(linha);
  return linhas;
}

/** Nome da tradução no rodapé da imagem, conforme o idioma do app (o texto vem do mesmo idioma). */
export const versaoDoTexto = (idioma: Idioma = idiomaAtual()) =>
  idioma === 'en' ? 'World English Bible (WEB)' : 'Bíblia Livre (BLIVRE)';

export interface OpcoesImagem {
  texto: string;
  referencia: string;
  formato?: FormatoImagem;
  fundo?: FundoImagem;
}

export async function gerarImagemVersiculo(o: OpcoesImagem): Promise<Blob> {
  const formato =
    FORMATOS_IMAGEM.find((f) => f.id === (o.formato ?? 'stories')) ?? FORMATOS_IMAGEM[0];
  const fundo = o.fundo ?? FUNDOS_COR[0] ?? { tipo: 'cor', cor: PRETO, nome: 'Preto' };
  const W = formato.largura;
  const H = formato.altura;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const g = c.getContext('2d');
  if (!g) throw new Error('Canvas indisponível');
  const css = getComputedStyle(document.documentElement);
  const fam = (v: string, reserva: string) => {
    const f = css.getPropertyValue(v).trim();
    return f ? `${f}, ${reserva}` : reserva;
  };
  const fFrase = fam('--font-cormorant', 'Georgia, serif');
  const fTitulo = fam('--font-montserrat', 'system-ui, sans-serif');
  const frase = `“${o.texto.trim()}”`;
  // Garante as fontes da marca antes de desenhar (o canvas não espera por elas).
  await Promise.all([
    document.fonts.load(`italic 500 60px ${fFrase}`, frase),
    document.fonts.load(`600 30px ${fTitulo}`, o.referencia),
    document.fonts.load(`400 22px ${fTitulo}`, 'backtobase'),
  ]).catch(() => undefined);

  // Fundo: cor sólida da marca ou imagem do projeto com véu escuro (sem gradiente).
  let tinta = CLARO;
  let acento = VINHO;
  g.fillStyle = PRETO;
  g.fillRect(0, 0, W, H);
  if (fundo.tipo === 'cor') {
    g.fillStyle = fundo.cor;
    g.fillRect(0, 0, W, H);
    if (fundo.cor.toUpperCase() === CLARO) tinta = PRETO;
    if (fundo.cor.toUpperCase() === VINHO) acento = CLARO;
  } else {
    const img = await carregarImagem(fundo.src);
    if (img) {
      cobrir(g, img, W, H, fundo.foco);
      g.fillStyle = 'rgb(10 10 10 / 0.62)';
      g.fillRect(0, 0, W, H);
    }
    acento = CLARO;
  }

  // Áreas: o rodapé fica fixo embaixo (mais alto nos Stories, por causa dos botões do app).
  const margem = 110;
  const yRodape = formato.id === 'stories' ? H - 170 : H - 64;
  const topo = formato.id === 'stories' ? 250 : 110;
  // Símbolo do app, centralizado logo acima do rodapé.
  const alturaSimbolo = formato.id === 'stories' ? 78 : 64;
  const ySimbolo = yRodape - 54 - alturaSimbolo;
  const base = ySimbolo - 56;
  const larguraTexto = W - margem * 2;
  const alturaReferencia = 150;

  // Versículo: a maior letra que cabe na área.
  let tamanho = formato.id === 'stories' ? 86 : formato.id === 'feed' ? 78 : 70;
  let linhas: string[] = [];
  for (; tamanho >= 30; tamanho -= 2) {
    g.font = `italic 500 ${tamanho}px ${fFrase}`;
    linhas = quebrar(g, frase, larguraTexto);
    if (linhas.length * tamanho * 1.32 + alturaReferencia <= base - topo) break;
  }
  const alturaLinha = tamanho * 1.32;
  const bloco = linhas.length * alturaLinha + alturaReferencia;
  let y = topo + (base - topo - bloco) / 2 + tamanho;
  g.fillStyle = tinta;
  g.textAlign = 'center';
  g.textBaseline = 'alphabetic';
  for (const l of linhas) {
    g.fillText(l, W / 2, y);
    y += alturaLinha;
  }

  // Soleira e referência em Montserrat.
  g.fillStyle = acento;
  g.fillRect(W / 2 - 40, y - alturaLinha + 46, 80, 4);
  g.fillStyle = tinta;
  let tamanhoRef = 34;
  do g.font = `600 ${tamanhoRef}px ${fTitulo}`;
  while (g.measureText(o.referencia).width > larguraTexto && (tamanhoRef -= 2) > 20);
  g.fillText(o.referencia, W / 2, y - alturaLinha + 118);

  // Símbolo "B com a porta", desenhado direto no canvas (não depende de carregar arquivo).
  {
    const escala = alturaSimbolo / 540;
    g.save();
    g.translate((W - 449 * escala) / 2, ySimbolo);
    g.scale(escala, escala);
    g.fillStyle = tinta;
    g.fill(new Path2D(SIMBOLO), 'evenodd');
    g.restore();
  }

  // Rodapé fixo e pequeno: referência, tradução e a marca do app.
  const rodape = `${o.referencia}  ·  ${versaoDoTexto()}  ·  backtobase`;
  let tamanhoRodape = 22;
  do g.font = `400 ${tamanhoRodape}px ${fTitulo}`;
  while (g.measureText(rodape).width > W - 120 && (tamanhoRodape -= 1) > 14);
  g.globalAlpha = 0.78;
  g.fillStyle = tinta;
  g.fillText(rodape, W / 2, yRodape);
  g.globalAlpha = 1;

  return new Promise((ok, falha) =>
    c.toBlob((b) => (b ? ok(b) : falha(new Error('Falha ao gerar a imagem'))), 'image/png'),
  );
}

/** O aparelho consegue compartilhar um arquivo de imagem (celular)? */
export function podeCompartilharArquivo(): boolean {
  try {
    const teste = new File([new Blob()], 'teste.png', { type: 'image/png' });
    return !!navigator.canShare?.({ files: [teste] });
  } catch {
    return false;
  }
}

export function baixarImagem(blob: Blob, nome: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = nome;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

/** Web Share com arquivo; se não houver, baixa a imagem. */
export async function compartilharImagem(
  blob: Blob,
  nome: string,
  texto: string,
): Promise<'compartilhado' | 'baixado' | 'cancelado'> {
  const arquivo = new File([blob], nome, { type: 'image/png' });
  if (navigator.canShare?.({ files: [arquivo] })) {
    try {
      await navigator.share({ files: [arquivo], text: texto });
      return 'compartilhado';
    } catch (e) {
      if ((e as Error).name === 'AbortError') return 'cancelado';
    }
  }
  baixarImagem(blob, nome);
  return 'baixado';
}

/** Guarda só o evento (formato e referência) para as métricas. A imagem não é guardada. */
export function registrarImagemGerada(formato: FormatoImagem, referencia: string) {
  void rpc<null>('imagem_versiculo_registrar', {
    p_formato: formato,
    p_referencia: referencia,
  }).catch(() => {
    /* métrica nunca atrapalha o uso */
  });
}
