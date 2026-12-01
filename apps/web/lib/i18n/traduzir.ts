import type { Idioma } from './idiomas';

export type Variaveis = Record<string, string | number>;

/** Uma área do dicionário: os mesmos textos nos dois idiomas, com as MESMAS chaves. */
export interface Area<Chaves extends string = string> {
  pt: Record<Chaves, string>;
  en: Record<Chaves, string>;
}

/**
 * Declara uma área. O português é a referência: o TypeScript acusa chave faltando (ou
 * sobrando) em `en`.
 */
export function definirArea<const PT extends Record<string, string>>(area: {
  pt: PT;
  en: Record<keyof NoInfer<PT>, string>;
}): Area<keyof PT & string> {
  return area as Area<keyof PT & string>;
}

const SEPARADOR_PLURAL = ' | ';

/**
 * Plural simples: "um dia | {n} dias". Com a variável `n` igual a 1 vale a primeira forma;
 * com qualquer outro número, a segunda. Sem `n`, o texto fica como está.
 */
export function escolherPlural(texto: string, n: unknown): string {
  if (typeof n !== 'number' || !texto.includes(SEPARADOR_PLURAL)) return texto;
  const [um = '', varios = um] = texto.split(SEPARADOR_PLURAL);
  return n === 1 ? um : varios;
}

/** Interpolação simples: troca {nome} pelo valor. Variável que não veio fica como está. */
export function interpolar(texto: string, variaveis?: Variaveis): string {
  if (!variaveis) return texto;
  return escolherPlural(texto, variaveis.n).replace(/\{(\w+)\}/g, (tudo, nome: string) => {
    const valor = variaveis[nome];
    return valor === undefined ? tudo : String(valor);
  });
}

/**
 * Traduz "area.chave" com um conjunto de áreas. Se faltar em inglês, cai no português;
 * se a chave não existe, devolve a própria chave (aparece na tela e fica fácil de achar).
 */
export function traduzir(
  areas: Record<string, Area>,
  idioma: Idioma,
  chave: string,
  variaveis?: Variaveis,
): string {
  const ponto = chave.indexOf('.');
  const area = areas[chave.slice(0, ponto)];
  const nome = chave.slice(ponto + 1);
  const texto = area?.[idioma][nome] ?? area?.pt[nome];
  return texto === undefined ? chave : interpolar(texto, variaveis);
}
