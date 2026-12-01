/**
 * Jornadas: trilhas de dias com passagem, reflexão, pergunta e oração.
 * A estrutura está pronta; o conteúdo devocional ainda será escrito e revisado à parte
 * (pastor ou liderança). Enquanto `dias` estiver vazio, a jornada aparece como "Em breve".
 */
export interface DiaJornada {
  /** Referência bíblica do dia, ex.: "Marcos 4.35-41". */
  passagem: string;
  reflexao: string;
  pergunta: string;
  oracao: string;
}

export type TipoJornada = 'sazonal' | 'tema' | 'trilha';

export interface Jornada {
  id: string;
  tipo: TipoJornada;
  nome: string;
  /** Duração prevista em dias. */
  duracao: number;
  /** Id da imagem (lib/arte) ou caminho em public. */
  imagem: string;
  /** Texto alternativo; sem ele, vale o da imagem do livro. */
  alt?: string;
  descricao: string;
  /** Linha curta no card, ex.: "Começa em Marcos 4" ou "Hebreus 11". */
  detalhe: string;
  selo?: 'Grátis' | 'Jornada guiada · vídeo' | 'Jornada guiada · áudio';
  /** Conteúdo dia a dia. Vazio = "Em breve". */
  dias: DiaJornada[];
}

export const JORNADAS: Jornada[] = [
  {
    id: '21-dias-de-oracao',
    tipo: 'sazonal',
    nome: '21 dias de oração',
    duracao: 21,
    imagem: '/arte/landing/ore.webp',
    alt: 'Mãos postas sobre uma Bíblia aberta à luz de um abajur',
    descricao:
      'Comece o ano junto com a sua igreja: um texto, uma reflexão e um motivo de oração por dia, com áudio do pastor.',
    detalhe: 'Janeiro · 21 dias · 10 min por dia',
    dias: [],
  },
  {
    id: 'ansiedade-e-paz',
    tipo: 'tema',
    nome: 'Ansiedade e paz',
    duracao: 7,
    imagem: 'marcos-tempestade',
    descricao: 'Sete dias para entregar a Deus o que tira o seu sono.',
    detalhe: 'Começa em Marcos 4',
    dias: [],
  },
  {
    id: 'casamento-e-familia',
    tipo: 'tema',
    nome: 'Casamento e família',
    duracao: 7,
    imagem: 'cantares-noivos',
    descricao: 'Sete dias sobre amor, aliança e a vida em casa.',
    detalhe: 'Começa em Cantares 2',
    dias: [],
  },
  {
    id: 'trabalho-e-financas',
    tipo: 'tema',
    nome: 'Trabalho e finanças',
    duracao: 7,
    imagem: '2tessalonicenses-trabalho',
    descricao: 'Sete dias sobre trabalho, provisão e contentamento.',
    detalhe: 'Começa em 2 Tessalonicenses 3',
    dias: [],
  },
  {
    id: 'luto-e-consolo',
    tipo: 'tema',
    nome: 'Luto e consolo',
    duracao: 7,
    imagem: 'lamentacoes-ruinas',
    descricao: 'Sete dias para quem chora e espera o consolo de Deus.',
    detalhe: 'Começa em Lamentações 3',
    dias: [],
  },
  {
    id: 'proposito-e-chamado',
    tipo: 'tema',
    nome: 'Propósito e chamado',
    duracao: 7,
    imagem: 'isaias-templo',
    descricao: 'Sete dias sobre ouvir e responder ao chamado de Deus.',
    detalhe: 'Começa em Isaías 6',
    dias: [],
  },
  {
    id: 'perdao-e-recomeco',
    tipo: 'tema',
    nome: 'Perdão e recomeço',
    duracao: 7,
    imagem: 'lucas-filho-prodigo',
    descricao: 'Sete dias sobre voltar para casa e recomeçar.',
    detalhe: 'Começa em Lucas 15',
    dias: [],
  },
  {
    id: 'primeiros-passos',
    tipo: 'trilha',
    nome: 'Primeiros passos',
    duracao: 30,
    imagem: 'galatas-liberdade',
    descricao: 'Trinta dias para quem está começando a caminhar com Jesus.',
    detalhe: '30 dias · para novos na fé',
    selo: 'Grátis',
    dias: [],
  },
  {
    id: 'jejum-de-daniel',
    tipo: 'trilha',
    nome: 'Jejum de Daniel',
    duracao: 21,
    imagem: 'daniel-leoes',
    descricao: 'Vinte e um dias de leitura e oração, com guia de jejum.',
    detalhe: '21 dias · com guia de jejum',
    selo: 'Grátis',
    dias: [],
  },
  {
    id: 'herois-da-fe',
    tipo: 'trilha',
    nome: 'Heróis da fé',
    duracao: 12,
    imagem: 'hebreus-corrida',
    descricao: 'Doze dias com a galeria da fé de Hebreus 11.',
    detalhe: '12 dias · Hebreus 11',
    selo: 'Jornada guiada · vídeo',
    dias: [],
  },
  {
    id: 'mulheres-da-biblia',
    tipo: 'trilha',
    nome: 'Mulheres da Bíblia',
    duracao: 14,
    imagem: 'rute-campo',
    descricao: 'Catorze dias com mulheres de fé, de Rute a Maria.',
    detalhe: '14 dias · de Rute a Maria',
    selo: 'Jornada guiada · áudio',
    dias: [],
  },
];

export const jornadaPorId = (id: string) => JORNADAS.find((j) => j.id === id);
export const emBreve = (j: Jornada) => j.dias.length < j.duracao;
