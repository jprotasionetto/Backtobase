import { describe, expect, it } from 'vitest';
import { decidirPorta, destinoDepoisDeEntrar, retornoSeguro, type SituacaoPorta } from './porta';

const base: SituacaoPorta = {
  exigirCadastro: true,
  temSessao: true,
  cadastroConcluido: true,
  temPlano: true,
  rota: '/hoje',
};

describe('porta do app (cadastro obrigatório ligado)', () => {
  it('sem sessão vai para /entrar, guardando a volta', () => {
    expect(decidirPorta({ ...base, temSessao: false, cadastroConcluido: false })).toEqual({
      acao: 'ir',
      motivo: 'sem-sessao',
      destino: '/entrar',
    });
    expect(
      decidirPorta({ ...base, temSessao: false, cadastroConcluido: false, rota: '/leitura?dia=3' }),
    ).toEqual({ acao: 'ir', motivo: 'sem-sessao', destino: '/entrar?voltar=%2Fleitura%3Fdia%3D3' });
  });

  it('sem sessão, mesmo com plano guardado no aparelho, não entra', () => {
    const d = decidirPorta({ ...base, temSessao: false, cadastroConcluido: false, temPlano: true });
    expect(d).toMatchObject({ acao: 'ir', motivo: 'sem-sessao' });
  });

  it('com sessão e sem cadastro vai para a tela de cadastro', () => {
    expect(decidirPorta({ ...base, cadastroConcluido: false })).toEqual({
      acao: 'ir',
      motivo: 'sem-cadastro',
      destino: '/boas-vindas',
    });
    expect(decidirPorta({ ...base, cadastroConcluido: false, rota: '/igreja' })).toEqual({
      acao: 'ir',
      motivo: 'sem-cadastro',
      destino: '/boas-vindas?voltar=%2Figreja',
    });
  });

  it('cadastro concluído e sem data de início: falta montar o plano', () => {
    expect(decidirPorta({ ...base, temPlano: false })).toMatchObject({
      acao: 'ir',
      motivo: 'sem-plano',
      destino: '/boas-vindas',
    });
  });

  it('completo entra', () => {
    expect(decidirPorta(base)).toEqual({ acao: 'entrar' });
    expect(decidirPorta({ ...base, rota: '/assinar' })).toEqual({ acao: 'entrar' });
  });

  it('/assinar abre sem conta (o login é pedido só na hora de assinar)', () => {
    const semConta = { ...base, temSessao: false, cadastroConcluido: false, temPlano: false };
    expect(decidirPorta({ ...semConta, rota: '/assinar' })).toEqual({ acao: 'aberta' });
    expect(decidirPorta({ ...semConta, rota: '/assinar?plano=anual' })).toEqual({ acao: 'aberta' });
    expect(decidirPorta({ ...semConta, rota: '/assinatura' })).toMatchObject({
      motivo: 'sem-sessao',
    });
    // Com sessão, o cadastro vem antes de assinar.
    expect(decidirPorta({ ...base, cadastroConcluido: false, rota: '/assinar' })).toMatchObject({
      motivo: 'sem-cadastro',
      destino: '/boas-vindas?voltar=%2Fassinar',
    });
    // Cadastro feito e sem plano: a página abre do mesmo jeito.
    expect(decidirPorta({ ...base, temPlano: false, rota: '/assinar' })).toEqual({
      acao: 'aberta',
    });
  });
});

describe('porta do app (NEXT_PUBLIC_EXIGIR_CADASTRO=false)', () => {
  const livre = { ...base, exigirCadastro: false };
  it('funciona sem conta: só pede a data de início', () => {
    expect(
      decidirPorta({ ...livre, temSessao: false, cadastroConcluido: false, temPlano: false }),
    ).toEqual({ acao: 'ir', motivo: 'sem-plano', destino: '/boas-vindas' });
    expect(decidirPorta({ ...livre, temSessao: false, cadastroConcluido: false })).toEqual({
      acao: 'entrar',
    });
  });
  it('com sessão e sem cadastro também entra', () => {
    expect(decidirPorta({ ...livre, cadastroConcluido: false })).toEqual({ acao: 'entrar' });
  });
});

describe('depois de entrar', () => {
  it('primeiro login cai no cadastro e guarda a volta', () => {
    const s = { exigirCadastro: true, cadastroConcluido: false, temPlano: false };
    expect(destinoDepoisDeEntrar(s, null)).toBe('/boas-vindas');
    expect(destinoDepoisDeEntrar(s, '/pastor/cadastro')).toBe(
      '/boas-vindas?voltar=%2Fpastor%2Fcadastro',
    );
  });
  it('quem já tem cadastro e plano volta para onde ia', () => {
    const s = { exigirCadastro: true, cadastroConcluido: true, temPlano: true };
    expect(destinoDepoisDeEntrar(s, null)).toBe('/hoje');
    expect(destinoDepoisDeEntrar(s, '/conta')).toBe('/conta');
  });
  it('com a porta desligada, só a data de início manda para as boas-vindas', () => {
    expect(
      destinoDepoisDeEntrar(
        { exigirCadastro: false, cadastroConcluido: false, temPlano: true },
        null,
      ),
    ).toBe('/hoje');
    expect(
      destinoDepoisDeEntrar(
        { exigirCadastro: false, cadastroConcluido: false, temPlano: false },
        null,
      ),
    ).toBe('/boas-vindas');
  });
});

describe('retorno seguro', () => {
  it('só aceita caminho interno', () => {
    expect(retornoSeguro('/conta')).toBe('/conta');
    expect(retornoSeguro(null)).toBe('/hoje');
    expect(retornoSeguro('https://outro.site')).toBe('/hoje');
    expect(retornoSeguro('//outro.site')).toBe('/hoje');
    expect(retornoSeguro('/\\outro.site')).toBe('/hoje');
  });
});
