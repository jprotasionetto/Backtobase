'use client';

import { CabecalhoArte } from '@/components/app/HeroArte';
import type { TipoPublicacao } from '@back-to-base/core';
import Link from 'next/link';
import { useState } from 'react';
import { ErroComTentar, Esqueleto } from '@/components/app/Estados';
import { CartaoPublicacao, FiltroTipo, FotoPastor, useLista } from '@/components/app/Pastores';
import { useLeitor } from '@/lib/leitor';
import { api } from '@/lib/pastores';

function LinhaDoTempo() {
  const [tipo, setTipo] = useState<TipoPublicacao | null>(null);
  const pastores = useLista(() => api.seguindo(), []);
  const { lista, erro, recarregar } = useLista(() => api.publicacoesSeguindo(tipo), [tipo]);
  const semNinguem = pastores.lista?.length === 0;
  return (
    <>
      {pastores.lista && pastores.lista.length > 0 && (
        <ul
          aria-label="Pastores que você segue"
          className="m-0 mt-8 flex list-none flex-wrap gap-3 p-0"
        >
          {pastores.lista.map((p) => (
            <li key={p.id}>
              <Link
                href={`/pr/${p.slug}`}
                className="flex min-h-11 items-center gap-2 rounded-full border border-line py-1 pl-1 pr-4 text-[0.875rem] text-ink-suave hover:text-ink"
              >
                <FotoPastor autor={p} tamanho={36} />
                {p.nome}
              </Link>
            </li>
          ))}
        </ul>
      )}
      {semNinguem ? (
        <div className="cartao mt-8 flex flex-col items-start gap-4 p-6">
          <p className="m-0 text-ink-suave">
            Você ainda não segue nenhum pastor. Quando seguir, as palavras, reflexões, análises e
            pregações deles aparecem aqui e no seu Hoje.
          </p>
          <Link href="/explorar" className="botao-principal min-h-11">
            Explorar pastores
          </Link>
        </div>
      ) : (
        <>
          <h2 className="sr-only">Publicações</h2>
          <div className="mt-8">
            <FiltroTipo valor={tipo} aoMudar={setTipo} />
          </div>
          <div className="mt-6" aria-live="polite">
            {erro ? (
              <ErroComTentar mensagem={erro} aoTentar={recarregar} />
            ) : lista === null ? (
              <Esqueleto linhas={6} />
            ) : lista.length === 0 ? (
              <p className="text-ink-suave">
                {tipo ? 'Nada deste tipo por enquanto.' : 'Nenhuma publicação nova por enquanto.'}
              </p>
            ) : (
              <div className="flex flex-col gap-4">
                {lista.map((p) => (
                  <CartaoPublicacao key={p.id} p={p} />
                ))}
              </div>
            )}
          </div>
        </>
      )}
    </>
  );
}

/** Aba Seguindo: linha do tempo com as publicações dos pastores seguidos. */
export default function Seguindo() {
  const { local } = useLeitor();
  return (
    <main>
      <CabecalhoArte
        arte="seguindo"
        rotulo="Jornadas"
        titulo="Seguindo"
        texto="O que os pastores que você segue publicaram."
      />
      <div className="mx-auto max-w-3xl px-4 pb-16 sm:px-10">
        {local ? (
          <div className="cartao mt-8 flex flex-col items-start gap-4 p-6">
            <p className="m-0 text-ink-suave">
              Para seguir pastores é preciso entrar com o seu e-mail. Só você vê quem você segue: o
              pastor recebe apenas o número de seguidores.
            </p>
            <div className="flex flex-wrap gap-3">
              <Link href="/entrar?voltar=/seguindo" className="botao-principal min-h-11">
                Entrar com e-mail
              </Link>
              <Link href="/explorar" className="botao-secundario min-h-11">
                Explorar pastores
              </Link>
            </div>
          </div>
        ) : (
          <LinhaDoTempo />
        )}
      </div>
    </main>
  );
}
