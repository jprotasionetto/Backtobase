import { readFileSync } from 'node:fs';
import type { TextoLivro } from '@back-to-base/data';
import { describe, expect, it } from 'vitest';
import {
  atenderPedido,
  montarConteudo,
  paraResponse,
  type Dependencias,
} from '../_shared/estudo/logica.ts';
import {
  ErroGeracao,
  type EventoGerador,
  type EventoSSE,
  type GeradorTexto,
  type LinhaEstudo,
  type RepositorioEstudos,
  type TipoEstudo,
} from '../_shared/estudo/tipos.ts';

const carregarLivro = async (usfm: string) =>
  JSON.parse(
    readFileSync(new URL(`../_shared/biblia/${usfm}.json`, import.meta.url), 'utf8'),
  ) as TextoLivro;

const ESTUDO = `1. Versículos-chave\n\n"Então se lembrou Deus de Noé" (Gênesis 8.1)\n\n2. Contexto\n${'Texto do estudo — com travessão e **negrito**. '.repeat(10)}`;

class RepoFalso implements RepositorioEstudos {
  linhas = new Map<string, LinhaEstudo>();
  uso = 0;
  limite = 10;
  k = (t: TipoEstudo, id: string) => `${t}:${id}`;
  async ler(t: TipoEstudo, id: string) {
    return this.linhas.get(this.k(t, id)) ?? null;
  }
  async reservar(t: TipoEstudo, id: string) {
    if (this.linhas.has(this.k(t, id))) return false;
    this.linhas.set(this.k(t, id), {
      texto: null,
      status: 'gerando',
      modelo: null,
      reservado_em: new Date().toISOString(),
      criado_em: null,
    });
    return true;
  }
  async retomar(t: TipoEstudo, id: string, _u: string, vencida: string) {
    const l = this.linhas.get(this.k(t, id));
    if (!l || l.status === 'pronto' || (l.status !== 'erro' && l.reservado_em >= vencida))
      return false;
    l.status = 'gerando';
    l.reservado_em = new Date().toISOString();
    return true;
  }
  async liberar(t: TipoEstudo, id: string) {
    this.linhas.delete(this.k(t, id));
  }
  async salvar(t: TipoEstudo, id: string, texto: string, modelo: string) {
    const l = this.linhas.get(this.k(t, id));
    if (l && l.status !== 'pronto')
      Object.assign(l, { texto, modelo, status: 'pronto', criado_em: new Date().toISOString() });
  }
  async marcarErro(t: TipoEstudo, id: string) {
    const l = this.linhas.get(this.k(t, id));
    if (l) l.status = 'erro';
  }
  async consumirGeracao() {
    if (this.uso >= this.limite) return false;
    this.uso++;
    return true;
  }
}

function gerador(eventos: EventoGerador[] | Error): GeradorTexto & { chamadas: string[] } {
  const chamadas: string[] = [];
  return {
    chamadas,
    async *gerar(_s, usuario) {
      chamadas.push(usuario);
      if (eventos instanceof Error) throw eventos;
      for (const e of eventos) yield e;
    },
  };
}

const ok = (): EventoGerador[] => [
  { tipo: 'delta', texto: ESTUDO.slice(0, 50) },
  { tipo: 'delta', texto: ESTUDO.slice(50) },
  { tipo: 'final', texto: ESTUDO, modelo: 'modelo-teste' },
];

async function coletar(r: Awaited<ReturnType<typeof atenderPedido>>): Promise<EventoSSE[]> {
  if (r.tipo !== 'stream') throw new Error(`esperava stream, veio ${JSON.stringify(r)}`);
  const out: EventoSSE[] = [];
  for await (const e of r.eventos) out.push(e);
  return out;
}

const deps = (
  repo: RepoFalso,
  g: GeradorTexto,
  extra: Partial<Dependencias> = {},
): Dependencias => ({
  repo,
  gerador: g,
  carregarLivro,
  dormir: async () => undefined,
  ...extra,
});

