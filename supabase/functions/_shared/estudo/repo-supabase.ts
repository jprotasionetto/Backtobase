import type { SupabaseClient } from '@supabase/supabase-js';
import type { LinhaEstudo, RepositorioEstudos, TipoEstudo } from './tipos.ts';

/** Repositório com cliente service role (ignora RLS; só roda no servidor). */
export function criarRepositorio(db: SupabaseClient): RepositorioEstudos {
  const tabela = (t: TipoEstudo) => (t === 'dia' ? 'estudos_plano' : 'estudos_passagem');
  const chave = (t: TipoEstudo) => (t === 'dia' ? 'dia' : 'id');
  const valor = (t: TipoEstudo, id: string) => (t === 'dia' ? Number(id) : id);

  return {
    async ler(t, id) {
      const { data, error } = await db
        .from(tabela(t))
        .select('texto, status, modelo, reservado_em, criado_em')
        .eq(chave(t), valor(t, id))
        .maybeSingle();
      if (error) throw error;
      return data as LinhaEstudo | null;
    },
    async reservar(t, id, dados, userId) {
      const base = { status: 'gerando', origem: 'app', reservado_por: userId };
      const { error } =
        t === 'dia'
          ? await db
              .from('estudos_plano')
              .insert({ ...base, dia: Number(id), leitura: dados.titulo })
          : await db
              .from('estudos_passagem')
              .insert({ ...base, id, titulo: dados.titulo, refs: dados.refs });
      if (!error) return true;
      if (error.code === '23505') return false; // chave única: outra aba reservou
      throw error;
    },
    async retomar(t, id, userId, vencidaAntesDe) {
      const { data, error } = await db
        .from(tabela(t))
        .update({
          status: 'gerando',
          reservado_em: new Date().toISOString(),
          reservado_por: userId,
          erro: null,
        })
        .eq(chave(t), valor(t, id))
        .neq('status', 'pronto')
        .or(`status.eq.erro,reservado_em.lt.${vencidaAntesDe}`)
        .select('status');
      if (error) throw error;
      return (data?.length ?? 0) > 0;
    },
    async liberar(t, id, userId) {
      const { error } = await db
        .from(tabela(t))
        .delete()
        .eq(chave(t), valor(t, id))
        .eq('status', 'gerando')
        .eq('reservado_por', userId);
      if (error) throw error;
    },
    async salvar(t, id, texto, modelo) {
      const { error } = await db
        .from(tabela(t))
        .update({
          texto,
          modelo,
          status: 'pronto',
          criado_em: new Date().toISOString(),
          erro: null,
        })
        .eq(chave(t), valor(t, id))
        .neq('status', 'pronto');
      if (error) throw error;
    },
    async marcarErro(t, id, erro) {
      const { error } = await db
        .from(tabela(t))
        .update({ status: 'erro', erro })
        .eq(chave(t), valor(t, id))
        .neq('status', 'pronto');
      if (error) throw error;
    },
    async consumirGeracao(userId, data, limite) {
      const { data: ok, error } = await db.rpc('consumir_geracao', {
        p_user: userId,
        p_data: data,
        p_limite: limite,
      });
      if (error) throw error;
      return ok === true;
    },
  };
}
