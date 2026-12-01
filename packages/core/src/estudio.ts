import { livros, livrosNT, plano, TOTAL_CAPITULOS, type CapId } from '@back-to-base/data';
import { diaDaSemana, somarDias } from './datas.ts';
import { expandirLeitura, livroPorAb, normalizar, separarCapId } from './referencias.ts';

/**
 * Estúdio do pastor: gerar um plano de leitura a partir de um modelo e validar a cobertura.
 * Um plano é uma lista de dias; cada dia é uma lista de capítulos ("Gn.1"). Dia vazio = descanso.
 */
export const MODELOS_PLANO = [
  { id: 'canonico', nome: 'Canônico', texto: 'De Gênesis a Apocalipse, na ordem da Bíblia.' },
  {
    id: 'cronologico',
    nome: 'Cronológico simples',
    texto: 'Os livros na ordem aproximada dos acontecimentos.',
  },
  {
    id: 'dois-trilhos',
    nome: 'Dois trilhos',
    texto: 'Antigo Testamento com Novo Testamento e Salmos, como o plano do app.',
  },
  { id: 'novo-testamento', nome: 'Só Novo Testamento', texto: 'De Mateus a Apocalipse.' },
  { id: 'em-branco', nome: 'Em branco', texto: 'Você escreve as leituras de cada dia.' },
] as const;
export type ModeloPlano = (typeof MODELOS_PLANO)[number]['id'];

/** Ordem aproximada dos acontecimentos, livro a livro (sem dividir livros). */
const ORDEM_CRONOLOGICA =
  'Gn Jó Êx Lv Nm Dt Js Jz Rt 1Sm 2Sm 1Cr Sl Ct Pv Ec 1Rs 2Rs 2Cr Jn Am Os Is Mq Na Sf Jr Lm Hc Ob Ez Dn Jl Ed Ag Zc Et Ne Ml Mc Mt Lc Jo At Tg Gl 1Ts 2Ts 1Co 2Co Rm Ef Fp Cl Fm 1Tm Tt 1Pe 2Tm 2Pe Hb Jd 1Jo 2Jo 3Jo Ap'.split(
    ' ',
  );

const capitulosDe = (abs: readonly string[]): CapId[] =>
  abs.flatMap((ab) => {
    const l = livroPorAb(ab);
    if (!l) throw new Error(`Livro desconhecido: ${ab}`);
    return Array.from({ length: l.caps }, (_, i) => `${l.ab}.${i + 1}` as CapId);
  });

/** Capítulos do modelo, em blocos que não devem ser partidos (no dois trilhos, um bloco por dia). */
function blocosDoModelo(modelo: ModeloPlano): CapId[][] {
  switch (modelo) {
    case 'canonico':
      return capitulosDe(livros.map((l) => l.ab)).map((c) => [c]);
    case 'cronologico':
      return capitulosDe(ORDEM_CRONOLOGICA).map((c) => [c]);
    case 'novo-testamento':
      return capitulosDe(livrosNT.map((l) => l.ab)).map((c) => [c]);
    case 'dois-trilhos':
      return plano.map((d) => [...d.chs]);
    case 'em-branco':
      return [];
  }
}

export interface OpcoesPlano {
  modelo: ModeloPlano;
  /** 1 a 730. */
  totalDias: number;
  /** Dias da semana sem leitura (0 = domingo ... 6 = sábado). Precisa de `dataInicio`. */
  descanso?: readonly number[];
  /** Data do dia 1 (AAAA-MM-DD); só é usada para achar os dias de descanso. */
  dataInicio?: string;
}

export const MAX_DIAS_PLANO = 730;

/** Quais dias (base 0) têm leitura, considerando os dias de descanso. */
export function diasDeLeitura(o: Omit<OpcoesPlano, 'modelo'>): boolean[] {
  const inicio = o.dataInicio;
  const descanso = new Set(inicio ? (o.descanso ?? []) : []);
  return Array.from({ length: o.totalDias }, (_, i) =>
    inicio ? !descanso.has(diaDaSemana(somarDias(inicio, i))) : true,
  );
}

/**
 * Gera o plano: reparte os capítulos do modelo, por igual, entre os dias de leitura.
 * Com mais dias de leitura do que blocos, alguns dias ficam vazios.
 */
export function gerarPlano(o: OpcoesPlano): CapId[][] {
  if (!Number.isInteger(o.totalDias) || o.totalDias < 1 || o.totalDias > MAX_DIAS_PLANO)
    throw new Error(`O plano precisa ter de 1 a ${MAX_DIAS_PLANO} dias.`);
  const le = diasDeLeitura(o);
  const uteis = le.filter(Boolean).length;
  if (uteis === 0) throw new Error('Com esses dias de descanso não sobra dia de leitura.');
  const blocos = blocosDoModelo(o.modelo);
  const n = blocos.length;
  let k = 0;
  return le.map((temLeitura) => {
    if (!temLeitura || n === 0) return [];
    const de = Math.floor((k * n) / uteis);
    const ate = Math.floor(((k + 1) * n) / uteis);
    k++;
    return blocos.slice(de, ate).flat();
  });
}

