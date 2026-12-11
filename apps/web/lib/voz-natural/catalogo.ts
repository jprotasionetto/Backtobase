import type { IdiomaVoz } from './texto';

/**
 * Vozes naturais do projeto Piper (https://github.com/OHF-Voice/piper1-gpl), modelos VITS em
 * ONNX publicados em https://huggingface.co/rhasspy/piper-voices. O navegador busca o modelo
 * sozinho, uma vez (cerca de 60 MB), direto do Hugging Face, e guarda no aparelho (motor.ts).
 *
 * A revisão (commit) fica fixa no endereço: o arquivo não muda sem alguém trocar este valor.
 */
export const REVISAO_VOZES = 'a2a2ad2739cb8a08e4fca97d6d08cd635d8333b7';
const BASE = `https://huggingface.co/rhasspy/piper-voices/resolve/${REVISAO_VOZES}`;

/** Cache Storage onde os modelos ficam. Troque o nome se o formato guardado mudar. */
export const CACHE_VOZES = 'voz-natural-v1';

export interface VozNatural {
  /** Nome do modelo no Piper: pt_BR-faber-medium. */
  id: string;
  idioma: IdiomaVoz;
  /** Nome para mostrar. Só dizemos o que o cartão do modelo declara ou o que foi medido. */
  nome: string;
  /** Chave do dicionário (área leitura) com o detalhe da voz. */
  detalhe: 'vozTomGrave' | 'vozTomMedio' | 'vozTomAgudo' | 'vozFeminina' | 'vozMasculina';
  /** Tamanho do modelo em bytes (voices.json da revisão fixada). */
  bytes: number;
  caminho: string;
  /** Licença dos dados de treino declarada no cartão do modelo (MODEL_CARD). */
  licenca: string;
}

// Português do Brasil: o Piper tem faber, cadu e jeff em qualidade média (22,05 kHz) e edresson só
// em qualidade baixa (16 kHz), que ficou de fora. Os cartões não dizem se a voz é masculina ou
// feminina; o tom foi medido (mediana da frequência fundamental lendo Gênesis 1.1-2):
// cadu 140 Hz, jeff 153 Hz, faber 168 Hz.
// Inglês: kristin e norman vêm de gravações em domínio público (LibriVox) e o cartão declara
// "female voice" e "male voice".
export const VOZES_NATURAIS: VozNatural[] = [
  {
    id: 'pt_BR-faber-medium',
    idioma: 'pt',
    nome: 'Faber',
    detalhe: 'vozTomAgudo',
    bytes: 63221984,
    caminho: 'pt/pt_BR/faber/medium/pt_BR-faber-medium.onnx',
    licenca: 'CC0',
  },
  {
    id: 'pt_BR-cadu-medium',
    idioma: 'pt',
    nome: 'Cadu',
    detalhe: 'vozTomGrave',
    bytes: 63221984,
    caminho: 'pt/pt_BR/cadu/medium/pt_BR-cadu-medium.onnx',
    licenca: 'CC0',
  },
  {
    id: 'pt_BR-jeff-medium',
    idioma: 'pt',
    nome: 'Jeff',
    detalhe: 'vozTomMedio',
    bytes: 63221984,
    caminho: 'pt/pt_BR/jeff/medium/pt_BR-jeff-medium.onnx',
    licenca: 'CC0',
  },
  {
    id: 'en_US-kristin-medium',
    idioma: 'en',
    nome: 'Kristin',
    detalhe: 'vozFeminina',
    bytes: 63531379,
    caminho: 'en/en_US/kristin/medium/en_US-kristin-medium.onnx',
    licenca: 'Domínio público',
  },
  {
    id: 'en_US-norman-medium',
    idioma: 'en',
    nome: 'Norman',
    detalhe: 'vozMasculina',
    bytes: 63531379,
    caminho: 'en/en_US/norman/medium/en_US-norman-medium.onnx',
    licenca: 'Domínio público',
  },
];

export const urlDoModelo = (v: VozNatural) => `${BASE}/${v.caminho}`;
export const urlDaConfig = (v: VozNatural) => `${BASE}/${v.caminho}.json`;

/** Tamanho arredondado para mostrar: 63221984 -> 60 (MB). */
export const megabytes = (v: VozNatural) => Math.round(v.bytes / 1024 / 1024 / 10) * 10;

export function vozesNaturaisDoIdioma(idioma: IdiomaVoz): VozNatural[] {
  return VOZES_NATURAIS.filter((v) => v.idioma === idioma);
}

/** Voz natural de quem nunca escolheu: a primeira do idioma do app. */
export function vozNaturalPadrao(idioma: IdiomaVoz): VozNatural | null {
  return vozesNaturaisDoIdioma(idioma)[0] ?? null;
}

/** A voz natural escolhida para o idioma; escolha que não existe (ou de outro idioma) cai no padrão. */
export function vozNaturalEscolhida(
  idioma: IdiomaVoz,
  escolhida: string | undefined,
): VozNatural | null {
  return vozesNaturaisDoIdioma(idioma).find((v) => v.id === escolhida) ?? vozNaturalPadrao(idioma);
}
