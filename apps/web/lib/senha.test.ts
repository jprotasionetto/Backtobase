import { describe, expect, it } from 'vitest';
import type { Tradutor } from './i18n';
import { DICIONARIOS } from './i18n/dicionarios';
import { traduzir } from './i18n/traduzir';
import {
  entraPorProvedor,
  erroSenha,
  mensagemErroEntrarSenha,
  mensagemErroSalvarSenha,
  precisaEntrarDeNovo,
} from './senha';

const t: Tradutor = (chave, variaveis) => traduzir(DICIONARIOS, 'pt', chave, variaveis);

describe('regra da senha', () => {
  it('aceita 8 caracteres ou mais com letra e número', () => {
    for (const s of ['abcdefg1', 'Senha2026', 'ção12345', 'a1 b2 c3 d4', `a1${'x'.repeat(70)}`])
      expect(erroSenha(s), s).toBeNull();
  });
  it('recusa curta, longa, sem letra e sem número', () => {
    expect(erroSenha('')).toBe('curta');
    expect(erroSenha('abc1234')).toBe('curta');
    expect(erroSenha(`a1${'x'.repeat(71)}`)).toBe('longa');
    expect(erroSenha('12345678')).toBe('sem-letra');
    expect(erroSenha('!!!!1234')).toBe('sem-letra');
    expect(erroSenha('abcdefgh')).toBe('sem-numero');
  });
});

describe('mensagens ao salvar a senha', () => {
  it('senha fraca, igual à anterior, excesso e erro qualquer', () => {
    expect(mensagemErroSalvarSenha({ code: 'weak_password', status: 422 }, t)).toBe(
      t('acesso.erroSenhaFraca'),
    );
    expect(
      mensagemErroSalvarSenha(
        {
          code: 'same_password',
          message: 'New password should be different from the old password.',
        },
        t,
      ),
    ).toBe(t('acesso.erroSenhaIgual'));
    expect(mensagemErroSalvarSenha({ status: 429 }, t)).toBe(t('acesso.erroMuitosPedidos'));
    expect(mensagemErroSalvarSenha({ message: 'boom' }, t)).toBe(t('acesso.erroSenhaSalvar'));
    expect(mensagemErroSalvarSenha({ message: 'Failed to fetch' }, t, false)).toBe(
      t('acesso.erroSemInternet'),
    );
  });
  it('sessão antiga ou ausente manda entrar de novo', () => {
    expect(precisaEntrarDeNovo({ code: 'reauthentication_needed', status: 400 })).toBe(true);
    expect(precisaEntrarDeNovo({ code: 'session_not_found', status: 403 })).toBe(true);
    expect(precisaEntrarDeNovo({ message: 'Auth session missing!' })).toBe(true);
    expect(precisaEntrarDeNovo({ status: 401 })).toBe(true);
    expect(precisaEntrarDeNovo({ code: 'weak_password', status: 422 })).toBe(false);
  });
});

describe('mensagens ao entrar com senha', () => {
  it('não revela se o e-mail existe e sugere o código', () => {
    const errada = mensagemErroEntrarSenha({ code: 'invalid_credentials', status: 400 }, t);
    expect(errada).toBe(t('acesso.erroCredenciais'));
    expect(errada).toContain('código');
    expect(mensagemErroEntrarSenha({ code: 'email_not_confirmed', status: 400 }, t)).toBe(errada);
    expect(mensagemErroEntrarSenha({ code: 'user_not_found', status: 400 }, t)).toBe(errada);
  });
  it('excesso de tentativas e erro qualquer', () => {
    expect(mensagemErroEntrarSenha({ status: 429 }, t)).toBe(t('acesso.erroMuitosPedidos'));
    expect(mensagemErroEntrarSenha({ status: 500, message: 'x' }, t)).toBe(
      t('acesso.erroEntrarSenha'),
    );
  });
});

describe('quem precisa criar senha no cadastro', () => {
  it('conta de e-mail e código precisa; conta de Google ou Apple não', () => {
    expect(entraPorProvedor({ app_metadata: { provider: 'email', providers: ['email'] } })).toBe(
      false,
    );
    expect(entraPorProvedor({ app_metadata: { provider: 'google', providers: ['google'] } })).toBe(
      true,
    );
    expect(entraPorProvedor({ app_metadata: { provider: 'apple' } })).toBe(true);
    expect(
      entraPorProvedor({
        app_metadata: { provider: 'email', providers: ['email', 'google'] },
        identities: [{ provider: 'email' }, { provider: 'google' }],
      }),
    ).toBe(true);
    expect(entraPorProvedor({ identities: [{ provider: 'email' }] })).toBe(false);
    expect(entraPorProvedor(null)).toBe(false);
  });
});
