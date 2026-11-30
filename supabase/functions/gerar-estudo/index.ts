// Edge Function gerar-estudo: { tipo: "dia" | "passagem", id } -> estudo pronto (JSON) ou SSE enquanto é escrito.
import { createClient } from '@supabase/supabase-js';
import type { TextoLivro } from '@back-to-base/data';
import { atenderPedido, paraResponse } from '../_shared/estudo/logica.ts';
import { criarGeradorAnthropic } from '../_shared/estudo/gerador-anthropic.ts';
import { criarRepositorio } from '../_shared/estudo/repo-supabase.ts';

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

const cacheLivros = new Map<string, TextoLivro>();
async function carregarLivro(usfm: string): Promise<TextoLivro> {
  const emCache = cacheLivros.get(usfm);
  if (emCache) return emCache;
  const texto = JSON.parse(
    await Deno.readTextFile(new URL(`../_shared/biblia/${usfm}.json`, import.meta.url)),
  ) as TextoLivro;
  cacheLivros.set(usfm, texto);
  return texto;
}

const json = (status: number, corpo: unknown) =>
  new Response(JSON.stringify(corpo), {
    status,
    headers: { ...CORS, 'Content-Type': 'application/json; charset=utf-8' },
  });

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  if (req.method !== 'POST')
    return json(405, { mensagem: 'Método não permitido.', codigo: 'metodo' });
  try {
    const url = exigir('SUPABASE_URL');
    const admin = createClient(url, exigir('SUPABASE_SERVICE_ROLE_KEY'), {
      auth: { persistSession: false },
    });
    const token = (req.headers.get('Authorization') ?? '').replace(/^Bearer\s+/i, '');
    const { data: usuario } = await admin.auth.getUser(token);
    if (!usuario.user)
      return json(401, {
        mensagem: 'Entre na sua conta para preparar o estudo.',
        codigo: 'sem_sessao',
      });

    const corpo = await req.json().catch(() => null);
    const resultado = await atenderPedido(corpo, usuario.user.id, {
      repo: criarRepositorio(admin),
      gerador: criarGeradorAnthropic({
        apiKey: exigir('ANTHROPIC_API_KEY'),
        modelo: exigir('ANTHROPIC_MODEL'),
      }),
      carregarLivro,
      log: (msg, extra) => console.warn(msg, JSON.stringify(extra)),
      manterVivo: (p) =>
        (
          globalThis as { EdgeRuntime?: { waitUntil(p: Promise<unknown>): void } }
        ).EdgeRuntime?.waitUntil(p),
    });
    return paraResponse(resultado, CORS);
  } catch (e) {
    console.error('gerar-estudo', e);
    return json(500, {
      mensagem: 'Não deu para preparar o estudo agora. Tente de novo.',
      codigo: 'falha',
    });
  }
});