/** Minutos de leitura por capítulo, em média (a Bíblia Livre lida a 900 caracteres por minuto). */
export const MINUTOS_POR_CAPITULO = 3.4;

export interface ValidacaoPlano {
  totalDias: number;
  /** Capítulos diferentes cobertos (de 1.189). */
  cobertos: number;
  totalBiblia: number;
  /** Capítulos que aparecem mais de uma vez, com os dias. */
  repetidos: { cap: CapId; dias: number[] }[];
  /** Capítulos da Bíblia que não aparecem em nenhum dia. */
  faltando: CapId[];
  /** Capítulos que não existem (ex.: "Gn.99"). */
  invalidos: { cap: string; dia: number }[];
  diasComLeitura: number;
  diasVazios: number;
  /** Média de capítulos por dia de leitura. */
  media: number;
  maximo: number;
  /** Dias com o máximo de capítulos. */
  diasDoMaximo: number[];
  /** Dias com mais do que o dobro da média (e pelo menos 6 capítulos). */
  diasPesados: number[];
  minutosMedia: number;
  minutosMaximo: number;
  bibliaInteira: boolean;
  /** Motivos que impedem publicar; vazio = pode publicar. */
  impedimentos: string[];
}

const TODOS_CAPITULOS = capitulosDe(livros.map((l) => l.ab));

export function capituloExiste(id: string): boolean {
  const { ab, capitulo } = separarCapId(id);
  const l = livroPorAb(ab);
  return !!l && Number.isInteger(capitulo) && capitulo >= 1 && capitulo <= l.caps;
}

/** Confere a cobertura do plano. `dizBibliaInteira`: o plano promete a Bíblia inteira. */
export function validarPlano(
  dias: readonly (readonly string[])[],
  dizBibliaInteira = false,
  minutosPorCapitulo: (cap: string) => number = () => MINUTOS_POR_CAPITULO,
): ValidacaoPlano {
  const onde = new Map<string, number[]>();
  const invalidos: ValidacaoPlano['invalidos'] = [];
  let maximo = 0;
  let minutosMaximo = 0;
  let minutosTotal = 0;
  let capitulosTotal = 0;
  let diasComLeitura = 0;
  dias.forEach((caps, i) => {
    const dia = i + 1;
    if (caps.length) diasComLeitura++;
    let minutos = 0;
    for (const c of caps) {
      if (!capituloExiste(c)) {
        invalidos.push({ cap: c, dia });
        continue;
      }
      onde.set(c, [...(onde.get(c) ?? []), dia]);
      minutos += minutosPorCapitulo(c);
    }
    capitulosTotal += caps.length;
    minutosTotal += minutos;
    maximo = Math.max(maximo, caps.length);
    minutosMaximo = Math.max(minutosMaximo, minutos);
  });
  const media = diasComLeitura ? capitulosTotal / diasComLeitura : 0;
  const repetidos = [...onde]
    .filter(([, d]) => d.length > 1)
    .map(([cap, d]) => ({ cap: cap as CapId, dias: d }));
  const faltando = TODOS_CAPITULOS.filter((c) => !onde.has(c));
  const impedimentos: string[] = [];
  if (dias.length < 1) impedimentos.push('O plano não tem nenhum dia.');
  if (dias.length > MAX_DIAS_PLANO) impedimentos.push(`O plano passa de ${MAX_DIAS_PLANO} dias.`);
  if (dias.length && diasComLeitura === 0) impedimentos.push('Nenhum dia tem leitura.');
  if (invalidos.length)
    impedimentos.push(
      `${invalidos.length === 1 ? 'Há 1 capítulo que não existe' : `Há ${invalidos.length} capítulos que não existem`} (dia ${invalidos[0]?.dia}: ${invalidos[0]?.cap}).`,
    );
  if (dizBibliaInteira && faltando.length)
    impedimentos.push(
      `O plano diz "Bíblia inteira", mas cobre ${onde.size} de ${TOTAL_CAPITULOS} capítulos. ${faltando.length === 1 ? 'Falta 1 capítulo' : `Faltam ${faltando.length} capítulos`}.`,
    );
  return {
    totalDias: dias.length,
    cobertos: onde.size,
    totalBiblia: TOTAL_CAPITULOS,
    repetidos,
    faltando,
    invalidos,
    diasComLeitura,
    diasVazios: dias.length - diasComLeitura,
    media,
    maximo,
    diasDoMaximo: maximo ? dias.flatMap((c, i) => (c.length === maximo ? [i + 1] : [])) : [],
    diasPesados: dias.flatMap((c, i) => (c.length >= 6 && c.length > media * 2 ? [i + 1] : [])),
    minutosMedia: diasComLeitura ? minutosTotal / diasComLeitura : 0,
    minutosMaximo,
    bibliaInteira: faltando.length === 0,
    impedimentos,
  };
}

