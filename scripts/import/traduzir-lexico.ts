/**
 * Tradução do léxico (STEPBible TBESH e TBESG) para português, por IA, uma vez só.
 * NÃO roda sozinho e NÃO foi rodado na importação: precisa de ANTHROPIC_API_KEY.
 *
 *   ANTHROPIC_API_KEY=... pnpm import:traduzir enviar [--faixa h-00] [--limite 200]
 *   ANTHROPIC_API_KEY=... pnpm import:traduzir coletar
 *
 * Usa a Batches API (metade do preço, sem pressa). O original em inglês continua guardado em
 * apps/web/public/dados/lexico/{faixa}.json; a tradução vai para
 * apps/web/public/dados/lexico/pt/{faixa}.json como { strong: { pt, revisado: false } } e a
 * lista de faixas traduzidas para lexico/pt/indice.json (é o que a tela consulta).
 * Tudo entra com revisado = false: a tela continua mostrando o aviso "Tradução em revisão"
 * até alguém revisar e trocar para true.
 *
 * Modelo: ANTHROPIC_MODEL ou claude-opus-5-5.
 */
import Anthropic from '@anthropic-ai/sdk';
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { DADOS, gravar } from './_comum.ts';

const MODELO = process.env.ANTHROPIC_MODEL ?? 'claude-opus-5-5';
const PASTA = join(DADOS, 'lexico');
const ESTADO = join(PASTA, 'pt', '.lote.json');
const POR_PEDIDO = 25;

const SISTEMA = `Você traduz verbetes de um léxico bíblico (hebraico, aramaico e grego) do inglês para o português do Brasil.
Regras:
- Traduza a glosa e a definição com fidelidade, sem acrescentar interpretação nem conteúdo novo.
- Mantenha como estão: palavras em hebraico ou grego, transliterações, números de Strong, numeração das acepções (1, 1a, 2) e quebras de linha.
- Referências bíblicas: troque só a abreviação do livro pela brasileira (Gen -> Gn, Jhn -> Jo, Psa -> Sl) e use ponto entre capítulo e versículo.
- Abreviações de obras e autores citados (LXX, MM, BDB, TWOT, DB) ficam como estão.
- Nunca use o caractere travessão.
Responda só com JSON, sem cercas de código: um objeto { "STRONG": { "g": "glosa em português", "pt": "definição em português" }, ... } com exatamente as mesmas chaves recebidas.`;

interface Entrada {
  g: string;
  en: string;
}
interface Traduzida {
  g: string;
  pt: string;
  revisado: false;
}

function arg(nome: string): string | undefined {
  const i = process.argv.indexOf(`--${nome}`);
  return i > 0 ? process.argv[i + 1] : undefined;
}

function faixas(): string[] {
  const so = arg('faixa');
  return readdirSync(PASTA)
    .filter((f) => /^[hg]-\d+\.json$/.test(f))
    .map((f) => f.replace('.json', ''))
    .filter((f) => !so || f === so)
    .sort();
}

function lerTraduzidas(faixa: string): Record<string, Traduzida> {
  const arq = join(PASTA, 'pt', `${faixa}.json`);
  return existsSync(arq)
    ? (JSON.parse(readFileSync(arq, 'utf8')) as Record<string, Traduzida>)
    : {};
}

