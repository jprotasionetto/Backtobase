/** Rodapé obrigatório em todas as telas (brief). */
export const CREDITO_TEXTO_BIBLICO =
  'Texto bíblico: Bíblia Livre (BLIVRE), Copyright Diego Santos, Mario Sérgio e Marco Teles, licença Creative Commons Atribuição 3.0 Brasil.';

export function Rodape({ className = '' }: { className?: string }) {
  return (
    <footer
      className={`border-t border-line px-4 py-6 text-[0.75rem] leading-relaxed text-ink-muted sm:px-8 ${className}`}
    >
      <p className="mx-auto max-w-5xl">{CREDITO_TEXTO_BIBLICO}</p>
    </footer>
  );
}
