'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { CabecalhoPagina } from '@/components/app/Hub';
import {
  INTERVALOS,
  lerMemorizar,
  memorizarParaRevisar,
  revisar,
  type Memorizar,
} from '@/lib/pessoal';

const DATA = new Intl.DateTimeFormat('pt-BR', { day: 'numeric', month: 'long' });

/** Revisão em cartões: frente com a referência, verso com o texto. */
export default function RevisarMemorizar() {
  const [fila, setFila] = useState<Memorizar[] | null>(null);
  const [virado, setVirado] = useState(false);
  const [feitos, setFeitos] = useState(0);
  const [total, setTotal] = useState(0);

  useEffect(() => {
    setFila(memorizarParaRevisar());
    setTotal(lerMemorizar().length);
  }, []);

  const atual = fila?.[0];

  function responder(lembrei: boolean) {
    if (!atual) return;
    revisar(atual.chave, lembrei);
    setVirado(false);
    setFeitos((n) => n + 1);
    // "Ainda não" volta para o fim da fila de hoje, para tentar de novo.
    setFila((f) => (f ? [...f.slice(1), ...(lembrei ? [] : [{ ...atual }])] : f));
  }

  const proxima =
    fila && !atual
      ? lerMemorizar().sort((a, b) => a.proxima.localeCompare(b.proxima))[0]
      : undefined;

  return (
    <main className="mx-auto max-w-2xl px-4 pb-16 pt-[max(env(safe-area-inset-top),32px)] sm:px-10">
      <CabecalhoPagina
        rotulo="Memorizar"
        titulo="Esconder a Palavra no coração."
        texto={`Leia a referência, tente lembrar do texto e vire o cartão. Cada acerto empurra a próxima revisão: ${INTERVALOS.join(', ')} dias.`}
      />
      {fila === null ? null : !atual ? (
        <div className="cartao mt-10 p-8 text-center">
          <p className="frase text-[1.75rem] text-ink">
            {total === 0
              ? 'Nenhum versículo na lista.'
              : feitos
                ? 'Revisão feita por hoje.'
                : 'Nada para revisar hoje.'}
          </p>
          <p className="mt-3 text-ink-muted">
            {total === 0
              ? 'Na Bíblia, toque num versículo e escolha Memorizar.'
              : proxima
                ? `Próxima revisão em ${DATA.format(new Date(proxima.proxima))}.`
                : ''}
          </p>
          <Link href="/eu/destaques#memorizar" className="botao-secundario mt-6 inline-flex">
            Ver a lista
          </Link>
        </div>
      ) : (
        <>
          <p className="mt-8 text-[0.875rem] text-ink-muted" aria-live="polite">
            {fila.length === 1 ? 'Último cartão' : `${fila.length} cartões na fila`}
          </p>
          <button
            type="button"
            onClick={() => setVirado((v) => !v)}
            aria-label={virado ? 'Mostrar a referência' : 'Virar e ver o texto'}
            className="cartao mt-3 flex min-h-[320px] w-full flex-col items-center justify-center gap-4 p-8 text-center transition-colors hover:border-[var(--btb-gold)]"
          >
            {virado ? (
              <>
                <span className="frase text-[1.5rem] leading-snug text-ink sm:text-[1.75rem]">
                  “{atual.texto}”
                </span>
                <span className="sobrelinha text-[var(--btb-gold)]">{atual.referencia}</span>
              </>
            ) : (
              <>
                <span className="rotulo-ouro">Você lembra?</span>
                <span className="frase text-[2.5rem] leading-tight text-ink">
                  {atual.referencia}
                </span>
                <span className="text-[0.875rem] text-ink-muted">Toque para virar</span>
              </>
            )}
          </button>
          <div className="mt-6 grid grid-cols-2 gap-3" aria-live="polite">
            {virado ? (
              <>
                <button type="button" onClick={() => responder(false)} className="botao-secundario">
                  Ainda não
                </button>
                <button type="button" onClick={() => responder(true)} className="botao-principal">
                  Lembrei
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => setVirado(true)}
                className="botao-principal col-span-2"
              >
                Virar o cartão
              </button>
            )}
          </div>
        </>
      )}
    </main>
  );
}
