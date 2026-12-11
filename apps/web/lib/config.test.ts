import { describe, expect, it } from 'vitest';
import { ajustarMencaoAoSuporte } from './config';

describe('ajustarMencaoAoSuporte', () => {
  const doBanco = 'Esta conta já tem um CPF cadastrado. Para corrigir, fale com o suporte.';

  it('sem e-mail de suporte, não promete suporte', () => {
    expect(ajustarMencaoAoSuporte(doBanco, null)).toBe('Esta conta já tem um CPF cadastrado.');
  });

  it('com e-mail de suporte, diz para onde escrever', () => {
    expect(ajustarMencaoAoSuporte(doBanco, 'ajuda@exemplo.com')).toBe(
      'Esta conta já tem um CPF cadastrado. Para corrigir, escreva para ajuda@exemplo.com.',
    );
  });

  it('não mexe nas outras mensagens', () => {
    const outra = 'Este CPF já está cadastrado. Entre com o e-mail usado no cadastro.';
    expect(ajustarMencaoAoSuporte(outra, null)).toBe(outra);
  });
});
