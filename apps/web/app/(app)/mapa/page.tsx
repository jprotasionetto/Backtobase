'use client';

import { diaDoPlano, livroPorAb, resumoProgresso, type StatusLivro } from '@back-to-base/core';
import { secoes } from '@back-to-base/data';
import Link from 'next/link';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Carregando } from '@/components/app/Estados';
import { IconeCheck, IconeFechar } from '@/components/app/Icones';
import { useLeitor } from '@/lib/leitor';

type Filtro = 'todos' | StatusLivro;
const FILTROS: { id: Filtro; rotulo: string }[] = [
  { id: 'todos', rotulo: 'Todos' },
  { id: 'em-andamento', rotulo: 'Em andamento' },
  { id: 'nao-iniciado', rotulo: 'Não iniciados' },
  { id: 'concluido', rotulo: 'Concluídos' },
];

function Bloco({
  ab,
  lidos,
  total,
  status,
  aoAbrir,
}: {
  ab: string;
  lidos: number;
  total: number;
  status: StatusLivro;
  aoAbrir: () => void;
}) {
  const nome = livroPorAb(ab)?.nome ?? ab;
  const pct = (lidos / total) * 100;
  return (
    <button
      type="button"
      onClick={aoAbrir}
      aria-label={`${nome}: ${lidos} de ${total} capítulos${status === 'concluido' ? ', concluído' : ''}`}
      className={`relative flex aspect-square min-h-[88px] flex-col items-center justify-center gap-1 rounded-md p-2 transition-transform hover:-translate-y-0.5 ${
        status === 'concluido'
          ? 'bg-success text-bg'
          : status === 'em-andamento'
            ? 'bg-surface text-ink ring-1 ring-line'
            : 'border border-line text-ink'
      }`}
    >
      {status === 'em-andamento' && (
        <svg
          width="26"
          height="26"
          viewBox="0 0 26 26"
          className="absolute right-2 top-2 -rotate-90"
          aria-hidden
        >
          <circle cx="13" cy="13" r="10" fill="none" stroke="var(--border)" strokeWidth="3" />
          <circle
            cx="13"
            cy="13"
            r="10"
            fill="none"
            stroke="var(--accent)"
            strokeWidth="3"
            strokeLinecap="round"
            strokeDasharray={2 * Math.PI * 10}
            strokeDashoffset={2 * Math.PI * 10 * (1 - pct / 100)}
          />
        </svg>
      )}
      <span className="font-display text-[1.625rem] uppercase leading-none">{ab}</span>
      <span
        className={`line-clamp-1 text-[0.6875rem] ${status === 'concluido' ? '' : 'text-ink-muted'}`}
      >
        {nome}
      </span>
      {status === 'concluido' && <IconeCheck className="absolute right-1.5 top-1.5 h-4 w-4" />}
    </button>
  );
}

