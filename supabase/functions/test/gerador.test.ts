import { describe, expect, it } from 'vitest';
import { criarGeradorAnthropic } from '../_shared/estudo/gerador-anthropic.ts';
import type { EventoGerador } from '../_shared/estudo/tipos.ts';

/** Simula a API da Anthropic respondendo em SSE. */
function apiSimulada(
  eventos: [string, unknown][],
  status = 200,
): { fetch: typeof fetch; corpos: unknown[] } {
  const corpos: unknown[] = [];
  const f = (async (_url: unknown, init?: RequestInit) => {
    corpos.push(JSON.parse(String(init?.body)));
    if (status !== 200) {
      return new Response(
        JSON.stringify({
          type: 'error',
          error: { type: status === 429 ? 'rate_limit_error' : 'overloaded_error', message: 'x' },
        }),
        { status, headers: { 'content-type': 'application/json' } },
      );
    }
    const sse = eventos
      .map(([nome, dados]) => `event: ${nome}\ndata: ${JSON.stringify(dados)}\n\n`)
      .join('');
    return new Response(sse, { status: 200, headers: { 'content-type': 'text/event-stream' } });
  }) as typeof fetch;
  return { fetch: f, corpos };
}

const inicio = (model = 'claude-sonnet-5-5'): [string, unknown] => [
  'message_start',
  {
    type: 'message_start',
    message: {
      id: 'msg_1',
      type: 'message',
      role: 'assistant',
      model,
      content: [],
      stop_reason: null,
      stop_sequence: null,
      usage: { input_tokens: 10, output_tokens: 0 },
    },
  },
];
const blocoTexto = (i: number, partes: string[]): [string, unknown][] => [
  [
    'content_block_start',
    { type: 'content_block_start', index: i, content_block: { type: 'text', text: '' } },
  ],
  ...partes.map((t): [string, unknown] => [
    'content_block_delta',
    { type: 'content_block_delta', index: i, delta: { type: 'text_delta', text: t } },
  ]),
  ['content_block_stop', { type: 'content_block_stop', index: i }],
];
const fim = (stop = 'end_turn'): [string, unknown][] => [
  [
    'message_delta',
    {
      type: 'message_delta',
      delta: { stop_reason: stop, stop_sequence: null },
      usage: { output_tokens: 5 },
    },
  ],
  ['message_stop', { type: 'message_stop' }],
];

async function rodar(f: typeof fetch) {
  const g = criarGeradorAnthropic({
    apiKey: 'teste',
    modelo: 'claude-sonnet-5-5',
    fetch: f,
    maxRetries: 0,
  });
  const out: EventoGerador[] = [];
  for await (const e of g.gerar('SISTEMA', 'USUARIO', new AbortController().signal)) out.push(e);
  return out;
}

describe('gerador com o SDK da Anthropic (API simulada)', () => {
  it('repassa os deltas e devolve o texto final', async () => {
    const api = apiSimulada([inicio(), ...blocoTexto(0, ['Olá, ', 'família.']), ...fim()]);
    const evs = await rodar(api.fetch);
    expect(evs).toEqual([
      { tipo: 'delta', texto: 'Olá, ' },
      { tipo: 'delta', texto: 'família.' },
      { tipo: 'final', texto: 'Olá, família.', modelo: 'claude-sonnet-5-5' },
    ]);
    expect(api.corpos[0]).toMatchObject({
      model: 'claude-sonnet-5-5',
      system: 'SISTEMA',
      stream: true,
      fallbacks: 'default',
      output_config: { effort: 'medium' },
    });
  });

  it('recusa vira erro amigável', async () => {
    const api = apiSimulada([inicio(), ...fim('refusal')]);
    await expect(rodar(api.fetch)).rejects.toMatchObject({ codigo: 'recusa' });
  });

  it('429 e 529 viram "Muita gente estudando agora"', async () => {
    for (const s of [429, 529]) {
      await expect(rodar(apiSimulada([], s).fetch)).rejects.toMatchObject({
        codigo: 'ocupado',
        status: 503,
      });
    }
  });

  it('401 vira erro de configuração', async () => {
    await expect(rodar(apiSimulada([], 401).fetch)).rejects.toMatchObject({
      codigo: 'configuracao',
    });
  });
});
