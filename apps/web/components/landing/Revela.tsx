'use client';

import { useEffect, useRef, useState } from 'react';

/** Revela os filhos com a classe .revela quando a seção entra na tela (data-visivel). */
export function Revela({
  children,
  className = '',
  as: Tag = 'div',
  style,
}: {
  children: React.ReactNode;
  className?: string;
  style?: React.CSSProperties;
  as?: 'div' | 'section';
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [visivel, setVisivel] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const obs = new IntersectionObserver(
      ([e]) => e?.isIntersecting && (setVisivel(true), obs.disconnect()),
      { threshold: 0.15 },
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);
  return (
    <Tag ref={ref} data-visivel={visivel ? 'sim' : 'nao'} className={className} style={style}>
      {children}
    </Tag>
  );
}
