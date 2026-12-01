import type { ClienteBB } from './cliente.ts';
import { falhar } from './erros.ts';

/** Dados privados da área "Eu" (só o dono lê e escreve, por RLS). */

export interface NotaConta {
  chave: string;
  texto: string;
  atualizado_em: string;
}
export interface MemorizarConta {
  chave: string;
  referencia: string;
  texto: string;
  nivel: number;
  proxima: string;
  criado_em: string;
}
export interface OracaoConta {
  id: string;
  tipo: 'pedido' | 'agradecimento';
  texto: string;
  ref: string | null;
  criado_em: string;
  respondido_em: string | null;
}

export async function lerPessoal(c: ClienteBB) {
  const [n, m, d] = await Promise.all([
    c.from('notas_versiculo').select('chave, texto, atualizado_em'),
    c.from('memorizar').select('chave, referencia, texto, nivel, proxima, criado_em'),
    c.from('diario_oracao').select('id, tipo, texto, ref, criado_em, respondido_em'),
  ]);
  if (n.error) falhar('carregar suas anotações', n.error);
  if (m.error) falhar('carregar seus versículos para memorizar', m.error);
  if (d.error) falhar('carregar seu diário', d.error);
  return {
    notas: n.data as NotaConta[],
    memorizar: m.data as MemorizarConta[],
    diario: d.data as OracaoConta[],
  };
}

export async function salvarNotas(c: ClienteBB, notas: NotaConta[]) {
  if (!notas.length) return;
  const { error } = await c.from('notas_versiculo').upsert(notas, { onConflict: 'user_id,chave' });
  if (error) falhar('guardar a anotação', error);
}
export async function apagarNota(c: ClienteBB, chave: string) {
  const { error } = await c.from('notas_versiculo').delete().eq('chave', chave);
  if (error) falhar('apagar a anotação', error);
}

export async function salvarMemorizar(c: ClienteBB, itens: MemorizarConta[]) {
  if (!itens.length) return;
  const { error } = await c.from('memorizar').upsert(itens, { onConflict: 'user_id,chave' });
  if (error) falhar('guardar o versículo para memorizar', error);
}
export async function apagarMemorizar(c: ClienteBB, chave: string) {
  const { error } = await c.from('memorizar').delete().eq('chave', chave);
  if (error) falhar('tirar da lista para memorizar', error);
}

export async function salvarOracoes(c: ClienteBB, itens: OracaoConta[]) {
  if (!itens.length) return;
  const { error } = await c.from('diario_oracao').upsert(itens, { onConflict: 'user_id,id' });
  if (error) falhar('guardar no diário', error);
}
export async function apagarOracaoConta(c: ClienteBB, id: string) {
  const { error } = await c.from('diario_oracao').delete().eq('id', id);
  if (error) falhar('apagar do diário', error);
}

/** Todos os destaques (grifos) da conta, para a tela "Destaques e anotações". */
export async function listarGrifos(
  c: ClienteBB,
): Promise<{ livro: string; capitulo: number; versiculo: number; criado_em: string }[]> {
  const { data, error } = await c
    .from('grifos')
    .select('livro, capitulo, versiculo, criado_em')
    .order('criado_em', { ascending: false });
  if (error) falhar('carregar seus destaques', error);
  return data;
}

/* ---------- progresso nas jornadas (privado) */
export interface ProgressoJornadaConta {
  jornada_id: string;
  entrou_em: string;
  concluidos: number[];
  concluida_em: string | null;
}
export async function lerProgressoJornadas(c: ClienteBB): Promise<ProgressoJornadaConta[]> {
  const { data, error } = await c
    .from('progresso_jornadas')
    .select('jornada_id, entrou_em, concluidos, concluida_em');
  if (error) falhar('carregar suas jornadas', error);
  return data;
}
export async function salvarProgressoJornadas(c: ClienteBB, l: ProgressoJornadaConta[]) {
  if (!l.length) return;
  const { error } = await c.from('progresso_jornadas').upsert(l);
  if (error) falhar('salvar sua jornada', error);
}
export async function apagarProgressoJornada(c: ClienteBB, jornadaId: string) {
  const { error } = await c.from('progresso_jornadas').delete().eq('jornada_id', jornadaId);
  if (error) falhar('sair da jornada', error);
}