describe('gerar-estudo', () => {
  it('gera em streaming, pós-processa e salva; a segunda vez devolve o salvo sem gerar', async () => {
    const repo = new RepoFalso();
    const g = gerador(ok());
    const evs = await coletar(await atenderPedido({ tipo: 'dia', id: 4 }, 'u1', deps(repo, g)));
    expect(evs.filter((e) => e.tipo === 'texto')).toHaveLength(2);
    const pronto = evs.at(-1);
    expect(pronto?.tipo).toBe('pronto');
    const salvo = repo.linhas.get('dia:4');
    expect(salvo?.status).toBe('pronto');
    expect(salvo?.texto).not.toMatch(/[—–*]/);
    expect(salvo?.modelo).toBe('modelo-teste');
    expect(g.chamadas[0]).toContain('TRECHO: Gn 8-9 · Sl 3-4');
    expect(g.chamadas[0]).toContain('Revisão da semana');
    expect(g.chamadas[0]).toContain('Gênesis 8\n1 E lembrou-se Deus');

    const de2 = await atenderPedido({ tipo: 'dia', id: 4 }, 'u2', deps(repo, gerador(ok())));
    expect(de2).toMatchObject({ tipo: 'json', status: 200, corpo: { texto: salvo?.texto } });
    expect(repo.uso).toBe(1);
  });

  it('nunca regenera um estudo pronto', async () => {
    const repo = new RepoFalso();
    repo.linhas.set('dia:1', {
      texto: 'original',
      status: 'pronto',
      modelo: 'x',
      reservado_em: '2026-01-01T00:00:00Z',
      criado_em: '2026-01-01T00:00:00Z',
    });
    const g = gerador(ok());
    const r = await atenderPedido({ tipo: 'dia', id: 1 }, 'u', deps(repo, g));
    expect(r).toMatchObject({ tipo: 'json', corpo: { texto: 'original' } });
    expect(g.chamadas).toHaveLength(0);
  });

  it('segunda aba espera a primeira em vez de gerar de novo', async () => {
    const repo = new RepoFalso();
    await repo.reservar('dia', '2');
    let voltas = 0;
    const g = gerador(ok());
    const r = await atenderPedido(
      { tipo: 'dia', id: 2 },
      'u',
      deps(repo, g, {
        dormir: async () => {
          if (++voltas === 2) await repo.salvar('dia', '2', 'pronto pela outra aba', 'm');
        },
      }),
    );
    const evs = await coletar(r);
    expect(evs.map((e) => e.tipo)).toEqual(['aguardando', 'pronto']);
    expect(g.chamadas).toHaveLength(0);
  });

  it('retoma reserva vencida (aba que caiu)', async () => {
    const repo = new RepoFalso();
    repo.linhas.set('passagem:p-0', {
      texto: null,
      status: 'gerando',
      modelo: null,
      reservado_em: '2026-01-01T00:00:00Z',
      criado_em: null,
    });
    const evs = await coletar(
      await atenderPedido({ tipo: 'passagem', id: 'p-0' }, 'u', deps(repo, gerador(ok()))),
    );
    expect(evs.at(-1)?.tipo).toBe('pronto');
  });

  it('fallback: reinicio é repassado e só o texto final é salvo', async () => {
    const repo = new RepoFalso();
    const g = gerador([
      { tipo: 'delta', texto: 'parcial recusado' },
      { tipo: 'reinicio' },
      ...ok(),
    ]);
    const evs = await coletar(await atenderPedido({ tipo: 'dia', id: 5 }, 'u', deps(repo, g)));
    expect(evs.map((e) => e.tipo)).toContain('reinicio');
    expect(repo.linhas.get('dia:5')?.texto).not.toContain('parcial recusado');
  });

  it('limite diário: libera a reserva e responde 429 em português', async () => {
    const repo = new RepoFalso();
    repo.limite = 0;
    const r = await atenderPedido({ tipo: 'dia', id: 6 }, 'u', deps(repo, gerador(ok())));
    expect(r).toMatchObject({ tipo: 'json', status: 429, corpo: { codigo: 'limite_diario' } });
    expect(repo.linhas.has('dia:6')).toBe(false);
  });

  it('erro da API vira mensagem amigável e a reserva fica como erro (pode ser retomada)', async () => {
    const repo = new RepoFalso();
    const evs = await coletar(
      await atenderPedido(
        { tipo: 'dia', id: 7 },
        'u',
        deps(
          repo,
          gerador(
            new ErroGeracao(
              'Muita gente estudando agora. Tente de novo em alguns minutos.',
              'ocupado',
              503,
            ),
          ),
        ),
      ),
    );
    expect(evs.at(-1)).toEqual({
      tipo: 'erro',
      mensagem: 'Muita gente estudando agora. Tente de novo em alguns minutos.',
      codigo: 'ocupado',
    });
    expect(repo.linhas.get('dia:7')?.status).toBe('erro');
    const evs2 = await coletar(
      await atenderPedido({ tipo: 'dia', id: 7 }, 'u', deps(repo, gerador(ok()))),
    );
    expect(evs2.at(-1)?.tipo).toBe('pronto');
  });

  it('pedidos inválidos', async () => {
    const repo = new RepoFalso();
    for (const corpo of [
      null,
      { tipo: 'dia', id: 0 },
      { tipo: 'dia', id: 366 },
      { tipo: 'passagem', id: 'p-999' },
      { tipo: 'x', id: 1 },
    ]) {
      expect(await atenderPedido(corpo, 'u', deps(repo, gerador(ok())))).toMatchObject({
        tipo: 'json',
        status: 400,
      });
    }
  });

  it('passagem: monta só os versículos exatos de cada referência', async () => {
    const c = await montarConteudo({ tipo: 'passagem', id: 'p-0' }, carregarLivro);
    expect(c.texto.startsWith('Gênesis 50\n20 ')).toBe(true);
    expect(c.texto.split('\n')).toHaveLength(2);
    expect(c.prompt.usuario).toContain('TRECHO: A grande promessa no meio da dor (Gn 50.20)');
  });

  it('SSE: formato data: {json}\\n\\n', async () => {
    const resp = paraResponse(
      {
        tipo: 'stream',
        eventos: (async function* () {
          yield { tipo: 'aguardando' } as EventoSSE;
        })(),
      },
      {},
    );
    expect(resp.headers.get('content-type')).toContain('text/event-stream');
    expect(await resp.text()).toBe('data: {"tipo":"aguardando"}\n\n');
  });
});
