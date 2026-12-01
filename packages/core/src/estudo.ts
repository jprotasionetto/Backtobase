import { livros, passagens, plano, type DiaPlano, type Passagem } from '@back-to-base/data';
import { diaDaSemana } from './datas.ts';
import { leituraDoDia, diaDoPlano } from './plano.ts';
import { PROMPT_SISTEMA, PROMPT_USUARIO } from './prompt-texto.ts';
import { normalizar, separarCapId } from './referencias.ts';

export { PROMPT_SISTEMA, PROMPT_USUARIO };

const ABS_DIFICEIS = new Set([
  'Lv',
  'Nm',
  'Ez',
  'Os',
  'Jl',
  'Am',
  'Ob',
  'Jn',
  'Mq',
  'Na',
  'Hc',
  'Sf',
  'Ag',
  'Zc',
  'Ml',
]);
/** Genealogias de Crônicas (1Cr 1 a 9). */
function ehGenealogia(ab: string, cap: number): boolean {
  return ab === '1Cr' && cap <= 9;
}

function nomeLivro(ab: string): string {
  return livros.find((l) => l.ab === ab)?.nome ?? ab;
}

export function ehLivroDificil(d: DiaPlano): boolean {
  return d.chs.some((c) => {
    const { ab, capitulo } = separarCapId(c);
    return ABS_DIFICEIS.has(ab) || ehGenealogia(ab, capitulo);
  });
}

/** Livros que começam neste dia (o capítulo 1 aparece na leitura). */
export function livrosQueComecam(d: DiaPlano): string[] {
  return d.chs
    .map(separarCapId)
    .filter((x) => x.capitulo === 1)
    .map((x) => nomeLivro(x.ab));
}

/**
 * Domingo pelo calendário OFICIAL do plano (plano.json), não pelo do leitor:
 * o estudo é um só para todos os usuários.
 */
export function ehDomingoOficial(d: DiaPlano): boolean {
  return diaDaSemana(d.data) === 0;
}

export function extrasDoDia(dia: number): string[] {
  const d = diaDoPlano(dia);
  const extras: string[] = [];
  if (ehLivroDificil(d)) {
    extras.push('Antes da seção 6, inclua uma seção "Como ler este trecho", com uma dica prática.');
  }
  for (const nome of livrosQueComecam(d)) {
    extras.push(
      `Na seção de contexto, sugira assistir ao vídeo de visão geral do BibleProject sobre ${nome}.`,
    );
  }
  if (ehDomingoOficial(d)) {
    const resumo = plano
      .slice(Math.max(0, dia - 7), dia)
      .map((x) => leituraDoDia(x.dia))
      .join('; ');
    extras.push(
      `Ao final, inclua "Revisão da semana": três linhas resumindo estas leituras: ${resumo}, e um versículo para memorizar.`,
    );
  }
  return extras;
}

export interface PromptMontado {
  sistema: string;
  usuario: string;
  titulo: string;
}

function preencher(titulo: string, texto: string, extras: string[]): string {
  // Sem extras, a linha {EXTRAS} some junto com a linha em branco que a segue.
  const base = extras.length
    ? PROMPT_USUARIO.replace('{EXTRAS}', extras.join('\n'))
    : PROMPT_USUARIO.replace('{EXTRAS}\n\n', '');
  return base.replace('{TITULO}', titulo).replace('{TEXTO}', texto);
}

/** Prompt do estudo de um dia do plano. `textoBiblico` = capítulos inteiros do dia. */
export function montarPromptDia(dia: number, textoBiblico: string): PromptMontado {
  const titulo = leituraDoDia(dia);
  return {
    sistema: PROMPT_SISTEMA,
    usuario: preencher(titulo, textoBiblico, extrasDoDia(dia)),
    titulo,
  };
}

export function tituloPassagem(p: Passagem): string {
  return `${p.t} (${p.refs.map((r) => r[0]).join('; ')})`;
}

