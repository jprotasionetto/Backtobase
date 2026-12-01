// Motor da voz natural (roda num Web Worker de módulo, fora da tela).
// Faz só o trabalho pesado: carrega o modelo de voz (Piper, formato ONNX) que o app já guardou no
// Cache Storage, transforma texto em fonemas com o espeak-ng (WebAssembly) e gera o som com o
// onnxruntime-web (WebAssembly). O resto (texto, regras, WAV, fila) fica em lib/voz-natural,
// com testes. Tudo o que este arquivo importa é servido pelo próprio app, em /voz/.
import criarEspeak from './espeak-ng.js';
import * as ort from './ort.wasm.min.js';

const aqui = new URL('./', import.meta.url).href;
ort.env.wasm.wasmPaths = aqui;
// Sem threads: threads em WebAssembly exigem isolamento de origem (COOP/COEP), que o app não usa.
ort.env.wasm.numThreads = 1;

/** No máximo duas vozes na memória (cada uma ocupa perto de 70 MB). */
const MAXIMO_DE_VOZES = 2;
/** id da voz -> { sessao, config } (o Map guarda a ordem de uso). */
const vozes = new Map();
let espeak = null;
let vozDoEspeak = '';

async function abrirEspeak() {
  if (espeak) return espeak;
  const resposta = await fetch(new URL('espeak-ng.data', aqui));
  if (!resposta.ok) throw new Error('dados do espeak-ng: ' + resposta.status);
  const dados = await resposta.arrayBuffer();
  const modulo = await criarEspeak({ getPreloadedPackage: () => dados });
  espeak = { modulo, motor: new modulo.eSpeakNGWorker() };
  return espeak;
}

async function carregar({ voz, cache }) {
  const pronta = vozes.get(voz.id);
  if (pronta) {
    vozes.delete(voz.id);
    vozes.set(voz.id, pronta);
    return pronta.config;
  }
  const guardado = await caches.open(cache);
  const [modelo, config] = await Promise.all([
    guardado.match(voz.urlModelo),
    guardado.match(voz.urlConfig),
  ]);
  if (!modelo || !config) throw new Error('voz não baixada: ' + voz.id);
  const json = await config.json();
  const sessao = await ort.InferenceSession.create(await modelo.arrayBuffer(), {
    executionProviders: ['wasm'],
  });
  await abrirEspeak();
  const dados = {
    sessao,
    config: {
      taxa: json.audio.sample_rate,
      espeak: json.espeak.voice,
      mapa: json.phoneme_id_map,
      encontros: json.vowel_clusters ?? [],
      escalas: [json.inference.noise_scale, json.inference.length_scale, json.inference.noise_w],
      falantes: json.num_speakers ?? 1,
    },
  };
  vozes.set(voz.id, dados);
  while (vozes.size > MAXIMO_DE_VOZES) {
    const [antiga, d] = vozes.entries().next().value;
    vozes.delete(antiga);
    await d.sessao.release?.();
  }
  return dados.config;
}

/** Fonemas de cada oração, como o espeak-ng escreve (IPA com "_" entre os fonemas). */
async function fonemas({ espeak: voz, oracoes }) {
  const { modulo, motor } = await abrirEspeak();
  if (vozDoEspeak !== voz) {
    motor.set_voice(voz);
    vozDoEspeak = voz;
  }
  const texto = new TextDecoder();
  return oracoes.map((oracao) => {
    const ponteiro = motor.convert_to_phonemes(oracao, true).ptr;
    const memoria = modulo.HEAPU8;
    let fim = ponteiro;
    while (memoria[fim]) fim++;
    return texto.decode(memoria.slice(ponteiro, fim));
  });
}

/** Som (PCM) de cada frase, a partir dos números dos fonemas. */
async function inferir({ vozId, frases }) {
  const voz = vozes.get(vozId);
  if (!voz) throw new Error('voz não carregada: ' + vozId);
  const saida = [];
  for (const ids of frases) {
    const entradas = {
      input: new ort.Tensor('int64', BigInt64Array.from(ids, BigInt), [1, ids.length]),
      input_lengths: new ort.Tensor('int64', BigInt64Array.from([BigInt(ids.length)]), [1]),
      scales: new ort.Tensor('float32', Float32Array.from(voz.config.escalas), [3]),
    };
    if (voz.config.falantes > 1)
      entradas.sid = new ort.Tensor('int64', BigInt64Array.from([0n]), [1]);
    const resultado = await voz.sessao.run(entradas);
    saida.push(new Float32Array(resultado.output.data));
  }
  return saida;
}

const TAREFAS = { carregar, fonemas, inferir };
// Uma tarefa por vez: a sessão do modelo não aceita duas inferências ao mesmo tempo.
let fila = Promise.resolve();

self.onmessage = (evento) => {
  const { id, tipo, dados } = evento.data;
  fila = fila.then(async () => {
    const inicio = performance.now();
    try {
      const resultado = await TAREFAS[tipo](dados);
      const transferir = tipo === 'inferir' ? resultado.map((pcm) => pcm.buffer) : [];
      self.postMessage({ id, ok: true, resultado, ms: performance.now() - inicio }, transferir);
    } catch (erro) {
      self.postMessage({ id, ok: false, erro: String(erro?.message ?? erro) });
    }
  });
};
