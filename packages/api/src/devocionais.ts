import type { ClienteBB } from './cliente.ts';
import { falhar } from './erros.ts';

/** Devocional diário de um plano (Etapa 2B). Só dias publicados aparecem para o leitor. */
export interface Devocional {
  plano_id: string;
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
  publicado: boolean;
  atualizado_em?: string;
}
export type DevocionalNovo = Omit<Devocional, 'atualizado_em'>;

const CAMPOS =
  'plano_id, dia, leituras, titulo, contexto, o_que_o_texto_diz, cristo_em_toda_a_biblia, para_hoje, oracao, audio_url, autor, revisor, status, publicado, atualizado_em';

export async function lerDevocional(c: ClienteBB, dia: number, plano = 'dois-trilhos') {
  const { data, error } = await c
    .from('devocionais')
    .select(CAMPOS)
    .eq('plano_id', plano)
    .eq('dia', dia)
    .eq('publicado', true)
    .maybeSingle();
  if (error) falhar('carregar o devocional', error);
  return data as Devocional | null;
}

/** Administração: todos os dias do plano, publicados ou não. */
export async function listarDevocionais(c: ClienteBB, plano = 'dois-trilhos') {
  const { data, error } = await c
    .from('devocionais')
    .select(CAMPOS)
    .eq('plano_id', plano)
    .order('dia');
  if (error) falhar('carregar os devocionais', error);
  return data as Devocional[];
}

export async function salvarDevocionais(c: ClienteBB, l: DevocionalNovo[]) {
  if (!l.length) return;
  const { error } = await c.from('devocionais').upsert(l);
  if (error) falhar('gravar os devocionais', error);
}

export async function publicarDevocionais(
  c: ClienteBB,
  dias: number[],
  publicar: boolean,
  plano = 'dois-trilhos',
) {
  const { error } = await c
    .from('devocionais')
    .update({ publicado: publicar })
    .eq('plano_id', plano)
    .in('dia', dias);
  if (error) falhar(publicar ? 'publicar' : 'tirar do ar', error);
}

export async function historicoDevocional(c: ClienteBB, dia: number, plano = 'dois-trilhos') {
  const { data, error } = await c
    .from('devocionais_historico')
    .select('id, alterado_por, alterado_em, acao')
    .eq('plano_id', plano)
    .eq('dia', dia)
    .order('alterado_em', { ascending: false })
    .limit(20);
  if (error) falhar('carregar o histórico', error);
  return data;
}
