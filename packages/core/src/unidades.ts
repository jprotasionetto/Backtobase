/**
 * Calculadora bíblica: pesos, medidas e moedas da Bíblia no sistema métrico e em reais.
 * Os valores são sempre aproximados: as medidas antigas variavam por época e região.
 * Valores de referência definidos pelo dono do produto; as faixas (mínimo e máximo)
 * resumem a divergência entre estudiosos e ficam para revisão dele.
 */

export type CategoriaUnidade = 'comprimento' | 'peso' | 'moedas' | 'liquidos' | 'secos';

export const CATEGORIAS_UNIDADE: readonly { id: CategoriaUnidade; nome: string; base: string }[] = [
  { id: 'comprimento', nome: 'Comprimento', base: 'metro' },
  { id: 'peso', nome: 'Peso', base: 'grama' },
  { id: 'moedas', nome: 'Moedas', base: 'denário (um dia de trabalho)' },
  { id: 'liquidos', nome: 'Líquidos', base: 'litro' },
  { id: 'secos', nome: 'Secos', base: 'litro' },
];

export interface Unidade {
  id: string;
  categoria: CategoriaUnidade;
  nome: string;
  plural: string;
  /** Nome na língua original, transliterado. Unidades de hoje não têm. */
  original?: string;
  /** Valor na base da categoria: metro, grama, litro ou denário. */
  valor: number;
  /** Faixa quando os estudiosos divergem (na mesma base). */
  min?: number;
  max?: number;
  /** Referência de exemplo (rótulo do app). */
  exemplo?: string;
  /** Explicação curta (de onde vem o valor). */
  nota?: string;
  /** Unidade de hoje (métrica ou reais). */
  atual?: true;
}

/**
 * Salário mínimo nacional em reais. ATUALIZE AQUI quando o valor mudar
 * (valor de 2026: R$ 1.621,00). A diária padrão é o salário dividido por 22 dias úteis.
 */
export const SALARIO_MINIMO_REAIS = 1621;
export const DIAS_UTEIS_NO_MES = 22;
export const diariaPadrao = (salarioMinimo = SALARIO_MINIMO_REAIS): number =>
  salarioMinimo / DIAS_UTEIS_NO_MES;

const COVADO = 0.445;

