import { describe, expect, it } from 'vitest';
import { lerEventosSSE, type EventoEstudo } from '../src/estudos.ts';

function corpo(partes: string[]): ReadableStream<Uint8Array> {
  const enc = new TextEncoder();
  return new ReadableStream({
    start(c) {
      for (const p of partes) c.enqueue(enc.encode(p));
      c.close();
    },
  });
}

describe('lerEventosSSE', () => {
  it('junta eventos quebrados entre pacotes', async () => {
    const evs: EventoEstudo[] = [];
    const s = corpo([
      'data: {"tipo":"texto","delta":"Olá, "}\n\ndata: {"tipo":"tex',
      'to","delta":"família"}\n\n',
      'data: {"tipo":"pronto","texto":"Olá, família","modelo":"m"}\n\n',
    ]);
    for await (const e of lerEventosSSE(s)) evs.push(e);
    expect(evs.map((e) => e.tipo)).toEqual(['texto', 'texto', 'pronto']);
  });
});
