import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CACHE_VOZES, urlDaConfig, urlDoModelo, type VozNatural } from './catalogo';
import {
  decidirPreparoAntecipado,
  espacoNecessario,
  esperaDaTentativa,
  passoDaPassagem,
  ESPERAS_DAS_TENTATIVAS,
  pctDoAviso,
  pontoDeRetomada,
  quemFalaOTrecho,
  TAMANHO_DA_PARTE,
} from './preparo';

const MB = 1024 * 1024;
const base = {
  querNatural: true,
  suportada: true,
  pronta: false,
  online: true,
  conexao: null,
  armazenamento: null,
  bytes: 60 * MB,
};

describe('preparo antecipado da voz padrão (app aberto e ocioso)', () => {
  it('navegador que não informa a rede nem o espaço (Safari, Firefox): prepara', () => {
    expect(decidirPreparoAntecipado(base)).toEqual({ preparar: true, motivo: 'ok' });
    expect(decidirPreparoAntecipado({ ...base, conexao: undefined }).preparar).toBe(true);
  });
  it('Wi-Fi, cabo ou rede sem tipo informado, sem economia de dados: prepara', () => {
    for (const conexao of [
      { type: 'wifi', effectiveType: '4g', saveData: false },
      { type: 'ethernet' },
      { effectiveType: '4g', saveData: false },
      {},
    ])
      expect(decidirPreparoAntecipado({ ...base, conexao }).preparar).toBe(true);
  });
  it('rede celular: espera a pessoa tocar em Ouvir', () => {
    expect(
      decidirPreparoAntecipado({ ...base, conexao: { type: 'cellular', effectiveType: '4g' } }),
    ).toEqual({ preparar: false, motivo: 'rede-celular' });
  });
  it('economia de dados ligada: espera, mesmo no Wi-Fi', () => {
    expect(
      decidirPreparoAntecipado({ ...base, conexao: { type: 'wifi', saveData: true } }),
    ).toEqual({ preparar: false, motivo: 'economia-de-dados' });
  });
  it('rede lenta (3G ou pior): espera', () => {
    for (const effectiveType of ['slow-2g', '2g', '3g'])
      expect(decidirPreparoAntecipado({ ...base, conexao: { effectiveType } }).motivo).toBe(
        'rede-lenta',
      );
  });
  it('pouco espaço livre: não enche o aparelho sozinho', () => {
    const quota = 1000 * MB;
    const falta = decidirPreparoAntecipado({
      ...base,
      armazenamento: { quota, usage: quota - espacoNecessario(base.bytes) + 1 },
    });
    expect(falta).toEqual({ preparar: false, motivo: 'pouco-espaco' });
    const cabe = decidirPreparoAntecipado({
      ...base,
      armazenamento: { quota, usage: quota - espacoNecessario(base.bytes) },
    });
    expect(cabe.preparar).toBe(true);
    // Estimativa vazia (navegação privada em alguns navegadores) não bloqueia.
    expect(decidirPreparoAntecipado({ ...base, armazenamento: {} }).preparar).toBe(true);
    expect(espacoNecessario(60 * MB)).toBe(170 * MB);
  });
  it('não prepara o que não será usado: voz do aparelho, sem suporte, já pronta, sem internet', () => {
    expect(decidirPreparoAntecipado({ ...base, querNatural: false }).motivo).toBe(
      'voz-do-aparelho',
    );
    expect(decidirPreparoAntecipado({ ...base, suportada: false }).motivo).toBe('sem-suporte');
    expect(decidirPreparoAntecipado({ ...base, pronta: true }).motivo).toBe('ja-pronta');
    expect(decidirPreparoAntecipado({ ...base, online: false }).motivo).toBe('sem-internet');
  });
});

