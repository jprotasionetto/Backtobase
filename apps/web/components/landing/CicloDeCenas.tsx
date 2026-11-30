'use client';

import { useEffect, useState } from 'react';
import { IconePausar, IconeTocar } from '@/components/app/Icones';
import { Ilustracao, LEGENDA, type Cena } from '@/components/app/Ilustracao';

/** O ano em cenas: do "Haja luz" de Gênesis à porta aberta do Apocalipse. */
const JORNADA: { cena: Cena; trecho: string }[] = [
  { cena: 'criacao', trecho: 'Gênesis 1 a 11' },
  { cena: 'patriarcas', trecho: 'Gênesis 12 a 50' },
  { cena: 'exodo', trecho: 'Êxodo 1 a 18' },
  { cena: 'lei', trecho: 'Êxodo 19 a Deuteronômio' },
  { cena: 'historicos', trecho: 'Josué a Ester' },
  { cena: 'poeticos', trecho: 'Jó a Cantares' },
  { cena: 'profetas', trecho: 'Isaías a Malaquias' },
  { cena: 'evangelhos', trecho: 'Mateus a João' },
  { cena: 'atos', trecho: 'Atos' },
  { cena: 'cartas', trecho: 'Romanos a Judas' },
  { cena: 'porta', trecho: 'Apocalipse' },
];

const TEMPO = 5600;

export function CicloDeCenas() {
  const [i, setI] = useState(0);
  const [pausado, setPausado] = useState(false);
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) setPausado(true);
  }, []);
  useEffect(() => {
    if (pausado) return;
    const t = setTimeout(() => setI((k) => (k + 1) % JORNADA.length), TEMPO);
    return () => clearTimeout(t);
  }, [i, pausado]);
  const atual = JORNADA[i] ?? JORNADA[0];
  if (!atual) return null;
  return (
    <div className="w-full">
      <Ilustracao key={atual.cena} cena={atual.cena} legenda={false} className="text-ink" />
      <div className="mt-6 flex items-end justify-between gap-4" aria-live="polite">
        <p>
          <span className="sobrelinha block text-ink-muted">{atual.trecho}</span>
          <span className="frase mt-1.5 block text-[1.375rem] text-ink">{LEGENDA[atual.cena]}</span>
        </p>
        <button
          type="button"
          onClick={() => setPausado((p) => !p)}
          aria-label={pausado ? 'Continuar as cenas' : 'Pausar as cenas'}
          className="grid h-11 w-11 shrink-0 place-items-center text-ink-muted hover:text-ink"
        >
          {pausado ? <IconeTocar className="h-5 w-5" /> : <IconePausar className="h-5 w-5" />}
        </button>
      </div>
      <ol className="mt-4 grid grid-cols-11 gap-1" aria-label="As partes da Bíblia">
        {JORNADA.map((j, k) => (
          <li key={j.cena}>
            <button
              type="button"
              onClick={() => setI(k)}
              aria-label={`${j.trecho}: ${LEGENDA[j.cena]}`}
              aria-current={k === i ? 'step' : undefined}
              className="group flex h-6 w-full items-center"
            >
              <span
                className={`block h-[2px] w-full transition-colors ${k === i ? 'bg-detalhe' : k < i ? 'bg-ink' : 'bg-line group-hover:bg-ink-muted'}`}
              />
            </button>
          </li>
        ))}
      </ol>
    </div>
  );
}
