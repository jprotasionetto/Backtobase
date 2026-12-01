'use client';

import { livroPorAb, separarTituloSalmo } from '@back-to-base/core';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { carregarLivro } from '@/lib/biblia';
import {
  carregarDados,
  lerRef,
  mensagemDeErro,
  type Cruzadas,
  type RefCompacta,
} from '@/lib/dados';
import { CreditoFonte } from './Ferramentas';
import { IconeFechar } from './Icones';

interface Item extends RefCompacta {
  votos: number;
  texto: string;
}

const limpar = (bruto: string) => separarTituloSalmo(bruto).texto.replace(/\[([^\]]+)\]/g, '$1');

/** As 10 referências cruzadas mais votadas de um versículo, com o texto de cada uma. */
export async function buscarRelacionadas(
  ab: string,
  capitulo: number,
  versiculo: number,
): Promise<Item[]> {
  const livro = livroPorAb(ab);
  if (!livro) return [];
  const mapa = await carregarDados<Cruzadas>(`cruzadas/${livro.usfm}.json`);
  const ligacoes = (mapa[`${capitulo}.${versiculo}`] ?? []).slice(0, 10);
  const itens = await Promise.all(
    ligacoes.map(async ([alvo, votos]) => {
      const r = lerRef(alvo);
      if (!r) return null;
      const cap = (await carregarLivro(r.ab))[r.capitulo - 1] ?? [];
      const fim = r.versiculoFim ?? r.versiculo;
      const texto = cap
        .slice(r.versiculo - 1, fim)
        .map(limpar)
        .join(' ');
      return { ...r, votos, texto };
    }),
  );
  return itens.filter((i): i is Item => i !== null);
}

/** Janela "Passagens relacionadas" (referências cruzadas da OpenBible.info). */
export function Relacionadas({
  ab,
  capitulo,
  versiculo,
  aoFechar,
}: {
  ab: string;
  capitulo: number;
  versiculo: number;
  aoFechar: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const [itens, setItens] = useState<Item[] | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  useEffect(() => ref.current?.showModal(), []);
  useEffect(() => {
    let vivo = true;
    buscarRelacionadas(ab, capitulo, versiculo)
      .then((r) => vivo && setItens(r))
      .catch(() => vivo && setErro(mensagemDeErro()));
    return () => {
      vivo = false;
    };
  }, [ab, capitulo, versiculo]);
  const origem = `${livroPorAb(ab)?.nome ?? ab} ${capitulo}.${versiculo}`;

  return (
    <dialog
      ref={ref}
      onClose={aoFechar}
      aria-labelledby="titulo-relacionadas"
      className="m-0 mt-auto max-h-[85svh] w-full max-w-none overflow-y-auto rounded-t-lg border border-line bg-surface p-0 text-ink backdrop:bg-black/60 md:m-auto md:max-w-xl md:rounded-lg"
    >
      <div className="flex flex-col gap-4 p-6 pb-[calc(24px+env(safe-area-inset-bottom))]">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="rotulo-ouro">Passagens relacionadas</p>
            <h2 id="titulo-relacionadas" className="frase mt-2 text-[2rem] leading-tight text-ink">
              {origem}
            </h2>
          </div>
          <button
            type="button"
            onClick={() => ref.current?.close()}
            aria-label="Fechar"
            className="-mr-2 -mt-2 grid h-11 w-11 shrink-0 place-items-center text-ink-muted"
          >
            <IconeFechar />
          </button>
        </div>

        {erro && (
          <p role="alert" className="text-ink-suave">
            {erro}
          </p>
        )}
        {!erro && !itens && (
          <p role="status" className="text-ink-muted">
            Procurando passagens relacionadas…
          </p>
        )}
        {itens?.length === 0 && (
          <p className="text-ink-suave">Não há referências cruzadas para este versículo.</p>
        )}
        {itens && itens.length > 0 && (
          <ol className="divide-y divide-line">
            {itens.map((i) => (
              <li key={i.rotulo}>
                <Link href={i.href} onClick={() => ref.current?.close()} className="block py-3.5">
                  <span className="sobrelinha text-ouro">{i.rotulo}</span>
                  <span className="mt-1.5 block font-read text-[1.0625rem] leading-relaxed text-ink">
                    {i.texto}
                  </span>
                </Link>
              </li>
            ))}
          </ol>
        )}
        <CreditoFonte>Referências cruzadas: OpenBible.info, CC BY.</CreditoFonte>
      </div>
    </dialog>
  );
}
