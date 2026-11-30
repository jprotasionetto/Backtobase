import { readFileSync } from 'node:fs';
import { plano } from '@back-to-base/data';
import { describe, expect, it } from 'vitest';
import {
  buscarTexto,
  citacoesAusentes,
  extrasDoDia,
  montarPromptDia,
  montarPromptPassagem,
  posProcessar,
  PROMPT_SISTEMA,
  PROMPT_USUARIO,
  secoesEstudo,
  textoDoTrecho,
  separarTituloSalmo,
  textoParaCopiar,
} from '../src/index.ts';

const md = readFileSync(new URL('../../../prompts/estudo-sistema.md', import.meta.url), 'utf8');
const exp = JSON.parse(
  readFileSync(new URL('../../../migration/export-atual.json', import.meta.url), 'utf8'),
) as {
  estudos: { texto: string }[];
};

describe('prompt', () => {
  it('é idêntico ao prompts/estudo-sistema.md', () => {
    expect(md).toContain(`## SISTEMA\n\n${PROMPT_SISTEMA}\n\n## USUARIO`);
    expect(md).toContain(`## USUARIO\n\n${PROMPT_USUARIO}\n\n---`);
  });
  it('dia 1: BibleProject de Gênesis e Mateus, sem revisão (quinta-feira)', () => {
    const e = extrasDoDia(1);
    expect(e).toHaveLength(2);
    expect(e[0]).toContain('BibleProject sobre Gênesis');
    expect(e[1]).toContain('BibleProject sobre Mateus');
  });
  it('dia 4 é domingo no calendário oficial: revisão da semana', () => {
    const e = extrasDoDia(4);
    expect(e.at(-1)).toBe(
      'Ao final, inclua "Revisão da semana": três linhas resumindo estas leituras: Gn 1-2 · Mt 1; Gn 3-4 · Mt 2; Gn 5-7 · Sl 1-2; Gn 8-9 · Sl 3-4, e um versículo para memorizar.',
    );
  });
  it('livro difícil (Levítico)', () => {
    const dia = plano.find((d) => d.chs.includes('Lv.5'))!.dia;
    expect(extrasDoDia(dia).join()).toContain('Como ler este trecho');
  });
  it('sem extras, o template não deixa linha {EXTRAS}', () => {
    const p = montarPromptPassagem('p-0', '20 Vós bem pensastes mal sobre mim');
    expect(p.usuario).not.toContain('{');
    expect(p.titulo).toBe('A grande promessa no meio da dor (Gn 50.20)');
    expect(p.usuario).toContain(
      '8. Oração\nQuatro a seis linhas, nascidas do próprio texto.\n\nEntre 700 e 1000 palavras.',
    );
  });
  it('monta o prompt do dia', () => {
    const p = montarPromptDia(4, 'TEXTO');
    expect(p.sistema).toBe(PROMPT_SISTEMA);
    expect(p.usuario).toContain('TRECHO: Gn 8-9 · Sl 3-4');
    expect(p.usuario.endsWith('TEXTO BÍBLICO (Bíblia Livre):\nTEXTO')).toBe(true);
  });
});

describe('pós-processamento e apresentação', () => {
  it('sem travessão, sem markdown', () => {
    expect(posProcessar('## Título\nA graça — e a fé – juntas. **forte**')).toBe(
      'Título\nA graça, e a fé, juntas. forte',
    );
  });
  it('seções do estudo antigo viram sobrelinhas', () => {
    const s = secoesEstudo(exp.estudos[0]!.texto);
    expect(s.map((x) => x.sobrelinha)).toEqual(
      expect.arrayContaining([
        'VERSÍCULOS-CHAVE',
        'CONTEXTO',
        'APLICAÇÃO',
        'PARA PENSAR',
        'ORAÇÃO',
      ]),
    );
    expect(s.map((x) => x.corpo).join('')).not.toBe('');
  });
  it('valida citações', () => {
    const estudo =
      '1. Versículos-chave\n\n"No princípio criou Deus os céus e a terra." (Gênesis 1:1)\n"Isto não está no texto fornecido." (X)\n\n2. Contexto\n...';
    expect(citacoesAusentes(estudo, '1 No princípio criou Deus os céus e a terra.')).toEqual([
      'Isto não está no texto fornecido.',
    ]);
  });
});

describe('texto e busca', () => {
  const livro = [
    ['〔Salmo de Davi.〕 O SENHOR é meu pastor; nada me faltará.', 'Em pastos verdes'],
  ];
  it('título de salmo', () => {
    expect(separarTituloSalmo(livro[0]![0]!)).toEqual({
      titulo: 'Salmo de Davi.',
      texto: 'O SENHOR é meu pastor; nada me faltará.',
    });
    expect(textoDoTrecho(livro, 1)).toBe(
      '1 [Salmo de Davi.] O SENHOR é meu pastor; nada me faltará.\n2 Em pastos verdes',
    );
  });
  it('copiar com referência e sigla', () =>
    expect(textoParaCopiar(['Jesus chorou.'], 'Jo 11.35')).toBe(
      '“Jesus chorou.” Jo 11.35 (BLIVRE)',
    ));
  it('busca sem acentos com destaque no original', () => {
    const idx = [
      { ab: 'Jo', capitulo: 3, versiculo: 16, texto: 'Porque Deus amou o mundo de tal maneira' },
      { ab: 'Gn', capitulo: 1, versiculo: 1, texto: 'Não há' },
    ];
    const r = buscarTexto(idx, 'AMOU O MUNDO');
    expect(r.total).toBe(1);
    expect(r.resultados[0]!.destaques).toEqual([[12, 24]]);
    expect(buscarTexto(idx, 'nao ha').total).toBe(1);
  });
});
