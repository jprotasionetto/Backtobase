'use client';

import {
  livroPorAb,
  rotuloReferencia,
  separarTituloSalmo,
  type Referencia,
} from '@back-to-base/core';
import { livros } from '@back-to-base/data';
import Link from 'next/link';
import { Fragment, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { carregarLivro } from '@/lib/biblia';
import { IconeFechar } from './Icones';

/** Contexto para referências relativas ("do versículo 3 ao 5"): o livro e o capítulo do trecho. */
export interface ContextoRef {
  ab: string;
  capitulo: number;
}

const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
// Nomes por extenso, do maior para o menor (para "1 Coríntios" vencer "Coríntios"), mais "Salmo".
const NOMES = [...livros.map((l) => l.nome), 'Salmo']
  .sort((a, b) => b.length - a.length)
  .map(esc)
  .join('|');
const SEP = String.raw`\s*(?:-|–|a|ao|até|e)\s*`;
const RE = new RegExp(
  String.raw`(${NOMES})\s+(\d{1,3})(?:[.:](\d{1,3})(?:${SEP}(\d{1,3}))?)?(?!\d)` +
    String.raw`|vers[íi]culos?\s+(\d{1,3})(?:${SEP}(\d{1,3}))?(?!\d)`,
  'gu',
);

function livroPorNome(nome: string) {
  if (nome === 'Salmo') return livroPorAb('Sl');
  return livros.find((l) => l.nome === nome);
}

/** Texto com cada referência bíblica tocável: abre os versículos e o capítulo. */
export function TextoComReferencias({
  texto,
  contexto,
}: {
  texto: string;
  contexto?: ContextoRef;
}) {
  const [aberta, setAberta] = useState<Referencia | null>(null);
  const partes: React.ReactNode[] = [];
  let ultimo = 0;
  for (const m of texto.matchAll(RE)) {
    const i = m.index ?? 0;
    let ref: Referencia | null = null;
    if (m[1]) {
      const l = livroPorNome(m[1]);
      const cap = Number(m[2]);
      if (l && cap >= 1 && cap <= l.caps) {
        const livro = livroPorAb(l.ab);
        if (livro) {
          ref = { livro, capitulo: cap };
          if (m[3]) {
            ref.versiculoInicio = Number(m[3]);
            ref.versiculoFim = m[4] ? Number(m[4]) : Number(m[3]);
          }
        }
      }
    } else if (m[5] && contexto) {
      const livro = livroPorAb(contexto.ab);
      if (livro) {
        const de = Number(m[5]);
        const ate = m[6] ? Number(m[6]) : de;
        if (ate >= de)
          ref = { livro, capitulo: contexto.capitulo, versiculoInicio: de, versiculoFim: ate };
      }
    }
    if (!ref) continue;
    partes.push(texto.slice(ultimo, i));
    const r = ref;
    partes.push(
      <button
        key={i}
        type="button"
        onClick={() => setAberta(r)}
        aria-haspopup="dialog"
        className="inline cursor-pointer text-left underline decoration-detalhe decoration-2 underline-offset-[5px] hover:decoration-current"
      >
        {m[0]}
      </button>,
    );
    ultimo = i + m[0].length;
  }
  partes.push(texto.slice(ultimo));
  return (
    <>
      {partes.map((p, k) => (
        <Fragment key={k}>{p}</Fragment>
      ))}
      {aberta &&
        createPortal(
          <JanelaReferencia referencia={aberta} aoFechar={() => setAberta(null)} />,
          document.body,
        )}
    </>
  );
}

/** Janela com os versículos da referência e o caminho para o capítulo inteiro. */
function JanelaReferencia({
  referencia: r,
  aoFechar,
}: {
  referencia: Referencia;
  aoFechar: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const [versos, setVersos] = useState<{ n: number; t: string }[] | null>(null);
  useEffect(() => {
    ref.current?.showModal();
    let vivo = true;
    void carregarLivro(r.livro.ab)
      .then((l) => {
        const cap = l[r.capitulo - 1] ?? [];
        const de = r.versiculoInicio ?? 1;
        const ate = Math.min(r.versiculoFim ?? Math.min(cap.length, 3), cap.length, de + 11);
        if (vivo)
          setVersos(
            cap.slice(de - 1, ate).map((t, k) => ({ n: de + k, t: separarTituloSalmo(t).texto })),
          );
      })
      .catch(() => vivo && setVersos([]));
    return () => {
      vivo = false;
    };
  }, [r]);
  const href = `/biblia?livro=${encodeURIComponent(r.livro.ab)}&cap=${r.capitulo}${r.versiculoInicio ? `&v=${r.versiculoInicio}` : ''}`;
  return (
    <dialog
      ref={ref}
      onClose={aoFechar}
      onClick={(e) => e.target === ref.current && ref.current.close()}
      aria-labelledby="titulo-ref"
      className="m-0 mt-auto max-h-[80svh] w-full max-w-none overflow-y-auto rounded-t-lg border border-line bg-surface p-0 not-italic text-ink backdrop:bg-black/60 md:m-auto md:max-w-lg md:rounded-lg"
    >
      <div className="px-6 pb-[calc(24px+env(safe-area-inset-bottom))] pt-6">
        <div className="flex items-start justify-between gap-4">
          <h2 id="titulo-ref" className="rotulo-ouro text-[0.8125rem] leading-snug">
            {rotuloReferencia(r, true)}
          </h2>
          <button
            type="button"
            onClick={() => ref.current?.close()}
            aria-label="Fechar"
            className="-mr-2 -mt-2 grid h-11 w-11 shrink-0 place-items-center text-ink-muted hover:text-ink"
          >
            <IconeFechar />
          </button>
        </div>
        <span className="soleira mt-3 block w-8" aria-hidden />
        <div className="mt-5 font-read text-[1.1875rem] leading-relaxed text-ink">
          {versos === null ? (
            <p className="text-ink-muted">Abrindo o texto…</p>
          ) : versos.length ? (
            versos.map((v) => (
              <span key={v.n}>
                <sup className="mr-1 font-ui text-[0.6875rem] font-semibold text-ink-muted">
                  {v.n}
                </sup>
                {v.t.replace(/\[([^\]]+)\]/g, '$1')}{' '}
              </span>
            ))
          ) : (
            <p className="text-ink-muted">Não deu para abrir o texto agora.</p>
          )}
        </div>
        <Link href={href} className="botao-principal mt-7 w-full">
          Abrir {r.livro.nome} {r.capitulo}
        </Link>
      </div>
    </dialog>
  );
}
