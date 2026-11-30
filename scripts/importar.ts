/**
 * pnpm importar seu@email.com
 * Importa migration/export-atual.json (página antiga) para o Supabase, com service role.
 * Idempotente: rodar duas vezes não duplica nada.
 *  - capítulos de progresso.lidos -> capitulos_lidos (lido_em = data da exportação)
 *  - estudos (dias) -> estudos_plano, sorteios -> estudos_passagem, só se ainda não existirem, texto preservado
 *  - perfil: data_inicio = 2026-10-15
 */
import { readFileSync } from 'node:fs';
import { createClient } from '@supabase/supabase-js';
import { passagens } from '../packages/data/src/index.ts';

interface Exportacao {
  progresso: { lidos: Record<string, number[]>; atualizado: string };
  estudos: { dia: number; leitura: string; texto: string; criado: string }[];
  sorteios: { id: string; refs: string[]; texto: string; criado: string }[];
}

const soEstudos = process.argv.includes('--so-estudos');
const email = soEstudos ? undefined : process.argv[2]?.trim().toLowerCase();
const url = process.env.SUPABASE_URL;
const chave = process.env.SUPABASE_SERVICE_ROLE_KEY;
if ((!email && !soEstudos) || !url || !chave) {
  console.error(
    'Uso: SUPABASE_URL=... SUPABASE_SERVICE_ROLE_KEY=... pnpm importar seu@email.com   (ou --so-estudos)',
  );
  process.exit(1);
}

const db = createClient(url, chave, { auth: { persistSession: false, autoRefreshToken: false } });
const dados = JSON.parse(
  readFileSync(new URL('../migration/export-atual.json', import.meta.url), 'utf8'),
) as Exportacao;

async function acharOuCriarUsuario(): Promise<string> {
  for (let pagina = 1; ; pagina++) {
    const { data, error } = await db.auth.admin.listUsers({ page: pagina, perPage: 1000 });
    if (error) throw error;
    const u = data.users.find((x) => x.email?.toLowerCase() === email);
    if (u) return u.id;
    if (data.users.length < 1000) break;
  }
  const { data, error } = await db.auth.admin.createUser({
    email: email ?? '',
    email_confirm: true,
  });
  if (error) throw error;
  console.log(`Conta criada para ${email} (entre pelo link mágico ou Google).`);
  return data.user.id;
}

/** Linha existente mas sem estudo pronto (reserva ou erro): recebe o texto importado. Pronto nunca muda. */
async function substituirSeNaoPronto(
  tabela: 'estudos_plano' | 'estudos_passagem',
  chave: string,
  valor: string | number,
  campos: Record<string, unknown>,
) {
  const { data, error } = await db
    .from(tabela)
    .update({ ...campos, status: 'pronto', origem: 'pagina', modelo: null, erro: null })
    .eq(chave, valor)
    .neq('status', 'pronto')
    .select(chave);
  if (error) throw error;
  return (data?.length ?? 0) > 0;
}

async function principal() {
  const userId = await acharOuCriarUsuario();

  const { error: ep } = await db.from('perfis').upsert({ id: userId, data_inicio: '2026-10-15' });
  if (ep) throw ep;

  const linhas = Object.entries(dados.progresso.lidos).flatMap(([livro, caps]) =>
    caps.map((capitulo) => ({
      user_id: userId,
      livro,
      capitulo,
      lido_em: dados.progresso.atualizado,
    })),
  );
  const { error: el } = await db
    .from('capitulos_lidos')
    .upsert(linhas, { onConflict: 'user_id,livro,capitulo', ignoreDuplicates: true });
  if (el) throw el;

  let estudosNovos = 0;
  for (const e of dados.estudos) {
    const { data, error } = await db
      .from('estudos_plano')
      .upsert(
        {
          dia: e.dia,
          leitura: e.leitura,
          texto: e.texto,
          status: 'pronto',
          origem: 'pagina',
          modelo: null,
          criado_em: e.criado,
        },
        { onConflict: 'dia', ignoreDuplicates: true },
      )
      .select('dia');
    if (error) throw error;
    if (data?.length) estudosNovos++;
    else if (
      await substituirSeNaoPronto('estudos_plano', 'dia', e.dia, {
        leitura: e.leitura,
        texto: e.texto,
        criado_em: e.criado,
      })
    )
      estudosNovos++;
  }

  let sorteiosNovos = 0;
  for (const s of dados.sorteios) {
    const p = passagens.find((x) => x.id === s.id);
    if (!p) throw new Error(`Passagem desconhecida no export: ${s.id}`);
    const { data, error } = await db
      .from('estudos_passagem')
      .upsert(
        {
          id: s.id,
          titulo: p.t,
          refs: s.refs,
          texto: s.texto,
          status: 'pronto',
          origem: 'pagina',
          modelo: null,
          criado_em: s.criado,
        },
        { onConflict: 'id', ignoreDuplicates: true },
      )
      .select('id');
    if (error) throw error;
    if (data?.length) sorteiosNovos++;
    else if (
      await substituirSeNaoPronto('estudos_passagem', 'id', s.id, {
        titulo: p.t,
        refs: s.refs,
        texto: s.texto,
        criado_em: s.criado,
      })
    )
      sorteiosNovos++;
  }

  const { count } = await db
    .from('capitulos_lidos')
    .select('*', { count: 'exact', head: true })
    .eq('user_id', userId);
  console.log(`Pronto para ${email}:`);
  console.log(`  capítulos marcados: ${count} (export tinha ${linhas.length})`);
  console.log(
    `  estudos de dia novos: ${estudosNovos} de ${dados.estudos.length}; de passagem novos: ${sorteiosNovos} de ${dados.sorteios.length}`,
  );
  if (userId) console.log('  data de início: 2026-10-15');
}

principal().catch((e) => {
  console.error('A importação falhou:', e.message ?? e);
  process.exit(1);
});
