/**
 * TODO(marca): substituir pelo monograma B oficial da Base Church quando os arquivos
 * chegarem em docs/marca/ (logo-b.svg). NÃO redesenhar o B: este é um marcador neutro.
 */
export function LogoPlaceholder({
  tamanho = 32,
  className = '',
}: {
  tamanho?: number;
  className?: string;
}) {
  return (
    <span
      role="img"
      aria-label="Back to Base"
      data-placeholder-logo
      className={`inline-grid place-items-center rounded-full border-2 border-current font-display leading-none ${className}`}
      style={{ width: tamanho, height: tamanho, fontSize: tamanho * 0.42 }}
    >
      BB
    </span>
  );
}

export function Assinatura({ className = '' }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      <LogoPlaceholder tamanho={30} />
      <span className="font-ui text-[0.8125rem] font-extrabold uppercase tracking-[0.14em]">
        Back to Base
      </span>
    </span>
  );
}
