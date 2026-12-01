'use client';

import { diaDoPlano, livroPorAb, secoesEstudo, separarCapId } from '@back-to-base/core';
import { carregarLivro } from './biblia';

/** Um pedaço curto de fala (o Chrome corta falas longas) e a seção a que pertence. */
export interface Trecho {
  /** Nome falado da seção (aparece no player e na tela bloqueada). */
  secao: string;
  texto: string;
  /** Âncora para começar daqui: "Gênesis 1" (como no leitor), "Estudo" ou "Início". */
  ref: string;
}

// Nomes como são falados (o mesmo roteiro de dados/audio_dia.py).
const NOMES: Record<string, string> = {
  Gn: 'Gênesis',
  Êx: 'Êxodo',
  Lv: 'Levítico',
  Nm: 'Números',
  Dt: 'Deuteronômio',
  Js: 'Josué',
  Jz: 'Juízes',
  Rt: 'Rute',
  '1Sm': 'Primeiro Samuel',
  '2Sm': 'Segundo Samuel',
  '1Rs': 'Primeiro Reis',
  '2Rs': 'Segundo Reis',
  '1Cr': 'Primeiro Crônicas',
  '2Cr': 'Segundo Crônicas',
  Ed: 'Esdras',
  Ne: 'Neemias',
  Et: 'Ester',
  Jó: 'Jó',
  Sl: 'Salmo',
  Pv: 'Provérbios',
  Ec: 'Eclesiastes',
  Ct: 'Cantares',
  Is: 'Isaías',
  Jr: 'Jeremias',
  Lm: 'Lamentações',
  Ez: 'Ezequiel',
  Dn: 'Daniel',
  Os: 'Oseias',
  Jl: 'Joel',
  Am: 'Amós',
  Ob: 'Obadias',
  Jn: 'Jonas',
  Mq: 'Miqueias',
  Na: 'Naum',
  Hc: 'Habacuque',
  Sf: 'Sofonias',
  Ag: 'Ageu',
  Zc: 'Zacarias',
  Ml: 'Malaquias',
  Mt: 'Mateus',
  Mc: 'Marcos',
  Lc: 'Lucas',
  Jo: 'João',
  At: 'Atos',
  Rm: 'Romanos',
  '1Co': 'Primeira Coríntios',
  '2Co': 'Segunda Coríntios',
  Gl: 'Gálatas',
  Ef: 'Efésios',
  Fp: 'Filipenses',
  Cl: 'Colossenses',
  '1Ts': 'Primeira Tessalonicenses',
  '2Ts': 'Segunda Tessalonicenses',
  '1Tm': 'Primeira Timóteo',
  '2Tm': 'Segunda Timóteo',
  Tt: 'Tito',
  Fm: 'Filemom',
  Hb: 'Hebreus',
  Tg: 'Tiago',
  '1Pe': 'Primeira Pedro',
  '2Pe': 'Segunda Pedro',
  '1Jo': 'Primeira João',
  '2Jo': 'Segunda João',
  '3Jo': 'Terceira João',
  Jd: 'Judas',
  Ap: 'Apocalipse',
};

const MAX = 260;

function limparVerso(v: string): string {
  return v
    .replace(/〔(.*?)〕\s*/g, '$1. ')
    .replace(/[[\]]/g, '')
    .replace(/SENHOR/g, 'Senhor');
}