describe('quem fala cada trecho', () => {
  const t = {
    querNatural: true,
    pronta: false,
    audioPronto: false,
    vindoDoAparelho: false,
    temVozDoAparelho: true,
  };
  it('voz natural ainda não está no aparelho: a voz do aparelho fala na hora', () => {
    expect(quemFalaOTrecho(t)).toBe('aparelho');
  });
  it('quem escolheu a voz do aparelho (ou o motor falhou) fica nela', () => {
    expect(quemFalaOTrecho({ ...t, querNatural: false, pronta: true, audioPronto: true })).toBe(
      'aparelho',
    );
  });
  it('voz já pronta quando a leitura começa: voz natural desde o primeiro trecho', () => {
    expect(quemFalaOTrecho({ ...t, pronta: true })).toBe('natural');
  });
  it('sem voz do aparelho: espera a natural e, pronta, fala por ela', () => {
    expect(quemFalaOTrecho({ ...t, temVozDoAparelho: false })).toBe('esperar');
    expect(quemFalaOTrecho({ ...t, temVozDoAparelho: false, pronta: true })).toBe('natural');
    expect(
      quemFalaOTrecho({ ...t, temVozDoAparelho: false, pronta: true, vindoDoAparelho: true }),
    ).toBe('natural');
  });
  it('troca no meio da leitura: só passa para a natural quando o áudio do trecho está gerado', () => {
    // Uma leitura de 5 trechos: a voz fica pronta durante o trecho 1 e o áudio do trecho 3 é o
    // primeiro a ficar gerado a tempo. Ninguém recomeça: os índices só avançam.
    const pronta = [false, false, true, true, true];
    const audio = [false, false, false, true, true];
    let motor: 'natural' | 'aparelho' | null = null;
    const falas: string[] = [];
    for (let i = 0; i < 5; i++) {
      const quem = quemFalaOTrecho({
        ...t,
        pronta: pronta[i] ?? false,
        audioPronto: audio[i] ?? false,
        vindoDoAparelho: motor === 'aparelho',
      });
      if (quem !== 'esperar') motor = quem;
      falas.push(`${i}:${quem}`);
    }
    expect(falas).toEqual(['0:aparelho', '1:aparelho', '2:aparelho', '3:natural', '4:natural']);
    // Depois da troca, um trecho ainda sem áudio espera a voz natural (não volta para a do aparelho).
    expect(quemFalaOTrecho({ ...t, pronta: true, vindoDoAparelho: false })).toBe('natural');
  });
});

describe('alvo da passagem para a voz natural', () => {
  it('alvo gerado a tempo: continua mirando o trecho seguinte', () => {
    expect(passoDaPassagem(4, 4)).toBe(1);
  });
  it('a leitura andou durante a geração: mira mais à frente, com teto', () => {
    expect(passoDaPassagem(4, 5)).toBe(2);
    expect(passoDaPassagem(4, 7)).toBe(4);
    expect(passoDaPassagem(4, 40)).toBe(6);
    // Voltou no texto durante a geração: nunca menos de um trecho.
    expect(passoDaPassagem(9, 2)).toBe(1);
  });
});

describe('aviso e tentativas', () => {
  it('a porcentagem do aviso anda de 10 em 10', () => {
    expect([0, 9, 10, 47, 99, 100, 140, -3].map(pctDoAviso)).toEqual([
      0, 0, 10, 40, 90, 100, 100, 0,
    ]);
  });
  it('três novas tentativas, cada uma esperando mais; depois desiste por agora', () => {
    expect(ESPERAS_DAS_TENTATIVAS).toEqual([2000, 8000, 30000]);
    expect([1, 2, 3, 4].map(esperaDaTentativa)).toEqual([2000, 8000, 30000, null]);
  });
  it('retoma da soma das partes guardadas; partes que não servem recomeçam do zero', () => {
    expect(pontoDeRetomada([], 100)).toBe(0);
    expect(pontoDeRetomada([40, 40], 100)).toBe(80);
    expect(pontoDeRetomada([60, 60], 100)).toBe(0);
    expect(pontoDeRetomada([100], 100)).toBe(0);
  });
});

