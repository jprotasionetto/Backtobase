'use client';

import { useSyncExternalStore } from 'react';
import { CACHE_VOZES, urlDaConfig, urlDoModelo, VOZES_NATURAIS, type VozNatural } from './catalogo';
import { fatorTempoReal } from './fila';
import { corrigirFonemas, fonemasParaIds, juntarEncontros, montarFrases } from './fonemas';
import { juntarFrases, normalizarPico, pcmParaWav } from './som';
import { esperaDaTentativa, pontoDeRetomada, TAMANHO_DA_PARTE } from './preparo';
import { dividirEmOracoes, normalizarParaFala } from './texto';

/** Onde está o modelo de cada voz neste aparelho. */
export type EstadoVoz =
  | { estado: 'ausente' }
  | { estado: 'baixando'; pct: number }
  | { estado: 'pronta' }
  | { estado: 'erro' };

const AUSENTE: EstadoVoz = { estado: 'ausente' };
let estados: Record<string, EstadoVoz> = {};
let conferido = false;
let motorFalhou = false;
const ouvintes = new Set<() => void>();
const VAZIO: Record<string, EstadoVoz> = {};

function definir(id: string, e: EstadoVoz) {
  estados = { ...estados, [id]: e };
  ouvintes.forEach((f) => f());
}
const assinar = (f: () => void) => {
  ouvintes.add(f);
  return () => {
    ouvintes.delete(f);
  };
};
/** Avisa quando o estado de alguma voz muda (preparo, erro, motor indisponível). */
export const aoMudarVozesNaturais = assinar;
export const estadoDaVoz = (id: string): EstadoVoz => estados[id] ?? AUSENTE;
export const vozNaturalPronta = (id: string) => estadoDaVoz(id).estado === 'pronta';

/** O navegador consegue rodar a voz natural? (WebAssembly, Web Worker e Cache Storage.) */
export function naturalSuportada(): boolean {
  return (
    !motorFalhou &&
    typeof window !== 'undefined' &&
    typeof Worker !== 'undefined' &&
    typeof WebAssembly === 'object' &&
    'caches' in window
  );
}

/** Estados das vozes para a tela (atualiza sozinho durante o preparo). */
export function useVozesNaturais(): Record<string, EstadoVoz> {
  return useSyncExternalStore(
    assinar,
    () => estados,
    () => VAZIO,
  );
}

/** Olha no aparelho quais vozes já estão preparadas. Não baixa nada. */
export async function conferirVozes(): Promise<void> {
  if (!naturalSuportada()) return;
  try {
    const cache = await caches.open(CACHE_VOZES);
    await Promise.all(
      VOZES_NATURAIS.map(async (v) => {
        const [modelo, config] = await Promise.all([
          cache.match(urlDoModelo(v)),
          cache.match(urlDaConfig(v)),
        ]);
        const atual = estadoDaVoz(v.id).estado;
        if (modelo && config) {
          pedirPersistencia();
          if (atual !== 'pronta') definir(v.id, { estado: 'pronta' });
        } else if (atual === 'pronta') definir(v.id, AUSENTE);
      }),
    );
  } catch {
    /* sem Cache Storage (navegação privada): as vozes ficam como ausentes */
  }
  conferido = true;
}
export const vozesConferidas = () => conferido;

/** Pede ao navegador para não apagar as vozes quando faltar espaço (uma vez por sessão). */
let persistenciaPedida = false;
function pedirPersistencia() {
  if (persistenciaPedida) return;
  persistenciaPedida = true;
  try {
    void navigator.storage?.persist?.().catch(() => false);
  } catch {
    /* navegador sem a API: segue sem */
  }
}

/** Onde cada parte de um download em curso fica guardada (mesmo cache dos modelos). */
const urlDaParte = (v: VozNatural, n: number) => `/voz-parte/${v.id}/${n}`;

async function apagarPartes(cache: Cache, v: VozNatural) {
  const prefixo = urlDaParte(v, 0).slice(0, -1);
  const chaves = await cache.keys();
  await Promise.all(
    chaves.filter((c) => new URL(c.url).pathname.startsWith(prefixo)).map((c) => cache.delete(c)),
  );
}

