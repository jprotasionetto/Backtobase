/**
 * Regras de quando preparar a voz natural sozinha (sem a pessoa pedir) e de quem fala cada trecho
 * enquanto ela não está pronta. Só lógica, sem navegador: os testes ficam em preparo.test.ts.
 */

/** O que o navegador diz da rede (navigator.connection; não existe no Safari nem no Firefox). */
export interface Conexao {
  type?: string;
  effectiveType?: string;
  saveData?: boolean;
}
/** O que o navegador diz do espaço (navigator.storage.estimate). */
export interface Armazenamento {
  quota?: number;
  usage?: number;
}

export type MotivoDoPreparo =
  | 'ok'
  | 'ja-pronta'
  | 'voz-do-aparelho'
  | 'sem-suporte'
  | 'sem-internet'
  | 'economia-de-dados'
  | 'rede-celular'
  | 'rede-lenta'
  | 'pouco-espaco';

/** Além do modelo, sobra para a montagem do arquivo (as partes e o arquivo final convivem um instante). */
export const FOLGA_DE_ESPACO = 50 * 1024 * 1024;
/** Espaço livre mínimo para preparar uma voz sozinha: duas vezes o modelo e a folga. */
export const espacoNecessario = (bytes: number) => bytes * 2 + FOLGA_DE_ESPACO;

const REDES_LENTAS = new Set(['slow-2g', '2g', '3g']);

/**
 * Preparar a voz padrão sozinha, com o app aberto e ocioso? Só quando não gasta o plano de dados
 * de ninguém nem enche o aparelho: sem economia de dados, fora da rede celular e com espaço.
 * Navegador que não informa a rede (Safari, Firefox) conta como liberado.
 */
export function decidirPreparoAntecipado(e: {
  /** A pessoa quer a voz natural (não escolheu a voz do aparelho)? */
  querNatural: boolean;
  /** O navegador roda a voz natural? */
  suportada: boolean;
  /** A voz já está no aparelho? */
  pronta: boolean;
  online: boolean;
  conexao: Conexao | null | undefined;
  armazenamento: Armazenamento | null | undefined;
  /** Tamanho do modelo. */
  bytes: number;
}): { preparar: boolean; motivo: MotivoDoPreparo } {
  const nao = (motivo: MotivoDoPreparo) => ({ preparar: false, motivo });
  if (!e.suportada) return nao('sem-suporte');
  if (!e.querNatural) return nao('voz-do-aparelho');
  if (e.pronta) return nao('ja-pronta');
  if (!e.online) return nao('sem-internet');
  const c = e.conexao;
  if (c?.saveData) return nao('economia-de-dados');
  if (c?.type === 'cellular') return nao('rede-celular');
  if (c?.effectiveType && REDES_LENTAS.has(c.effectiveType)) return nao('rede-lenta');
  const a = e.armazenamento;
  if (
    typeof a?.quota === 'number' &&
    a.quota > 0 &&
    a.quota - (a.usage ?? 0) < espacoNecessario(e.bytes)
  )
    return nao('pouco-espaco');
  return { preparar: true, motivo: 'ok' };
}

/** Esperas entre as tentativas de download, em milissegundos. */
export const ESPERAS_DAS_TENTATIVAS = [2_000, 8_000, 30_000] as const;
/** Quanto esperar antes da tentativa seguinte; null = desiste por agora (tenta de novo depois). */
export function esperaDaTentativa(falhas: number): number | null {
  return ESPERAS_DAS_TENTATIVAS[falhas - 1] ?? null;
}

export type QuemFala = 'natural' | 'aparelho' | 'esperar';

/**
 * Quem fala o trecho que vai começar agora.
 * - A voz natural ainda não está no aparelho: fala a voz do aparelho, sem esperar.
 * - Ela ficou pronta no meio da leitura: a voz do aparelho segue até o áudio do trecho seguinte
 *   estar gerado, e aí a leitura passa para a voz natural, sem recomeçar e sem silêncio.
 * - Leitura que já começa com a voz pronta: voz natural desde o primeiro trecho.
 * - Sem voz do aparelho: espera a voz natural ficar pronta.
 */
export function quemFalaOTrecho(e: {
  /** A pessoa quer a voz natural e o motor não falhou nesta sessão. */
  querNatural: boolean;
  /** O modelo da voz está no aparelho. */
  pronta: boolean;
  /** O áudio deste trecho já foi gerado pela voz natural. */
  audioPronto: boolean;
  /** A leitura em curso está saindo pela voz do aparelho. */
  vindoDoAparelho: boolean;
  /** O navegador tem voz do aparelho (Web Speech). */
  temVozDoAparelho: boolean;
}): QuemFala {
  if (!e.querNatural) return 'aparelho';
  if (!e.pronta) return e.temVozDoAparelho ? 'aparelho' : 'esperar';
  if (e.audioPronto || !e.vindoDoAparelho || !e.temVozDoAparelho) return 'natural';
  return 'aparelho';
}

/** A porcentagem dita no aviso: de 10 em 10, para o leitor de tela não repetir a cada 1%. */
export const pctDoAviso = (pct: number) => Math.max(0, Math.min(100, Math.floor(pct / 10) * 10));

/** Divide o que já foi recebido em partes guardadas no aparelho, para o download poder continuar. */
export const TAMANHO_DA_PARTE = 4 * 1024 * 1024;

/**
 * De onde retomar um download: soma das partes guardadas. Partes que passam do tamanho do
 * arquivo não servem (arquivo trocado ou cache estragado): recomeça do zero.
 */
export function pontoDeRetomada(partes: number[], total: number): number {
  const soma = partes.reduce((s, n) => s + n, 0);
  return soma > 0 && soma < total ? soma : 0;
}

/** Até quantos trechos à frente a passagem para a voz natural mira. */
export const PASSO_MAXIMO = 6;
/**
 * Na passagem da voz do aparelho para a natural, um trecho por vez é gerado como alvo. Se a
 * leitura passou do alvo antes de ele ficar pronto (aparelho lento, velocidade alta, modelo ainda
 * carregando), o próximo alvo fica mais à frente: tantos trechos quantos a leitura andou durante
 * a geração, mais um.
 */
export function passoDaPassagem(trechoAoPedir: number, trechoAoFicarPronto: number): number {
  return Math.max(1, Math.min(PASSO_MAXIMO, trechoAoFicarPronto - trechoAoPedir + 1));
}
