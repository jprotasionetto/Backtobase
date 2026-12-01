'use client';

import { parseReferencia } from '@back-to-base/core';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { CabecalhoPagina } from '@/components/app/Hub';
import {
  alternarMemorizar,
  aoMudarPessoal,
  lerMemorizar,
  lerNotas,
  lerSalvos,
  type Memorizar,
} from '@/lib/pessoal';

/** "Gn.4.4" -> link da Bíblia no versículo. */
function link(chave: string) {
  const [ab = '', cap = '1', v = '1'] = chave.split('.');
  return `/biblia?livro=${encodeURIComponent(ab)}&cap=${cap}&v=${v}`;
}

export default function Destaques() {
  const [notas, setNotas] = useState<[string, { texto: string; em: string }][]>([]);
  const [memo, setMemo] = useState<Memorizar[]>([]);
  const [salvos, setSalvos] = useState<string[]>([]);
  useEffect(() => {
    const ler = () => {
      setNotas(Object.entries(lerNotas()).sort((a, b) => b[1].em.localeCompare(a[1].em)));
      setMemo(lerMemorizar());
      setSalvos(lerSalvos());
    };
    ler();
    return aoMudarPessoal(ler);
  }, []);
  const vazio = !notas.length && !memo.length && !salvos.length;
  return (
    <main className="mx-auto max-w-3xl px-5 pb-16 pt-[max(env(safe-area-inset-top),32px)] sm:px-10">
      <CabecalhoPagina
        rotulo="Eu"
        titulo="Destaques e anotações"
        texto="Na Bíblia, toque num versículo para destacar, anotar ou memorizar. Os destaques ficam na sua conta; anotações e memorizar, neste aparelho."
      />
      {vazio && <p className="mt-10 text-ink-muted">Nada guardado ainda.</p>}
      {memo.length > 0 && (
        <section className="mt-12">
          <h2 className="rotulo-ouro">Para memorizar</h2>
          <ul className="mt-4 flex flex-col gap-4">
            {memo.map((m) => (
              <li key={m.chave} className="cartao p-6">
                <p className="frase text-[1.375rem] leading-snug text-ink">“{m.texto}”</p>
                <div className="mt-3 flex flex-wrap items-center justify-between gap-3 text-[0.875rem]">
                  <Link
                    href={link(m.chave)}
                    className="text-ink-suave underline-offset-4 hover:underline"
                  >
                    {m.referencia}
                  </Link>
                  <button
                    type="button"
                    onClick={() => alternarMemorizar(m)}
                    className="min-h-11 text-ink-muted hover:text-ink"
                  >
                    Tirar da lista
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}
      {notas.length > 0 && (
        <section className="mt-12">
          <h2 className="rotulo-ouro">Anotações</h2>
          <ul className="mt-4 flex flex-col gap-4">
            {notas.map(([chave, n]) => {
              const [ab = '', cap = '', v = ''] = chave.split('.');
              const ref = parseReferencia(`${ab} ${cap}.${v}`);
              return (
                <li key={chave} className="cartao p-6">
                  <Link href={link(chave)} className="sobrelinha text-ink-muted hover:text-ink">
                    {ref ? `${ref.livro.nome} ${cap}.${v}` : chave}
                  </Link>
                  <p className="mt-2 text-ink">{n.texto}</p>
                </li>
              );
            })}
          </ul>
        </section>
      )}
      {salvos.length > 0 && (
        <section className="mt-12">
          <h2 className="rotulo-ouro">Salvos neste aparelho</h2>
          <ul className="mt-4 flex flex-wrap gap-2">
            {salvos.map((s) => (
              <li
                key={s}
                className="rounded-full border border-line px-4 py-2 text-[0.9375rem] text-ink-suave"
              >
                {s}
              </li>
            ))}
          </ul>
        </section>
      )}
    </main>
  );
}
