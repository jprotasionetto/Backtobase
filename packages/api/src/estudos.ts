import type { ClienteBB } from './cliente.ts';
import { ErroBB, falhar } from './erros.ts';

export type TipoEstudo = 'dia' | 'passagem';

export interface Estudo {
  texto: string;
  modelo: string | null;
  criado_em: string | null;
}

/** Lê um estudo já pronto (null se ainda não existe ou está sendo escrito). */
export async function lerEstudo(
  c: ClienteBB,
  tipo: TipoEstudo,
  id: number | string,
): Promise<Estudo | null> {
  const q =
    tipo === 'dia'
      ? c.from('estudos_plano').select('texto, modelo, criado_em, status').eq('dia', Number(id))
      : c.from('estudos_passagem').select('texto, modelo, criado_em, status').eq('id', String(id));
  const { data, error } = await q.maybeSingle();
  if (error) falhar('carregar o estudo', error);
  if (!data || data.status !== 'pronto' || !data.texto) return null;
  return { texto: data.texto, modelo: data.modelo, criado_em: data.criado_em };
}

/** Eventos enviados pela Edge Function gerar-estudo (SSE, uma linha "data: {json}" por evento). */
export type EventoEstudo =
  | { tipo: 'texto'; delta: string }
  | { tipo: 'aguardando' }
  /** Outro modelo assumiu: apagar o texto parcial mostrado. */
  | { tipo: 'reinicio' }
  | { tipo: 'pronto'; texto: string; modelo: string | null }
  | { tipo: 'erro'; mensagem: string; codigo: string };

export interface OpcoesGerar {
  /** Recebe o texto acumulado enquanto é escrito. */
  aoEscrever?: (textoAteAgora: string) => void;
  sinal?: AbortSignal;
  /** Expo: passar o fetch de 'expo/fetch', que suporta streaming. */
  fetchFn?: typeof fetch;
}

/** Interpreta um corpo SSE incrementalmente. Exportado para testes. */
export async function* lerEventosSSE(
  corpo: ReadableStream<Uint8Array>,
): AsyncGenerator<EventoEstudo> {
  const leitor = corpo.getReader();
  const dec = new TextDecoder();
  let buffer = '';
  for (;;) {
    const { value, done } = await leitor.read();
    if (value) buffer += dec.decode(value, { stream: true });
    let fim: number;
    while ((fim = buffer.indexOf('\n\n')) >= 0) {
      const bloco = buffer.slice(0, fim);
      buffer = buffer.slice(fim + 2);
      const dados = bloco
        .split('\n')
        .filter((l) => l.startsWith('data:'))
        .map((l) => l.slice(5).trimStart())
        .join('\n');
      if (dados) yield JSON.parse(dados) as EventoEstudo;
    }
    if (done) return;
  }
}

/**
 * Pede o estudo à Edge Function. Se já existe, volta na hora; se não, chega em streaming.
 * Nunca regenera um estudo pronto (a função e o banco garantem).
 */
export async function gerarEstudo(
  c: ClienteBB,
  url: string,
  tipo: TipoEstudo,
  id: number | string,
  o: OpcoesGerar = {},
): Promise<Estudo> {
  const { data } = await c.auth.getSession();
  const token = data.session?.access_token;
  if (!token) throw new ErroBB('Entre na sua conta para preparar o estudo.', 'sem_sessao');
  const f = o.fetchFn ?? fetch;
  let resp: Response;
  try {
    resp = await f(`${url}/functions/v1/gerar-estudo`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
        Accept: 'text/event-stream',
      },
      body: JSON.stringify({ tipo, id }),
      ...(o.sinal ? { signal: o.sinal } : {}),
    });
  } catch (e) {
    throw new ErroBB(
      'Sem conexão agora. O estudo fica para quando a internet voltar.',
      'offline',
      e,
    );
  }
  const tipoConteudo = resp.headers.get('content-type') ?? '';
  if (!resp.ok || !resp.body || !tipoConteudo.includes('text/event-stream')) {
    const corpo = (await resp.json().catch(() => null)) as {
      mensagem?: string;
      codigo?: string;
      texto?: string;
      modelo?: string;
      criado_em?: string;
    } | null;
    if (resp.ok && corpo?.texto)
      return {
        texto: corpo.texto,
        modelo: corpo.modelo ?? null,
        criado_em: corpo.criado_em ?? null,
      };
    throw new ErroBB(
      corpo?.mensagem ?? 'Não deu para preparar o estudo agora. Tente de novo.',
      corpo?.codigo ?? String(resp.status),
    );
  }
  let acumulado = '';
  for await (const ev of lerEventosSSE(resp.body)) {
    if (ev.tipo === 'texto') {
      acumulado += ev.delta;
      o.aoEscrever?.(acumulado);
    } else if (ev.tipo === 'reinicio') {
      acumulado = '';
      o.aoEscrever?.(acumulado);
    } else if (ev.tipo === 'pronto') {
      return { texto: ev.texto, modelo: ev.modelo, criado_em: new Date().toISOString() };
    } else if (ev.tipo === 'erro') {
      throw new ErroBB(ev.mensagem, ev.codigo);
    }
  }
  throw new ErroBB('A conexão caiu no meio do estudo. Tente de novo.', 'interrompido');
}

/** Linha da tabela estudos (um por dia): texto revisado e áudio do dia. Leitura pública. */
export interface EstudoDia {
  texto: string | null;
  url_audio: string | null;
}

export async function lerEstudoDia(c: ClienteBB, dia: number): Promise<EstudoDia | null> {
  const { data, error } = await c
    .from('estudos')
    .select('texto, url_audio')
    .eq('dia', dia)
    .maybeSingle();
  if (error) falhar('carregar o estudo', error);
  return data;
}

/** Grava texto e/ou áudio do dia. Só funciona para administradores (RLS). */
export async function salvarEstudoDia(c: ClienteBB, dia: number, e: EstudoDia): Promise<void> {
  const { error } = await c
    .from('estudos')
    .upsert({ dia, texto: e.texto?.trim() || null, url_audio: e.url_audio?.trim() || null });
  if (error) falhar('salvar o estudo', error);
}

/** true quando o usuário logado é administrador. */
export async function souAdmin(c: ClienteBB): Promise<boolean> {
  const { data, error } = await c.rpc('eh_admin');
  if (error) return false;
  return data === true;
}
