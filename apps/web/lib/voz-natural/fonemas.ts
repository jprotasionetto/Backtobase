import type { Oracao } from './texto';

/** Sinais especiais do mapa de fonemas do Piper. */
const INICIO = '^';
const FIM = '$';
const PREENCHIMENTO = '_';

/**
 * Acerta a saída do espeak-ng do navegador para ficar igual à do Piper (que usa uma versão um
 * pouco diferente do motor). Entra a oração como o motor devolve, com "_" entre os fonemas e
 * fonemas vazios onde ele não escreve o nome; sai a sequência em NFD, sem separadores.
 * São três diferenças, conferidas com 10 mil orações da Bíblia (100% iguais à referência):
 *  1. a ligação "ʲ" depois de vogal terminada em i (o motor a deixa vazia);
 *  2. em português, nasal antes de pausa: o Piper usa "m" ("homem", "assim") onde o motor diz "ŋ";
 *  3. em português, "com ele", "um homem": o Piper usa "ŋ" onde o motor diz "w".
 */
export function corrigirFonemas(bruto: string, vozEspeak: string): string {
  const pt = vozEspeak.toLowerCase().startsWith('pt');
  const entrada = pt ? bruto.replace(/ŋ__(?= |$)/g, 'm') : bruto;
  let s = entrada
    .split(' ')
    .map((palavra) => {
      const f = palavra.split('_');
      const saida: string[] = [];
      f.forEach((fonema, k) => {
        if (fonema !== '') return saida.push(fonema);
        const anterior = f[k - 1] ?? '';
        const seguinte = f[k + 1];
        // Um fonema vazio sozinho depois de i, ɪ, iː, eɪ, aɪ, oɪ... é a ligação palatal.
        if (anterior !== '' && seguinte !== '' && /[iɪ]ː?̃?$/.test(anterior.normalize('NFD')))
          saida.push('ʲ');
      });
      return saida.join('');
    })
    .join(' ')
    .normalize('NFD');
  if (pt) s = s.replace(/ŋ$/, 'm').replace(/̃w(?= |$)/g, '̃ŋ');
  return s;
}

/**
 * Junta as orações em frases, como o Piper: fonemas da oração, o sinal que a encerra e, depois de
 * vírgula, dois pontos e ponto e vírgula, um espaço. Cada frase é uma lista de "fonemas" (um por
 * caractere Unicode, com os acentos separados).
 */
export function montarFrases(oracoes: { fonemas: string; fim: Oracao['fim'] }[]): string[][] {
  const frases: string[][] = [];
  let atual: string[] = [];
  for (const o of oracoes) {
    const pausa = o.fim === ',' || o.fim === ':' || o.fim === ';';
    atual.push(...Array.from((o.fonemas + o.fim + (pausa ? ' ' : '')).normalize('NFD')));
    if (!pausa) {
      frases.push(atual);
      atual = [];
    }
  }
  if (atual.length) frases.push(atual);
  return frases;
}

/** Ditongos que o modelo conhece como um fonema só ("eɪ", "aʊ"...): junta os vizinhos. */
export function juntarEncontros(fonemas: string[], encontros: string[][] | undefined): string[] {
  if (!encontros?.length) return fonemas;
  const conhecidos = new Set(encontros.map((e) => e.join('\u0000')));
  const maior = Math.max(...encontros.map((e) => e.length));
  const saida: string[] = [];
  let i = 0;
  while (i < fonemas.length) {
    let casou = 0;
    for (let n = Math.min(maior, fonemas.length - i); n > 1; n--) {
      if (conhecidos.has(fonemas.slice(i, i + n).join('\u0000'))) {
        casou = n;
        break;
      }
    }
    if (casou) {
      saida.push(fonemas.slice(i, i + casou).join(''));
      i += casou;
    } else {
      saida.push(fonemas[i] ?? '');
      i += 1;
    }
  }
  return saida;
}

/** Fonemas para os números que o modelo recebe: início, cada fonema seguido do preenchimento, fim. */
export function fonemasParaIds(fonemas: string[], mapa: Record<string, number[]>): number[] {
  const ids: number[] = [];
  const pad = mapa[PREENCHIMENTO] ?? [0];
  ids.push(...(mapa[INICIO] ?? [1]), ...pad);
  for (const f of fonemas) {
    const n = mapa[f];
    if (!n) continue; // fonema que o modelo não conhece: pula, como o Piper
    ids.push(...n, ...pad);
  }
  ids.push(...(mapa[FIM] ?? [2]));
  return ids;
}
