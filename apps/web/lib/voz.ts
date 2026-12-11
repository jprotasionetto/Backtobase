'use client';

import { diaDoPlano, livroPorAb, secoesEstudo, separarCapId } from '@back-to-base/core';
import { useEffect, useState } from 'react';
import { carregarLivro } from './biblia';
import { nomeDoLivro, type Idioma } from './i18n';
import { vozNaturalEscolhida, type VozNatural } from './voz-natural/catalogo';
import { naturalSuportada } from './voz-natural/motor';
import { NOMES_FALADOS as NOMES } from './voz-natural/nomes';
import {
  interpretarPreferenciaVoz,
  motorDaPreferencia,
  PREFERENCIA_VAZIA,
  type PreferenciaVoz,
} from './voz-natural/preferencia';
import { normalizarParaFala } from './voz-natural/texto';

export {
  interpretarPreferenciaVoz,
  motorDaPreferencia,
  type MotorDeVoz,
  type PreferenciaVoz,
} from './voz-natural/preferencia';

// O áudio é falado no idioma do app: em português, a Bíblia Livre e o estudo do dia; em inglês,
// a World English Bible (o estudo só existe em português e fica de fora do áudio em inglês).
// O MP3 gravado, quando existe, é sempre em português.

/**
 * Um pedaço curto de fala e a seção a que pertence. Curto porque o Chrome corta falas longas da
 * voz do aparelho e porque a voz natural gera um trecho por vez (trecho menor começa mais cedo).
 */
export interface Trecho {
  /** Nome falado da seção (aparece no player e na tela bloqueada). */
  secao: string;
  texto: string;
  /** Âncora para começar daqui: "Gênesis 1" (como no leitor), "Estudo" ou "Início". */
  ref: string;
}

const MAX = 160;

// A limpeza do texto (colchetes, SENHOR, referências, aspas) é a mesma para a voz natural e
// para a voz do aparelho: lib/voz-natural/texto.ts.
const limparVerso = (v: string, idioma: Idioma) => normalizarParaFala(v, idioma);
const limparEstudo = (t: string) => normalizarParaFala(t, 'pt');

/** Como o capítulo é anunciado: "Gênesis, capítulo 1." / "Salmo 23." / "Genesis, chapter 1.". */
function anuncio(ab: string, capitulo: number, idioma: Idioma): { nome: string; texto: string } {
  if (idioma === 'en') {
    const nome = ab === 'Sl' ? 'Psalm' : nomeDoLivro(ab, 'en');
    return { nome, texto: ab === 'Sl' ? `Psalm ${capitulo}.` : `${nome}, chapter ${capitulo}.` };
  }
  const nome = NOMES[ab] ?? ab;
  return { nome, texto: ab === 'Sl' ? `${nome} ${capitulo}.` : `${nome}, capítulo ${capitulo}.` };
}

/** Os versículos de um capítulo em trechos de até ~160 caracteres. */
async function trechosDosVersos(
  ab: string,
  capitulo: number,
  idioma: Idioma,
  secao: string,
  ref: string,
): Promise<Trecho[]> {
  const t: Trecho[] = [];
  const versos = (await carregarLivro(ab, idioma))[capitulo - 1] ?? [];
  let bloco = '';
  for (const v of versos.map((x) => limparVerso(x, idioma))) {
    if (bloco && (bloco + ' ' + v).length > MAX) {
      picotar(bloco).forEach((p) => t.push({ secao, ref, texto: p }));
      bloco = '';
    }
    bloco = bloco ? `${bloco} ${v}` : v;
  }
  if (bloco) picotar(bloco).forEach((p) => t.push({ secao, ref, texto: p }));
  return t;
}

