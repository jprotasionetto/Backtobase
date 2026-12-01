import j_21_dias_de_oracao from '@/content/trilhas/21-dias-de-oracao.json';
import j_ansiedade_e_paz from '@/content/trilhas/ansiedade-e-paz.json';
import j_casamento_e_familia from '@/content/trilhas/casamento-e-familia.json';
import j_trabalho_e_financas from '@/content/trilhas/trabalho-e-financas.json';
import j_luto_e_consolo from '@/content/trilhas/luto-e-consolo.json';
import j_proposito_e_chamado from '@/content/trilhas/proposito-e-chamado.json';
import j_perdao_e_recomeco from '@/content/trilhas/perdao-e-recomeco.json';
import j_primeiros_passos from '@/content/trilhas/primeiros-passos.json';
import j_jejum_de_daniel from '@/content/trilhas/jejum-de-daniel.json';
import j_herois_da_fe from '@/content/trilhas/herois-da-fe.json';
import j_mulheres_da_biblia from '@/content/trilhas/mulheres-da-biblia.json';

/**
 * Jornadas: trilhas de dias com passagem, reflexão, pergunta e oração.
 * O conteúdo fica em content/trilhas/*.json (um arquivo por trilha), para revisar e editar
 * sem mexer no código. Dia com status "rascunho" não aparece; trilha sem dia publicado
 * aparece como "Em breve" e não abre.
 */
export interface DiaJornada {
  dia: number;
  /** Referência principal, ex.: "Marcos 4.35-41". */
  passagem: string;
  /** Outras referências do dia. */
  outras: string[];
  titulo: string;
  reflexao: string;
  pergunta: string;
  oracao: string;
  /** Estudo completo de onde veio o texto (p-12, dia-007). */
  estudo?: string;
  audio: string | null;
  status: 'rascunho' | 'publicado';
  /** true enquanto o pastor não revisou o dia. */
  revisar?: boolean;
}

export type TipoJornada = 'campanha' | 'tema' | 'trilha';

export interface Jornada {
  id: string;
  tipo: TipoJornada;
  nome: string;
  descricao: string;
  /** Id da imagem (lib/arte) ou caminho em public. */
  imagem: string;
  alt?: string;
  /** Linha curta no card, ex.: "7 dias · começa em Marcos 4". */
  detalhe: string;
  selo?: string;
  /** Campanha: data de início comum (AAAA-MM-DD). */
  inicio?: string;
  autor: string;
  status: 'rascunho' | 'publicada';
  dias: DiaJornada[];
  /** Número de dias (todos, publicados ou não). */
  duracao: number;
}

type Arquivo = Omit<Jornada, 'duracao'>;
const ARQUIVOS = [
  j_21_dias_de_oracao,
  j_ansiedade_e_paz,
  j_casamento_e_familia,
  j_trabalho_e_financas,
  j_luto_e_consolo,
  j_proposito_e_chamado,
  j_perdao_e_recomeco,
  j_primeiros_passos,
  j_jejum_de_daniel,
  j_herois_da_fe,
  j_mulheres_da_biblia,
] as unknown as Arquivo[];

export const JORNADAS: Jornada[] = ARQUIVOS.map((j) => ({
  ...j,
  duracao: j.dias.length,
  dias: j.dias.filter((d) => d.status === 'publicado'),
}));

export const jornadaPorId = (id: string) => JORNADAS.find((j) => j.id === id);
/** Sem conteúdo publicado completo: aparece como "Em breve" e não abre. */
export const emBreve = (j: Jornada) => j.status !== 'publicada' || j.dias.length < j.duracao;
/** No máximo duas trilhas ao mesmo tempo. */
export const MAX_ATIVAS = 2;
