'use client';

import { livroPorAb } from '@back-to-base/core';
import { secoes } from '@back-to-base/data';
import { useEffect, useRef } from 'react';
import { useLeitor } from '@/lib/leitor';
import { IconeFechar } from './Icones';

/**
 * Índice dos 66 livros como o sumário de uma Bíblia impressa: nomes grandes em Cormorant,
 * agrupados por testamento, com quantos capítulos você já leu de cada um.
 */
export function IndiceLivros({
  atual,
  aoEscolher,
  aoFechar,
}: {
  atual: string;
  aoEscolher: (ab: string) => void;
  aoFechar: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const { lidos } = useLeitor();
  useEffect(() => {
    const d = ref.current;
    d?.showModal();
    d?.querySelector<HTMLElement>('[aria-current="true"]')?.scrollIntoView({ block: 'center' });
  }, []);
  return (
    <dialog
      ref={ref}
      onClose={aoFechar}
      aria-labelledby="titulo-indice"
      className="palco m-0 h-[100svh] max-h-none w-full max-w-none overflow-y-auto p-0 backdrop:bg-black/60"
    >
      <div className="sticky top-0 z-10 flex items-center justify-between border-b border-line bg-bg/95 px-4 pb-3 pt-[max(env(safe-area-inset-top),14px)] backdrop-blur">
        <h2 id="titulo-indice" className="sobrelinha text-ink-muted">
          Livros da Bíblia
        </h2>
        <button
          type="button"
          onClick={() => ref.current?.close()}
          aria-label="Fechar o índice"
          className="grid h-11 w-11 place-items-center text-ink"
        >
          <IconeFechar />
        </button>
      </div>
      <div className="px-4 pb-[calc(32px+env(safe-area-inset-bottom))]">
        {secoes.map((t) => (
          <section key={t.testamento} aria-label={t.titulo} className="mt-8">
            <p className="sobrelinha border-b border-line pb-3 text-ink-muted">{t.titulo}</p>
            <ul>
              {t.grupos
                .flatMap((g) => g.livros)
                .map((ab) => {
                  const l = livroPorAb(ab);
                  if (!l) return null;
                  let n = 0;
                  for (let c = 1; c <= l.caps; c++) if (lidos.has(`${ab}.${c}`)) n++;
                  const eAtual = ab === atual;
                  return (
                    <li key={ab}>
                      <button
                        type="button"
                        onClick={() => aoEscolher(ab)}
                        aria-current={eAtual ? 'true' : undefined}
                        className="flex w-full items-baseline justify-between gap-4 border-b border-line py-3 text-left"
                      >
                        <span
                          className={`frase text-[2rem] leading-tight ${eAtual ? 'text-ink' : 'text-ink/80'}`}
                        >
                          {l.nome}
                          {eAtual && (
                            <span
                              className="soleira ml-3 inline-block w-6 align-middle"
                              aria-hidden
                            />
                          )}
                        </span>
                        <span className="shrink-0 text-[0.75rem] tabular-nums text-ink-muted">
                          {n ? `${n}/${l.caps}` : `${l.caps} cap.`}
                        </span>
                      </button>
                    </li>
                  );
                })}
            </ul>
          </section>
        ))}
      </div>
    </dialog>
  );
}