/**
 * Uma tentativa de download do modelo. O que chega vai sendo guardado em partes: se a rede cair
 * (ou o app fechar), a tentativa seguinte pede só o que falta (cabeçalho Range).
 */
async function baixarUmaVez(v: VozNatural, aoAvancar: (pct: number) => void): Promise<void> {
  const cache = await caches.open(CACHE_VOZES);
  const config = await fetch(urlDaConfig(v));
  if (!config.ok) throw new Error(`config ${config.status}`);
  const textoConfig = await config.text();
  JSON.parse(textoConfig); // resposta que não é JSON (página de erro) não entra no cache

  let partes: Blob[] = [];
  for (let n = 0; ; n++) {
    const r = await cache.match(urlDaParte(v, n));
    if (!r) break;
    partes.push(await r.blob());
  }
  let recebido = pontoDeRetomada(
    partes.map((p) => p.size),
    v.bytes,
  );
  const recomecar = async () => {
    await apagarPartes(cache, v);
    partes = [];
    recebido = 0;
  };
  if (!recebido && partes.length) await recomecar();

  let resposta: Response | null = null;
  if (recebido) {
    // Servidor ou navegador que não aceita continuar (sem 206): começa do zero.
    resposta = await fetch(urlDoModelo(v), { headers: { Range: `bytes=${recebido}-` } }).catch(
      () => null,
    );
    if (resposta?.status !== 206) {
      await resposta?.body?.cancel().catch(() => undefined);
      resposta = null;
      await recomecar();
    }
  }
  resposta ??= await fetch(urlDoModelo(v));
  if (!resposta.ok || !resposta.body) throw new Error(`modelo ${resposta.status}`);

  aoAvancar(Math.min(99, Math.floor((recebido / v.bytes) * 100)));
  const leitor = resposta.body.getReader();
  let pendente: Uint8Array<ArrayBuffer>[] = [];
  let tamanhoPendente = 0;
  for (;;) {
    const { done, value } = await leitor.read();
    if (done) break;
    pendente.push(value);
    tamanhoPendente += value.length;
    recebido += value.length;
    if (recebido > v.bytes) break;
    if (tamanhoPendente >= TAMANHO_DA_PARTE) {
      const parte = new Blob(pendente, { type: 'application/octet-stream' });
      // Falta de espaço ao guardar a parte não impede o download: só não dá para retomar.
      await cache.put(urlDaParte(v, partes.length), new Response(parte)).catch(() => undefined);
      partes.push(parte);
      pendente = [];
      tamanhoPendente = 0;
    }
    aoAvancar(Math.min(99, Math.floor((recebido / v.bytes) * 100)));
  }
  // Arquivo diferente do esperado não vale como voz preparada: o tamanho tem de ser exatamente
  // o do catálogo (a revisão é fixa, então o arquivo não muda).
  if (recebido > v.bytes) {
    await leitor.cancel().catch(() => undefined);
    await recomecar();
    throw new Error('download maior que o esperado');
  }
  if (recebido !== v.bytes) throw new Error('download incompleto');
  const modelo = new Blob([...partes, ...pendente], { type: 'application/octet-stream' });
  await cache.put(
    urlDaConfig(v),
    new Response(textoConfig, { headers: { 'content-type': 'application/json' } }),
  );
  await cache.put(
    urlDoModelo(v),
    new Response(modelo, {
      headers: {
        'content-type': 'application/octet-stream',
        'content-length': String(modelo.size),
      },
    }),
  );
  await apagarPartes(cache, v);
}

/** Espera `ms`, ou menos se a internet voltar antes. */
function esperar(ms: number): Promise<void> {
  return new Promise((ok) => {
    const fim = () => {
      clearTimeout(prazo);
      window.removeEventListener('online', fim);
      ok();
    };
    const prazo = setTimeout(fim, ms);
    window.addEventListener('online', fim);
  });
}

const preparando = new Map<string, Promise<void>>();
let ouvindoAVolta = false;