/* ---------- o download de verdade (motor.ts), com a rede e o Cache Storage de mentira */
class CacheDeMentira {
  itens = new Map<string, Response>();
  private chave = (c: string | { url: string }) =>
    new URL(typeof c === 'string' ? c : c.url, 'https://app.teste').href;
  match(c: string) {
    return Promise.resolve(this.itens.get(this.chave(c))?.clone());
  }
  put(c: string, r: Response) {
    this.itens.set(this.chave(c), r);
    return Promise.resolve();
  }
  delete(c: string | { url: string }) {
    return Promise.resolve(this.itens.delete(this.chave(c)));
  }
  keys() {
    return Promise.resolve([...this.itens.keys()].map((url) => ({ url })));
  }
}

const VOZ: VozNatural = {
  id: 'teste-voz',
  idioma: 'pt',
  nome: 'Teste',
  detalhe: 'vozTomMedio',
  bytes: TAMANHO_DA_PARTE * 2 + 1000,
  caminho: 'pt/teste.onnx',
  licenca: 'CC0',
};
const ARQUIVO = new Uint8Array(VOZ.bytes).map((_, i) => i % 251);

/** Uma resposta que entrega `bytes` em pedaços e, se pedido, cai no meio. */
function corpo(bytes: Uint8Array, cairEm?: number): ReadableStream<Uint8Array> {
  let pos = 0;
  const pedaco = 1024 * 1024;
  return new ReadableStream({
    pull(c) {
      if (cairEm !== undefined && pos >= cairEm) return c.error(new TypeError('rede caiu'));
      if (pos >= bytes.length) return c.close();
      c.enqueue(bytes.slice(pos, pos + pedaco));
      pos += pedaco;
    },
  });
}

