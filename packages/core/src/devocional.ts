import { plano } from '@back-to-base/data';
import { expandirLeitura } from './referencias.ts';

/** Devocional diário (Etapa 2B): formato único da planilha e validação antes de gravar. */
export const COLUNAS_DEVOCIONAL = [
  'dia',
  'leituras',
  'titulo',
  'contexto',
  'o_que_o_texto_diz',
  'cristo_em_toda_a_biblia',
  'para_hoje',
  'oracao',
  'audio_url',
  'autor',
  'revisor',
  'status',
] as const;
export type ColunaDevocional = (typeof COLUNAS_DEVOCIONAL)[number];

/** Limite de palavras por campo. */
export const LIMITE_PALAVRAS: Partial<Record<ColunaDevocional, number>> = {
  contexto: 120,
  o_que_o_texto_diz: 150,
  cristo_em_toda_a_biblia: 80,
};
const OBRIGATORIOS: ColunaDevocional[] = [
  'dia',
  'leituras',
  'titulo',
  'contexto',
  'o_que_o_texto_diz',
  'cristo_em_toda_a_biblia',
  'para_hoje',
  'oracao',
  'autor',
  'status',
];

export interface LinhaDevocional {
  dia: number;
  leituras: string;
  titulo: string;
  contexto: string;
  o_que_o_texto_diz: string;
  cristo_em_toda_a_biblia: string;
  para_hoje: string;
  oracao: string;
  audio_url: string | null;
  autor: string;
  revisor: string | null;
  status: 'rascunho' | 'aprovado';
}
export interface ErroDevocional {
  /** Linha da planilha (a 1 é o cabeçalho). */
  linha: number;
  dia?: number;
  campo?: string;
  mensagem: string;
}

export const contarPalavras = (t: string) => (t.trim() ? t.trim().split(/\s+/u).length : 0);

/**
 * Lê CSV exportado do Google Sheets ou do Excel: aspas, quebras de linha dentro do campo,
 * vírgula ou ponto e vírgula como separador e marca de início de arquivo (BOM).
 */
export function lerCsv(texto: string): string[][] {
  const t = texto.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n');
  const primeira = t.split('\n', 1)[0] ?? '';
  const sep = (primeira.match(/;/g)?.length ?? 0) > (primeira.match(/,/g)?.length ?? 0) ? ';' : ',';
  const linhas: string[][] = [];
  let campo = '';
  let linha: string[] = [];
  let aspas = false;
  for (let i = 0; i < t.length; i++) {
    const c = t[i];
    if (aspas) {
      if (c === '"' && t[i + 1] === '"') {
        campo += '"';
        i++;
      } else if (c === '"') aspas = false;
      else campo += c;
    } else if (c === '"' && campo === '') aspas = true;
    else if (c === sep) {
      linha.push(campo);
      campo = '';
    } else if (c === '\n') {
      linha.push(campo);
      linhas.push(linha);
      linha = [];
      campo = '';
    } else campo += c;
  }
  if (campo !== '' || linha.length) {
    linha.push(campo);
    linhas.push(linha);
  }
  return linhas.filter((l) => l.some((x) => x.trim() !== ''));
}

const mesmoConjunto = (a: string[], b: string[]) =>
  a.length === b.length && [...a].sort().join('|') === [...b].sort().join('|');

/**
 * Valida a planilha inteira. `leiturasDoPlano(dia)` devolve os capítulos do plano naquele dia
 * (por padrão, o plano Dois Trilhos). Só as linhas sem erro voltam em `linhas`.
 */
export function validarDevocionais(
  csv: string,
  leiturasDoPlano: (dia: number) => string[] | undefined = (d) => plano[d - 1]?.chs,
): { linhas: LinhaDevocional[]; erros: ErroDevocional[] } {
  const tabela = lerCsv(csv);
  const erros: ErroDevocional[] = [];
  const linhas: LinhaDevocional[] = [];
  const cab = (tabela[0] ?? []).map((c) => c.trim().toLowerCase());
  const faltam = COLUNAS_DEVOCIONAL.filter((c) => !cab.includes(c));
  if (!tabela.length) return { linhas, erros: [{ linha: 1, mensagem: 'A planilha está vazia.' }] };
  if (faltam.length)
    return {
      linhas,
      erros: [{ linha: 1, mensagem: `Faltam colunas no cabeçalho: ${faltam.join(', ')}.` }],
    };
  const vistos = new Map<number, number>();

  tabela.slice(1).forEach((cel, i) => {
    const n = i + 2;
    const v = (c: ColunaDevocional) => (cel[cab.indexOf(c)] ?? '').trim();
    const dia = Number(v('dia'));
    const diaOk = Number.isInteger(dia) && dia >= 1 && dia <= 365;
    const erro = (campo: string, mensagem: string) =>
      erros.push({ linha: n, ...(diaOk ? { dia } : {}), campo, mensagem });
    const antes = erros.length;

    for (const c of OBRIGATORIOS) if (!v(c)) erro(c, `O campo "${c}" está vazio.`);
    if (v('dia') && !diaOk) erro('dia', `Dia "${v('dia')}" fora de 1 a 365.`);
    if (diaOk) {
      const repetido = vistos.get(dia);
      if (repetido) erro('dia', `Dia ${dia} repetido (já aparece na linha ${repetido}).`);
      else vistos.set(dia, n);
    }
    if (v('leituras')) {
      try {
        const caps = expandirLeitura(v('leituras'));
        if (!caps.length) erro('leituras', `Não entendi a referência "${v('leituras')}".`);
        else if (diaOk) {
          const doPlano = leiturasDoPlano(dia);
          if (doPlano && !mesmoConjunto(caps, doPlano))
            erro(
              'leituras',
              `As leituras não batem com o plano no dia ${dia} (o plano tem ${doPlano.join(', ')}).`,
            );
        }
      } catch (e) {
        erro('leituras', `Referência bíblica inexistente: ${(e as Error).message}.`);
      }
    }
    for (const [c, max] of Object.entries(LIMITE_PALAVRAS) as [ColunaDevocional, number][]) {
      const p = contarPalavras(v(c));
      if (p > max) erro(c, `"${c}" tem ${p} palavras; o limite é ${max}.`);
    }
    const status = v('status').toLowerCase();
    if (status && status !== 'rascunho' && status !== 'aprovado')
      erro('status', `Status "${v('status')}" inválido: use rascunho ou aprovado.`);
    if (v('audio_url') && !/^https:\/\//.test(v('audio_url')))
      erro('audio_url', 'O endereço do áudio precisa começar com https://');

    if (erros.length === antes)
      linhas.push({
        dia,
        leituras: v('leituras'),
        titulo: v('titulo'),
        contexto: v('contexto'),
        o_que_o_texto_diz: v('o_que_o_texto_diz'),
        cristo_em_toda_a_biblia: v('cristo_em_toda_a_biblia'),
        para_hoje: v('para_hoje'),
        oracao: v('oracao'),
        audio_url: v('audio_url') || null,
        autor: v('autor'),
        revisor: v('revisor') || null,
        status: status as 'rascunho' | 'aprovado',
      });
  });
  return { linhas, erros };
}
