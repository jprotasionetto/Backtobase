'use client';

import { useEffect } from 'react';

/**
 * Celebração da marca: a luz acende na soleira ("alguém esperando você voltar").
 * Sem halo, sem brilho, sem gradiente. Dia 1,5 s; livro, marco e ano um pouco mais.
 */
export function Celebracao({
  titulo,
  texto,
  duracao = 1500,
  aoFim,
}: {
  titulo: string;
  texto?: string;
  duracao?: number;
  aoFim: () => void;
}) {
  useEffect(() => {
    const t = setTimeout(aoFim, duracao + 1200);
    return () => clearTimeout(t);
  }, [aoFim, duracao]);
  return (
    <div
      role="status"
      aria-live="assertive"
      className="pointer-events-none fixed inset-0 z-50 grid place-items-center bg-[rgb(10_10_10/0.72)] px-6"
    >
      <div className="entra sempre-escuro palco relative w-full max-w-sm border border-line px-8 py-10 text-center">
        { }
        <img
          src="/brand/svg/simbolo-escuro.svg"
          alt=""
          width={50}
          height={60}
          className="mx-auto"
        />
        <div
          className="soleira soleira-acende mx-auto mt-5 w-16"
          style={{ animationDuration: `${duracao}ms` }}
          aria-hidden
        />
        <p className="mt-6 font-ui text-h3 font-semibold text-ink">{titulo}</p>
        {texto && <p className="frase mt-2 text-xl text-ink">{texto}</p>}
      </div>
    </div>
  );
}
