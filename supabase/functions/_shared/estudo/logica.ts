import {
  blocoDaReferencia,
  citacoesAusentes,
  dataNoFuso,
  diaDoPlano,
  leituraDoDia,
  livroPorAb,
  montarPromptDia,
  montarPromptPassagem,
  parseReferencia,
  posProcessar,
  separarCapId,
  tituloPassagem,
} from '@back-to-base/core';
import { FUSO_PADRAO, passagens } from '@back-to-base/data';
import {
  ErroGeracao,
  type CarregarLivro,
  type EventoSSE,
  type GeradorTexto,
  type RepositorioEstudos,
  type TipoEstudo,
} from './tipos.ts';

export const LIMITE_DIARIO = 10;
/** Reserva sem progresso por mais que isso pode ser assumida por outra requisição. */
export const PRAZO_RESERVA_MS = 3 * 60_000;
const ESPERA_MAX_MS = 150_000;
const INTERVALO_ESPERA_MS = 2_000;

export interface Pedido {
  tipo: TipoEstudo;
  id: string;
}

export interface Dependencias {
  repo: RepositorioEstudos;
  gerador: GeradorTexto;
  carregarLivro: CarregarLivro;
  agora?: () => Date;
  dormir?: (ms: number) => Promise<void>;
  log?: (msg: string, extra?: unknown) => void;
  /** Mantém a geração viva mesmo se o cliente fechar a aba (EdgeRuntime.waitUntil). */
  manterVivo?: (p: Promise<unknown>) => void;
}

/** Valida e normaliza o corpo do pedido. */
export function validarPedido(corpo: unknown): Pedido {
  const c = (corpo ?? {}) as { tipo?: unknown; id?: unknown };
  if (c.tipo === 'dia') {
    const dia = Number(c.id);
    if (!Number.isInteger(dia) || dia < 1 || dia > 365)
      throw new ErroGeracao('Esse dia não existe no plano.', 'pedido_invalido', 400);
    return { tipo: 'dia', id: String(dia) };
  }
  if (c.tipo === 'passagem' && typeof c.id === 'string' && passagens.some((p) => p.id === c.id)) {
    return { tipo: 'passagem', id: c.id };
  }
  throw new ErroGeracao('Pedido de estudo inválido.', 'pedido_invalido', 400);
}

/** Título, referências e texto bíblico do pedido. */
export async function montarConteudo(p: Pedido, carregar: CarregarLivro) {
  if (p.tipo === 'dia') {
    const dia = Number(p.id);
    const blocos: string[] = [];
    for (const cap of diaDoPlano(dia).chs) {
      const { ab, capitulo } = separarCapId(cap);
      const livro = livroPorAb(ab);
      if (!livro) throw new Error(`Livro desconhecido: ${ab}`);
      blocos.push(blocoDaReferencia(await carregar(livro.usfm), { livro, capitulo }));
    }
    const texto = blocos.join('\n\n');
    return {
      titulo: leituraDoDia(dia),
      refs: [leituraDoDia(dia)],
      texto,
      prompt: montarPromptDia(dia, texto),
    };
  }
  const passagem = passagens.find((x) => x.id === p.id);
  if (!passagem) throw new ErroGeracao('Passagem desconhecida.', 'pedido_invalido', 400);
  const blocos: string[] = [];
  for (const [rotulo] of passagem.refs) {
    const ref = parseReferencia(rotulo);
    if (!ref) throw new Error(`Referência inválida: ${rotulo}`);
    blocos.push(blocoDaReferencia(await carregar(ref.livro.usfm), ref));
  }
  const texto = blocos.join('\n\n');
  return {
    titulo: passagem.t,
    refs: passagem.refs.map((r) => r[0]),
    texto,
    prompt: montarPromptPassagem(p.id, texto),
    tituloCompleto: tituloPassagem(passagem),
  };
}

export type Resultado =
  | { tipo: 'json'; status: number; corpo: Record<string, unknown> }
  | { tipo: 'stream'; eventos: AsyncIterable<EventoSSE> };

function erroJson(e: ErroGeracao): Resultado {
  return { tipo: 'json', status: e.status, corpo: { mensagem: e.message, codigo: e.codigo } };
}

/**
 * Fluxo do gerar-estudo:
 * 1. já pronto -> devolve; 2. reserva (INSERT único) ou espera quem reservou;
 * 3. monta texto e prompt; 4. streaming; 5. pós-processa e salva (imutável dali em diante).
 */
export async function atenderPedido(
  corpo: unknown,
  userId: string,
  deps: Dependencias,
): Promise<Resultado> {
  const agora = deps.agora ?? (() => new Date());
  const dormir = deps.dormir ?? ((ms: number) => new Promise((r) => setTimeout(r, ms)));
  const log = deps.log ?? (() => undefined);
  let pedido: Pedido;
  try {
    pedido = validarPedido(corpo);
  } catch (e) {
    if (e instanceof ErroGeracao) return erroJson(e);
    throw e;
  }
  const { repo } = deps;

  const existente = await repo.ler(pedido.tipo, pedido.id);
  if (existente?.status === 'pronto' && existente.texto) {
    return {
      tipo: 'json',
      status: 200,
      corpo: { texto: existente.texto, modelo: existente.modelo, criado_em: existente.criado_em },
    };
  }

  const conteudo = await montarConteudo(pedido, deps.carregarLivro);
  const vencida = new Date(agora().getTime() - PRAZO_RESERVA_MS).toISOString();

  let minha: boolean;
  if (!existente) {
    minha = await repo.reservar(
      pedido.tipo,
      pedido.id,
      { titulo: conteudo.titulo, refs: conteudo.refs },
      userId,
    );
  } else {
    // Reserva com erro ou vencida pode ser retomada; senão, alguém está escrevendo agora.
    minha =
      existente.status === 'erro' || existente.reservado_em < vencida
        ? await repo.retomar(pedido.tipo, pedido.id, userId, vencida)
        : false;
  }

  if (!minha) return { tipo: 'stream', eventos: esperar(pedido, deps.repo, dormir, agora) };

  if (!(await repo.consumirGeracao(userId, dataNoFuso(agora(), FUSO_PADRAO), LIMITE_DIARIO))) {
    await repo.liberar(pedido.tipo, pedido.id, userId);
    return erroJson(
      new ErroGeracao(
        `Você já preparou ${LIMITE_DIARIO} estudos hoje. Amanhã tem mais.`,
        'limite_diario',
        429,
      ),
    );
  }

  return {
    tipo: 'stream',
    eventos: gerarEmStreaming(pedido, conteudo.prompt, conteudo.texto, deps, log),
  };
}

