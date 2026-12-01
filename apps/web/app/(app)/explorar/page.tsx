'use client';

import { CabecalhoArte } from '@/components/app/HeroArte';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { ErroComTentar, Esqueleto } from '@/components/app/Estados';
import { IconeBusca } from '@/components/app/Icones';
import { BotaoSeguir, FotoPastor, SeloVerificado, useLista } from '@/components/app/Pastores';
import { api, plural, type PastorLista } from '@/lib/pastores';

function Cartao({ p }: { p: PastorLista }) {
  const [sigo, setSigo] = useState(p.eu_sigo);
  const [total, setTotal] = useState(p.seguidores);
  return (
    <li className="cartao flex flex-col gap-4 p-5 sm:p-6">
      <div className="flex items-start gap-4">
        <FotoPastor autor={p} tamanho={64} />
        <div className="min-w-0">
          <h2 className="frase m-0 text-[1.625rem] leading-tight text-ink">
            <Link href={`/pr/${p.slug}`} className="hover:underline">
              {p.nome}
            </Link>{' '}
            <SeloVerificado curto />
          </h2>
          <p className="m-0 mt-1 text-[0.9375rem] text-ink-suave">{p.igreja}</p>
          <p className="m-0 text-[0.8125rem] text-ink-muted">
            {p.cidade}, {p.estado}
            {p.denominacao ? ` · ${p.denominacao}` : ''}
          </p>
        </div>
      </div>
      {p.bio && <p className="m-0 line-clamp-3 text-[0.9375rem] text-ink-suave">{p.bio}</p>}
      <div className="mt-auto flex flex-wrap items-center gap-3">
        <BotaoSeguir
          pastor={p.id}
          seguindo={sigo}
          voltar="/explorar"
          aoMudar={(s, t) => {
            setSigo(s);
            setTotal(t);
          }}
        />
        <Link href={`/pr/${p.slug}`} className="botao-secundario min-h-11">
          Ver perfil
        </Link>
        <span className="text-[0.8125rem] text-ink-muted">
          {plural(total, 'seguidor', 'seguidores')}
        </span>
      </div>
    </li>
  );
}

/** Explorar pastores: só perfis verificados; busca por nome, cidade e denominação. */
export default function Explorar() {
  const [texto, setTexto] = useState('');
  const [busca, setBusca] = useState('');
  useEffect(() => {
    const t = setTimeout(() => setBusca(texto.trim()), 350);
    return () => clearTimeout(t);
  }, [texto]);
  const { lista, erro, recarregar } = useLista(() => api.explorar(busca), [busca]);

  return (
    <main>
      <CabecalhoArte
        arte="explorar"
        rotulo="Jornadas"
        titulo="Explorar pastores"
        texto="Pastores verificados que publicam planos de leitura, devocionais, reflexões e pregações. Siga para receber no seu Hoje."
      />
      <div className="mx-auto max-w-5xl px-4 pb-16 sm:px-10">
        <form role="search" onSubmit={(e) => e.preventDefault()} className="relative mt-8 max-w-xl">
          <label htmlFor="busca-pastor" className="sr-only">
            Buscar por nome, cidade ou denominação
          </label>
          <IconeBusca className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-ink-muted" />
          <input
            id="busca-pastor"
            type="search"
            value={texto}
            onChange={(e) => setTexto(e.target.value)}
            placeholder="Nome, cidade ou denominação"
            maxLength={80}
            className="min-h-12 w-full rounded-full border border-line bg-surface pl-12 pr-5 text-ink placeholder:text-ink-muted"
          />
        </form>

        <div className="mt-8" aria-live="polite">
          {erro ? (
            <ErroComTentar mensagem={erro} aoTentar={recarregar} />
          ) : lista === null ? (
            <Esqueleto linhas={6} />
          ) : lista.length === 0 ? (
            <p className="text-ink-suave">
              {busca
                ? `Nenhum pastor verificado encontrado para "${busca}".`
                : 'Ainda não há pastores verificados por aqui. Volte em breve.'}
            </p>
          ) : (
            <>
              <p className="sr-only">{plural(lista.length, 'pastor', 'pastores')}</p>
              <ul className="m-0 grid list-none gap-4 p-0 md:grid-cols-2">
                {lista.map((p) => (
                  <Cartao key={p.id} p={p} />
                ))}
              </ul>
            </>
          )}
        </div>

        <div className="cartao mt-12 flex flex-wrap items-center justify-between gap-4 p-6">
          <p className="m-0 text-ink-suave">
            <strong className="text-ink">É pastor?</strong> Crie o seu perfil de graça, monte o seu
            plano e publique para quem segue você.
          </p>
          <div className="flex flex-wrap gap-3">
            <Link href="/pastor/cadastro" className="botao-secundario min-h-11">
              Sou pastor
            </Link>
            <Link href="/estudio" className="botao-secundario min-h-11">
              Abrir o Estúdio
            </Link>
          </div>
        </div>
      </div>
    </main>
  );
}