/** Quando a internet volta, tenta de novo as vozes que não deu para preparar. */
function tentarQuandoVoltar() {
  if (ouvindoAVolta) return;
  ouvindoAVolta = true;
  window.addEventListener('online', () => {
    for (const v of VOZES_NATURAIS)
      if (estadoDaVoz(v.id).estado === 'erro') void prepararVoz(v).catch(() => undefined);
  });
}

/**
 * Deixa a voz pronta no aparelho, sozinha: baixa o modelo (do Hugging Face), mostrando o
 * progresso, retoma de onde parou se a rede cair e tenta de novo algumas vezes. Se não der,
 * a voz fica em "erro" (a leitura segue pela voz do aparelho) e uma nova tentativa acontece
 * quando a internet voltar ou quando a pessoa ouvir de novo.
 */
export function prepararVoz(v: VozNatural): Promise<void> {
  if (vozNaturalPronta(v.id)) return Promise.resolve();
  const emCurso = preparando.get(v.id);
  if (emCurso) return emCurso;
  const p = (async () => {
    let pct = 0;
    definir(v.id, { estado: 'baixando', pct });
    try {
      for (let falhas = 0; ;) {
        try {
          await baixarUmaVez(v, (novo) => {
            if (novo === pct) return;
            pct = novo;
            definir(v.id, { estado: 'baixando', pct });
          });
          break;
        } catch (e) {
          const espera = esperaDaTentativa(++falhas);
          if (espera === null) throw e;
          await esperar(espera);
        }
      }
      pedirPersistencia();
      definir(v.id, { estado: 'pronta' });
    } catch (e) {
      definir(v.id, { estado: 'erro' });
      tentarQuandoVoltar();
      throw e;
    } finally {
      preparando.delete(v.id);
    }
  })();
  preparando.set(v.id, p);
  return p;
}

/** Apaga o modelo do aparelho (libera cerca de 60 MB). */
export async function apagarVoz(v: VozNatural): Promise<void> {
  try {
    const cache = await caches.open(CACHE_VOZES);
    await Promise.all([cache.delete(urlDoModelo(v)), cache.delete(urlDaConfig(v))]);
    await apagarPartes(cache, v);
  } finally {
    definir(v.id, AUSENTE);
  }
}

/* ---------- conversa com o worker (public/voz/motor.js) */
interface ConfigDoModelo {
  taxa: number;
  espeak: string;
  mapa: Record<string, number[]>;
  encontros: string[][];
}
interface Resposta {
  id: number;
  ok: boolean;
  resultado?: unknown;
  ms?: number;
  erro?: string;
}
/** Tempo máximo de espera por uma resposta do worker (carregar o modelo ou gerar um trecho). */
const PRAZO_DO_MOTOR = 90_000;
let worker: Worker | null = null;
let proximo = 1;
const pendentes = new Map<
  number,
  { ok: (r: { resultado: unknown; ms: number }) => void; erro: (e: Error) => void }
>();

function falhar(e: Error) {
  motorFalhou = true;
  pendentes.forEach((p) => p.erro(e));
  pendentes.clear();
  worker?.terminate();
  worker = null;
  ouvintes.forEach((f) => f());
}

function abrirWorker(): Worker {
  if (worker) return worker;
  const w = new Worker('/voz/motor.js', { type: 'module' });
  w.onmessage = (ev: MessageEvent<Resposta>) => {
    const p = pendentes.get(ev.data.id);
    if (!p) return;
    pendentes.delete(ev.data.id);
    if (ev.data.ok) p.ok({ resultado: ev.data.resultado, ms: ev.data.ms ?? 0 });
    else p.erro(new Error(ev.data.erro ?? 'erro no motor de voz'));
  };
  // Worker que não carrega (navegador antigo, WebAssembly bloqueado): não tenta de novo.
  w.onerror = () => falhar(new Error('o motor de voz não carregou'));
  worker = w;
  return w;
}

