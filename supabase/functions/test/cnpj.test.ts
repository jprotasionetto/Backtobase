import { mesmaRazaoSocial, validarCnpj } from '@back-to-base/core';
import { describe, expect, it } from 'vitest';
import {
  conferirEEnviar,
  consultarReceita,
  INTERVALO_TENTATIVAS_MS,
  URL_RECEITA,
  type Buscar,
  type PedidoReceita,
  type RepositorioCadastro,
  type ResultadoEnvio,
  type ResultadoReceita,
} from '../_shared/cnpj/logica.ts';

const CNPJ = '11222333000181';

/** Resposta da BrasilAPI para uma organização religiosa ativa (campos reais do serviço). */
const IGREJA_ATIVA = {
  cnpj: CNPJ,
  razao_social: 'ASSOCIACAO EVANGELICA AGUA VIVA',
  nome_fantasia: 'IGREJA AGUA VIVA',
  situacao_cadastral: 2,
  descricao_situacao_cadastral: 'ATIVA',
  codigo_natureza_juridica: 3220,
  natureza_juridica: 'Organização Religiosa',
};

const responder =
  (status: number, corpo: unknown = {}): Buscar =>
  async () => ({ status, json: async () => corpo });

/** Banco de mentira que imita bb_receita_pedido, bb_receita_registrar e os itens 2 e 3 de bb_cadastro_enviar. */
class RepoFalso implements RepositorioCadastro {
  razaoInformada = 'Associação Evangélica Água Viva';
  cnpj: string | null = CNPJ;
  simulado = false;
  listagem = 'rascunho';
  tentativas = 0;
  ultima: number | null = null;
  receita: ResultadoReceita | null = null;
  envios = 0;
  constructor(private agora: () => number) {}
  async pedido(): Promise<PedidoReceita> {
    return {
      cnpj: this.cnpj,
      cnpj_valido: this.cnpj !== null && validarCnpj(this.cnpj),
      simulado: this.simulado,
      listagem: this.listagem,
      tentativas: this.tentativas,
      ultima_tentativa: this.ultima === null ? null : new Date(this.ultima).toISOString(),
    };
  }
  async registrar(_u: string, r: ResultadoReceita) {
    this.receita = r;
    this.ultima = this.agora();
    this.tentativas = r.estado === 'instavel' ? this.tentativas + 1 : 0;
    return { tentativas: this.tentativas, esgotou: this.tentativas >= 3 };
  }
  async enviar(): Promise<ResultadoEnvio> {
    this.envios++;
    this.tentativas = 0;
    const r = this.receita;
    const itens: ResultadoEnvio['itens'] = [];
    if (this.simulado) {
      itens.push({ item: 'receita', ok: true, motivo: null, simulada: true });
      itens.push({ item: 'razao_social', ok: true, motivo: null, simulada: true });
    } else if (!r || r.estado !== 'ok') {
      itens.push({ item: 'receita', ok: false, motivo: r ? r.estado : 'sem consulta' });
    } else {
      const ok = r.situacao === 'ATIVA' && r.natureza_codigo === '3220';
      itens.push({ item: 'receita', ok, motivo: ok ? null : `${r.situacao} ${r.natureza_codigo}` });
      const igual = mesmaRazaoSocial(this.razaoInformada, r.razao_social ?? '');
      itens.push({ item: 'razao_social', ok: igual, motivo: igual ? null : 'diferente' });
    }
    const listada = itens.every((i) => i.ok);
    if (listada) this.listagem = 'listada';
    return { listada, itens, cnpj_simulado: this.simulado };
  }
}

function cenario(buscar: Buscar) {
  let relogio = Date.parse('2026-12-01T12:00:00Z');
  const agora = () => relogio;
  const repo = new RepoFalso(agora);
  const chamadas: string[] = [];
  const espiar: Buscar = (url, o) => {
    chamadas.push(url);
    return buscar(url, o);
  };
  return {
    repo,
    chamadas,
    avancar: (ms: number) => (relogio += ms),
    enviar: () => conferirEEnviar('usuario-1', { repo, buscar: espiar, agora, tempoLimiteMs: 50 }),
  };
}

describe('consulta à Receita', () => {
  it('situação ativa e natureza 322-0 viram campos normalizados', async () => {
    const r = await consultarReceita(CNPJ, responder(200, IGREJA_ATIVA));
    expect(r).toEqual({
      estado: 'ok',
      cnpj: CNPJ,
      fonte: 'brasilapi',
      razao_social: 'ASSOCIACAO EVANGELICA AGUA VIVA',
      situacao: 'ATIVA',
      natureza_codigo: '3220',
      natureza_descricao: 'Organização Religiosa',
    });
  });
  it('aceita o código da natureza como texto com hífen', async () => {
    const r = await consultarReceita(
      CNPJ,
      responder(200, { ...IGREJA_ATIVA, codigo_natureza_juridica: '322-0' }),
    );
    expect(r.natureza_codigo).toBe('3220');
  });
  it('chama o endereço da BrasilAPI com o CNPJ', async () => {
    const urls: string[] = [];
    await consultarReceita(CNPJ, async (url) => {
      urls.push(url);
      return { status: 200, json: async () => IGREJA_ATIVA };
    });
    expect(urls).toEqual([`${URL_RECEITA}${CNPJ}`]);
  });
  it('404 e 400: CNPJ não encontrado (não é instabilidade)', async () => {
    expect((await consultarReceita(CNPJ, responder(404))).estado).toBe('nao_encontrado');
    expect((await consultarReceita(CNPJ, responder(400))).estado).toBe('nao_encontrado');
  });
  it('429, 5xx, rede fora, resposta ilegível e demora são instabilidade', async () => {
    expect((await consultarReceita(CNPJ, responder(503))).estado).toBe('instavel');
    expect((await consultarReceita(CNPJ, responder(429))).estado).toBe('instavel');
    expect((await consultarReceita(CNPJ, responder(200, { message: 'ops' }))).estado).toBe(
      'instavel',
    );
    const fora: Buscar = async () => {
      throw new TypeError('fetch failed');
    };
    expect((await consultarReceita(CNPJ, fora)).estado).toBe('instavel');
    const ilegivel: Buscar = async () => ({
      status: 200,
      json: async () => {
        throw new SyntaxError('json');
      },
    });
    expect((await consultarReceita(CNPJ, ilegivel)).estado).toBe('instavel');
    const lenta: Buscar = (_url, { signal }) =>
      new Promise((_, recusar) =>
        signal.addEventListener('abort', () => recusar(new DOMException('abortada', 'AbortError'))),
      );
    const r = await consultarReceita(CNPJ, lenta, 20);
    expect(r).toMatchObject({ estado: 'instavel', detalhe: 'tempo esgotado' });
  });
});