export const UNIDADES: readonly Unidade[] = [
  /* ---------- comprimento (base: metro) */
  {
    id: 'palmo-menor',
    categoria: 'comprimento',
    nome: 'palmo menor',
    plural: 'palmos menores',
    original: 'tofah',
    valor: 0.074,
    min: 0.074,
    max: 0.076,
    exemplo: 'Êx 25.25',
    nota: 'Largura de quatro dedos.',
  },
  {
    id: 'palmo',
    categoria: 'comprimento',
    nome: 'palmo',
    plural: 'palmos',
    original: 'zeret',
    valor: 0.222,
    min: 0.22,
    max: 0.23,
    exemplo: 'Êx 28.16',
    nota: 'Meio côvado: a mão aberta, do polegar ao mínimo.',
  },
  {
    id: 'covado',
    categoria: 'comprimento',
    nome: 'côvado comum',
    plural: 'côvados comuns',
    original: 'ammah',
    valor: COVADO,
    min: 0.44,
    max: 0.46,
    exemplo: 'Gn 6.15',
    nota: 'Do cotovelo à ponta do dedo médio.',
  },
  {
    id: 'covado-real',
    categoria: 'comprimento',
    nome: 'côvado real',
    plural: 'côvados reais',
    original: 'ammah (côvado longo)',
    valor: 0.52,
    min: 0.518,
    max: 0.525,
    exemplo: 'Ez 40.5',
    nota: 'Um côvado comum e mais um palmo menor.',
  },
  {
    id: 'braca',
    categoria: 'comprimento',
    nome: 'braça',
    plural: 'braças',
    original: 'orguia',
    valor: 1.85,
    min: 1.8,
    max: 1.85,
    exemplo: 'At 27.28',
    nota: 'Os dois braços abertos.',
  },
  {
    id: 'estadio',
    categoria: 'comprimento',
    nome: 'estádio',
    plural: 'estádios',
    original: 'stadion',
    valor: 185,
    min: 180,
    max: 192,
    exemplo: 'Lc 24.13',
  },
  {
    id: 'milha',
    categoria: 'comprimento',
    nome: 'milha romana',
    plural: 'milhas romanas',
    original: 'milion',
    valor: 1480,
    min: 1478,
    max: 1482,
    exemplo: 'Mt 5.41',
    nota: 'Mil passos duplos, ou oito estádios.',
  },
  {
    id: 'caminho-sabado',
    categoria: 'comprimento',
    nome: 'caminho de um sábado',
    plural: 'caminhos de um sábado',
    original: 'sabbatou hodos',
    valor: 2000 * COVADO,
    min: 2000 * 0.44,
    max: 2000 * 0.525,
    exemplo: 'At 1.12',
    nota: '2.000 côvados, o limite da tradição para andar no sábado.',
  },
  {
    id: 'cm',
    categoria: 'comprimento',
    nome: 'centímetro',
    plural: 'centímetros',
    valor: 0.01,
    atual: true,
  },
  { id: 'm', categoria: 'comprimento', nome: 'metro', plural: 'metros', valor: 1, atual: true },
  {
    id: 'km',
    categoria: 'comprimento',
    nome: 'quilômetro',
    plural: 'quilômetros',
    valor: 1000,
    atual: true,
  },

  /* ---------- peso (base: grama) */
  {
    id: 'gera',
    categoria: 'peso',
    nome: 'gera',
    plural: 'geras',
    original: 'gerah',
    valor: 0.57,
    min: 0.55,
    max: 0.6,
    exemplo: 'Êx 30.13',
    nota: 'A vigésima parte do siclo.',
  },
  {
    id: 'beca',
    categoria: 'peso',
    nome: 'beca (meio siclo)',
    plural: 'becas',
    original: 'beqa',
    valor: 5.7,
    min: 5.5,
    max: 6,
    exemplo: 'Êx 38.26',
  },
  {
    id: 'siclo',
    categoria: 'peso',
    nome: 'siclo',
    plural: 'siclos',
    original: 'sheqel',
    valor: 11.4,
    min: 11,
    max: 11.5,
    exemplo: 'Gn 23.16',
  },
  {
    id: 'mina-peso',
    categoria: 'peso',
    nome: 'mina (50 siclos)',
    plural: 'minas',
    original: 'maneh',
    valor: 570,
    min: 550,
    max: 600,
    exemplo: '1Rs 10.17',
  },
  {
    id: 'talento-peso',
    categoria: 'peso',
    nome: 'talento (3.000 siclos)',
    plural: 'talentos',
    original: 'kikkar',
    valor: 34200,
    min: 33000,
    max: 36000,
    exemplo: '1Rs 10.14',
  },
  {
    id: 'libra',
    categoria: 'peso',
    nome: 'libra romana',
    plural: 'libras romanas',
    original: 'litra',
    valor: 327,
    min: 323,
    max: 329,
    exemplo: 'Jo 12.3',
  },
  { id: 'g', categoria: 'peso', nome: 'grama', plural: 'gramas', valor: 1, atual: true },
  { id: 'kg', categoria: 'peso', nome: 'quilo', plural: 'quilos', valor: 1000, atual: true },
  {
    id: 't',
    categoria: 'peso',
    nome: 'tonelada',
    plural: 'toneladas',
    valor: 1_000_000,
    atual: true,
  },

  /* ---------- moedas (base: denário = um dia de trabalho) */
  {
    id: 'lepto',
    categoria: 'moedas',
    nome: 'lepto',
    plural: 'leptos',
    original: 'lepton',
    valor: 1 / 128,
    exemplo: 'Mc 12.42',
    nota: 'A menor moeda: 1/128 de denário.',
  },
  {
    id: 'quadrante',
    categoria: 'moedas',
    nome: 'quadrante',
    plural: 'quadrantes',
    original: 'kodrantes',
    valor: 1 / 64,
    exemplo: 'Mt 5.26',
    nota: 'Dois leptos.',
  },
  {
    id: 'asse',
    categoria: 'moedas',
    nome: 'asse',
    plural: 'asses',
    original: 'assarion',
    valor: 1 / 16,
    exemplo: 'Mt 10.29',
    nota: '1/16 de denário.',
  },
  {
    id: 'denario',
    categoria: 'moedas',
    nome: 'denário',
    plural: 'denários',
    original: 'denarion',
    valor: 1,
    exemplo: 'Mt 20.2',
    nota: 'O pagamento de um dia de trabalho.',
  },
  {
    id: 'dracma',
    categoria: 'moedas',
    nome: 'dracma',
    plural: 'dracmas',
    original: 'drachme',
    valor: 1,
    exemplo: 'Lc 15.8',
    nota: 'Moeda grega do valor de um denário.',
  },
  {
    id: 'didracma',
    categoria: 'moedas',
    nome: 'didracma',
    plural: 'didracmas',
    original: 'didrachmon',
    valor: 2,
    exemplo: 'Mt 17.24',
    nota: 'Duas dracmas: o imposto anual do templo.',
  },
  {
    id: 'estater',
    categoria: 'moedas',
    nome: 'estáter',
    plural: 'estáteres',
    original: 'stater',
    valor: 4,
    exemplo: 'Mt 17.27',
    nota: 'Quatro dracmas.',
  },
  {
    id: 'mina-moeda',
    categoria: 'moedas',
    nome: 'mina',
    plural: 'minas',
    original: 'mna',
    valor: 100,
    exemplo: 'Lc 19.13',
    nota: 'Cem dracmas.',
  },
  {
    id: 'talento-moeda',
    categoria: 'moedas',
    nome: 'talento',
    plural: 'talentos',
    original: 'talanton',
    valor: 6000,
    exemplo: 'Mt 25.15',
    nota: 'Seis mil denários: cerca de vinte anos de trabalho.',
  },
  {
    id: 'dia-trabalho',
    categoria: 'moedas',
    nome: 'dia de trabalho',
    plural: 'dias de trabalho',
    valor: 1,
    atual: true,
  },
  // O valor do real depende da diária: veja `fatorDaUnidade`.
  {
    id: 'real',
    categoria: 'moedas',
    nome: 'real',
    plural: 'reais',
    valor: Number.NaN,
    atual: true,
  },

  /* ---------- líquidos (base: litro) */
  {
    id: 'logue',
    categoria: 'liquidos',
    nome: 'logue',
    plural: 'logues',
    original: 'log',
    valor: 0.3,
    min: 0.3,
    max: 0.33,
    exemplo: 'Lv 14.10',
  },
  {
    id: 'him',
    categoria: 'liquidos',
    nome: 'him',
    plural: 'hins',
    original: 'hin',
    valor: 3.7,
    min: 3.6,
    max: 3.9,
    exemplo: 'Êx 29.40',
  },
  {
    id: 'bato',
    categoria: 'liquidos',
    nome: 'bato',
    plural: 'batos',
    original: 'bat',
    valor: 22,
    min: 21,
    max: 23,
    exemplo: '1Rs 7.26',
  },
  {
    id: 'metretes',
    categoria: 'liquidos',
    nome: 'metretes',
    plural: 'metretes',
    original: 'metretes',
    valor: 39,
    min: 38,
    max: 40,
    exemplo: 'Jo 2.6',
  },
  {
    id: 'coro',
    categoria: 'liquidos',
    nome: 'coro',
    plural: 'coros',
    original: 'kor',
    valor: 220,
    min: 210,
    max: 230,
    exemplo: 'Ez 45.14',
    nota: 'Dez batos.',
  },
  {
    id: 'ml',
    categoria: 'liquidos',
    nome: 'mililitro',
    plural: 'mililitros',
    valor: 0.001,
    atual: true,
  },
  { id: 'l', categoria: 'liquidos', nome: 'litro', plural: 'litros', valor: 1, atual: true },

  /* ---------- secos (base: litro) */
  {
    id: 'cabo',
    categoria: 'secos',
    nome: 'cabo',
    plural: 'cabos',
    original: 'qab',
    valor: 1.2,
    min: 1.2,
    max: 1.3,
    exemplo: '2Rs 6.25',
  },
  {
    id: 'gomer',
    categoria: 'secos',
    nome: 'gômer',
    plural: 'gômeres',
    original: 'omer',
    valor: 2.2,
    min: 2.1,
    max: 2.3,
    exemplo: 'Êx 16.16',
    nota: 'A décima parte do efa.',
  },
  {
    id: 'sea',
    categoria: 'secos',
    nome: 'seá',
    plural: 'seás',
    original: 'seah',
    valor: 7.3,
    min: 7.3,
    max: 7.7,
    exemplo: 'Gn 18.6',
  },
  {
    id: 'modio',
    categoria: 'secos',
    nome: 'módio (alqueire)',
    plural: 'módios',
    original: 'modios',
    valor: 8.75,
    min: 8.5,
    max: 8.75,
    exemplo: 'Mt 5.15',
  },
  {
    id: 'efa',
    categoria: 'secos',
    nome: 'efa',
    plural: 'efas',
    original: 'efah',
    valor: 22,
    min: 21,
    max: 23,
    exemplo: 'Rt 2.17',
  },
  {
    id: 'omer',
    categoria: 'secos',
    nome: 'ômer (coro)',
    plural: 'ômeres',
    original: 'homer',
    valor: 220,
    min: 210,
    max: 230,
    exemplo: 'Lv 27.16',
    nota: 'Dez efas. Não confundir com o gômer.',
  },
  { id: 'l-secos', categoria: 'secos', nome: 'litro', plural: 'litros', valor: 1, atual: true },
];

