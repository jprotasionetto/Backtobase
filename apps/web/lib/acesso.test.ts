import { describe, expect, it } from 'vitest';
import { limparCodigo, mensagemErroAuth } from './acesso';
import { DICIONARIOS } from './i18n/dicionarios';
import type { Tradutor } from './i18n';
import { traduzir } from './i18n/traduzir';

const t: Tradutor = (chave, variaveis) => traduzir(DICIONARIOS, 'pt', chave, variaveis);

describe('código do e-mail', () => {
  it('aceita o código colado com espaço ou traço e corta em 6 dígitos', () => {
    expect(limparCodigo('123 456')).toBe('123456');
    expect(limparCodigo('123-456')).toBe('123456');
    expect(limparCodigo('Seu código: 987654.')).toBe('987654');
    expect(limparCodigo('12345678')).toBe('123456');
    expect(limparCodigo('abc')).toBe('');
  });
});

describe('mensagens de erro do acesso', () => {
  it('código errado ou vencido', () => {
    const m = mensagemErroAuth(
      { code: 'otp_expired', status: 403, message: 'Token has expired or is invalid' },
      t,
      'verificar',
    );
    expect(m).toBe(t('acesso.erroCodigo'));
  });
  it('excesso de envios: com a espera, quando o Supabase informa', () => {
    expect(
      mensagemErroAuth(
        {
          code: 'over_email_send_rate_limit',
          status: 429,
          message: 'For security purposes, you can only request this after 37 seconds.',
        },
        t,
        'enviar',
      ),
    ).toBe('Espere 37 s para pedir outro código.');
    expect(
      mensagemErroAuth(
        { code: 'over_email_send_rate_limit', status: 429, message: 'email rate limit exceeded' },
        t,
        'enviar',
      ),
    ).toBe(t('acesso.erroLimiteEmails'));
    expect(mensagemErroAuth({ status: 429, message: 'Too many requests' }, t, 'verificar')).toBe(
      t('acesso.erroMuitosPedidos'),
    );
  });
  it('sem internet, e-mail inválido e erro qualquer', () => {
    expect(mensagemErroAuth({ message: 'Failed to fetch' }, t, 'enviar', false)).toBe(
      t('acesso.erroSemInternet'),
    );
    expect(mensagemErroAuth({ code: 'email_address_invalid' }, t, 'enviar')).toBe(
      t('acesso.erroEmailInvalido'),
    );
    expect(mensagemErroAuth({ message: 'boom' }, t, 'enviar')).toBe(t('acesso.erroEnviar'));
    expect(mensagemErroAuth({ message: 'boom' }, t, 'verificar')).toBe(t('acesso.erroVerificar'));
  });
});
