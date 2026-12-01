/** Busca de texto sem acentos, com destaque. Pura: roda num Web Worker ou no servidor. */

export interface VersiculoIndexado {
  ab: string;
  capitulo: number;
  versiculo: number;
  texto: string;
}

export interface ResultadoBusca extends VersiculoIndexado {
  /** Intervalos [início, fim) no texto ORIGINAL para destacar. */
  destaques: [number, number][];
}

/** Normaliza preservando o mapa de posições para o texto original. */
function normalizarComMapa(s: string): { norm: string; mapa: number[] } {
  let norm = '';
  const mapa: number[] = [];
  let i = 0;
  for (const ch of s) {
    const n = ch.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
    for (let k = 0; k < n.length; k++) mapa.push(i);
    norm += n;
    i += ch.length;
  }
  mapa.push(i);
  return { norm, mapa };
}

export function normalizarBusca(s: string): string {
  return s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/\s+/g, ' ').trim();
}

export function buscarTexto(
  indice: readonly VersiculoIndexado[],
  consulta: string,
  limite = 60,
): { total: number; resultados: ResultadoBusca[] } {
  const q = normalizarBusca(consulta);
  if (q.length < 2) return { total: 0, resultados: [] };
  let total = 0;
  const resultados: ResultadoBusca[] = [];
  for (const v of indice) {
    const { norm, mapa } = normalizarComMapa(v.texto);
    let pos = norm.indexOf(q);
    if (pos < 0) continue;
    total++;
    if (resultados.length >= limite) continue;
    const destaques: [number, number][] = [];
    while (pos >= 0) {
      destaques.push([mapa[pos] ?? 0, mapa[pos + q.length] ?? v.texto.length]);
      pos = norm.indexOf(q, pos + q.length);
    }
    resultados.push({ ...v, destaques });
  }
  return { total, resultados };
}

// ---------------------------------------------------------------------------
// Busca por palavra da ferramenta "Busca na Bíblia" (Etapa 7B).
// Roda no aparelho (Web Worker), sem servidor: o app funciona sem internet.
// Faz o papel do tsvector + unaccent + pg_trgm do banco:
//  - sem acento e sem diferença de maiúsculas ("graca" acha "graça");
//  - palavra inteira ("amor" não acha "amorreus");
//  - se a frase exata não aparece, procura versículos com todas as palavras;
//  - se ainda assim não há nada, tolera erro de digitação ("misericordea");
//  - filtros por testamento e por livro, e contagem por livro.
// ---------------------------------------------------------------------------

export interface OpcoesBusca {
  /** Quantos resultados devolver (o total e a contagem por livro consideram todos). */
  limite?: number;
  testamento?: 'at' | 'nt' | undefined;
  /** Abreviação do livro (Gn, Sl, Jo...). */
  livro?: string | undefined;
}

export interface RespostaBusca {
  total: number;
  resultados: ResultadoBusca[];
  /** Versículos encontrados por livro (abreviação), já com o filtro de testamento. */
  porLivro: Record<string, number>;
  /** exata: a frase digitada; palavras: todas as palavras, em qualquer ordem; aproximada: com tolerância a erro. */
  modo: 'exata' | 'palavras' | 'aproximada';
  /** No modo aproximada: as palavras do texto que foram usadas no lugar das digitadas. */
  sugestoes: string[];
}

const NT = new Set(
  'Mt Mc Lc Jo At Rm 1Co 2Co Gl Ef Fp Cl 1Ts 2Ts 1Tm 2Tm Tt Fm Hb Tg 1Pe 2Pe 1Jo 2Jo 3Jo Jd Ap'.split(
    ' ',
  ),
);

interface Preparado {
  norm: string[];
  vocabulario: Map<string, number> | null;
}
const preparados = new WeakMap<readonly VersiculoIndexado[], Preparado>();

function preparar(indice: readonly VersiculoIndexado[]): Preparado {
  let p = preparados.get(indice);
  if (!p) {
    p = { norm: indice.map((v) => normalizarComMapa(v.texto).norm), vocabulario: null };
    preparados.set(indice, p);
  }
  return p;
}

function vocabularioDe(p: Preparado): Map<string, number> {
  if (!p.vocabulario) {
    const m = new Map<string, number>();
    for (const t of p.norm)
      for (const w of t.match(/[a-z0-9]+/g) ?? []) m.set(w, (m.get(w) ?? 0) + 1);
    p.vocabulario = m;
  }
  return p.vocabulario;
}

