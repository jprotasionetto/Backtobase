'use client';

import {
  createContext,
  useContext,
  useInsertionEffect,
  useMemo,
  useSyncExternalStore,
} from 'react';
import { DICIONARIOS, type Chave } from './dicionarios';
import {
  ATRIBUTO_PENDENTE,
  IDIOMA_PADRAO,
  LOCALES,
  definirIdioma,
  idiomaAtual,
  ouvirIdioma,
  type Idioma,
} from './idiomas';
import { traduzir, type Variaveis } from './traduzir';

export type Tradutor = (chave: Chave, variaveis?: Variaveis) => string;

export interface ContextoIdioma {
  idioma: Idioma;
  /** Locale para `Intl` e `toLocaleString` ("pt-BR" ou "en-US"). */
  locale: string;
  /** `t('area.chave', { variaveis })`. */
  t: Tradutor;
  definirIdioma: (idioma: Idioma) => void;
}

/** Tradutor fora do React (funções de lib, mensagens de erro). */
export function tradutor(idioma: Idioma): Tradutor {
  return (chave, variaveis) => traduzir(DICIONARIOS, idioma, chave, variaveis);
}

const PADRAO: ContextoIdioma = {
  idioma: IDIOMA_PADRAO,
  locale: LOCALES[IDIOMA_PADRAO],
  t: tradutor(IDIOMA_PADRAO),
  definirIdioma,
};
const Contexto = createContext<ContextoIdioma>(PADRAO);

const noServidor = (): Idioma => IDIOMA_PADRAO;

/**
 * Provedor do idioma (fica no layout raiz). As páginas são geradas em português; no navegador,
 * a hidratação também começa em português (sem erro de hidratação) e, logo em seguida, o React
 * troca para o idioma guardado no aparelho. Enquanto isso o script do <head> mantém a tela
 * escondida, então ninguém vê o texto no idioma errado.
 */
export function ProvedorIdioma({ children }: { children: React.ReactNode }) {
  const idioma = useSyncExternalStore(ouvirIdioma, idiomaAtual, noServidor);

  useInsertionEffect(() => {
    const html = document.documentElement;
    html.lang = LOCALES[idioma];
    // Só mostra a tela quando o que foi desenhado já é o idioma do aparelho.
    if (idioma === idiomaAtual()) html.removeAttribute(ATRIBUTO_PENDENTE);
  }, [idioma]);

  const valor = useMemo<ContextoIdioma>(
    () => ({ idioma, locale: LOCALES[idioma], t: tradutor(idioma), definirIdioma }),
    [idioma],
  );
  return <Contexto.Provider value={valor}>{children}</Contexto.Provider>;
}

/** `const { idioma, t, definirIdioma } = useIdioma();` */
export function useIdioma(): ContextoIdioma {
  return useContext(Contexto);
}

/**
 * Texto traduzido como componente, para usar dentro de componentes de servidor
 * (páginas estáticas): `<T c="landing.titulo" />`.
 */
export function T({ c, v }: { c: Chave; v?: Variaveis }) {
  return useIdioma().t(c, v);
}
