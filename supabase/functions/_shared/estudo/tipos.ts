import type { TextoLivro } from '@back-to-base/data';

export type TipoEstudo = 'dia' | 'passagem';
export type StatusEstudo = 'gerando' | 'pronto' | 'erro';

export interface LinhaEstudo {
  texto: string | null;
  status: StatusEstudo;
  modelo: string | null;
  reservado_em: string;
  criado_em: string | null;
}

/** Acesso ao banco com service role. */
export interface RepositorioEstudos {
  ler(tipo: TipoEstudo, id: string): Promise<LinhaEstudo | null>;
  /** INSERT com chave única. false = alguém já reservou. */
  reservar(
    tipo: TipoEstudo,
    id: string,
    dados: { titulo: string; refs: string[] },
    userId: string,
  ): Promise<boolean>;
  /** Assume uma reserva vencida ou com erro. false = outro chegou antes ou já ficou pronto. */
  retomar(tipo: TipoEstudo, id: string, userId: string, vencidaAntesDe: string): Promise<boolean>;
  liberar(tipo: TipoEstudo, id: string, userId: string): Promise<void>;
  salvar(tipo: TipoEstudo, id: string, texto: string, modelo: string): Promise<void>;
  marcarErro(tipo: TipoEstudo, id: string, erro: string): Promise<void>;
  consumirGeracao(userId: string, data: string, limite: number): Promise<boolean>;
}

export type EventoGerador =
  | { tipo: 'delta'; texto: string }
  /** Outro modelo assumiu (fallback): descartar o parcial mostrado até aqui. */
  | { tipo: 'reinicio' }
  /** Texto final a salvar e o modelo que o escreveu. */
  | { tipo: 'final'; texto: string; modelo: string };

/** Gera o texto em streaming. Lança ErroGeracao com mensagem em português. */
export interface GeradorTexto {
  gerar(sistema: string, usuario: string, sinal: AbortSignal): AsyncIterable<EventoGerador>;
}

export type CarregarLivro = (usfm: string) => Promise<TextoLivro>;

export class ErroGeracao extends Error {
  constructor(
    message: string,
    readonly codigo: string,
    readonly status = 500,
  ) {
    super(message);
  }
}

export type EventoSSE =
  | { tipo: 'texto'; delta: string }
  | { tipo: 'aguardando' }
  | { tipo: 'reinicio' }
  | { tipo: 'pronto'; texto: string; modelo: string | null }
  | { tipo: 'erro'; mensagem: string; codigo: string };
