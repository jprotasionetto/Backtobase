'use client';

import Link from 'next/link';
import { registrar } from '@/lib/eventos';

/** Link que registra o clique antes de navegar (sem atrasar a navegação). */
export function BotaoRastreado({
  href,
  evento,
  origem,
  className,
  children,
}: {
  href: string;
  evento: string;
  origem: string;
  className?: string;
  children: React.ReactNode;
}) {
  const externo = /^(https?:|mailto:|tel:)/.test(href);
  const aoClicar = () => registrar(evento, { origem });
  return externo ? (
    <a
      href={href}
      onClick={aoClicar}
      className={className}
      target="_blank"
      rel="noopener noreferrer"
    >
      {children}
    </a>
  ) : (
    <Link href={href} onClick={aoClicar} className={className}>
      {children}
    </Link>
  );
}
