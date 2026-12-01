import type { Chave, Tradutor } from '@/lib/i18n';
import type { ErroAuth } from './acesso';

export const SENHA_MINIMO = 8;
/** O Supabase (bcrypt) só considera os primeiros 72 bytes. */
export const SENHA_MAXIMO = 72;

/** Marca, nesta aba, que a pessoa chegou pelo link de "esqueci a senha". */
export const CHAVE_RECUPERACAO = 'bb-recuperacao';
/** Marca que a senha acabou de ser salva (a Conta mostra a confirmação). */
export const CHAVE_SENHA_SALVA = 'bb-senha-salva';
export function marcarNaAba(chave: string, ligado: boolean) {
  try {
    if (ligado) sessionStorage.setItem(chave, '1');
    else sessionStorage.removeItem(chave);
  } catch {
    /* modo privado */
  }
}
export function marcadoNaAba(chave: string): boolean {
  try {
    return sessionStorage.getItem(chave) === '1';
  } catch {
    return false;
  }
}

export type ErroSenha = 'curta' | 'longa' | 'sem-letra' | 'sem-numero';

/** Regra da senha: 8 a 72 caracteres, com pelo menos uma letra e um número. */
export function erroSenha(senha: string): ErroSenha | null {
  if (senha.length < SENHA_MINIMO) return 'curta';
  if (senha.length > SENHA_MAXIMO) return 'longa';
  if (!/\p{L}/u.test(senha)) return 'sem-letra';
  if (!/\d/.test(senha)) return 'sem-numero';
  return null;
}

export const CHAVE_ERRO_SENHA: Record<ErroSenha, Chave> = {
  curta: 'acesso.erroSenhaCurta',
  longa: 'acesso.erroSenhaLonga',
  'sem-letra': 'acesso.erroSenhaSemLetra',
  'sem-numero': 'acesso.erroSenhaSemNumero',
};

/** A sessão é antiga demais (ou acabou) para trocar a senha: a pessoa precisa entrar de novo. */
export function precisaEntrarDeNovo(e: ErroAuth): boolean {
  const codigo = e.code ?? '';
  return (
    [
      'reauthentication_needed',
      'session_not_found',
      'session_expired',
      'no_authorization',
      'bad_jwt',
    ].includes(codigo) ||
    e.status === 401 ||
    /session.*(missing|not found|expired)|reauthentication/i.test(e.message ?? '')
  );
}

/** Erros do Supabase ao salvar a senha, em mensagem clara. */
export function mensagemErroSalvarSenha(e: ErroAuth, t: Tradutor, online = true): string {
  if (!online) return t('acesso.erroSemInternet');
  if (e.code === 'weak_password' || /weak|should be at least|pwned/i.test(e.message ?? ''))
    return t('acesso.erroSenhaFraca');
  if (e.code === 'same_password' || /different from the old/i.test(e.message ?? ''))
    return t('acesso.erroSenhaIgual');
  if (e.status === 429 || e.code === 'over_request_rate_limit')
    return t('acesso.erroMuitosPedidos');
  return t('acesso.erroSenhaSalvar');
}

/** Erros do Supabase ao entrar com senha. Não revela se o e-mail tem conta. */
export function mensagemErroEntrarSenha(e: ErroAuth, t: Tradutor, online = true): string {
  if (!online) return t('acesso.erroSemInternet');
  if (e.status === 429 || e.code === 'over_request_rate_limit')
    return t('acesso.erroMuitosPedidos');
  if (
    e.code === 'invalid_credentials' ||
    e.code === 'email_not_confirmed' ||
    e.code === 'user_not_found' ||
    e.status === 400
  )
    return t('acesso.erroCredenciais');
  return t('acesso.erroEntrarSenha');
}

interface ContaComIdentidades {
  app_metadata?: { provider?: unknown; providers?: unknown };
  identities?: { provider: string }[] | undefined;
}
const PROVEDORES = ['google', 'apple'];
/** A conta entra por Google ou Apple (e-mail já confirmado por eles): não precisa criar senha. */
export function entraPorProvedor(usuario: ContaComIdentidades | null | undefined): boolean {
  if (!usuario) return false;
  const lista = [
    usuario.app_metadata?.provider,
    ...(Array.isArray(usuario.app_metadata?.providers) ? usuario.app_metadata.providers : []),
    ...(usuario.identities ?? []).map((i) => i.provider),
  ];
  return lista.some((p) => typeof p === 'string' && PROVEDORES.includes(p));
}
