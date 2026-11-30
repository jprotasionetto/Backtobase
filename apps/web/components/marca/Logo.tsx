/**
 * Monograma B da Base Church (arquivo oficial em docs/marca/originais, recortado sem alterar o desenho).
 * Regras do guia: nunca redesenhar, esticar, girar ou recolorir; mínimo 24px; respiro em volta.
 * TODO(marca): trocar o PNG por logo-b.svg quando a liderança enviar o vetor.
 */
export function Logo({ tamanho = 32, className = '' }: { tamanho?: number; className?: string }) {
  return (
    <img
      src="/marca/logo-b.png"
      alt="Base Church"
      width={Math.max(24, tamanho)}
      height={Math.max(24, tamanho)}
      className={`inline-block shrink-0 rounded-full ${className}`}
      draggable={false}
    />
  );
}

export function Assinatura({ className = '' }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      <Logo tamanho={32} />
      <span className="font-ui text-[0.8125rem] font-extrabold uppercase tracking-[0.14em]">
        Back to Base
      </span>
    </span>
  );
}