describe('preparo da voz: download que retoma e tenta de novo', () => {
  let cache: CacheDeMentira;
  let pedidos: { url: string; range: string | null }[];
  let persistiu: number;
  let quedas: number[];
  let motor: typeof import('./motor');

  beforeEach(async () => {
    vi.resetModules();
    vi.useFakeTimers();
    cache = new CacheDeMentira();
    pedidos = [];
    persistiu = 0;
    quedas = [];
    const ouvintes = new Map<string, Set<() => void>>();
    const janela = {
      caches: { open: () => Promise.resolve(cache) },
      addEventListener: (e: string, f: () => void) =>
        (ouvintes.get(e) ?? ouvintes.set(e, new Set()).get(e))?.add(f),
      removeEventListener: (e: string, f: () => void) => ouvintes.get(e)?.delete(f),
      dispatchEvent: () => true,
    };
    vi.stubGlobal('window', janela);
    vi.stubGlobal('caches', janela.caches);
    vi.stubGlobal('Worker', function Worker() {});
    vi.stubGlobal('navigator', {
      storage: { persist: () => (persistiu++, Promise.resolve(true)) },
    });
    vi.stubGlobal('fetch', (url: string, init?: { headers?: Record<string, string> }) => {
      const range = init?.headers?.Range ?? null;
      pedidos.push({ url, range });
      if (url === urlDaConfig(VOZ)) return Promise.resolve(new Response('{"audio":{}}'));
      const inicio = range ? Number(/bytes=(\d+)-/.exec(range)?.[1]) : 0;
      const resto = ARQUIVO.slice(inicio);
      const queda = quedas.shift();
      return Promise.resolve(new Response(corpo(resto, queda), { status: range ? 206 : 200 }));
    });
    motor = await import('./motor');
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  const modeloGuardado = async () =>
    new Uint8Array(
      (await (await cache.match(urlDoModelo(VOZ)))?.arrayBuffer()) ?? new ArrayBuffer(0),
    );

  it('rede boa: baixa, guarda o modelo inteiro, pede persistência e fica pronta', async () => {
    expect(CACHE_VOZES).toBe('voz-natural-v1');
    const estados: string[] = [];
    motor.aoMudarVozesNaturais(() => estados.push(motor.estadoDaVoz(VOZ.id).estado));
    await motor.prepararVoz(VOZ);
    expect(motor.estadoDaVoz(VOZ.id)).toEqual({ estado: 'pronta' });
    expect(estados[0]).toBe('baixando');
    expect(estados.at(-1)).toBe('pronta');
    expect(await modeloGuardado()).toEqual(ARQUIVO);
    expect(persistiu).toBe(1);
    // As partes usadas para retomar não ficam ocupando espaço.
    expect([...cache.itens.keys()].filter((k) => k.includes('/voz-parte/'))).toEqual([]);
    // Pedir de novo não baixa de novo.
    const antes = pedidos.length;
    await motor.prepararVoz(VOZ);
    expect(pedidos.length).toBe(antes);
  });

  it('a rede cai no meio: tenta de novo sozinho e pede só o que falta (Range)', async () => {
    quedas = [TAMANHO_DA_PARTE + 2 * 1024 * 1024];
    const p = motor.prepararVoz(VOZ);
    await vi.advanceTimersByTimeAsync(2000);
    await p;
    const modelos = pedidos.filter((x) => x.url === urlDoModelo(VOZ));
    expect(modelos.map((x) => x.range)).toEqual([null, `bytes=${TAMANHO_DA_PARTE}-`]);
    expect(await modeloGuardado()).toEqual(ARQUIVO);
    expect(motor.estadoDaVoz(VOZ.id).estado).toBe('pronta');
  });

  it('duas chamadas ao mesmo tempo viram um download só', async () => {
    const a = motor.prepararVoz(VOZ);
    const b = motor.prepararVoz(VOZ);
    expect(a).toBe(b);
    await a;
    expect(pedidos.filter((x) => x.url === urlDoModelo(VOZ))).toHaveLength(1);
  });

  it('sem rede: depois das tentativas fica em erro, sem travar, e uma nova chamada tenta de novo', async () => {
    quedas = [0, 0, 0, 0];
    const p = motor.prepararVoz(VOZ);
    const falhou = expect(p).rejects.toThrow();
    await vi.advanceTimersByTimeAsync(2000 + 8000 + 30000);
    await falhou;
    expect(motor.estadoDaVoz(VOZ.id)).toEqual({ estado: 'erro' });
    expect(pedidos.filter((x) => x.url === urlDoModelo(VOZ))).toHaveLength(4);
    expect(await cache.match(urlDoModelo(VOZ))).toBeUndefined();
    await motor.prepararVoz(VOZ);
    expect(motor.estadoDaVoz(VOZ.id).estado).toBe('pronta');
    expect(await modeloGuardado()).toEqual(ARQUIVO);
  });

  it('arquivo de tamanho errado não vale como voz preparada', async () => {
    vi.stubGlobal('fetch', (url: string) =>
      Promise.resolve(
        url === urlDaConfig(VOZ) ? new Response('{}') : new Response(corpo(ARQUIVO.slice(0, 5000))),
      ),
    );
    const p = motor.prepararVoz(VOZ);
    const falhou = expect(p).rejects.toThrow('download incompleto');
    await vi.advanceTimersByTimeAsync(40000);
    await falhou;
    expect(await cache.match(urlDoModelo(VOZ))).toBeUndefined();
  });

  it('apagar tira o modelo e as partes; conferir enxerga o que está guardado', async () => {
    await motor.prepararVoz(VOZ);
    await cache.put('/voz-parte/teste-voz/0', new Response('resto'));
    await motor.apagarVoz(VOZ);
    expect(cache.itens.size).toBe(0);
    expect(motor.estadoDaVoz(VOZ.id)).toEqual({ estado: 'ausente' });
  });
});
