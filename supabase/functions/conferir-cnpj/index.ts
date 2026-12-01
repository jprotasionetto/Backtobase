// Edge Function conferir-cnpj: "Enviar cadastro" da igreja.
// Consulta o CNPJ na base pública da Receita (BrasilAPI) no servidor, grava o resultado e manda o
// banco rodar as checagens automáticas. Só o representante legal (pastor titular) consegue chamar.
import { createClient } from '@supabase/supabase-js';
import {
  conferirEEnviar,
  type PedidoReceita,
  type RepositorioCadastro,
  type ResultadoEnvio,
} from '../_shared/cnpj/logica.ts';

const CORS = {
  'Access-Control-Allow-Origin': Deno.env.get('CORS_ORIGEM') ?? '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, accept',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

function exigir(nome: string): string {
  const v = Deno.env.get(nome);
  if (!v) throw new Error(`Variável de ambiente ausente: ${nome}`);
  return v;
}

const json = (status: number, corpo: unknown) =>
  new Response(JSON.stringify(corpo), {
    status,
    headers: { ...CORS, 'Content-Type': 'application/json; charset=utf-8' },
  });

/** Erro levantado pelas funções do banco com mensagem já em português (raise exception). */
class ErroDeRegra extends Error {}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  if (req.method !== 'POST')
    return json(405, { mensagem: 'Método não permitido.', codigo: 'metodo' });
  try {
    const admin = createClient(exigir('SUPABASE_URL'), exigir('SUPABASE_SERVICE_ROLE_KEY'), {
      auth: { persistSession: false },
    });
    const token = (req.headers.get('Authorization') ?? '').replace(/^Bearer\s+/i, '');
    const { data: usuario } = await admin.auth.getUser(token);
    if (!usuario.user)
      return json(401, {
        mensagem: 'Entre na sua conta para enviar o cadastro.',
        codigo: 'sem_sessao',
      });

    async function chamar<T>(nome: string, args: Record<string, unknown>): Promise<T> {
      const { data, error } = await admin.rpc(nome, args);
      if (error) {
        if (error.code === 'P0001') throw new ErroDeRegra(error.message);
        throw new Error(`${nome}: ${error.message}`);
      }
      return data as T;
    }
    const repo: RepositorioCadastro = {
      pedido: (u) => chamar<PedidoReceita>('bb_receita_pedido', { p_user: u }),
      registrar: (u, r) =>
        chamar<{ tentativas: number; esgotou: boolean }>('bb_receita_registrar', {
          p_user: u,
          p: r,
        }),
      enviar: (u) => chamar<ResultadoEnvio>('bb_cadastro_enviar', { p_user: u }),
    };
    const saida = await conferirEEnviar(usuario.user.id, {
      repo,
      buscar: (url, opcoes) => fetch(url, { ...opcoes, headers: { Accept: 'application/json' } }),
    });
    return json(200, saida);
  } catch (e) {
    if (e instanceof ErroDeRegra) return json(403, { mensagem: e.message, codigo: 'regra' });
    console.error('conferir-cnpj', e);
    return json(500, {
      mensagem: 'Não deu para enviar o cadastro agora. Tente de novo em instantes.',
      codigo: 'falha',
    });
  }
});
