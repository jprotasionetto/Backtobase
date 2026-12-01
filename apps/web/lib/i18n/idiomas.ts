/**
 * Idiomas do app e a preferência guardada no aparelho.
 * O idioma NÃO muda as rotas: é uma preferência (localStorage), como o tema.
 */
export const IDIOMAS = ['pt', 'en'] as const;
export type Idioma = (typeof IDIOMAS)[number];

export const IDIOMA_PADRAO: Idioma = 'pt';
export const CHAVE_IDIOMA = 'bb-idioma';
/** Atributo no <html> enquanto a tela (gerada em português) ainda não trocou para o inglês. */
export const ATRIBUTO_PENDENTE = 'data-idioma-pendente';

/** Locale do `Intl` e do atributo `lang` de cada idioma. */
export const LOCALES: Record<Idioma, string> = { pt: 'pt-BR', en: 'en-US' };

export function ehIdioma(valor: unknown): valor is Idioma {
  return valor === 'pt' || valor === 'en';
}

/** Primeira visita: inglês só se o navegador estiver em inglês; qualquer outro caso, português. */
export function idiomaDoNavegador(lingua: string | undefined | null): Idioma {
  return /^en(-|$)/i.test(lingua ?? '') ? 'en' : 'pt';
}

const ouvintes = new Set<() => void>();
/** Escolha feita nesta sessão quando o localStorage não está disponível (modo privado). */
let naMemoria: Idioma | null = null;

/** Idioma em uso neste aparelho. No servidor é sempre o padrão (as páginas são geradas em português). */
export function idiomaAtual(): Idioma {
  if (typeof window === 'undefined') return IDIOMA_PADRAO;
  if (naMemoria) return naMemoria;
  try {
    const salvo = localStorage.getItem(CHAVE_IDIOMA);
    if (ehIdioma(salvo)) return salvo;
  } catch {
    /* modo privado */
  }
  return idiomaDoNavegador(navigator.language);
}

/** Guarda a escolha e avisa quem estiver ouvindo (o provedor e as outras abas). */
export function definirIdioma(idioma: Idioma): void {
  naMemoria = idioma;
  try {
    localStorage.setItem(CHAVE_IDIOMA, idioma);
    naMemoria = null;
  } catch {
    /* modo privado: fica só na memória */
  }
  for (const avisar of ouvintes) avisar();
}

/** Para `useSyncExternalStore`: avisa quando o idioma muda (aqui ou em outra aba). */
export function ouvirIdioma(avisar: () => void): () => void {
  ouvintes.add(avisar);
  const deOutraAba = (e: StorageEvent) => {
    if (e.key === null || e.key === CHAVE_IDIOMA) avisar();
  };
  window.addEventListener('storage', deOutraAba);
  return () => {
    ouvintes.delete(avisar);
    window.removeEventListener('storage', deOutraAba);
  };
}

/**
 * Roda antes da pintura (inline no <head>), como o script do tema. As páginas chegam em
 * português; se o aparelho está em inglês, marca o <html> para a tela ficar escondida até o
 * provedor trocar os textos (some o "pisca" do texto no idioma errado). O temporizador é uma
 * garantia: se o JavaScript não carregar, a página aparece em português.
 */
export const SCRIPT_IDIOMA = `(function(){try{var i=null;try{i=localStorage.getItem('${CHAVE_IDIOMA}')}catch(e){}if(i!=='pt'&&i!=='en')i=/^en(-|$)/i.test(navigator.language||'')?'en':'pt';if(i==='en'){var h=document.documentElement;h.lang='${LOCALES.en}';h.setAttribute('${ATRIBUTO_PENDENTE}','');setTimeout(function(){h.removeAttribute('${ATRIBUTO_PENDENTE}')},2500)}}catch(e){}})();`;
