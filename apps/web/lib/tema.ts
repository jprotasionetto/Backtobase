export type Tema = 'claro' | 'escuro' | 'auto';
export const CHAVE_TEMA = 'bb-tema';

/** Aplica no <html>: claro -> data-theme="light", escuro -> "dark", auto -> sem atributo (segue o sistema). */
export function aplicarTema(tema: Tema): void {
  const html = document.documentElement;
  if (tema === 'auto') html.removeAttribute('data-theme');
  else html.setAttribute('data-theme', tema === 'escuro' ? 'dark' : 'light');
  try {
    localStorage.setItem(CHAVE_TEMA, tema);
  } catch {
    /* modo privado */
  }
}

/** Roda antes da pintura (inline no <head>) para não piscar. Claro é o padrão. */
export const SCRIPT_TEMA = `(function(){try{var t=localStorage.getItem('${CHAVE_TEMA}')||'claro';var f=localStorage.getItem('bb-fonte');var h=document.documentElement;if(t==='escuro')h.setAttribute('data-theme','dark');else if(t==='claro')h.setAttribute('data-theme','light');if(f)h.style.setProperty('--fs-read',(Number(f)/16)+'rem');}catch(e){document.documentElement.setAttribute('data-theme','light');}})();`;
