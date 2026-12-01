'use client';

import { livroPorAb } from '@back-to-base/core';
import { secoes } from '@back-to-base/data';
import { useEffect, useRef } from 'react';
import { useLeitor } from '@/lib/leitor';
import { IconeFechar } from './Icones';

const NOME_GRUPO: Record<string, string> = {
  'Livros históricos': 'Históricos',
  'Poéticos e sapienciais': 'Poéticos',
  'Profetas maiores': 'Profetas Maiores',
  'Profetas menores': 'Profetas Menores',
  Histórico: 'Atos',
  'Cartas gerais': 'Cartas Gerais',
  Profecia: 'Apocalipse',
};

/** Seletor de livro: a grade dos 66 livros por grupo, com o progresso de cada um. */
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
    d?.querySelector<HTMLElement>('[aria-current="true"]')?.focus();
  }, []);
  return (
    <dialog
      ref={ref}
      onClose={aoFechar}
      onClick={(e) => e.target === ref.current && ref.current.close()}
      aria-labelledby="titulo-indice"
      className="m-0 h-[100svh] max-h-none w-full max-w-none overflow-y-auto border-line bg-bg p-0 text-ink backdrop:bg-black/70 md:m-auto md:h-auto md:max-h-[86svh] md:max-w-4xl md:rounded-lg md:border"
    >
      <div className="sticky top-0 z-10 flex items-center justify-between border-b border-line bg-bg/95 px-5 pb-3 pt-[max(env(safe-area-inset-top),14px)] backdrop-blur md:pt-4">
        <h2 id="titulo-indice" className="rotulo-ouro">
          Escolha o livro
        </h2>
        <button
          type="button"
          onClick={() => ref.current?.close()}
          aria-label="Fechar"
          className="grid h-11 w-11 place-items-center text-ink"
        >
          <IconeFechar />
        </button>
      </div>
      <div className="flex flex-col gap-7 px-5 pb-[calc(32px+env(safe-area-inset-bottom))] pt-5">
        {secoes.map((t) => (
          <section key={t.testamento} aria-label={t.titulo} className="flex flex-col gap-5">
            <p className="sobrelinha border-b border-line pb-2.5 text-ink">{t.titulo}</p>
            {t.grupos.map((g) => (
              <div key={g.nome}>
                <p className="sobrelinha mb-2.5 text-[0.625rem] text-ink-muted">
                  {NOME_GRUPO[g.nome] ?? g.nome}
                </p>
                <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
                  {g.livros.map((ab) => {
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
                          className={`flex min-h-[52px] w-full items-center justify-between gap-2 rounded-[12px] border px-3.5 text-left transition-colors ${eAtual ? 'border-[#F2EFE8] bg-[#F2EFE8] text-[#0A0A0A]' : 'border-line bg-surface text-ink hover:border-ink-muted'}`}
                        >
                          <span className="frase text-[1.25rem] leading-tight">{l.nome}</span>
                          <span
                            className={`shrink-0 text-[0.6875rem] tabular-nums ${eAtual ? 'text-[#3D3A35]' : n ? 'text-[var(--btb-gold)]' : 'text-ink-muted'}`}
                          >
                            {n ? `${n}/${l.caps}` : l.caps}
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
          </section>
        ))}
      </div>
    </dialog>
  );
}
