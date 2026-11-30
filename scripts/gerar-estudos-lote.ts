/**
 * Gera de uma vez os estudos que faltam (365 dias + 72 passagens) pela Batches API da Anthropic (50% mais barato)
 * e grava no Supabase. Estudos já prontos nunca são tocados (imutáveis).
 *
 *   pnpm estudos:enviar    -> monta os pedidos que faltam e cria o lote (guarda o id em scripts/.lote.json)
 *   pnpm estudos:coletar   -> espera o lote terminar e grava os resultados; rode "enviar" de novo para refazer falhas
 *
 * Variáveis: ANTHROPIC_API_KEY, ANTHROPIC_MODEL (ex.: claude-sonnet-5-5), SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY.
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import Anthropic from '@anthropic-ai/sdk';
import { createClient } from '@supabase/supabase-js';
import { citacoesAusentes, leituraDoDia, posProcessar } from '../packages/core/src/index.ts';
import { passagens, type TextoLivro } from '../packages/data/src/index.ts';
import { montarConteudo } from '../supabase/functions/_shared/estudo/logica.ts';

const ARQ_LOTE = new URL('./.lote.json', import.meta.url);
const modo = process.argv[2];
const modelo = process.env.ANTHROPIC_MODEL;
const url = process.env.SUPABASE_URL;
const chave = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!modelo || !url || !chave || !process.env.ANTHROPIC_API_KEY) {
  console.error(
    'Defina ANTHROPIC_API_KEY, ANTHROPIC_MODEL, SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY.',
  );
  process.exit(1);
}
const anthropic = new Anthropic();
const db = createClient(url, chave, { auth: { persistSession: false, autoRefreshToken: false } });

const carregarLivro = async (usfm: string) =>
  JSON.parse(
    readFileSync(
      new URL(`../packages/data/generated/biblia/${usfm}.json`, import.meta.url),
      'utf8',
    ),
  ) as TextoLivro;

async function prontos(): Promise<{ dias: Set<number>; ids: Set<string> }> {
  const d = await db.from('estudos_plano').select('dia').eq('status', 'pronto');
  const p = await db.from('estudos_passagem').select('id').eq('status', 'pronto');
  if (d.error || p.error) throw d.error ?? p.error;
  return { dias: new Set(d.data.map((x) => x.dia)), ids: new Set(p.data.map((x) => x.id)) };
}

async function enviar() {
  const { dias, ids } = await prontos();
  const pedidos: Anthropic.Messages.Batches.BatchCreateParams.Request[] = [];
  for (let dia = 1; dia <= 365; dia++) {
    if (dias.has(dia)) continue;
    const c = await montarConteudo({ tipo: 'dia', id: String(dia) }, carregarLivro);
    pedidos.push({ custom_id: `dia-${dia}`, params: corpo(c.prompt) });
  }
  for (const p of passagens) {
    if (ids.has(p.id)) continue;
    const c = await montarConteudo({ tipo: 'passagem', id: p.id }, carregarLivro);
    pedidos.push({ custom_id: `passagem-${p.id}`, params: corpo(c.prompt) });
  }
  if (!pedidos.length) return console.log('Todos os estudos já estão prontos. Nada a enviar.');
  const lote = await anthropic.messages.batches.create({ requests: pedidos });
  writeFileSync(
    ARQ_LOTE,
    JSON.stringify({
      id: lote.id,
      modelo,
      criado: new Date().toISOString(),
      total: pedidos.length,
    }),
  );
  console.log(
    `Lote ${lote.id} criado com ${pedidos.length} estudos. Agora rode: pnpm estudos:coletar`,
  );
}

function corpo(prompt: {
  sistema: string;
  usuario: string;
}): Anthropic.Messages.MessageCreateParamsNonStreaming {
  return {
    model: modelo as string,
    max_tokens: 16000,
    output_config: { effort: 'medium' },
    system: prompt.sistema,
    messages: [{ role: 'user', content: prompt.usuario }],
  };
}

async function gravar(customId: string, texto: string, modeloUsado: string) {
  const agora = new Date().toISOString();
  const [tipo, ...resto] = customId.split('-');
  const id = resto.join('-');
  const tabela = tipo === 'dia' ? 'estudos_plano' : 'estudos_passagem';
  const chaveCol = tipo === 'dia' ? 'dia' : 'id';
  const valor = tipo === 'dia' ? Number(id) : id;
  const base = { texto, status: 'pronto', modelo: modeloUsado, origem: 'app', criado_em: agora };
  const p = passagens.find((x) => x.id === id);
  const ins =
    tipo === 'dia'
      ? await db
          .from('estudos_plano')
          .upsert(
            { ...base, dia: Number(id), leitura: leituraDoDia(Number(id)) },
            { onConflict: 'dia', ignoreDuplicates: true },
          )
          .select('dia')
      : await db
          .from('estudos_passagem')
          .upsert(
            { ...base, id, titulo: p?.t ?? id, refs: p?.refs.map((r) => r[0]) ?? [] },
            { onConflict: 'id', ignoreDuplicates: true },
          )
          .select('id');
  if (ins.error) throw ins.error;
  if (ins.data?.length) return true;
  // Existe sem estar pronto (reserva ou erro): recebe o texto. Pronto nunca muda.
  const up = await db
    .from(tabela)
    .update({ ...base, erro: null })
    .eq(chaveCol, valor)
    .neq('status', 'pronto')
    .select(chaveCol);
  if (up.error) throw up.error;
  return (up.data?.length ?? 0) > 0;
}

async function coletar() {
  if (!existsSync(ARQ_LOTE)) return console.log('Nenhum lote pendente. Rode: pnpm estudos:enviar');
  const { id } = JSON.parse(readFileSync(ARQ_LOTE, 'utf8')) as { id: string };
  let lote = await anthropic.messages.batches.retrieve(id);
  while (lote.processing_status !== 'ended') {
    console.log(
      `Processando… ${lote.request_counts.succeeded} prontos, ${lote.request_counts.processing} na fila`,
    );
    await new Promise((r) => setTimeout(r, 60_000));
    lote = await anthropic.messages.batches.retrieve(id);
  }
  let gravados = 0;
  const falhas: string[] = [];
  for await (const r of await anthropic.messages.batches.results(id)) {
    if (r.result.type !== 'succeeded') {
      falhas.push(`${r.custom_id} (${r.result.type})`);
      continue;
    }
    const msg = r.result.message;
    if (msg.stop_reason === 'refusal' || msg.stop_reason === 'max_tokens') {
      falhas.push(`${r.custom_id} (${msg.stop_reason})`);
      continue;
    }
    const texto = posProcessar(msg.content.map((b) => (b.type === 'text' ? b.text : '')).join(''));
    if (texto.length < 1500) {
      falhas.push(`${r.custom_id} (curto demais)`);
      continue;
    }
    const conteudo = await montarConteudo(
      r.custom_id.startsWith('dia-')
        ? { tipo: 'dia', id: r.custom_id.slice(4) }
        : { tipo: 'passagem', id: r.custom_id.slice(9) },
      carregarLivro,
    );
    const ausentes = citacoesAusentes(texto, conteudo.texto);
    if (ausentes.length)
      console.warn(
        `Aviso ${r.custom_id}: citação não encontrada literalmente: ${ausentes[0]?.slice(0, 60)}…`,
      );
    if (await gravar(r.custom_id, texto, msg.model)) gravados++;
  }
  console.log(
    `Gravados: ${gravados}. Falhas: ${falhas.length}${falhas.length ? ` -> ${falhas.join(', ')}` : ''}`,
  );
  if (falhas.length) console.log('Para refazer só as falhas, rode de novo: pnpm estudos:enviar');
  else writeFileSync(ARQ_LOTE, JSON.stringify({ concluido: id }));
}

(modo === 'enviar'
  ? enviar()
  : modo === 'coletar'
    ? coletar()
    : Promise.reject(new Error('Use: enviar | coletar'))
).catch((e) => {
  console.error('Falhou:', e.message ?? e);
  process.exit(1);
});
