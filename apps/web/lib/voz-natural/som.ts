/** Raiz da média dos quadrados das amostras (0 = silêncio; fala normal fica perto de 0,1). */
export function rms(pcm: Float32Array): number {
  if (!pcm.length) return 0;
  let soma = 0;
  for (const v of pcm) soma += v * v;
  return Math.sqrt(soma / pcm.length);
}

/** Leva o pico da frase até `alvo`, como o Piper faz, para as vozes terem o mesmo volume. */
export function normalizarPico(pcm: Float32Array, alvo = 0.9): Float32Array {
  let pico = 0;
  for (const v of pcm) pico = Math.max(pico, Math.abs(v));
  if (pico < 1e-8) return new Float32Array(pcm.length);
  const ganho = alvo / pico;
  return pcm.map((v) => v * ganho);
}

/** Junta as frases de um trecho com uma pausa curta entre elas e no fim. */
export function juntarFrases(
  frases: Float32Array[],
  taxa: number,
  pausaEntre = 0.14,
  pausaFinal = 0.22,
): Float32Array {
  const entre = Math.round(pausaEntre * taxa);
  const fim = Math.round(pausaFinal * taxa);
  const total =
    frases.reduce((s, f) => s + f.length, 0) + Math.max(0, frases.length - 1) * entre + fim;
  const saida = new Float32Array(total);
  let pos = 0;
  frases.forEach((f, i) => {
    saida.set(f, pos);
    pos += f.length + (i < frases.length - 1 ? entre : 0);
  });
  return saida;
}

/** WAV mono de 16 bits. */
export function pcmParaWav(pcm: Float32Array, taxa: number): ArrayBuffer {
  const dv = new DataView(new ArrayBuffer(44 + pcm.length * 2));
  const escrever = (o: number, s: string) =>
    [...s].forEach((c, i) => dv.setUint8(o + i, c.charCodeAt(0)));
  escrever(0, 'RIFF');
  dv.setUint32(4, 36 + pcm.length * 2, true);
  escrever(8, 'WAVE');
  escrever(12, 'fmt ');
  dv.setUint32(16, 16, true);
  dv.setUint16(20, 1, true); // PCM
  dv.setUint16(22, 1, true); // mono
  dv.setUint32(24, taxa, true);
  dv.setUint32(28, taxa * 2, true);
  dv.setUint16(32, 2, true);
  dv.setUint16(34, 16, true);
  escrever(36, 'data');
  dv.setUint32(40, pcm.length * 2, true);
  pcm.forEach((v, i) => {
    const s = Math.max(-1, Math.min(1, v));
    dv.setInt16(44 + i * 2, Math.round(s < 0 ? s * 32768 : s * 32767), true);
  });
  return dv.buffer;
}

/** Endereço de um WAV curto de silêncio: destrava o <audio> dentro do toque da pessoa (iOS). */
export function urlDeSilencio(segundos = 0.3): string {
  const taxa = 8000;
  const wav = pcmParaWav(new Float32Array(Math.round(taxa * segundos)), taxa);
  return URL.createObjectURL(new Blob([wav], { type: 'audio/wav' }));
}
