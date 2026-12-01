import { describe, expect, it } from 'vitest';
import {
  megabytes,
  REVISAO_VOZES,
  urlDaConfig,
  urlDoModelo,
  vozesNaturaisDoIdioma,
  vozNaturalEscolhida,
  vozNaturalPadrao,
  VOZES_NATURAIS,
} from './catalogo';
import {
  avaliarDesempenho,
  chaveDoTrecho,
  fatorTempoReal,
  LIMITE_LENTO,
  planoDeSintese,
  trechosADescartar,
} from './fila';
import { corrigirFonemas, fonemasParaIds, juntarEncontros, montarFrases } from './fonemas';
import referenciaFonemas from './fonemas.referencia.json' with { type: 'json' };
import referenciaFrases from './frases.referencia.json' with { type: 'json' };
import { interpretarPreferenciaVoz, motorDaPreferencia } from './preferencia';
import { juntarFrases, normalizarPico, pcmParaWav, rms } from './som';
import { dividirEmOracoes, normalizarParaFala } from './texto';

describe('normalização do texto para a fala', () => {
  it('SENHOR em maiúsculas vira Senhor; outras palavras em maiúsculas também', () => {
    expect(normalizarParaFala('Assim diz o SENHOR DEUS.', 'pt')).toBe('Assim diz o Senhor Deus.');
    expect(normalizarParaFala('The LORD is my shepherd.', 'en')).toBe('The Lord is my shepherd.');
  });
  it('numeral romano continua como está', () => {
    expect(normalizarParaFala('O capítulo XII e o rei Henrique VIII.', 'pt')).toBe(
      'O capítulo XII e o rei Henrique VIII.',
    );
  });
  it('colchetes dos tradutores são lidos sem os colchetes', () => {
    expect(normalizarParaFala('veio a morar em Cafarnaum, [cidade] marítima', 'pt')).toBe(
      'veio a morar em Cafarnaum, cidade marítima',
    );
  });
  it('título marcado pela Bíblia Livre vira uma frase', () => {
    expect(normalizarParaFala('〔Salmo de Davi〕 O Senhor é o meu pastor', 'pt')).toBe(
      'Salmo de Davi. O Senhor é o meu pastor',
    );
  });
  it('referências abreviadas são ditas por extenso', () => {
    expect(normalizarParaFala('Leia Gn 1.1 hoje.', 'pt')).toBe('Leia Gênesis 1, versículo 1 hoje.');
    expect(normalizarParaFala('Como em 1Co 13.4-7 e Jo 3:16.', 'pt')).toBe(
      'Como em Primeira Coríntios 13, versículos 4 a 7 e João 3, versículo 16.',
    );
    expect(normalizarParaFala('Veja Salmos 23.1.', 'pt')).toBe('Veja Salmos 23, versículo 1.');
    expect(normalizarParaFala('See John 3:16 and Romans 8:28-30.', 'en')).toBe(
      'See John 3, verse 16 and Romans 8, verses 28 to 30.',
    );
  });
  it('abreviação só vale como palavra inteira', () => {
    expect(normalizarParaFala('Ele 1.5 vezes', 'pt')).toBe('Ele 1, versículo 5 vezes');
    expect(normalizarParaFala('Signo 1.1', 'pt')).not.toContain('Gênesis');
  });
  it('aspas, travessão, parênteses e reticências viram pausa ou somem', () => {
    expect(normalizarParaFala('E disse: “Haja luz”; e houve luz.', 'pt')).toBe(
      'E disse: Haja luz; e houve luz.',
    );
    expect(normalizarParaFala('Deus (o Criador) fez tudo — tudo mesmo…', 'pt')).toBe(
      'Deus, o Criador, fez tudo, tudo mesmo.',
    );
  });
  it('ponto de milhar some; vírgula decimal é dita', () => {
    expect(normalizarParaFala('Eram 144.000 e 3,5 dias.', 'pt')).toBe(
      'Eram 144000 e 3 vírgula 5 dias.',
    );
    expect(normalizarParaFala('There were 144,000.', 'en')).toBe('There were 144000.');
  });
  it('em inglês o apóstrofo de dentro da palavra fica', () => {
    expect(normalizarParaFala('God’s Spirit said, ‘Don’t fear.’', 'en')).toBe(
      "God's Spirit said, Don't fear.",
    );
  });
  it('endereços de internet não são lidos', () => {
    expect(normalizarParaFala('Veja https://exemplo.com/x agora.', 'pt')).toBe('Veja agora.');
  });
});

