'use client';

/** Imagem 9:16 (1080x1920) no padrão do guia: palco escuro, versículo centralizado, referência, marca no rodapé. */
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
  const fLeitura = fam('--font-literata', 'Georgia, serif');
  const fUi = fam('--font-outfit', 'system-ui, sans-serif');
  await document.fonts.ready;

  // Palco: Noite Base com brilho laranja vindo de cima.
  g.fillStyle = '#0E0C10';
  g.fillRect(0, 0, W, H);
  const brilho = g.createRadialGradient(W / 2, 0, 0, W / 2, 0, H * 0.75);
  brilho.addColorStop(0, 'rgba(254,85,2,0.38)');
  brilho.addColorStop(1, 'rgba(254,85,2,0)');
  g.fillStyle = brilho;
  g.fillRect(0, 0, W, H);

  // Versículo (quebra de linha manual), tamanho ajustado ao comprimento.
  const tamanho = o.texto.length > 260 ? 52 : o.texto.length > 160 ? 60 : 72;
  g.font = `italic 400 ${tamanho}px ${fLeitura}`;
  g.fillStyle = '#EDE6DA';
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
  const alturaLinha = tamanho * 1.45;
  let y = H / 2 - (linhas.length * alturaLinha) / 2 + tamanho * 0.4;
  for (const l of linhas) {
    g.fillText(l, W / 2, y);
    y += alturaLinha;
  }

  // Referência em Outfit 600, linha própria, com a sigla.
  g.font = `600 40px ${fUi}`;
  g.fillStyle = '#EDE6DA';
  g.fillText(o.referencia, W / 2, y + 60);
  g.font = `600 26px ${fUi}`;
  g.fillStyle = '#A49CA6';
  g.fillText('B L I V R E', W / 2, y + 112);

  // Rodapé: monograma B oficial (sem alteração) e "Back to Base" pequeno.
  const logo = new Image();
  logo.src = '/marca/logo-b.png';
  await logo.decode().catch(() => undefined);
  if (logo.complete && logo.naturalWidth) g.drawImage(logo, W / 2 - 64, H - 300, 128, 128);
  g.font = `800 26px ${fUi}`;
  g.fillStyle = '#EDE6DA';
  g.fillText('B A C K   T O   B A S E', W / 2, H - 120);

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