async function enviar(cliente: Anthropic): Promise<void> {
  const limite = Number(arg('limite') ?? Infinity);
  const pedidos: Anthropic.Messages.Batches.BatchCreateParams.Request[] = [];
  let entradas = 0;
  for (const faixa of faixas()) {
    const original = JSON.parse(readFileSync(join(PASTA, `${faixa}.json`), 'utf8')) as Record<
      string,
      Entrada
    >;
    const prontas = lerTraduzidas(faixa);
    const faltam = Object.entries(original).filter(([id]) => !prontas[id]);
    for (let i = 0; i < faltam.length && entradas < limite; i += POR_PEDIDO) {
      const grupo = faltam.slice(i, i + POR_PEDIDO);
      entradas += grupo.length;
      pedidos.push({
        custom_id: `${faixa}_${i / POR_PEDIDO}`,
        params: {
          model: MODELO,
          max_tokens: 16000,
          system: [{ type: 'text', text: SISTEMA, cache_control: { type: 'ephemeral' } }],
          messages: [
            {
              role: 'user',
              content: JSON.stringify(
                Object.fromEntries(grupo.map(([id, e]) => [id, { g: e.g, en: e.en }])),
              ),
            },
          ],
        },
      });
    }
  }
  if (!pedidos.length) return console.log('Nada a traduzir.');
  const lote = await cliente.messages.batches.create({ requests: pedidos });
  writeFileSync(ESTADO, JSON.stringify({ id: lote.id, modelo: MODELO }));
  console.log(
    `Lote ${lote.id}: ${pedidos.length} pedidos, ${entradas} verbetes. Depois rode "coletar".`,
  );
}

async function coletar(cliente: Anthropic): Promise<void> {
  if (!existsSync(ESTADO)) return console.error('Nenhum lote enviado.');
  const { id } = JSON.parse(readFileSync(ESTADO, 'utf8')) as { id: string };
  const lote = await cliente.messages.batches.retrieve(id);
  if (lote.processing_status !== 'ended')
    return console.log(
      `Lote ${id} ainda em andamento (${lote.processing_status}). Tente mais tarde.`,
    );
  const novas = new Map<string, Record<string, Traduzida>>();
  let ok = 0;
  let falhas = 0;
  for await (const r of await cliente.messages.batches.results(id)) {
    const faixa = r.custom_id.split('_')[0] ?? '';
    if (r.result.type !== 'succeeded' || r.result.message.stop_reason !== 'end_turn') {
      falhas++;
      continue;
    }
    const texto = r.result.message.content
      .flatMap((b) => (b.type === 'text' ? [b.text] : []))
      .join('');
    try {
      const obj = JSON.parse(texto.replace(/^```(?:json)?\s*|\s*```$/g, '')) as Record<
        string,
        { g?: string; pt?: string }
      >;
      let mapa = novas.get(faixa);
      if (!mapa) novas.set(faixa, (mapa = lerTraduzidas(faixa)));
      for (const [strong, t] of Object.entries(obj))
        if (t.pt) {
          mapa[strong] = {
            g: (t.g ?? '').replace(/\u2014/g, ', '),
            pt: t.pt.replace(/\u2014/g, ', '),
            revisado: false,
          };
          ok++;
        }
    } catch {
      falhas++;
    }
  }
  for (const [faixa, mapa] of novas) gravar(`lexico/pt/${faixa}.json`, mapa);
  const traduzidas = readdirSync(join(PASTA, 'pt'))
    .filter((f) => /^[hg]-\d+\.json$/.test(f))
    .map((f) => f.replace('.json', ''))
    .sort();
  gravar('lexico/pt/indice.json', traduzidas);
  console.log(
    `Traduções gravadas: ${ok} verbetes; pedidos com falha: ${falhas} (rode "enviar" de novo para o que faltou).`,
  );
  console.log('Tudo com revisado = false: fila de revisão em apps/web/public/dados/lexico/pt/.');
}

const comando = process.argv[2];
if (!process.env.ANTHROPIC_API_KEY || (comando !== 'enviar' && comando !== 'coletar')) {
  console.error(
    'Uso: ANTHROPIC_API_KEY=... pnpm import:traduzir enviar|coletar [--faixa h-00] [--limite 200]',
  );
  process.exit(1);
}
const cliente = new Anthropic();
try {
  await (comando === 'enviar' ? enviar(cliente) : coletar(cliente));
} catch (e) {
  if (e instanceof Anthropic.AuthenticationError) console.error('Chave da Anthropic inválida.');
  else if (e instanceof Anthropic.RateLimitError)
    console.error('Limite de uso atingido; tente mais tarde.');
  else if (e instanceof Anthropic.APIError)
    console.error(`Erro da API (${e.status}): ${e.message}`);
  else throw e;
  process.exit(1);
}