function limparEstudo(t: string): string {
  return t
    .replace(/https?:\/\/\S+/g, '')
    .replace(/(\d+)\.(\d+)/g, '$1, versículo $2')
    .replace(/SENHOR/g, 'Senhor')
    .replace(/[“”"]/g, '');
}

/** Junta frases até ~260 caracteres, sem quebrar no meio de uma frase. */
function picotar(texto: string): string[] {
  const frases =
    texto
      .replace(/\s+/g, ' ')
      .trim()
      .match(/[^.!?;:]+[.!?;:]*\s*/g) ?? [];
  const saida: string[] = [];
  let atual = '';
  for (const f of frases) {
    if (atual && (atual + f).length > MAX) {
      saida.push(atual.trim());
      atual = '';
    }
    atual += f;
  }
  if (atual.trim()) saida.push(atual.trim());
  return saida;
}

/** Roteiro falado do dia: os capítulos e depois o estudo (mesma ordem do MP3). */
export async function trechosDoDia(dia: number, estudo: string | null): Promise<Trecho[]> {
  const t: Trecho[] = [
    { secao: 'Leitura', texto: `Dia ${dia}. Leitura bíblica do dia.`, ref: 'Início' },
  ];
  for (const id of diaDoPlano(dia).chs) {
    const { ab, capitulo } = separarCapId(id);
    const nome = NOMES[ab] ?? ab;
    const secao = `${nome} ${capitulo}`;
    const ref = `${livroPorAb(ab)?.nome ?? ab} ${capitulo}`;
    t.push({
      secao,
      ref,
      texto: ab === 'Sl' ? `${nome} ${capitulo}.` : `${nome}, capítulo ${capitulo}.`,
    });
    const versos = (await carregarLivro(ab))[capitulo - 1] ?? [];
    let bloco = '';
    for (const v of versos.map(limparVerso)) {
      if (bloco && (bloco + ' ' + v).length > MAX) {
        picotar(bloco).forEach((p) => t.push({ secao, ref, texto: p }));
        bloco = '';
      }
      bloco = bloco ? `${bloco} ${v}` : v;
    }
    if (bloco) picotar(bloco).forEach((p) => t.push({ secao, ref, texto: p }));
  }
  if (estudo) {
    t.push({ secao: 'Estudo', ref: 'Estudo', texto: 'Agora, o estudo do dia.' });
    for (const s of secoesEstudo(estudo)) {
      const secao = s.titulo ? `Estudo: ${s.titulo}` : 'Estudo';
      if (s.titulo) t.push({ secao, ref: 'Estudo', texto: `${s.titulo}.` });
      picotar(limparEstudo(s.corpo)).forEach((p) => t.push({ secao, ref: 'Estudo', texto: p }));
    }
  }
  return t;
}

/** Melhor voz em português disponível no aparelho (null: a padrão do sistema). */
export function escolherVoz(): SpeechSynthesisVoice | null {
  const vs = speechSynthesis.getVoices();
  const br = vs.filter((v) => /pt[-_]?br/i.test(v.lang));
  const pt = br.length ? br : vs.filter((v) => /^pt/i.test(v.lang));
  const nota = (v: SpeechSynthesisVoice) =>
    /natural|online|neural/i.test(v.name)
      ? 4
      : /google/i.test(v.name)
        ? 3
        : /luciana|francisca|thalita|antonio/i.test(v.name)
          ? 2
          : v.localService
            ? 1
            : 0;
  return [...pt].sort((a, b) => nota(b) - nota(a))[0] ?? null;
}

/** WAV de 1 s de silêncio (8 kHz, 8 bits): toca em loop durante a fala para abrir a sessão de mídia
 *  (Bluetooth, tela apagada e controles na tela bloqueada). */
export function criarAncora(): HTMLAudioElement {
  const n = 8000;
  const b = new Uint8Array(44 + n);
  const dv = new DataView(b.buffer);
  const escrever = (o: number, s: string) => [...s].forEach((c, i) => (b[o + i] = c.charCodeAt(0)));
  escrever(0, 'RIFF');
  dv.setUint32(4, 36 + n, true);
  escrever(8, 'WAVE');
  escrever(12, 'fmt ');
  dv.setUint32(16, 16, true);
  dv.setUint16(20, 1, true); // PCM
  dv.setUint16(22, 1, true); // mono
  dv.setUint32(24, 8000, true);
  dv.setUint32(28, 8000, true);
  dv.setUint16(32, 1, true);
  dv.setUint16(34, 8, true);
  escrever(36, 'data');
  dv.setUint32(40, n, true);
  b.fill(128, 44);
  const a = new Audio(URL.createObjectURL(new Blob([b], { type: 'audio/wav' })));
  a.loop = true;
  a.setAttribute('aria-hidden', 'true');
  document.body.appendChild(a);
  return a;
}

export const vozSuportada = () => typeof window !== 'undefined' && 'speechSynthesis' in window;

/** Onde cada seção começa: [{ ref: "Gênesis 1", indice: 1 }, ..., { ref: "Estudo", indice: 60 }]. */
export function inicioDasSecoes(ts: Trecho[]): { ref: string; indice: number }[] {
  const saida: { ref: string; indice: number }[] = [];
  ts.forEach((t, i) => {
    if (t.ref !== 'Início' && saida.at(-1)?.ref !== t.ref) saida.push({ ref: t.ref, indice: i });
  });
  return saida;
}

/** Roteiro falado de um capítulo avulso (botão de ouvir da Bíblia completa). */
export async function trechosDoCapitulo(ab: string, capitulo: number): Promise<Trecho[]> {
  const nome = NOMES[ab] ?? ab;
  const secao = `${nome} ${capitulo}`;
  const ref = `${livroPorAb(ab)?.nome ?? ab} ${capitulo}`;
  const t: Trecho[] = [
    { secao, ref, texto: ab === 'Sl' ? `${nome} ${capitulo}.` : `${nome}, capítulo ${capitulo}.` },
  ];
  const versos = (await carregarLivro(ab))[capitulo - 1] ?? [];
  let bloco = '';
  for (const v of versos.map(limparVerso)) {
    if (bloco && (bloco + ' ' + v).length > MAX) {
      picotar(bloco).forEach((p) => t.push({ secao, ref, texto: p }));
      bloco = '';
    }
    bloco = bloco ? `${bloco} ${v}` : v;
  }
  if (bloco) picotar(bloco).forEach((p) => t.push({ secao, ref, texto: p }));
  return t;
}
