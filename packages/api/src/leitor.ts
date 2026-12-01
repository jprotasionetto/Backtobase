import { livroPorAb, separarCapId } from '@back-to-base/core';
import type { ClienteBB } from './cliente.ts';
import type { Database } from './database.types.ts';
import { falhar } from './erros.ts';

type LinhaPerfil = Database['public']['Tables']['perfis']['Row'];
/**
 * O perfil como o app enxerga. O CPF fica de fora de propósito: ele não entra no estado do app
 * nem no cache do aparelho (a Conta mostra só o mascarado, por `perfil_cpf_mascarado`).
 */
export type Perfil = LinhaPerfil & {
  nome_completo: string | null;
  cadastro_concluido_em: string | null;
  aceite_privacidade_em: string | null;
  exclusao_pedida_em: string | null;
  cidade: string | null;
  uf: string | null;
};
/** Preferências que a pessoa grava direto. Nome completo e CPF passam pelas funções do cadastro. */
export type PerfilEditavel = Partial<
  Omit<LinhaPerfil, 'id' | 'criado_em' | 'atualizado_em'> & { cidade: string; uf: string }
>;

// A lista é escrita (em vez de `*`) para o CPF nunca vir junto.
const COLUNAS_PERFIL =
  'id, nome, data_inicio, fuso, hora_lembrete, lembrete_ativo, tema, fonte_leitura, origem, criado_em, atualizado_em, nome_completo, cadastro_concluido_em, aceite_privacidade_em, exclusao_pedida_em, cidade, uf' as '*';

async function usuarioId(c: ClienteBB): Promise<string> {
  const { data } = await c.auth.getSession();
  const id = data.session?.user.id;
  if (!id) falhar('identificar sua conta', { code: 'sem_sessao' });
  return id;
}

// ---------------------------------------------------------------- perfil
export async function lerPerfil(c: ClienteBB): Promise<Perfil | null> {
  const id = await usuarioId(c);
  const { data, error } = await c.from('perfis').select(COLUNAS_PERFIL).eq('id', id).maybeSingle();
  if (error) falhar('carregar seu perfil', error);
  return data as Perfil | null;
}

export async function salvarPerfil(c: ClienteBB, mudancas: PerfilEditavel): Promise<Perfil> {
  const id = await usuarioId(c);
  const { data, error } = await c
    .from('perfis')
    // cidade e uf ainda não estão nos tipos gerados do banco.
    .upsert({ id, ...mudancas } as unknown as Database['public']['Tables']['perfis']['Insert'])
    .select(COLUNAS_PERFIL)
    .single();
  if (error) falhar('salvar suas preferências', error);
  return data as Perfil;
}

// ---------------------------------------------------------------- capítulos lidos
/** Mapa "Gn.1" -> lido_em (ISO). As chaves formam o conjunto de lidos usado pelo core. */
export async function lerLidos(c: ClienteBB): Promise<Map<string, string>> {
  const out = new Map<string, string>();
  const passo = 1000;
  for (let de = 0; ; de += passo) {
    const { data, error } = await c
      .from('capitulos_lidos')
      .select('livro, capitulo, lido_em')
      .order('livro')
      .order('capitulo')
      .range(de, de + passo - 1);
    if (error) falhar('carregar seu progresso', error);
    for (const r of data) out.set(`${r.livro}.${r.capitulo}`, r.lido_em);
    if (data.length < passo) break;
  }
  return out;
}

export async function marcarCapitulos(c: ClienteBB, ids: readonly string[]): Promise<void> {
  if (!ids.length) return;
  const user_id = await usuarioId(c);
  const linhas = ids.map((id) => {
    const { ab, capitulo } = separarCapId(id);
    return { user_id, livro: ab, capitulo };
  });
  const { error } = await c
    .from('capitulos_lidos')
    .upsert(linhas, { onConflict: 'user_id,livro,capitulo', ignoreDuplicates: true });
  if (error) falhar('marcar a leitura', error);
}

/** Leva para a conta o progresso feito sem login (mantém a data de cada marcação). Idempotente. */
export async function importarLidos(
  c: ClienteBB,
  lidos: ReadonlyMap<string, string>,
): Promise<void> {
  if (!lidos.size) return;
  const user_id = await usuarioId(c);
  const linhas = [...lidos].map(([id, lido_em]) => {
    const { ab, capitulo } = separarCapId(id);
    return { user_id, livro: ab, capitulo, lido_em };
  });
  for (let i = 0; i < linhas.length; i += 500) {
    const { error } = await c.from('capitulos_lidos').upsert(linhas.slice(i, i + 500), {
      onConflict: 'user_id,livro,capitulo',
      ignoreDuplicates: true,
    });
    if (error) falhar('guardar seu progresso na conta', error);
  }
}

export async function desmarcarCapitulos(c: ClienteBB, ids: readonly string[]): Promise<void> {
  if (!ids.length) return;
  const user_id = await usuarioId(c);
  const porLivro = new Map<string, number[]>();
  for (const id of ids) {
    const { ab, capitulo } = separarCapId(id);
    porLivro.set(ab, [...(porLivro.get(ab) ?? []), capitulo]);
  }
  for (const [livro, caps] of porLivro) {
    const { error } = await c
      .from('capitulos_lidos')
      .delete()
      .eq('user_id', user_id)
      .eq('livro', livro)
      .in('capitulo', caps);
    if (error) falhar('desmarcar a leitura', error);
  }
}