/** Junta frases até ~160 caracteres, sem quebrar no meio de uma frase. */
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
export async function trechosDoDia(
  dia: number,
  estudo: string | null,
  idioma: Idioma = 'pt',
): Promise<Trecho[]> {
  const t: Trecho[] = [
    {
      secao: idioma === 'en' ? 'Reading' : 'Leitura',
      texto:
        idioma === 'en'
          ? `Day ${dia}. Today's Bible reading.`
          : `Dia ${dia}. Leitura bíblica do dia.`,
      ref: 'Início',
    },
  ];
  for (const id of diaDoPlano(dia).chs) {
    const { ab, capitulo } = separarCapId(id);
    const { nome, texto } = anuncio(ab, capitulo, idioma);
    const secao = `${nome} ${capitulo}`;
    // A âncora é sempre o nome em português: é por ela que o leitor acha onde começar.
    const ref = `${livroPorAb(ab)?.nome ?? ab} ${capitulo}`;
    t.push({ secao, ref, texto });
    t.push(...(await trechosDosVersos(ab, capitulo, idioma, secao, ref)));
  }
  if (estudo && idioma === 'pt') {
    t.push({ secao: 'Estudo', ref: 'Estudo', texto: 'Agora, o estudo do dia.' });
    for (const s of secoesEstudo(estudo)) {
      const secao = s.titulo ? `Estudo: ${s.titulo}` : 'Estudo';
      if (s.titulo) t.push({ secao, ref: 'Estudo', texto: `${limparEstudo(s.titulo)}.` });
      picotar(limparEstudo(s.corpo)).forEach((p) => t.push({ secao, ref: 'Estudo', texto: p }));
    }
  }
  return t;
}

/* ---------- escolha de voz
 * Dois motores: a voz natural (modelo neural preparado sozinho no aparelho, lib/voz-natural) e a voz do
 * aparelho (Web Speech; as vozes mudam de celular para celular). A escolha fica no aparelho. */
const CHAVE_VOZ = 'bb-voz';
const EVENTO_VOZ = 'bb-voz';
export const TONS: { valor: number; rotulo: string }[] = [
  { valor: 0.8, rotulo: 'Mais grave' },
  { valor: 0.9, rotulo: 'Grave' },
  { valor: 1, rotulo: 'Natural' },
  { valor: 1.1, rotulo: 'Suave' },
];
export function lerPreferenciaVoz(): PreferenciaVoz {
  try {
    return interpretarPreferenciaVoz(localStorage.getItem(CHAVE_VOZ));
  } catch {
    return PREFERENCIA_VAZIA;
  }
}
export function guardarPreferenciaVoz(p: PreferenciaVoz) {
  try {
    localStorage.setItem(CHAVE_VOZ, JSON.stringify(p));
  } catch {
    /* sem armazenamento: vale só nesta sessão */
  }
  window.dispatchEvent(new Event(EVENTO_VOZ));
}
export const aoMudarVoz = (f: () => void) => {
  window.addEventListener(EVENTO_VOZ, f);
  return () => window.removeEventListener(EVENTO_VOZ, f);
};

/** A preferência de voz na tela: atualiza quando a pessoa troca em qualquer lugar do app. */
export function usePreferenciaVoz(): PreferenciaVoz {
  const [p, setP] = useState<PreferenciaVoz>(PREFERENCIA_VAZIA);
  useEffect(() => {
    const ler = () => setP(lerPreferenciaVoz());
    ler();
    return aoMudarVoz(ler);
  }, []);
  return p;
}

/**
 * A voz natural que a pessoa quer ouvir neste idioma, ou null quando ela escolheu a voz do
 * aparelho ou o navegador não roda a voz natural. Não diz se o modelo já está no aparelho.
 */
export function vozNaturalDesejada(idioma: Idioma, p = lerPreferenciaVoz()): VozNatural | null {
  if (motorDaPreferencia(p) !== 'natural' || !naturalSuportada()) return null;
  return vozNaturalEscolhida(idioma, p.naturais[idioma]);
}

const ehBrasileira = (v: SpeechSynthesisVoice) => /pt[-_]?br/i.test(v.lang);
const nota = (v: SpeechSynthesisVoice) =>
  (ehBrasileira(v) ? 10 : 0) +
  (/natural|online|neural|enhanced|premium|aprimorad/i.test(v.name)
    ? 4
    : /google/i.test(v.name)
      ? 3
      : /luciana|felipe|francisca|thalita|antonio|fernanda|daniel/i.test(v.name)
        ? 2
        : v.localService
          ? 1
          : 0);