function pedir<T>(tipo: string, dados: unknown): Promise<{ resultado: T; ms: number }> {
  return new Promise((ok, erro) => {
    let w: Worker;
    try {
      w = abrirWorker();
    } catch (e) {
      falhar(e instanceof Error ? e : new Error(String(e)));
      return erro(e instanceof Error ? e : new Error(String(e)));
    }
    const id = proximo++;
    // Worker que morre sem avisar (falta de memória num aparelho fraco) não pode deixar o áudio
    // esperando para sempre: passado o prazo, o motor é dado como indisponível.
    const prazo = setTimeout(() => {
      if (pendentes.has(id)) falhar(new Error('o motor de voz não respondeu'));
    }, PRAZO_DO_MOTOR);
    pendentes.set(id, {
      ok: (r) => {
        clearTimeout(prazo);
        ok({ resultado: r.resultado as T, ms: r.ms });
      },
      erro: (e) => {
        clearTimeout(prazo);
        erro(e);
      },
    });
    w.postMessage({ id, tipo, dados });
  });
}

const pedidoDeCarga = (voz: VozNatural) => ({
  voz: { id: voz.id, urlModelo: urlDoModelo(voz), urlConfig: urlDaConfig(voz) },
  cache: CACHE_VOZES,
});

/** Deixa o motor e o modelo carregados antes de a pessoa tocar em "Tocar" (voz já preparada). */
export function aquecerVoz(voz: VozNatural): void {
  if (!naturalSuportada() || !vozNaturalPronta(voz.id)) return;
  void pedir('carregar', pedidoDeCarga(voz)).catch(() => undefined);
}

export interface Fala {
  /** WAV mono de 16 bits. */
  wav: Blob;
  /** As amostras (para medir e para os testes). */
  pcm: Float32Array;
  taxa: number;
  segundos: number;
  /** Tempo de máquina gasto (fonemas e modelo), sem contar a carga do modelo. */
  ms: number;
  /** ms / duração: menor que 1 é mais rápido que a fala. */
  fator: number;
}

/** Texto para áudio com uma voz já preparada. Rejeita se o motor ou o modelo falharem. */
export async function sintetizar(texto: string, voz: VozNatural): Promise<Fala> {
  const oracoes = dividirEmOracoes(normalizarParaFala(texto, voz.idioma));
  const { resultado: config } = await pedir<ConfigDoModelo>('carregar', pedidoDeCarga(voz));
  if (!oracoes.length) {
    const pcm = new Float32Array(Math.round(config.taxa * 0.2));
    return {
      wav: new Blob([pcmParaWav(pcm, config.taxa)], { type: 'audio/wav' }),
      pcm,
      taxa: config.taxa,
      segundos: 0.2,
      ms: 0,
      fator: 0,
    };
  }
  const f = await pedir<string[]>('fonemas', {
    espeak: config.espeak,
    // O sinal vai junto: o espeak-ng lê "e," (conjunção) diferente de "e" sozinho no fim da frase.
    oracoes: oracoes.map((o) => o.texto + o.fim),
  });
  const frases = montarFrases(
    oracoes.map((o, i) => ({
      fonemas: corrigirFonemas(f.resultado[i] ?? '', config.espeak),
      fim: o.fim,
    })),
  ).map((frase) => fonemasParaIds(juntarEncontros(frase, config.encontros), config.mapa));
  const som = await pedir<Float32Array[]>('inferir', { vozId: voz.id, frases });
  const pcm = juntarFrases(
    som.resultado.map((p) => normalizarPico(p)),
    config.taxa,
  );
  const segundos = pcm.length / config.taxa;
  const ms = f.ms + som.ms;
  // Para diagnóstico e para os testes de navegador: quanto tempo levou cada síntese.
  window.dispatchEvent(
    new CustomEvent('bb-voz-medida', { detail: { voz: voz.id, ms, segundos, texto } }),
  );
  return {
    wav: new Blob([pcmParaWav(pcm, config.taxa)], { type: 'audio/wav' }),
    pcm,
    taxa: config.taxa,
    segundos,
    ms,
    fator: fatorTempoReal(ms, segundos),
  };
}
