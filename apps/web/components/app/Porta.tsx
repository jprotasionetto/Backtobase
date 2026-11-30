'use client';

import { useEffect, useState } from 'react';

/**
 * A porta do símbolo "B com a porta" como medidor: o vão se enche de luz (off-white)
 * conforme a Bíblia é lida, e a soleira vinho marca a entrada. Decorativa: o número
 * do progresso está sempre escrito ao lado.
 */
export function Porta({
  fracao,
  largura = 64,
  className = '',
}: {
  /** 0 a 1. */
  fracao: number;
  largura?: number;
  className?: string;
}) {
  const [montada, setMontada] = useState(false);
  useEffect(() => {
    const id = requestAnimationFrame(() => setMontada(true));
    return () => cancelAnimationFrame(id);
  }, []);
  const f = Math.max(0, Math.min(1, fracao));
  // Mesmo um capítulo lido acende uma fresta visível.
  const visivel = f > 0 ? Math.max(f, 0.015) : 0;
  const altura = Math.round(largura * 1.72);
  return (
    <svg
      viewBox="0 0 64 110"
      width={largura}
      height={altura}
      aria-hidden
      className={`overflow-visible text-ink ${className}`}
    >
      <rect
        x="0.75"
        y="0.75"
        width="62.5"
        height="104.5"
        fill="none"
        stroke="currentColor"
        strokeOpacity="0.55"
        strokeWidth="1.5"
      />
      <rect
        x="5"
        y="5"
        width="54"
        height="96"
        fill="currentColor"
        style={{
          transformBox: 'fill-box',
          transformOrigin: 'bottom',
          transform: `scaleY(${montada ? visivel : 0})`,
          transition: 'transform 1400ms cubic-bezier(0.2, 0.7, 0.2, 1)',
        }}
        className="motion-reduce:!transition-none"
      />
      <line x1="-8" y1="107.5" x2="72" y2="107.5" stroke="var(--detalhe)" strokeWidth="3" />
    </svg>
  );
}