const escapar = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
/** Expressão para achar qualquer das alternativas como palavra inteira. */
const palavraInteira = (alternativas: string[]) =>
  new RegExp(`(?<![a-z0-9])(?:${alternativas.map(escapar).join('|')})(?![a-z0-9])`, 'g');

/** Distância de edição com teto: devolve teto + 1 assim que passa do teto. */
export function distanciaEdicao(a: string, b: string, teto = 2): number {
  if (Math.abs(a.length - b.length) > teto) return teto + 1;
  let ant = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const atual = [i];
    let menor = i;
    for (let j = 1; j <= b.length; j++) {
      const custo = a[i - 1] === b[j - 1] ? 0 : 1;
      const v = Math.min((ant[j] ?? 0) + 1, (atual[j - 1] ?? 0) + 1, (ant[j - 1] ?? 0) + custo);
      atual[j] = v;
      if (v < menor) menor = v;
    }
    if (menor > teto) return teto + 1;
    ant = atual;
  }
  return ant[b.length] ?? teto + 1;
}

/** Palavras do texto parecidas com a digitada (1 erro até 6 letras, 2 erros acima disso). */
function parecidas(palavra: string, vocabulario: Map<string, number>, quantas = 4): string[] {
  if (palavra.length < 4) return [];
  const teto = palavra.length <= 6 ? 1 : 2;
  const achadas: [string, number, number][] = [];
  for (const [w, freq] of vocabulario) {
    const d = distanciaEdicao(palavra, w, teto);
    if (d <= teto) achadas.push([w, d, freq]);
  }
  return achadas
    .sort((a, b) => a[1] - b[1] || b[2] - a[2])
    .slice(0, quantas)
    .map((a) => a[0]);
}

export function buscarVersiculos(
  indice: readonly VersiculoIndexado[],
  consulta: string,
  opcoes: OpcoesBusca = {},
): RespostaBusca {
  const vazio: RespostaBusca = {
    total: 0,
    resultados: [],
    porLivro: {},
    modo: 'exata',
    sugestoes: [],
  };
  const q = normalizarBusca(consulta)
    .replace(/[^a-z0-9 ]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (q.length < 2) return vazio;
  const p = preparar(indice);
  const palavras = [...new Set(q.split(' '))];
  const limite = opcoes.limite ?? 100;

  const rodar = (
    filtros: RegExp[],
    modo: RespostaBusca['modo'],
    sugestoes: string[],
  ): RespostaBusca => {
    const r: RespostaBusca = { total: 0, resultados: [], porLivro: {}, modo, sugestoes };
    for (let i = 0; i < indice.length; i++) {
      const v = indice[i];
      const norm = p.norm[i];
      if (!v || norm === undefined) continue;
      if (opcoes.testamento && (opcoes.testamento === 'nt') !== NT.has(v.ab)) continue;
      let ok = true;
      for (const re of filtros) {
        re.lastIndex = 0;
        if (!re.test(norm)) {
          ok = false;
          break;
        }
      }
      if (!ok) continue;
      r.porLivro[v.ab] = (r.porLivro[v.ab] ?? 0) + 1;
      if (opcoes.livro && v.ab !== opcoes.livro) continue;
      r.total++;
      if (r.resultados.length >= limite) continue;
      const { mapa } = normalizarComMapa(v.texto);
      const destaques: [number, number][] = [];
      for (const re of filtros) {
        re.lastIndex = 0;
        for (let m = re.exec(norm); m; m = re.exec(norm))
          destaques.push([mapa[m.index] ?? 0, mapa[m.index + m[0].length] ?? v.texto.length]);
      }
      destaques.sort((a, b) => a[0] - b[0]);
      r.resultados.push({ ...v, destaques });
    }
    return r;
  };
  const achouAlgo = (r: RespostaBusca) => Object.keys(r.porLivro).length > 0;

  const exata = rodar([palavraInteira([q])], 'exata', []);
  if (achouAlgo(exata)) return exata;
  if (palavras.length > 1) {
    const todas = rodar(
      palavras.map((w) => palavraInteira([w])),
      'palavras',
      [],
    );
    if (achouAlgo(todas)) return todas;
  }
  const vocabulario = vocabularioDe(p);
  const sugestoes: string[] = [];
  const filtros: RegExp[] = [];
  for (const w of palavras) {
    if (vocabulario.has(w)) {
      filtros.push(palavraInteira([w]));
      continue;
    }
    const alternativas = parecidas(w, vocabulario);
    if (!alternativas.length) return vazio;
    sugestoes.push(...alternativas);
    filtros.push(palavraInteira(alternativas));
  }
  if (!sugestoes.length) return vazio;
  return rodar(filtros, 'aproximada', sugestoes);
}