describe('divisão em orações', () => {
  it('separa nas pontuações e guarda o sinal', () => {
    expect(dividirEmOracoes('No princípio, Deus criou. E viu: era bom; muito bom! Será?')).toEqual([
      { texto: 'No princípio', fim: ',' },
      { texto: 'Deus criou', fim: '.' },
      { texto: 'E viu', fim: ':' },
      { texto: 'era bom', fim: ';' },
      { texto: 'muito bom', fim: '!' },
      { texto: 'Será', fim: '?' },
    ]);
  });
  it('texto sem ponto final termina como frase; pedaço sem letra é ignorado', () => {
    expect(dividirEmOracoes('Amém')).toEqual([{ texto: 'Amém', fim: '.' }]);
    expect(dividirEmOracoes(' . , ; ')).toEqual([]);
    expect(dividirEmOracoes('')).toEqual([]);
  });
});

describe('fonemas', () => {
  it(`as ${referenciaFonemas.length} orações de referência ficam iguais às do Piper`, () => {
    for (const caso of referenciaFonemas)
      expect(corrigirFonemas(caso.bruto, caso.voz), caso.texto).toBe(
        caso.esperado.normalize('NFD'),
      );
  });
  it('a ligação depois de i só entra quando há um fonema vazio sozinho', () => {
    expect(corrigirFonemas('i_ a t_ˈɛ_x_ɐ', 'pt-br')).toBe('iʲ a tˈɛxɐ');
    expect(corrigirFonemas('t_ˈa_ɾ__dʒ_i__ i', 'pt-br')).toBe('tˈaɾdʒi i');
    expect(corrigirFonemas('p__ɾ_ˈa', 'pt-br')).toBe('pɾˈa');
  });
  it('as trocas de nasal valem só para o português', () => {
    expect(corrigirFonemas('ˈo_m_eɪ_ŋ', 'pt-br')).toBe('ˈomeɪm');
    expect(corrigirFonemas('k_õ_w ˈe_l_ɪ', 'pt-br')).toBe('kõŋ ˈelɪ'.normalize('NFD'));
    expect(corrigirFonemas('b_ɪ_ɡ_ˈɪ_n_ɪ_ŋ', 'en-us')).toBe('bɪɡˈɪnɪŋ');
  });
  it('monta as frases com o sinal e o espaço depois das pausas', () => {
    expect(
      montarFrases([
        { fonemas: 'ab', fim: ',' },
        { fonemas: 'cd', fim: '.' },
        { fonemas: 'ef', fim: '?' },
        { fonemas: 'g', fim: ';' },
      ]).map((f) => f.join('')),
    ).toEqual(['ab, cd.', 'ef?', 'g; ']);
  });
  it('separa os acentos (NFD), um "fonema" por caractere', () => {
    expect(montarFrases([{ fonemas: 'mɐ̃', fim: '.' }])[0]).toEqual(['m', 'ɐ', '̃', '.']);
  });
  it('junta os ditongos que o modelo conhece', () => {
    const encontros = [
      ['a', 'ɪ'],
      ['e', 'ɪ'],
    ];
    expect(juntarEncontros(['b', 'e', 'ɪ', 'a', 'a', 'ɪ'], encontros)).toEqual([
      'b',
      'eɪ',
      'a',
      'aɪ',
    ]);
    expect(juntarEncontros(['e', 'ɪ'], undefined)).toEqual(['e', 'ɪ']);
    expect(juntarEncontros(['e', 'ɪ'], [])).toEqual(['e', 'ɪ']);
  });
  it('números do modelo: início, preenchimento entre fonemas, fim; desconhecido é pulado', () => {
    const mapa = { _: [0], '^': [1], $: [2], a: [14], b: [15] };
    expect(fonemasParaIds(['a', 'x', 'b'], mapa)).toEqual([1, 0, 14, 0, 15, 0, 2]);
  });
  it('do texto aos números, igual ao Piper (frases de referência em pt e en)', () => {
    const modelos = referenciaFrases.modelos as Record<
      string,
      { mapa: Record<string, number[]>; encontros: string[][] }
    >;
    expect(referenciaFrases.casos.length).toBeGreaterThanOrEqual(8);
    for (const caso of referenciaFrases.casos) {
      const modelo = modelos[caso.voz];
      if (!modelo) throw new Error(`modelo ${caso.voz}`);
      // O texto de referência já está normalizado: a divisão tem de dar as mesmas orações.
      expect(dividirEmOracoes(caso.texto)).toEqual(caso.oracoes);
      const ids = montarFrases(
        caso.oracoes.map((o, i) => ({
          fonemas: corrigirFonemas(caso.brutos[i] ?? '', caso.voz),
          fim: o.fim,
        })),
      ).map((f) => fonemasParaIds(juntarEncontros(f, modelo.encontros), modelo.mapa));
      expect(ids, caso.texto).toEqual(caso.ids);
    }
  });
});

