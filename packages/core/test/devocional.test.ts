import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { lerCsv, validarDevocionais } from '../src/devocional.ts';

const CAB =
  'dia,leituras,titulo,contexto,o_que_o_texto_diz,cristo_em_toda_a_biblia,para_hoje,oracao,audio_url,autor,revisor,status';
const linha = (dia: string, leituras: string, extra: Partial<Record<string, string>> = {}) =>
  [
    dia,
    `"${leituras}"`,
    extra.titulo ?? 'Título',
    extra.contexto ?? 'Contexto.',
    'O texto diz.',
    'Cristo.',
    'Para hoje?',
    'Oração.',
    extra.audio ?? '',
    'Autor',
    '',
    extra.status ?? 'aprovado',
  ].join(',');

describe('lerCsv', () => {
  it('lê aspas, vírgulas e quebras de linha dentro do campo', () => {
    expect(lerCsv('a,b\n"x, y","linha 1\nlinha 2 ""entre aspas"""\n')).toEqual([
      ['a', 'b'],
      ['x, y', 'linha 1\nlinha 2 "entre aspas"'],
    ]);
  });
  it('aceita ponto e vírgula (Excel) e BOM', () => {
    expect(lerCsv('\uFEFFa;b\r\n1;2\r\n')).toEqual([
      ['a', 'b'],
      ['1', '2'],
    ]);
  });
});

describe('validarDevocionais', () => {
  it('aceita o modelo da planilha', () => {
    const csv = readFileSync(new URL('./devocional-modelo.csv', import.meta.url), 'utf8');
    const r = validarDevocionais(csv);
    expect(r.erros).toEqual([]);
    expect(r.linhas[0]).toMatchObject({ dia: 1, status: 'rascunho', audio_url: null });
  });
  it('acusa dia repetido, fora da faixa e leituras diferentes do plano', () => {
    const r = validarDevocionais(
      [
        CAB,
        linha('1', 'Gênesis 1-2; Mateus 1'),
        linha('1', 'Gênesis 1-2; Mateus 1'),
        linha('400', 'Gn 1'),
        linha('2', 'Gênesis 1'),
      ].join('\n'),
    );
    const msgs = r.erros.map((e) => `${e.linha}:${e.campo}`);
    expect(msgs).toContain('3:dia');
    expect(msgs).toContain('4:dia');
    expect(msgs).toContain('5:leituras');
    expect(r.linhas).toHaveLength(1);
  });
  it('acusa referência inexistente, campo vazio, limite de palavras e status inválido', () => {
    const longo = Array(121).fill('palavra').join(' ');
    const r = validarDevocionais(
      [
        CAB,
        linha('1', 'Gênesis 99'),
        linha('2', 'Hezequias 1'),
        linha('3', 'Gn 6-8; Mt 3', { titulo: '' }),
        linha('4', 'Gn 9-11; Mt 4', { contexto: longo, status: 'publicado', audio: 'http://x' }),
      ].join('\n'),
      () => undefined,
    );
    const de = (l: number) => r.erros.filter((e) => e.linha === l).map((e) => e.campo);
    expect(de(2)).toEqual(['leituras']);
    expect(de(3)).toEqual(['leituras']);
    expect(de(4)).toEqual(['titulo']);
    expect(de(5).sort()).toEqual(['audio_url', 'contexto', 'status']);
    expect(r.linhas).toHaveLength(0);
  });
  it('acusa cabeçalho incompleto', () => {
    expect(validarDevocionais('dia,titulo\n1,x').erros[0]?.mensagem).toMatch(/Faltam colunas/);
  });
});