/** ["Gn.1","Gn.2","Mt.1"] -> "Gn 1-2; Mt 1" (o inverso de `expandirLeitura`). */
export function textoDasLeituras(caps: readonly string[]): string {
  const grupos: { ab: string; faixas: [number, number][] }[] = [];
  for (const id of caps) {
    const { ab, capitulo } = separarCapId(id);
    const g = grupos.at(-1);
    const f = g?.faixas.at(-1);
    if (g && g.ab === ab && f) {
      if (capitulo === f[1] + 1) f[1] = capitulo;
      else g.faixas.push([capitulo, capitulo]);
    } else grupos.push({ ab, faixas: [[capitulo, capitulo]] });
  }
  return grupos
    .map((g) => `${g.ab} ${g.faixas.map(([a, b]) => (a === b ? `${a}` : `${a}-${b}`)).join(', ')}`)
    .join('; ');
}

/** Lê o campo de um dia ("Gn 1-3; Mt 1"). Vazio = descanso. Devolve os capítulos ou o erro. */
export function lerLeituras(texto: string): { caps: CapId[]; erro: string | null } {
  if (!texto.trim()) return { caps: [], erro: null };
  try {
    // Parte que não vira capítulo (ex.: só o nome do livro) é erro, não descanso.
    for (const p of texto.split(';').filter((x) => x.trim()))
      if (!expandirLeitura(p).length)
        return { caps: [], erro: `Não entendi "${p.trim()}". Escreva como "Gn 1-3; Mt 1".` };
    return { caps: expandirLeitura(texto), erro: null };
  } catch (e) {
    return { caps: [], erro: `${(e as Error).message}.` };
  }
}

/** Limite de palavras do corpo de uma publicação. */
export const MAX_PALAVRAS_PUBLICACAO = 1500;
export const TIPOS_PUBLICACAO = [
  { id: 'palavra', nome: 'Palavra', plural: 'Palavras' },
  { id: 'reflexao', nome: 'Reflexão', plural: 'Reflexões' },
  { id: 'analise', nome: 'Análise de passagem', plural: 'Análises' },
  { id: 'pregacao', nome: 'Pregação', plural: 'Pregações' },
] as const;
export type TipoPublicacao = (typeof TIPOS_PUBLICACAO)[number]['id'];

/**
 * Colagem longa que parece texto bíblico de outra tradução: mais de 300 caracteres
 * com numeração de versículos ("16 Porque Deus...", "3:16").
 */
export function pareceColagemBiblica(colado: string): boolean {
  const t = colado.trim();
  if (t.length <= 300) return false;
  const numerados = t.match(/(?:^|[\s.;:!?”"])\d{1,3}\s+[A-ZÀ-Ú“"]/gu)?.length ?? 0;
  const referencias = t.match(/\b\d{1,3}\s*[.:]\s*\d{1,3}\b/g)?.length ?? 0;
  const siglas = /\b(ARA|ARC|NAA|NVI|NVT|NTLH|ACF|KJA)\b/.test(t);
  return numerados >= 3 || referencias >= 3 || (siglas && numerados + referencias >= 1);
}

/** Pedido de oferta, PIX ou link de venda: não entra em devocional nem publicação nesta fase. */
export function temPedidoDeDinheiro(texto: string): boolean {
  return /\bpix\b|\boferta\s+(?:pelo|pela|via|no|na)\b|\bd[ií]zimos?\s+(?:pelo|pela|via|no|na)\b|hotmart|kiwify|eduzz|compre\s+(?:agora|j[aá])/iu.test(
    texto,
  );
}

/** Id do vídeo a partir de um link do YouTube (watch, youtu.be, live, shorts, embed). */
export function idYouTube(url: string): string | null {
  const m =
    /^https:\/\/(?:www\.|m\.)?(?:youtube\.com\/(?:watch\?(?:.*&)?v=|live\/|shorts\/|embed\/)|youtu\.be\/)([\w-]{11})(?:[?&#].*)?$/.exec(
      url.trim(),
    );
  return m?.[1] ?? null;
}

/** "Pr. João da Silva" -> "pr-joao-da-silva" (para o link público /pr/...). */
export function gerarSlug(nome: string): string {
  return normalizar(nome)
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
}
