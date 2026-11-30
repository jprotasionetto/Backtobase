'use client';

import { useEffect } from 'react';

/** Halo iridescente: só em celebrações (dia 1,5 s; livro, marco e ano um pouco mais). */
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
      className="pointer-events-none fixed inset-0 z-50 grid place-items-center px-6"
    >
      <div
        className="halo-celebracao absolute h-[min(80vw,420px)] w-[min(80vw,420px)] rounded-full"
        style={{ ['--dur' as string]: `${duracao}ms` }}
        aria-hidden
      />
      <div className="entra relative max-w-sm rounded-lg bg-base-noite px-6 py-5 text-center text-[#EDE6DA] shadow-float">
        <p className="font-ui text-h3 font-semibold">{titulo}</p>
        {texto && <p className="mt-1 font-accent text-lg italic text-[#EDE6DA]">{texto}</p>}
      </div>
    </div>
  );
}
