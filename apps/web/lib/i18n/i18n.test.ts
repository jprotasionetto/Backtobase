import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { livros } from '@back-to-base/data';
import { describe, expect, it } from 'vitest';
import { DICIONARIOS } from './dicionarios';
import {
  dataCurta,
  dataExtenso,
  diaDaSemanaPorExtenso,
  numero,
  percentualNoIdioma,
} from './formatos';
import { SCRIPT_IDIOMA, ehIdioma, idiomaAtual, idiomaDoNavegador } from './idiomas';
import { definirArea, escolherPlural, interpolar, traduzir } from './traduzir';

const t = (idioma: 'pt' | 'en', chave: string, v?: Record<string, string | number>) =>
  traduzir(DICIONARIOS, idioma, chave, v);

describe('t()', () => {
  it('devolve o texto no idioma pedido', () => {
    expect(t('pt', 'comum.tentarDeNovo')).toBe('Tentar de novo');
    expect(t('en', 'comum.tentarDeNovo')).toBe('Try again');
    expect(t('en', 'comum.soEmPortugues')).toBe('This content is available in Portuguese only.');
  });
  it('chave que não existe volta como veio (fica visível na tela)', () => {
    expect(t('en', 'comum.naoExiste')).toBe('comum.naoExiste');
    expect(t('en', 'areaQueNaoExiste.x')).toBe('areaQueNaoExiste.x');
  });
  it('sem tradução em inglês, cai no português', () => {
    const areas = { x: { pt: { a: 'olá' }, en: {} as Record<string, string> } };
    expect(traduzir(areas, 'en', 'x.a')).toBe('olá');
  });
  it('"Back to Base" não se traduz', () => {
    for (const area of Object.values(DICIONARIOS))
      for (const [chave, pt] of Object.entries(area.pt))
        if (pt.includes('Back to Base'))
          expect((area.en as Record<string, string>)[chave], chave).toContain('Back to Base');
  });
});

describe('interpolação e plural', () => {
  it('troca as variáveis', () => {
    expect(interpolar('Link enviado para {email}.', { email: 'a@b.c' })).toBe(
      'Link enviado para a@b.c.',
    );
    expect(t('en', 'acesso.codigoEnviado', { email: 'a@b.c' })).toBe(
      'We sent a 6-digit code to a@b.c.',
    );
    expect(t('pt', 'biblia.capitulosLidos', { lidos: 3, total: 50 })).toBe(
      '3 de 50 capítulos lidos',
    );
  });
  it('variável que não veio fica como está', () => {
    expect(interpolar('Dia {dia} de {total}', { dia: 2 })).toBe('Dia 2 de {total}');
    expect(interpolar('Sem variáveis {x}')).toBe('Sem variáveis {x}');
  });
  it('plural simples com n', () => {
    expect(escolherPlural('um dia | {n} dias', 1)).toBe('um dia');
    expect(escolherPlural('um dia | {n} dias', 2)).toBe('{n} dias');
    expect(escolherPlural('um dia | {n} dias', 0)).toBe('{n} dias');
    expect(t('pt', 'comum.capitulos', { n: 1 })).toBe('1 capítulo');
    expect(t('pt', 'comum.capitulos', { n: 28 })).toBe('28 capítulos');
    expect(t('en', 'comum.capitulos', { n: 1 })).toBe('1 chapter');
    expect(t('en', 'comum.capitulos', { n: 28 })).toBe('28 chapters');
    expect(t('en', 'navegacao.diasSeguidos', { n: 1 })).toBe('day in a row');
  });
  it('sem n, a barra do texto não é plural', () => {
    expect(interpolar('PT | EN', { x: 1 })).toBe('PT | EN');
  });
});