export const unidadePorId = (id: string): Unidade | undefined => UNIDADES.find((u) => u.id === id);
export const unidadesDaCategoria = (c: CategoriaUnidade): Unidade[] =>
  UNIDADES.filter((u) => u.categoria === c);

export interface OpcoesConversao {
  /** Diária em reais (padrão: salário mínimo dividido por 22). */
  diaria?: number;
}

export interface Conversao {
  valor: number;
  /** Faixa do resultado, quando alguma das unidades tem divergência. */
  min?: number;
  max?: number;
}

interface Fator {
  valor: number;
  min: number;
  max: number;
}
function fatorDaUnidade(u: Unidade, o: OpcoesConversao): Fator {
  if (u.id === 'real') {
    const diaria = o.diaria && o.diaria > 0 ? o.diaria : diariaPadrao();
    return { valor: 1 / diaria, min: 1 / diaria, max: 1 / diaria };
  }
  return { valor: u.valor, min: u.min ?? u.valor, max: u.max ?? u.valor };
}

/**
 * Converte nos dois sentidos, entre quaisquer duas unidades da mesma categoria
 * (bíblica para métrica, métrica para bíblica ou bíblica para bíblica).
 */
export function converterUnidade(
  quantidade: number,
  de: string,
  para: string,
  o: OpcoesConversao = {},
): Conversao {
  const a = unidadePorId(de);
  const b = unidadePorId(para);
  if (!a || !b) throw new Error('Unidade desconhecida.');
  if (a.categoria !== b.categoria) throw new Error('As unidades são de categorias diferentes.');
  const fa = fatorDaUnidade(a, o);
  const fb = fatorDaUnidade(b, o);
  const valor = (quantidade * fa.valor) / fb.valor;
  const min = (quantidade * fa.min) / fb.max;
  const max = (quantidade * fa.max) / fb.min;
  const temFaixa = fa.min !== fa.max || fb.min !== fb.max;
  return temFaixa ? { valor, min: Math.min(min, max), max: Math.max(min, max) } : { valor };
}