/** Prompt do estudo de uma passagem do Sorteio (nenhum extra se aplica). */
export function montarPromptPassagem(id: string, textoBiblico: string): PromptMontado {
  const p = passagens.find((x) => x.id === id);
  if (!p) throw new Error(`Passagem desconhecida: ${id}`);
  const titulo = tituloPassagem(p);
  return { sistema: PROMPT_SISTEMA, usuario: preencher(titulo, textoBiblico, []), titulo };
}

/** Pós-processamento obrigatório: sem travessão, sem asteriscos, sem # no início de linha. */
export function posProcessar(texto: string): string {
  return texto
    .replace(/[ \t]*[—–][ \t]*/g, ', ')
    .replace(/\*/g, '')
    .replace(/^[ \t]*#+[ \t]*/gm, '')
    .trim();
}

/** Citações da seção 1 que não aparecem literalmente no texto fornecido (só para log). */
export function citacoesAusentes(estudo: string, textoFonte: string): string[] {
  const secao1 = /1\.\s*Versículos-chave([\s\S]*?)(?:\n\s*2\.\s)/u.exec(estudo)?.[1] ?? '';
  // As citações do estudo usam aspas retas; aspas curvas dentro dos versículos (falas) são ignoradas na comparação.
  const semAspasCurvas = (t: string) => t.replace(/[“”‘’]/g, '');
  const fonte = normalizar(semAspasCurvas(textoFonte.replace(/^\d+ /gm, '')).replace(/\s+/g, ' '));
  const citacoes = [...secao1.matchAll(/"([^"]{12,})"/gu)].map((m) => m[1] ?? '');
  return citacoes.filter(
    (c) => !fonte.includes(normalizar(semAspasCurvas(c)).replace(/[.;,]$/, '')),
  );
}

export interface SecaoEstudo {
  numero: number | null;
  titulo: string;
  /** Rótulo em caixa alta para a sobrelinha (só apresentação). */
  sobrelinha: string;
  corpo: string;
}

const SOBRELINHAS: Record<string, string> = {
  'versiculos-chave': 'VERSÍCULOS-CHAVE',
  contexto: 'CONTEXTO',
  'o que o texto diz': 'O QUE O TEXTO DIZ',
  'temas teologicos': 'TEMAS TEOLÓGICOS',
  'conexao com cristo e com toda a biblia': 'CONEXÃO COM CRISTO',
  aplicacao: 'APLICAÇÃO',
  'pergunta para reflexao': 'PARA PENSAR',
  oracao: 'ORAÇÃO',
  'como ler este trecho': 'COMO LER ESTE TRECHO',
  'revisao da semana': 'REVISÃO DA SEMANA',
};

/**
 * Divide o texto salvo em seções para exibição com sobrelinhas.
 * O texto salvo nunca é alterado: isto é só para a tela.
 */
export function secoesEstudo(texto: string): SecaoEstudo[] {
  const secoes: SecaoEstudo[] = [];
  let atual: SecaoEstudo = { numero: null, titulo: '', sobrelinha: '', corpo: '' };
  for (const linha of texto.split('\n')) {
    const num = /^\s*(\d{1,2})\.\s+(.{2,60})$/u.exec(linha);
    const chave = normalizar((num?.[2] ?? linha).replace(/[:.]$/, ''));
    const conhecida = SOBRELINHAS[chave];
    if ((num && conhecida) || (!num && conhecida && linha.trim().length < 40)) {
      if (atual.corpo.trim() || atual.titulo) secoes.push({ ...atual, corpo: atual.corpo.trim() });
      atual = {
        numero: num ? Number(num[1]) : null,
        titulo: (num?.[2] ?? linha).trim().replace(/[:.]$/, ''),
        sobrelinha: conhecida,
        corpo: '',
      };
    } else {
      atual.corpo += `${linha}\n`;
    }
  }
  if (atual.corpo.trim() || atual.titulo) secoes.push({ ...atual, corpo: atual.corpo.trim() });
  return secoes;
}

export const CREDITO_ESTUDO =
  'Escrito a partir do texto da Bíblia Livre, na voz de um pastor com mais de trinta anos de ministério. Fica guardado e não muda até você marcar a leitura.';
