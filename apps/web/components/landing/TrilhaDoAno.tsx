'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import type { DiaTrilha } from '@/lib/landing-dados';

/**
 * Assinatura da landing: os 365 dias do plano Dois Trilhos numa linha só.
 * Em cima o trilho do AT (todo dia); embaixo NT de segunda a sexta e Salmos no fim de semana.
 * Toque, arraste ou use as setas para ver a leitura de cada dia.
 */
export function TrilhaDoAno({ dias, grupos }: { dias: DiaTrilha[]; grupos: string[] }) {
  const [ativo, setAtivo] = useState(1);
  const [visivel, setVisivel] = useState(false);
  const raiz = useRef<HTMLDivElement>(null);
  const tocou = useRef(false);

  // Entra em cena quando aparece na tela e percorre o ano uma vez.
  useEffect(() => {
    const el = raiz.current;
    if (!el) return;
    const reduzir = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const obs = new IntersectionObserver(
      ([e]) => {
        if (!e?.isIntersecting) return;
        obs.disconnect();
        setVisivel(true);
        if (reduzir) return;
        const inicio = performance.now();
        const duracao = 2600;
        const passo = (t: number) => {
          if (tocou.current) return;
          const p = Math.min(1, (t - inicio - 900) / duracao);
          if (p > 0) setAtivo(Math.max(1, Math.round(1 + (1 - Math.pow(1 - p, 3)) * 364)));
          if (p < 1) requestAnimationFrame(passo);
        };
        requestAnimationFrame(passo);
      },
      { threshold: 0.35 },
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  const escolher = useCallback((alvo: EventTarget | null) => {
    const el = (alvo as HTMLElement | null)?.closest?.('[data-dia]') as HTMLElement | null;
    if (!el) return;
    tocou.current = true;
    setAtivo(Number(el.dataset.dia));
  }, []);

  const teclado = (e: React.KeyboardEvent) => {
    const passos: Record<string, number> = {
      ArrowRight: 1,
      ArrowUp: 1,
      ArrowLeft: -1,
      ArrowDown: -1,
      PageUp: 7,
      PageDown: -7,
    };
    let novo: number | null = null;
    if (e.key in passos) novo = ativo + (passos[e.key] ?? 0);
    if (e.key === 'Home') novo = 1;
    if (e.key === 'End') novo = 365;
    if (novo === null) return;
    e.preventDefault();
    tocou.current = true;
    setAtivo(Math.min(365, Math.max(1, novo)));
  };

  const d = dias[ativo - 1] ?? dias[0];
  if (!d) return null;
  const grupo1 = grupos[d.g1] ?? '';
  const grupo2 = d.salmo ? 'Salmos' : (grupos[d.g2] ?? '');

  return (
    <div ref={raiz} data-trilha={visivel ? 'sim' : 'nao'}>
      {/* Leitura do dia escolhido */}
      <div
        className="mb-8 flex min-h-[132px] flex-wrap items-end gap-x-10 gap-y-4"
        aria-live="polite"
      >
        <div>
          <p className="sobrelinha text-[#A49CA6]">Dia</p>
          <p className="font-display text-[4.5rem] leading-[0.9] tabular-nums text-[#EDE6DA] md:text-[6rem]">
            {d.dia}
          </p>
        </div>
        <div className="pb-2">
          <p className="font-ui text-[1.3125rem] font-semibold text-[#EDE6DA]">
            {d.at} <span className="text-[#A49CA6]">·</span> {d.t2}
          </p>
          <p className="mt-1 text-[0.8125rem] text-[#A49CA6]">
            {grupo1}
            {grupo2 && grupo2 !== grupo1 ? ` e ${grupo2}` : ''}
          </p>
          <p className="mt-2 h-7 font-accent text-xl italic text-base-laranja-claro">
            {d.marco ? `${d.marco[0]?.toUpperCase()}${d.marco.slice(1)}` : ''}
          </p>
        </div>
      </div>

      {/* Os 365 dias */}
      <div
        role="slider"
        tabIndex={0}
        aria-label="Os 365 dias do plano"
        aria-valuemin={1}
        aria-valuemax={365}
        aria-valuenow={d.dia}
        aria-valuetext={`Dia ${d.dia}: ${d.at} e ${d.t2}${d.marco ? `, ${d.marco}` : ''}`}
        onKeyDown={teclado}
        onPointerDown={(e) => escolher(e.target)}
        onPointerMove={(e) =>
          (e.pointerType === 'mouse' || e.buttons) &&
          escolher(document.elementFromPoint(e.clientX, e.clientY))
        }
        className="trilha grid cursor-crosshair touch-none select-none gap-y-5 rounded-md p-1 md:gap-y-0"
      >
        {dias.map((x) => {
          const sel = x.dia === d.dia;
          return (
            <div
              key={x.dia}
              data-dia={x.dia}
              className="flex flex-col gap-[3px] px-[0.5px]"
              style={{ ['--i' as string]: x.dia }}
            >
              <span
                className="barra block h-9 origin-bottom rounded-[1px] md:h-16"
                style={{
                  background: sel
                    ? 'var(--bb-laranja)'
                    : x.g1 % 2
                      ? 'rgb(237 230 218 / 0.38)'
                      : 'rgb(237 230 218 / 0.78)',
                }}
              />
              <span
                className="barra block h-5 origin-top rounded-[1px] md:h-9"
                style={{
                  background: sel
                    ? 'var(--bb-laranja)'
                    : x.salmo
                      ? 'rgb(96 173 216 / 0.55)'
                      : x.g2 % 2
                        ? 'rgb(237 230 218 / 0.28)'
                        : 'rgb(237 230 218 / 0.6)',
                }}
              />
              <span
                className={`mx-auto mt-1 block h-1 w-1 rounded-full ${x.marco ? 'bg-[#A49CA6]' : ''}`}
              />
            </div>
          );
        })}
      </div>

      <dl className="mt-6 grid gap-3 text-[0.8125rem] text-[#A49CA6] sm:grid-cols-2">
        <div className="flex items-center gap-3">
          <span className="h-2 w-6 rounded-[1px] bg-[rgb(237_230_218/0.78)]" aria-hidden />
          <dt className="sr-only">Trilho 1</dt>
          <dd>Trilho 1: Antigo Testamento, todos os dias</dd>
        </div>
        <div className="flex items-center gap-3">
          <span className="h-2 w-6 rounded-[1px] bg-[rgb(237_230_218/0.6)]" aria-hidden />
          <span className="-ml-2 h-2 w-3 rounded-[1px] bg-[rgb(96_173_216/0.55)]" aria-hidden />
          <dt className="sr-only">Trilho 2</dt>
          <dd>Trilho 2: Novo Testamento de segunda a sexta, Salmos no fim de semana</dd>
        </div>
      </dl>
    </div>
  );
}