/* ------------------------------------------------------------------ Exemplos de 1 clique */

export interface ParcelaExemplo {
  quantidade: number;
  unidade: string;
}
export interface MedidaExemplo {
  rotulo: string;
  /** Parcelas somadas (ex.: 6 côvados e 1 palmo). */
  parcelas: ParcelaExemplo[];
  /** Quando o texto dá um intervalo (ex.: 2 ou 3 metretes): o limite de cima. */
  ate?: ParcelaExemplo[];
  /** Unidades de hoje em que o resultado aparece. */
  para: string[];
}
export interface ExemploCalculadora {
  id: string;
  titulo: string;
  referencia: string;
  texto: string;
  medidas: MedidaExemplo[];
  nota?: string;
}

export const EXEMPLOS_CALCULADORA: readonly ExemploCalculadora[] = [
  {
    id: 'arca',
    titulo: 'Arca de Noé',
    referencia: 'Gn 6.15',
    texto: '300 x 50 x 30 côvados',
    medidas: [
      { rotulo: 'Comprimento', parcelas: [{ quantidade: 300, unidade: 'covado' }], para: ['m'] },
      { rotulo: 'Largura', parcelas: [{ quantidade: 50, unidade: 'covado' }], para: ['m'] },
      { rotulo: 'Altura', parcelas: [{ quantidade: 30, unidade: 'covado' }], para: ['m'] },
    ],
  },
  {
    id: 'golias',
    titulo: 'Golias',
    referencia: '1Sm 17.4',
    texto: '6 côvados e um palmo',
    medidas: [
      {
        rotulo: 'Altura',
        parcelas: [
          { quantidade: 6, unidade: 'covado' },
          { quantidade: 1, unidade: 'palmo' },
        ],
        para: ['m'],
      },
    ],
  },
  {
    id: 'emaus',
    titulo: 'Caminho de Emaús',
    referencia: 'Lc 24.13',
    texto: '60 estádios',
    medidas: [
      { rotulo: 'Distância', parcelas: [{ quantidade: 60, unidade: 'estadio' }], para: ['km'] },
    ],
  },
  {
    id: 'cana',
    titulo: 'Talhas de Caná',
    referencia: 'Jo 2.6',
    texto: '2 ou 3 metretes cada',
    medidas: [
      {
        rotulo: 'Cada talha',
        parcelas: [{ quantidade: 2, unidade: 'metretes' }],
        ate: [{ quantidade: 3, unidade: 'metretes' }],
        para: ['l'],
      },
      {
        rotulo: 'As seis talhas',
        parcelas: [{ quantidade: 12, unidade: 'metretes' }],
        ate: [{ quantidade: 18, unidade: 'metretes' }],
        para: ['l'],
      },
    ],
  },
  {
    id: 'salomao',
    titulo: 'Ouro de Salomão',
    referencia: '1Rs 10.14',
    texto: '666 talentos por ano',
    medidas: [
      {
        rotulo: 'Ouro por ano',
        parcelas: [{ quantidade: 666, unidade: 'talento-peso' }],
        para: ['kg', 't'],
      },
    ],
  },
  {
    id: 'viuva',
    titulo: 'Oferta da viúva',
    referencia: 'Mc 12.42',
    texto: '2 leptos',
    medidas: [
      { rotulo: 'Oferta', parcelas: [{ quantidade: 2, unidade: 'lepto' }], para: ['real'] },
    ],
    nota: 'Dois leptos são 1/64 do pagamento de um dia de trabalho.',
  },
  {
    id: 'mana',
    titulo: 'Maná',
    referencia: 'Êx 16.16',
    texto: '1 gômer por pessoa',
    medidas: [
      { rotulo: 'Por pessoa', parcelas: [{ quantidade: 1, unidade: 'gomer' }], para: ['l-secos'] },
    ],
  },
  {
    id: 'trinta-moedas',
    titulo: '30 moedas de prata',
    referencia: 'Mt 26.15',
    texto: '30 moedas de prata',
    medidas: [
      {
        rotulo: 'Preço da traição',
        parcelas: [{ quantidade: 30, unidade: 'estater' }],
        para: ['dia-trabalho', 'real'],
      },
    ],
    nota: 'O texto não diz qual moeda. A conta considera estáteres de prata (4 dracmas cada), a leitura mais comum.',
  },
];

