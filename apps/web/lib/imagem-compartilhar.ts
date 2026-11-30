'use client';

/** Imagem 9:16 (1080x1920) no padrão da marca: fundo preto, versículo em Cormorant, referência, símbolo e wordmark. */
export async function gerarImagemVersiculo(o: {
  texto: string;
  referencia: string;
}): Promise<Blob> {
  const W = 1080;
  const H = 1920;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const g = c.getContext('2d');
  if (!g) throw new Error('Canvas indisponível');
  const css = getComputedStyle(document.documentElement);
  const fam = (v: string, reserva: string) => css.getPropertyValue(v).trim() || reserva;
  const fFrase = fam('--font-cormorant', 'Georgia, serif');
  const fUi = fam('--font-inter', 'system-ui, sans-serif');
  const fTitulo = fam('--font-montserrat', 'system-ui, sans-serif');
  await document.fonts.ready;

  const carregar = async (src: string) => {
    const img = new Image();
    img.src = src;
    await img.decode().catch(() => undefined);
    return img.naturalWidth ? img : null;
  };

  // Fundo preto da marca (sem gradiente).
  g.fillStyle = '#0A0A0A';
  g.fillRect(0, 0, W, H);

  // Versículo em Cormorant Garamond itálico, centralizado (padrão de post da marca).
  const tamanho = o.texto.length > 260 ? 58 : o.texto.length > 160 ? 66 : 78;
  g.font = `italic 500 ${tamanho}px ${fFrase}`;
  g.fillStyle = '#F2EFE8';
  g.textAlign = 'center';
  const linhas: string[] = [];
  let linha = '';
  for (const p of `“${o.texto.trim()}”`.split(/\s+/)) {
    const teste = linha ? `${linha} ${p}` : p;
    if (g.measureText(teste).width > W - 200 && linha) {
      linhas.push(linha);
      linha = p;
    } else linha = teste;
  }
  if (linha) linhas.push(linha);
  const alturaLinha = tamanho * 1.35;
  let y = H / 2 - (linhas.length * alturaLinha) / 2;
  for (const l of linhas) {
    g.fillText(l, W / 2, y);
    y += alturaLinha;
  }

  // Referência em Inter e a sigla, com a soleira vinho como único acento.
  g.font = `500 38px ${fUi}`;
  g.fillStyle = '#F2EFE8';
  g.fillText(o.referencia, W / 2, y + 50);
  g.font = `600 22px ${fTitulo}`;
  g.fillStyle = 'rgba(242,239,232,0.64)';
  g.fillText('B  L  I  V  R  E', W / 2, y + 100);
  g.fillStyle = '#7A1E3A';
  g.fillRect(W / 2 - 40, y + 140, 80, 4);

  // Rodapé: símbolo e wordmark oficiais.
  const simbolo = await carregar('/brand/svg/simbolo-escuro.svg');
  if (simbolo) g.drawImage(simbolo, W / 2 - 50, H - 330, 100, 120);
  const wordmark = await carregar('/brand/svg/wordmark-escuro.svg');
  if (wordmark) g.drawImage(wordmark, W / 2 - 180, H - 170, 360, 25);

  return new Promise((ok, falha) =>
    c.toBlob((b) => (b ? ok(b) : falha(new Error('Falha ao gerar a imagem'))), 'image/png'),
  );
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
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = nome;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
  return 'baixado';
}