describe('fila de trechos', () => {
  it('sintetiza o trecho atual e adianta os próximos, sem passar do fim', () => {
    expect(planoDeSintese(0, 10)).toEqual([0, 1, 2]);
    expect(planoDeSintese(8, 10)).toEqual([8, 9]);
    expect(planoDeSintese(9, 10)).toEqual([9]);
    expect(planoDeSintese(10, 10)).toEqual([]);
    expect(planoDeSintese(3, 10, 1)).toEqual([3, 4]);
    expect(planoDeSintese(-2, 2)).toEqual([0]);
  });
  it('a chave muda com a faixa, a voz e o trecho', () => {
    const chaves = new Set([
      chaveDoTrecho('voz-1', 'faber', 0),
      chaveDoTrecho('voz-1', 'faber', 1),
      chaveDoTrecho('voz-1', 'cadu', 0),
      chaveDoTrecho('voz-2', 'faber', 0),
    ]);
    expect(chaves.size).toBe(4);
  });
  it('descarta o que é de outra voz, de outra faixa ou ficou para trás', () => {
    const c = (f: string, v: string, i: number) => chaveDoTrecho(f, v, i);
    const guardados = [
      c('f', 'faber', 2),
      c('f', 'faber', 3),
      c('f', 'faber', 4),
      c('f', 'faber', 5),
      c('f', 'faber', 6),
      c('f', 'faber', 7),
      c('f', 'cadu', 5),
      c('g', 'faber', 5),
    ];
    expect(trechosADescartar(guardados, 'f', 'faber', 5)).toEqual([
      c('f', 'faber', 2),
      c('f', 'faber', 3),
      c('f', 'cadu', 5),
      c('g', 'faber', 5),
    ]);
  });
});

describe('fator de tempo real e aparelho lento', () => {
  it('fator = tempo de síntese dividido pela duração do áudio', () => {
    expect(fatorTempoReal(5000, 10)).toBe(0.5);
    expect(fatorTempoReal(15000, 10)).toBe(1.5);
    expect(fatorTempoReal(100, 0)).toBe(Infinity);
  });
  it('só julga depois de alguns segundos de áudio', () => {
    expect(avaliarDesempenho([{ ms: 9000, segundos: 1.9 }])).toBeNull();
    expect(avaliarDesempenho([])).toBeNull();
  });
  it('avisa quando passa do limite por uma margem grande', () => {
    expect(LIMITE_LENTO).toBe(1.5);
    expect(
      avaliarDesempenho([
        { ms: 3000, segundos: 1.9 },
        { ms: 9000, segundos: 5 },
      ]),
    ).toBe('lento');
    expect(avaliarDesempenho([{ ms: 7400, segundos: 5 }])).toBe('ok');
    expect(avaliarDesempenho([{ ms: 7600, segundos: 5 }])).toBe('lento');
    expect(avaliarDesempenho([{ ms: 1500, segundos: 5 }])).toBe('ok');
  });
});

describe('catálogo de vozes', () => {
  it('3 vozes em português do Brasil e 2 em inglês, todas de qualidade média', () => {
    expect(vozesNaturaisDoIdioma('pt').map((v) => v.id)).toEqual([
      'pt_BR-faber-medium',
      'pt_BR-cadu-medium',
      'pt_BR-jeff-medium',
    ]);
    expect(vozesNaturaisDoIdioma('en').map((v) => v.id)).toEqual([
      'en_US-kristin-medium',
      'en_US-norman-medium',
    ]);
    for (const v of VOZES_NATURAIS) expect(v.id).toMatch(/-medium$/);
  });
  it('voz padrão por idioma: a primeira do idioma do app', () => {
    expect(vozNaturalPadrao('pt')?.id).toBe('pt_BR-faber-medium');
    expect(vozNaturalPadrao('en')?.id).toBe('en_US-kristin-medium');
  });
  it('escolha guardada vale; escolha de outro idioma ou que não existe cai no padrão', () => {
    expect(vozNaturalEscolhida('pt', 'pt_BR-jeff-medium')?.id).toBe('pt_BR-jeff-medium');
    expect(vozNaturalEscolhida('pt', 'en_US-norman-medium')?.id).toBe('pt_BR-faber-medium');
    expect(vozNaturalEscolhida('en', undefined)?.id).toBe('en_US-kristin-medium');
    expect(vozNaturalEscolhida('en', 'nao-existe')?.id).toBe('en_US-kristin-medium');
  });
  it('o endereço do modelo tem a revisão fixa e não aponta para "main"', () => {
    expect(REVISAO_VOZES).toMatch(/^[0-9a-f]{40}$/);
    for (const v of VOZES_NATURAIS) {
      expect(urlDoModelo(v)).toBe(
        `https://huggingface.co/rhasspy/piper-voices/resolve/${REVISAO_VOZES}/${v.caminho}`,
      );
      expect(urlDaConfig(v)).toBe(`${urlDoModelo(v)}.json`);
      expect(v.caminho.endsWith(`${v.id}.onnx`)).toBe(true);
      expect(megabytes(v)).toBe(60);
    }
  });
});

