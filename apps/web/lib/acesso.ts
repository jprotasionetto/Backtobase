import type { Tradutor } from '@/lib/i18n';

/** Quantos dígitos tem o código do e-mail (Supabase: Authentication > Providers > Email > Email OTP length). */
export const DIGITOS_CODIGO = 6;
/** Espera para pedir outro código (o Supabase recusa pedidos seguidos antes disso). */
export const ESPERA_REENVIO_S = 60;

/** Marca, neste navegador, que um código foi pedido aqui (o retorno do link usa para saber onde está). */
export const CHAVE_PEDIDO = 'bb-codigo-pedido';
export function marcarPedido() {
  try {
    localStorage.setItem(CHAVE_PEDIDO, String(Date.now()));
  } catch {
    /* modo privado */
  }
}
/** Um código foi pedido neste navegador nas últimas 24 h. */
export function pedidoFeitoAqui(): boolean {
  try {
    const t = Number(localStorage.getItem(CHAVE_PEDIDO));
    return Number.isFinite(t) && t > 0 && Date.now() - t < 24 * 3600 * 1000;
  } catch {
    return false;
  }
}
export function limparPedido() {
  try {
    localStorage.removeItem(CHAVE_PEDIDO);
  } catch {
    /* modo privado */
  }
}

export interface ErroAuth {
  message?: string;
  code?: string | undefined;
  status?: number | undefined;
}

/** Só os dígitos do código, no tamanho certo (aceita "123 456" e "123-456" colados). */
export const limparCodigo = (v: string) => v.replace(/\D/g, '').slice(0, DIGITOS_CODIGO);

/** Erros do Supabase Auth em mensagem clara, no idioma da tela. */
export function mensagemErroAuth(
  e: ErroAuth,
  t: Tradutor,
  contexto: 'enviar' | 'verificar',
  online = true,
): string {
  if (!online) return t('acesso.erroSemInternet');
  const codigo = e.code ?? '';
  const texto = e.message ?? '';
  if (codigo === 'otp_expired' || (contexto === 'verificar' && /expired|invalid/i.test(texto)))
    return t('acesso.erroCodigo');
  if (
    codigo === 'over_email_send_rate_limit' ||
    codigo === 'over_request_rate_limit' ||
    e.status === 429
  ) {
    const espera = /after (\d+) seconds?/i.exec(texto)?.[1];
    if (espera) return t('acesso.erroEspere', { n: Number(espera) });
    return /email rate limit/i.test(texto) || codigo === 'over_email_send_rate_limit'
      ? t('acesso.erroLimiteEmails')
      : t('acesso.erroMuitosPedidos');
  }
  if (codigo === 'email_address_invalid' || codigo === 'validation_failed')
    return t('acesso.erroEmailInvalido');
  return contexto === 'enviar' ? t('acesso.erroEnviar') : t('acesso.erroVerificar');
}