/** "Microsoft Francisca Online (Natural) - Portuguese (Brazil)" -> "Francisca"; "Google português do Brasil" -> "Voz do Google". */
function nomeAmigavel(v: SpeechSynthesisVoice): string {
  const marca = /^(Microsoft|Google|Apple)\b/i.exec(v.name)?.[1];
  const limpo = v.name
    .replace(/^(Microsoft|Google|Apple)\s+/i, '')
    .replace(/\s*(Online\s*)?\(Natural\)/i, '')
    .replace(/\s*-\s*Portuguese.*$/i, '')
    .replace(/\s*\(.*\)\s*$/, '')
    .trim();
  if (!limpo || /^portugu[eê]s/i.test(limpo)) return marca ? `Voz do ${marca}` : 'Voz do aparelho';
  return limpo;
}

export interface OpcaoVoz {
  id: string;
  /** Nome para mostrar, sem o texto técnico do sistema. */
  nome: string;
  detalhe: string;
  brasileira: boolean;
  voz: SpeechSynthesisVoice;
}
/**
 * Vozes do aparelho no idioma do app: em português, primeiro as brasileiras, da melhor para a
 * mais simples; em inglês, primeiro as dos Estados Unidos.
 */
export function vozesDisponiveis(idioma: Idioma = 'pt'): OpcaoVoz[] {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return [];
  const vistos = new Set<string>();
  if (idioma === 'en')
    return speechSynthesis
      .getVoices()
      .filter((v) => /^en/i.test(v.lang))
      .sort(
        (a, b) =>
          Number(/en[-_]?us/i.test(b.lang)) - Number(/en[-_]?us/i.test(a.lang)) ||
          a.name.localeCompare(b.name),
      )
      .filter((v) => (vistos.has(v.voiceURI) ? false : (vistos.add(v.voiceURI), true)))
      .map((v) => ({
        id: v.voiceURI,
        nome: v.name.replace(/^(Microsoft|Google|Apple)\s+/i, '').replace(/\s*-\s*English.*$/i, ''),
        detalhe: [v.lang, v.localService ? 'works offline' : 'needs internet'].join(' · '),
        brasileira: false,
        voz: v,
      }));
  return speechSynthesis
    .getVoices()
    .filter((v) => /^pt/i.test(v.lang))
    .sort((a, b) => nota(b) - nota(a) || a.name.localeCompare(b.name))
    .filter((v) => (vistos.has(v.voiceURI) ? false : (vistos.add(v.voiceURI), true)))
    .map((v) => {
      const br = ehBrasileira(v);
      const melhor = /natural|online|neural|enhanced|premium|aprimorad/i.test(v.name);
      return {
        id: v.voiceURI,
        nome: nomeAmigavel(v),
        detalhe: [
          br ? 'Português do Brasil' : 'Português de Portugal',
          melhor ? 'voz natural' : null,
          v.localService ? 'funciona sem internet' : 'precisa de internet',
        ]
          .filter(Boolean)
          .join(' · '),
        brasileira: br,
        voz: v,
      };
    });
}

/** Voz do aparelho escolhida pela pessoa; sem escolha, a melhor do idioma (null: a do sistema). */
export function escolherVoz(idioma: Idioma = 'pt'): SpeechSynthesisVoice | null {
  const vs = vozesDisponiveis(idioma);
  const pref = lerPreferenciaVoz().voz;
  return (vs.find((v) => v.id === pref) ?? vs[0])?.voz ?? null;
}
export const tomDaVoz = () => lerPreferenciaVoz().tom;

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
export async function trechosDoCapitulo(
  ab: string,
  capitulo: number,
  idioma: Idioma = 'pt',
): Promise<Trecho[]> {
  const { nome, texto } = anuncio(ab, capitulo, idioma);
  const secao = `${nome} ${capitulo}`;
  const ref = `${livroPorAb(ab)?.nome ?? ab} ${capitulo}`;
  return [{ secao, ref, texto }, ...(await trechosDosVersos(ab, capitulo, idioma, secao, ref))];
}