describe('preferência de voz', () => {
  it('quem nunca escolheu fica com a voz natural', () => {
    const p = interpretarPreferenciaVoz(null);
    expect(p).toEqual({ voz: '', tom: 1, motor: null, naturais: {} });
    expect(motorDaPreferencia(p)).toBe('natural');
  });
  it('formato antigo (só voz e tom do aparelho) continua valendo', () => {
    const p = interpretarPreferenciaVoz('{"voz":"Google português do Brasil","tom":0.9}');
    expect(p.voz).toBe('Google português do Brasil');
    expect(p.tom).toBe(0.9);
    expect(p.motor).toBeNull();
  });
  it('guarda o motor e a voz natural de cada idioma; lixo é ignorado', () => {
    const p = interpretarPreferenciaVoz(
      '{"motor":"aparelho","naturais":{"pt":"pt_BR-cadu-medium","en":7},"tom":"x"}',
    );
    expect(motorDaPreferencia(p)).toBe('aparelho');
    expect(p.naturais).toEqual({ pt: 'pt_BR-cadu-medium' });
    expect(p.tom).toBe(1);
    expect(interpretarPreferenciaVoz('não é json').motor).toBeNull();
    expect(interpretarPreferenciaVoz('"texto"').naturais).toEqual({});
  });
});

describe('som', () => {
  it('RMS: silêncio é zero', () => {
    expect(rms(new Float32Array(100))).toBe(0);
    expect(rms(new Float32Array(0))).toBe(0);
    expect(rms(Float32Array.from([0.5, -0.5, 0.5, -0.5]))).toBeCloseTo(0.5);
  });
  it('normaliza o pico e não divide por zero', () => {
    const n = normalizarPico(Float32Array.from([0.1, -0.2, 0.05]), 0.9);
    expect(Math.max(...n.map(Math.abs))).toBeCloseTo(0.9);
    expect(Array.from(normalizarPico(new Float32Array(3)))).toEqual([0, 0, 0]);
  });
  it('junta as frases com pausa entre elas e no fim', () => {
    const a = new Float32Array(1000).fill(0.5);
    const junto = juntarFrases([a, a], 1000, 0.1, 0.2);
    expect(junto.length).toBe(1000 + 100 + 1000 + 200);
    expect(junto[999]).toBe(0.5);
    expect(junto[1050]).toBe(0);
    expect(junto[1100]).toBe(0.5);
    expect(junto[junto.length - 1]).toBe(0);
  });
  it('WAV mono de 16 bits com a taxa de amostragem certa', () => {
    const wav = new DataView(pcmParaWav(Float32Array.from([0, 1, -1, 2]), 22050));
    const texto = (o: number) =>
      String.fromCharCode(...[0, 1, 2, 3].map((i) => wav.getUint8(o + i)));
    expect(texto(0)).toBe('RIFF');
    expect(texto(8)).toBe('WAVE');
    expect(wav.getUint16(22, true)).toBe(1);
    expect(wav.getUint32(24, true)).toBe(22050);
    expect(wav.getUint16(34, true)).toBe(16);
    expect(wav.getUint32(40, true)).toBe(8);
    expect(wav.byteLength).toBe(44 + 8);
    expect(wav.getInt16(44, true)).toBe(0);
    expect(wav.getInt16(46, true)).toBe(32767);
    expect(wav.getInt16(48, true)).toBe(-32768);
    expect(wav.getInt16(50, true)).toBe(32767);
  });
});