describe('enviar cadastro', () => {
  it('ativa, 322-0 e razão social igual ignorando acentos e maiúsculas: entra na lista', async () => {
    const c = cenario(responder(200, IGREJA_ATIVA));
    const s = await c.enviar();
    expect(s.tipo).toBe('enviado');
    if (s.tipo !== 'enviado') return;
    expect(s.resultado.listada).toBe(true);
    expect(s.resultado.itens.map((i) => [i.item, i.ok])).toEqual([
      ['receita', true],
      ['razao_social', true],
    ]);
    expect(c.chamadas).toHaveLength(1);
  });
  it('situação baixada volta com o motivo', async () => {
    const c = cenario(responder(200, { ...IGREJA_ATIVA, descricao_situacao_cadastral: 'BAIXADA' }));
    const s = await c.enviar();
    expect(s).toMatchObject({ tipo: 'enviado', resultado: { listada: false } });
  });
  it('natureza jurídica diferente de 322-0 volta com o motivo', async () => {
    const c = cenario(responder(200, { ...IGREJA_ATIVA, codigo_natureza_juridica: 2062 }));
    const s = await c.enviar();
    expect(s).toMatchObject({ tipo: 'enviado', resultado: { listada: false } });
  });
  it('razão social diferente da Receita volta com o motivo', async () => {
    const c = cenario(responder(200, { ...IGREJA_ATIVA, razao_social: 'IGREJA OUTRA' }));
    const s = await c.enviar();
    if (s.tipo !== 'enviado') throw new Error('devia ter enviado');
    expect(s.resultado.itens.find((i) => i.item === 'razao_social')?.ok).toBe(false);
  });
  it('instabilidade: guarda, espera o intervalo e tenta de novo; na 3ª falha devolve ao pastor', async () => {
    const c = cenario(responder(503));
    const t1 = await c.enviar();
    expect(t1).toMatchObject({ tipo: 'aguardando', tentativas: 1 });
    expect(c.repo.envios).toBe(0);

    // antes do intervalo não consulta de novo
    c.avancar(60_000);
    const cedo = await c.enviar();
    expect(cedo).toMatchObject({ tipo: 'aguardando', tentativas: 1 });
    expect(c.chamadas).toHaveLength(1);

    c.avancar(INTERVALO_TENTATIVAS_MS);
    const t2 = await c.enviar();
    expect(t2).toMatchObject({ tipo: 'aguardando', tentativas: 2 });
    expect(c.chamadas).toHaveLength(2);

    c.avancar(INTERVALO_TENTATIVAS_MS);
    const t3 = await c.enviar();
    expect(c.chamadas).toHaveLength(3);
    expect(t3).toMatchObject({ tipo: 'enviado', resultado: { listada: false } });
    expect(c.repo.envios).toBe(1);
    // as três tentativas couberam em 1 hora
    expect(2 * INTERVALO_TENTATIVAS_MS + 60_000).toBeLessThan(60 * 60 * 1000);
  });
  it('falha uma vez e a nova tentativa dá certo', async () => {
    let n = 0;
    const c = cenario(async () =>
      ++n === 1
        ? { status: 500, json: async () => ({}) }
        : { status: 200, json: async () => IGREJA_ATIVA },
    );
    expect((await c.enviar()).tipo).toBe('aguardando');
    c.avancar(INTERVALO_TENTATIVAS_MS);
    expect(await c.enviar()).toMatchObject({ tipo: 'enviado', resultado: { listada: true } });
    expect(c.repo.tentativas).toBe(0);
  });
  it('modo simulado não consulta a Receita e marca os itens como simulados', async () => {
    const c = cenario(responder(503));
    c.repo.simulado = true;
    const s = await c.enviar();
    expect(c.chamadas).toHaveLength(0);
    if (s.tipo !== 'enviado') throw new Error('devia ter enviado');
    expect(s.resultado.cnpj_simulado).toBe(true);
    expect(s.resultado.itens.every((i) => i.simulada)).toBe(true);
  });
  it('CNPJ com dígitos inválidos não chega a consultar a Receita', async () => {
    const c = cenario(responder(200, IGREJA_ATIVA));
    c.repo.cnpj = '11222333000182';
    const s = await c.enviar();
    expect(c.chamadas).toHaveLength(0);
    expect(s).toMatchObject({ tipo: 'enviado', resultado: { listada: false } });
  });
  it('igreja já listada não consulta de novo', async () => {
    const c = cenario(responder(200, IGREJA_ATIVA));
    c.repo.listagem = 'listada';
    await c.enviar();
    expect(c.chamadas).toHaveLength(0);
  });
});