describe('dicionários', () => {
  it('pt e en têm exatamente as mesmas chaves em todas as áreas', () => {
    for (const [nome, area] of Object.entries(DICIONARIOS))
      expect(Object.keys(area.en).sort(), nome).toEqual(Object.keys(area.pt).sort());
  });
  it('as variáveis {x} são as mesmas nos dois idiomas', () => {
    const vars = (s: string) => [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();
    for (const [nome, area] of Object.entries(DICIONARIOS))
      for (const [chave, pt] of Object.entries(area.pt)) {
        const en = (area.en as Record<string, string>)[chave] ?? '';
        if (pt && en) expect(new Set(vars(en)), `${nome}.${chave}`).toEqual(new Set(vars(pt)));
      }
  });
  it('nenhum travessão nos textos', () => {
    expect(JSON.stringify(DICIONARIOS)).not.toContain('—');
  });
  it('definirArea devolve a área como veio', () => {
    const a = definirArea({ pt: { oi: 'Oi' }, en: { oi: 'Hi' } });
    expect(a.en.oi).toBe('Hi');
  });
  it('os 66 livros têm título e tema nos dois idiomas', () => {
    for (const l of livros) {
      expect(t('en', `livros.titulo_${l.usfm}`)).not.toContain('livros.');
      expect(t('pt', `livros.tema_${l.usfm}`)).not.toContain('livros.');
    }
  });
});

describe('idioma do aparelho', () => {
  it('inglês só se o navegador estiver em inglês', () => {
    expect(idiomaDoNavegador('en-US')).toBe('en');
    expect(idiomaDoNavegador('en')).toBe('en');
    expect(idiomaDoNavegador('EN-gb')).toBe('en');
    expect(idiomaDoNavegador('pt-BR')).toBe('pt');
    expect(idiomaDoNavegador('es-ES')).toBe('pt');
    expect(idiomaDoNavegador('fr')).toBe('pt');
    expect(idiomaDoNavegador('eng')).toBe('pt');
    expect(idiomaDoNavegador(undefined)).toBe('pt');
  });
  it('no servidor é sempre português', () => expect(idiomaAtual()).toBe('pt'));
  it('ehIdioma', () => {
    expect(ehIdioma('pt')).toBe(true);
    expect(ehIdioma('en')).toBe(true);
    expect(ehIdioma('es')).toBe(false);
    expect(ehIdioma(null)).toBe(false);
  });
  it('o script do <head> usa a mesma chave e não mexe em nada em português', () => {
    expect(SCRIPT_IDIOMA).toContain("localStorage.getItem('bb-idioma')");
    const html = { lang: 'pt-BR', attrs: new Set<string>() };
    const rodar = (salvo: string | null, lingua: string) => {
      html.lang = 'pt-BR';
      html.attrs.clear();
      new Function('localStorage', 'navigator', 'document', 'setTimeout', SCRIPT_IDIOMA)(
        { getItem: () => salvo },
        { language: lingua },
        {
          documentElement: {
            set lang(v: string) {
              html.lang = v;
            },
            setAttribute: (a: string) => html.attrs.add(a),
            removeAttribute: (a: string) => html.attrs.delete(a),
          },
        },
        () => 0,
      );
      return { lang: html.lang, pendente: html.attrs.has('data-idioma-pendente') };
    };
    expect(rodar(null, 'pt-BR')).toEqual({ lang: 'pt-BR', pendente: false });
    expect(rodar('pt', 'en-US')).toEqual({ lang: 'pt-BR', pendente: false });
    expect(rodar(null, 'en-US')).toEqual({ lang: 'en-US', pendente: true });
    expect(rodar('en', 'pt-BR')).toEqual({ lang: 'en-US', pendente: true });
    expect(rodar('xx', 'es')).toEqual({ lang: 'pt-BR', pendente: false });
  });
});

describe('datas e números', () => {
  it('data por extenso', () => {
    expect(dataExtenso('2026-10-15', 'pt')).toBe('15 de outubro de 2026');
    expect(dataExtenso('2026-10-15', 'en')).toBe('October 15, 2026');
    expect(dataExtenso('2026-10-15', 'en', false)).toBe('October 15');
  });
  it('data curta', () => {
    expect(dataCurta('2026-10-18', 'pt')).toBe('18/10');
    expect(dataCurta('2026-10-18', 'en')).toBe('10/18');
  });
  it('dia da semana', () => {
    expect(diaDaSemanaPorExtenso(0, 'pt')).toBe('domingo');
    expect(diaDaSemanaPorExtenso(0, 'en')).toBe('Sunday');
    expect(diaDaSemanaPorExtenso(6, 'en')).toBe('Saturday');
  });
  it('números', () => {
    expect(numero(1189, 'pt')).toBe('1.189');
    expect(numero(1189, 'en')).toBe('1,189');
    expect(percentualNoIdioma('1,2%', 'pt')).toBe('1,2%');
    expect(percentualNoIdioma('1,2%', 'en')).toBe('1.2%');
  });
});

describe('World English Bible (public/biblia-en)', () => {
  const ler = (usfm: string) =>
    JSON.parse(
      readFileSync(join(__dirname, '..', '..', 'public', 'biblia-en', `${usfm}.json`), 'utf8'),
    ) as string[][];
  const blivre = JSON.parse(
    readFileSync(
      join(__dirname, '..', '..', '..', '..', 'packages', 'data', 'raw', 'blivre.json'),
      'utf8',
    ),
  ) as Record<string, string[][]>;

  it('66 livros, 1.189 capítulos e 31.102 versículos, nenhum vazio', () => {
    let capitulos = 0;
    let versiculos = 0;
    for (const l of livros) {
      const texto = ler(l.usfm);
      expect(texto.length, l.usfm).toBe(l.caps);
      capitulos += texto.length;
      for (const cap of texto) {
        versiculos += cap.length;
        for (const v of cap) expect(v.trim().length, l.usfm).toBeGreaterThan(0);
      }
    }
    expect(livros).toHaveLength(66);
    expect(capitulos).toBe(1189);
    expect(versiculos).toBe(31102);
  });
  it('mesma quantidade de versículos por capítulo que a Bíblia Livre', () => {
    for (const l of livros) {
      const en = ler(l.usfm).map((c) => c.length);
      const pt = (blivre[l.ab] ?? []).map((c) => c.length);
      expect(en, l.usfm).toEqual(pt);
    }
  });
  it('Gênesis 1.1, João 3.16, João 11.35 e Apocalipse 22.21', () => {
    expect(ler('GEN')[0]?.[0]).toBe('In the beginning, God created the heavens and the earth.');
    expect(ler('JHN')[2]?.[15]).toBe(
      'For God so loved the world, that he gave his one and only Son, that whoever believes in him should not perish, but have eternal life.',
    );
    expect(ler('JHN')[10]?.[34]).toBe('Jesus wept.');
    expect(ler('REV')[21]?.[20]).toBe(
      'The grace of the Lord Jesus Christ be with all the saints. Amen.',
    );
  });
  it('sem marcação de origem, sem travessão e sem espaço sobrando', () => {
    for (const l of livros)
      for (const cap of ler(l.usfm))
        for (const v of cap) {
          expect(v, l.usfm).not.toMatch(/[<>{}\\\u00b6\u2014]/);
          expect(v, l.usfm).not.toMatch(/^\s|\s$|\s{2}| [,.;:!?]/);
        }
  });
  it('diferenças de numeração tratadas pelo importador', () => {
    // A doxologia de Romanos fica em 16.25-27 (na WEB vem em 14.24-26).
    expect(ler('ROM')[13]).toHaveLength(23);
    expect(ler('ROM')[15]?.[24]).toMatch(/^Now to him who is able to establish you/);
    expect(ler('ROM')[15]?.[26]).toMatch(/to whom be the glory forever! Amen\.$/);
    // Versículos ausentes do texto da WEB trazem a nota da própria WEB, entre colchetes.
    for (const [usfm, c, v] of [
      ['LUK', 17, 36],
      ['ACT', 8, 37],
      ['ACT', 15, 34],
      ['ACT', 24, 7],
    ] as const)
      expect(ler(usfm)[c - 1]?.[v - 1], `${usfm} ${c}.${v}`).toMatch(/^\[.+\]$/);
    // Título de salmo na mesma convenção da Bíblia Livre.
    expect(ler('PSA')[2]?.[0]).toMatch(
      /^〔A Psalm by David, when he fled from Absalom his son\.〕 Yahweh/,
    );
    expect(ler('3JN')[0]).toHaveLength(14);
    expect(ler('REV')[11]).toHaveLength(17);
  });
});