function FolhaLivro({ ab, aoFechar }: { ab: string; aoFechar: () => void }) {
  const { lidos, alternar, estado } = useLeitor();
  const livro = livroPorAb(ab);
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    ref.current?.showModal();
  }, []);
  if (!livro) return null;
  const caps = Array.from({ length: livro.caps }, (_, i) => `${ab}.${i + 1}`);
  const doDia = new Set<string>(estado?.D ? diaDoPlano(estado.D).chs : []);
  const n = caps.filter((c) => lidos.has(c)).length;
  return (
    <dialog
      ref={ref}
      onClose={aoFechar}
      onClick={(e) => e.target === ref.current && ref.current.close()}
      aria-labelledby="titulo-livro"
      className="m-0 mt-auto max-h-[85svh] w-full max-w-none rounded-t-lg bg-bg p-0 text-ink backdrop:bg-black/50 md:m-auto md:max-w-lg md:rounded-lg"
    >
      <div className="p-5 pb-[calc(20px+env(safe-area-inset-bottom))]">
        <div className="flex items-start justify-between">
          <div>
            <h2 id="titulo-livro" className="font-display text-[2rem] uppercase leading-none">
              {livro.nome}
            </h2>
            <p className="mt-1 text-[0.9375rem] text-ink-muted">
              {n} de {livro.caps} capítulos lidos
            </p>
          </div>
          <button
            type="button"
            onClick={() => ref.current?.close()}
            aria-label="Fechar"
            className="grid h-11 w-11 place-items-center rounded-full hover:bg-surface-2"
          >
            <IconeFechar />
          </button>
        </div>
        <div className="mt-5 grid grid-cols-6 gap-2 sm:grid-cols-8">
          {caps.map((c, i) => {
            const lido = lidos.has(c);
            return (
              <button
                key={c}
                type="button"
                aria-pressed={lido}
                aria-label={`Capítulo ${i + 1}${doDia.has(c) ? ', leitura de hoje' : ''}`}
                onClick={() => void alternar([c], !lido)}
                className={`grid h-11 place-items-center rounded-sm text-[0.9375rem] font-semibold tabular-nums ${
                  lido ? 'bg-success text-bg' : 'bg-surface text-ink ring-1 ring-line'
                } ${doDia.has(c) ? 'outline outline-2 outline-offset-1 outline-accent' : ''}`}
              >
                {i + 1}
              </button>
            );
          })}
        </div>
        {doDia.size > 0 && caps.some((c) => doDia.has(c)) && (
          <p className="mt-3 text-[0.8125rem] text-ink-muted">
            Contorno laranja: capítulos da leitura de hoje.
          </p>
        )}
        <div className="mt-6 flex flex-wrap gap-3">
          <Link href={`/biblia?livro=${encodeURIComponent(ab)}&cap=1`} className="botao-principal">
            Abrir texto
          </Link>
          {n < livro.caps && (
            <button
              type="button"
              onClick={() => void alternar(caps, true)}
              className="botao-secundario"
            >
              Marcar livro inteiro
            </button>
          )}
          {n > 0 && (
            <button
              type="button"
              onClick={() => void alternar(caps, false)}
              className="min-h-11 px-2 font-semibold text-ink-muted hover:text-ink"
            >
              Desmarcar livro
            </button>
          )}
        </div>
      </div>
    </dialog>
  );
}

export default function Mapa() {
  const { lidos, pronto } = useLeitor();
  const [filtro, setFiltro] = useState<Filtro>('todos');
  const [aberto, setAberto] = useState<string | null>(null);
  const p = useMemo(() => resumoProgresso(new Set(lidos.keys())), [lidos]);
  if (!pronto) return <Carregando />;

  return (
    <main className="mx-auto max-w-5xl px-4 pb-10 pt-[max(env(safe-area-inset-top),20px)] sm:px-8">
      <p className="sobrelinha pt-4 text-ink-muted">Mapa da Bíblia</p>
      <h1 className="mt-2 font-display text-[3rem] uppercase leading-none text-ink">
        {p.livrosConcluidos} de 66 livros
      </h1>
      <div
        role="group"
        aria-label="Filtrar livros"
        className="-mx-4 mt-6 flex gap-2 overflow-x-auto px-4 pb-2"
      >
        {FILTROS.map((f) => (
          <button
            key={f.id}
            type="button"
            aria-pressed={filtro === f.id}
            onClick={() => setFiltro(f.id)}
            className={`min-h-11 shrink-0 rounded-pill px-4 text-[0.9375rem] font-semibold ${filtro === f.id ? 'bg-ink text-bg' : 'bg-surface text-ink-muted ring-1 ring-line'}`}
          >
            {f.rotulo}
          </button>
        ))}
      </div>

      {secoes.map((t) => (
        <section key={t.testamento} className="mt-10">
          <h2 className="font-ui text-h3 font-semibold text-ink">{t.titulo}</h2>
          {t.grupos.map((g) => {
            const livros = g.livros.filter(
              (ab) => filtro === 'todos' || p.porLivro[ab]?.status === filtro,
            );
            if (!livros.length) return null;
            return (
              <div key={g.nome} className="mt-5">
                <h3 className="sobrelinha mb-3 text-ink-muted">{g.nome}</h3>
                <div className="grid grid-cols-3 gap-3 sm:grid-cols-5 lg:grid-cols-6">
                  {livros.map((ab) => {
                    const l = p.porLivro[ab];
                    return l ? (
                      <Bloco
                        key={ab}
                        ab={ab}
                        lidos={l.lidos}
                        total={l.total}
                        status={l.status}
                        aoAbrir={() => setAberto(ab)}
                      />
                    ) : null;
                  })}
                </div>
              </div>
            );
          })}
        </section>
      ))}
      {aberto && <FolhaLivro ab={aberto} aoFechar={() => setAberto(null)} />}
    </main>
  );
}