export interface ResultadoMedida {
  rotulo: string;
  resultados: { unidade: Unidade; de: Conversao; ate?: Conversao }[];
}

const somar = (parcelas: ParcelaExemplo[], para: string, o: OpcoesConversao): Conversao => {
  let valor = 0;
  let min = 0;
  let max = 0;
  let temFaixa = false;
  for (const p of parcelas) {
    const c = converterUnidade(p.quantidade, p.unidade, para, o);
    valor += c.valor;
    min += c.min ?? c.valor;
    max += c.max ?? c.valor;
    if (c.min !== undefined) temFaixa = true;
  }
  return temFaixa ? { valor, min, max } : { valor };
};

export function calcularExemplo(e: ExemploCalculadora, o: OpcoesConversao = {}): ResultadoMedida[] {
  return e.medidas.map((m) => ({
    rotulo: m.rotulo,
    resultados: m.para.flatMap((id) => {
      const unidade = unidadePorId(id);
      if (!unidade) return [];
      const de = somar(m.parcelas, id, o);
      return [{ unidade, de, ...(m.ate ? { ate: somar(m.ate, id, o) } : {}) }];
    }),
  }));
}

/** Número em português, com casas de acordo com o tamanho (medidas antigas são aproximadas). */
export function formatarMedida(valor: number, moeda = false): string {
  if (!Number.isFinite(valor)) return '';
  if (moeda)
    return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(valor);
  const abs = Math.abs(valor);
  const opcoes: Intl.NumberFormatOptions =
    abs >= 100
      ? { maximumFractionDigits: 0 }
      : abs >= 10
        ? { maximumFractionDigits: 1 }
        : abs >= 1
          ? { maximumFractionDigits: 2 }
          : { maximumSignificantDigits: 3 };
  return new Intl.NumberFormat('pt-BR', opcoes).format(valor);
}
