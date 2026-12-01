import { describe, expect, it } from 'vitest';
import {
  erroNomeCompleto,
  limparCpf,
  mascararCpf,
  normalizarNomeCompleto,
  UFS,
  validarCidade,
  validarCpf,
  validarNomeCompleto,
  validarUf,
} from '../src/index.ts';

describe('CPF', () => {
  it('aceita CPFs com dígitos verificadores certos, com e sem pontuação', () => {
    for (const cpf of ['52998224725', '529.982.247-25', '111.444.777-35', '08301661305'])
      expect(validarCpf(cpf), cpf).toBe(true);
    expect(validarCpf(' 529.982.247-25 ')).toBe(true);
  });

  it('recusa dígito verificador errado', () => {
    for (const cpf of ['52998224724', '529.982.247-15', '123.456.789-00', '12345678901'])
      expect(validarCpf(cpf), cpf).toBe(false);
  });

  it('recusa sequências repetidas, mesmo passando na conta', () => {
    for (let d = 0; d <= 9; d++) expect(validarCpf(String(d).repeat(11))).toBe(false);
    expect(validarCpf('111.111.111-11')).toBe(false);
  });

  it('recusa tamanho errado, vazio e letras', () => {
    for (const cpf of ['', '5299822472', '529982247250', '529.982.247-2a', 'abc', '5299822472x5'])
      expect(validarCpf(cpf), cpf).toBe(false);
  });

  it('máscara acompanha a digitação e limita a 11 dígitos', () => {
    expect(mascararCpf('')).toBe('');
    expect(mascararCpf('529')).toBe('529');
    expect(mascararCpf('5299')).toBe('529.9');
    expect(mascararCpf('5299822')).toBe('529.982.2');
    expect(mascararCpf('5299822472')).toBe('529.982.247-2');
    expect(mascararCpf('52998224725')).toBe('529.982.247-25');
    expect(mascararCpf('529.982.247-25')).toBe('529.982.247-25');
    expect(mascararCpf('52998224725999')).toBe('529.982.247-25');
    expect(mascararCpf('5a2b9')).toBe('529');
  });

  it('limpar tira a pontuação', () => {
    expect(limparCpf('529.982.247-25')).toBe('52998224725');
    expect(limparCpf(' 529 982 ')).toBe('529982');
  });
});

describe('nome completo', () => {
  it('pede nome e sobrenome', () => {
    expect(validarNomeCompleto('Maria da Silva')).toBe(true);
    expect(validarNomeCompleto("João d'Ávila")).toBe(true);
    expect(validarNomeCompleto('Ana-Clara Sá')).toBe(true);
    expect(validarNomeCompleto('Li Wu')).toBe(true);
    expect(erroNomeCompleto('Maria')).toBe('curto');
    expect(erroNomeCompleto('')).toBe('curto');
    expect(erroNomeCompleto('   ')).toBe('curto');
    expect(erroNomeCompleto('M S')).toBe('curto');
    expect(erroNomeCompleto('Maria S')).toBe('curto');
  });

  it('recusa números e símbolos, e nome longo demais', () => {
    expect(erroNomeCompleto('Maria Silva 2')).toBe('caracteres');
    expect(erroNomeCompleto('maria@email.com silva')).toBe('caracteres');
    expect(erroNomeCompleto(`Maria ${'a'.repeat(120)}`)).toBe('longo');
  });

  it('normaliza espaços', () => {
    expect(normalizarNomeCompleto('  Maria   da  Silva ')).toBe('Maria da Silva');
    expect(validarNomeCompleto('  Maria   Silva ')).toBe(true);
  });
});

describe('estado e cidade', () => {
  it('são as 27 UFs, sem repetição', () => {
    expect(UFS).toHaveLength(27);
    expect(new Set(UFS.map((u) => u.sigla)).size).toBe(27);
    expect(validarUf('TO')).toBe(true);
    expect(validarUf('to')).toBe(false);
    expect(validarUf('XX')).toBe(false);
    expect(validarUf('')).toBe(false);
  });
  it('cidade: texto livre de 2 a 80 caracteres, sem números', () => {
    for (const c of [
      'Palmas',
      "São João d'Aliança",
      'Sant’Ana do Livramento',
      'Embu-Guaçu',
      ' Ji-Paraná ',
    ])
      expect(validarCidade(c), c).toBe(true);
    for (const c of ['', ' ', 'P', 'Palmas 2', 'a@b', 'x'.repeat(81)])
      expect(validarCidade(c), c).toBe(false);
  });
});
