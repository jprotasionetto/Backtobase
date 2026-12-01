/**
 * A porta do app: quem pode entrar nas telas do grupo (app) e para onde vai quem não pode.
 * Função pura (sem React) para ser testada; quem aplica é o layout do app, /entrar,
 * /auth/callback e /boas-vindas.
 */

export interface SituacaoPorta {
  /** NEXT_PUBLIC_EXIGIR_CADASTRO diferente de 'false'. */
  exigirCadastro: boolean;
  /** Tem sessão (entrou por código, Google ou Apple). */
  temSessao: boolean;
  /** O perfil tem nome completo e CPF (cadastro_concluido_em preenchido). */
  cadastroConcluido: boolean;
  /** O perfil tem data de início do plano. */
  temPlano: boolean;
  /** Rota pedida, com a busca ("/leitura?dia=3"). */
  rota: string;
}

export type DecisaoPorta =
  | { acao: 'entrar' }
  | { acao: 'aberta' }
  | { acao: 'ir'; motivo: 'sem-sessao' | 'sem-cadastro' | 'sem-plano'; destino: string };

/**
 * Telas do grupo (app) que abririam sem conta mesmo com a porta ligada. Hoje nenhuma:
 * ninguém conhece o app sem cadastro. (As páginas públicas ficam fora do grupo.)
 */
export const ROTAS_ABERTAS: readonly string[] = [];

export const ROTA_ENTRAR = '/entrar';
export const ROTA_CADASTRO = '/boas-vindas';
const PADRAO = '/hoje';

/** Só caminhos internos servem de retorno (nada de "//site.com" nem "https://..."). */
export function retornoSeguro(voltar: string | null | undefined, padrao = PADRAO): string {
  if (!voltar || !voltar.startsWith('/') || voltar.startsWith('//') || voltar.includes('\\'))
    return padrao;
  return voltar;
}

const comVolta = (base: string, rota: string) =>
  rota === PADRAO || !rota ? base : `${base}?voltar=${encodeURIComponent(rota)}`;

const caminho = (rota: string) => rota.split(/[?#]/)[0] ?? rota;
const ehAberta = (rota: string) =>
  ROTAS_ABERTAS.some((r) => caminho(rota) === r || caminho(rota).startsWith(`${r}/`));

/** Decide o que fazer com quem pede uma tela do app. */
export function decidirPorta(s: SituacaoPorta): DecisaoPorta {
  const rota = retornoSeguro(s.rota);
  if (!s.exigirCadastro) {
    // App sem conta, como antes: só falta escolher a data de início.
    return s.temPlano
      ? { acao: 'entrar' }
      : { acao: 'ir', motivo: 'sem-plano', destino: ROTA_CADASTRO };
  }
  if (ehAberta(rota) && !(s.temSessao && s.cadastroConcluido && s.temPlano))
    return s.temSessao && !s.cadastroConcluido
      ? { acao: 'ir', motivo: 'sem-cadastro', destino: comVolta(ROTA_CADASTRO, rota) }
      : { acao: 'aberta' };
  if (!s.temSessao)
    return { acao: 'ir', motivo: 'sem-sessao', destino: comVolta(ROTA_ENTRAR, rota) };
  if (!s.cadastroConcluido)
    return { acao: 'ir', motivo: 'sem-cadastro', destino: comVolta(ROTA_CADASTRO, rota) };
  if (!s.temPlano)
    return { acao: 'ir', motivo: 'sem-plano', destino: comVolta(ROTA_CADASTRO, rota) };
  return { acao: 'entrar' };
}

/**
 * Depois de entrar (código, Google, Apple ou link): para onde a pessoa vai.
 * Com a porta ligada, quem ainda não concluiu o cadastro passa por ele antes de qualquer tela.
 */
export function destinoDepoisDeEntrar(
  s: Pick<SituacaoPorta, 'exigirCadastro' | 'cadastroConcluido' | 'temPlano'>,
  voltar: string | null | undefined,
): string {
  const rota = retornoSeguro(voltar);
  if (s.exigirCadastro ? !s.cadastroConcluido || !s.temPlano : !s.temPlano)
    return comVolta(ROTA_CADASTRO, rota);
  return rota;
}