export function capitulosDoLivro(ab: string): string[] {
  const l = livroPorAb(ab);
  return l ? Array.from({ length: l.caps }, (_, i) => `${ab}.${i + 1}`) : [];
}

export interface MudancaLido {
  tipo: 'marcado' | 'desmarcado';
  id: string;
  lido_em?: string;
}

/** Escuta marcações feitas em outro aparelho. Devolve a função para parar. */
export function ouvirLidos(
  c: ClienteBB,
  userId: string,
  aoMudar: (m: MudancaLido) => void,
): () => void {
  const canal = c
    .channel(`lidos-${userId}`)
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'capitulos_lidos', filter: `user_id=eq.${userId}` },
      (p) => {
        const r = (p.eventType === 'DELETE' ? p.old : p.new) as {
          livro?: string;
          capitulo?: number;
          lido_em?: string;
        };
        if (!r.livro || !r.capitulo) return;
        const id = `${r.livro}.${r.capitulo}`;
        aoMudar(
          p.eventType === 'DELETE'
            ? { tipo: 'desmarcado', id }
            : { tipo: 'marcado', id, ...(r.lido_em ? { lido_em: r.lido_em } : {}) },
        );
      },
    )
    .subscribe();
  return () => void c.removeChannel(canal);
}

// ---------------------------------------------------------------- anotações
export async function lerAnotacao(c: ClienteBB, dia: number): Promise<string> {
  const { data, error } = await c.from('anotacoes').select('texto').eq('dia', dia).maybeSingle();
  if (error) falhar('carregar sua anotação', error);
  return data?.texto ?? '';
}

export async function salvarAnotacao(c: ClienteBB, dia: number, texto: string): Promise<void> {
  const user_id = await usuarioId(c);
  const { error } = await c
    .from('anotacoes')
    .upsert({ user_id, dia, texto, atualizado_em: new Date().toISOString() });
  if (error) falhar('salvar sua anotação', error);
}

// ---------------------------------------------------------------- grifos
export type CorGrifo = 'laranja' | 'teal' | 'petroleo';
export async function lerGrifos(
  c: ClienteBB,
  livro: string,
  capitulo: number,
): Promise<Map<number, CorGrifo>> {
  const { data, error } = await c
    .from('grifos')
    .select('versiculo, cor')
    .eq('livro', livro)
    .eq('capitulo', capitulo);
  if (error) falhar('carregar seus grifos', error);
  return new Map(data.map((g) => [g.versiculo, g.cor as CorGrifo]));
}

export async function grifar(
  c: ClienteBB,
  livro: string,
  capitulo: number,
  versiculos: number[],
  cor: CorGrifo | null,
): Promise<void> {
  const user_id = await usuarioId(c);
  if (cor === null) {
    const { error } = await c
      .from('grifos')
      .delete()
      .eq('livro', livro)
      .eq('capitulo', capitulo)
      .in('versiculo', versiculos);
    if (error) falhar('remover o grifo', error);
    return;
  }
  const { error } = await c
    .from('grifos')
    .upsert(versiculos.map((versiculo) => ({ user_id, livro, capitulo, versiculo, cor })));
  if (error) falhar('grifar', error);
}

// ---------------------------------------------------------------- sorteio
export async function lerPassagensVistas(c: ClienteBB): Promise<Set<string>> {
  const { data, error } = await c.from('passagens_vistas').select('passagem_id');
  if (error) falhar('carregar o sorteio', error);
  return new Set(data.map((r) => r.passagem_id));
}

export async function registrarPassagemVista(c: ClienteBB, id: string): Promise<void> {
  const user_id = await usuarioId(c);
  const { error } = await c
    .from('passagens_vistas')
    .upsert({ user_id, passagem_id: id, visto_em: new Date().toISOString() });
  if (error) falhar('guardar o sorteio', error);
}

/** Recomeça o ciclo de uma categoria (quando todas já foram vistas). */
export async function limparPassagensVistas(c: ClienteBB, ids: readonly string[]): Promise<void> {
  if (!ids.length) return;
  const { error } = await c
    .from('passagens_vistas')
    .delete()
    .in('passagem_id', [...ids]);
  if (error) falhar('recomeçar o sorteio', error);
}

// ---------------------------------------------------------------- exportar
export async function exportarMeusDados(c: ClienteBB): Promise<Record<string, unknown>> {
  const tabelas = ['perfis', 'capitulos_lidos', 'anotacoes', 'grifos', 'passagens_vistas'] as const;
  const out: Record<string, unknown> = {
    exportado_em: new Date().toISOString(),
    app: 'Back to Base',
  };
  for (const t of tabelas) {
    const { data, error } = await c.from(t).select('*');
    if (error) falhar('exportar seus dados', error);
    out[t] = data;
  }
  return out;
}