async function* esperar(
  p: Pedido,
  repo: RepositorioEstudos,
  dormir: (ms: number) => Promise<void>,
  agora: () => Date,
): AsyncGenerator<EventoSSE> {
  yield { tipo: 'aguardando' };
  const inicio = agora().getTime();
  while (agora().getTime() - inicio < ESPERA_MAX_MS) {
    await dormir(INTERVALO_ESPERA_MS);
    const linha = await repo.ler(p.tipo, p.id);
    if (linha?.status === 'pronto' && linha.texto) {
      yield { tipo: 'pronto', texto: linha.texto, modelo: linha.modelo };
      return;
    }
    if (!linha || linha.status === 'erro') break;
  }
  yield {
    tipo: 'erro',
    mensagem: 'O estudo está demorando mais que o normal. Tente de novo em instantes.',
    codigo: 'espera_esgotada',
  };
}

/**
 * A geração roda numa tarefa própria (mantida viva pelo runtime) e alimenta uma fila.
 * Se o cliente sair no meio, o estudo termina e é salvo do mesmo jeito.
 */
function gerarEmStreaming(
  p: Pedido,
  prompt: { sistema: string; usuario: string },
  textoFonte: string,
  deps: Dependencias,
  log: (msg: string, extra?: unknown) => void,
): AsyncIterable<EventoSSE> {
  const fila: EventoSSE[] = [];
  const sinal: { acordar: (() => void) | null } = { acordar: null };
  let fim = false;
  const empurrar = (e: EventoSSE) => {
    fila.push(e);
    sinal.acordar?.();
  };

  const tarefa = (async () => {
    let final: { texto: string; modelo: string } | null = null;
    try {
      for await (const ev of deps.gerador.gerar(
        prompt.sistema,
        prompt.usuario,
        new AbortController().signal,
      )) {
        if (ev.tipo === 'delta') empurrar({ tipo: 'texto', delta: ev.texto });
        else if (ev.tipo === 'reinicio') empurrar({ tipo: 'reinicio' });
        else final = ev;
      }
      if (!final) throw new ErroGeracao('O estudo veio incompleto. Tente de novo.', 'incompleto');
      const texto = posProcessar(final.texto);
      if (texto.length < 200)
        throw new ErroGeracao('O estudo veio incompleto. Tente de novo.', 'incompleto');
      const ausentes = citacoesAusentes(texto, textoFonte);
      if (ausentes.length)
        log('Citações da seção 1 não encontradas literalmente no texto', { ...p, ausentes });
      await deps.repo.salvar(p.tipo, p.id, texto, final.modelo);
      empurrar({ tipo: 'pronto', texto, modelo: final.modelo });
    } catch (e) {
      const erro =
        e instanceof ErroGeracao
          ? e
          : new ErroGeracao('Não deu para preparar o estudo agora. Tente de novo.', 'falha');
      log('Falha ao gerar estudo', { ...p, erro: String(e) });
      await deps.repo.marcarErro(p.tipo, p.id, String(e).slice(0, 500)).catch(() => undefined);
      empurrar({ tipo: 'erro', mensagem: erro.message, codigo: erro.codigo });
    } finally {
      fim = true;
      sinal.acordar?.();
    }
  })();
  deps.manterVivo?.(tarefa);

  return {
    async *[Symbol.asyncIterator]() {
      for (;;) {
        while (fila.length) {
          const e = fila.shift() as EventoSSE;
          yield e;
          if (e.tipo === 'pronto' || e.tipo === 'erro') return;
        }
        if (fim) return;
        await new Promise<void>((r) => (sinal.acordar = r));
        sinal.acordar = null;
      }
    },
  };
}

/** Converte o resultado em Response HTTP (SSE ou JSON), com CORS. */
export function paraResponse(r: Resultado, cors: Record<string, string>): Response {
  if (r.tipo === 'json') {
    return new Response(JSON.stringify(r.corpo), {
      status: r.status,
      headers: { ...cors, 'Content-Type': 'application/json; charset=utf-8' },
    });
  }
  const enc = new TextEncoder();
  const corpo = new ReadableStream<Uint8Array>({
    async start(controle) {
      try {
        for await (const e of r.eventos) {
          try {
            controle.enqueue(enc.encode(`data: ${JSON.stringify(e)}\n\n`));
          } catch {
            // Cliente saiu; a geração continua na tarefa de fundo.
          }
        }
      } finally {
        try {
          controle.close();
        } catch {
          /* já fechado */
        }
      }
    },
  });
  return new Response(corpo, {
    headers: {
      ...cors,
      'Content-Type': 'text/event-stream; charset=utf-8',
      'Cache-Control': 'no-cache',
      'X-Accel-Buffering': 'no',
    },
  });
}
