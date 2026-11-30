'use client';

import {
  diaDoPlano,
  formatarNumero,
  livroPorAb,
  resumoProgresso,
  type StatusLivro,
} from '@back-to-base/core';
import { secoes } from '@back-to-base/data';
import Link from 'next/link';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Carregando } from '@/components/app/Estados';
import { Porta } from '@/components/app/Porta';
import { IconeFechar } from '@/components/app/Icones';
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
  const concluido = status === 'concluido';
  return (
    <button
      type="button"
      onClick={aoAbrir}
      aria-label={`${nome}: ${lidos} de ${total} capítulos${concluido ? ', concluído' : ''}`}
      className={`relative flex min-h-[76px] flex-col items-start justify-between overflow-hidden rounded-sm p-3 text-left transition-colors ${
        concluido ? 'bg-ink text-bg' : 'border border-line text-ink hover:border-ink-muted'
      }`}
    >
      <span className="font-display text-[0.8125rem] font-semibold uppercase tracking-[0.18em]">
        {ab}
      </span>
      <span
        className={`line-clamp-1 text-[0.75rem] ${concluido ? 'opacity-70' : 'text-ink-muted'}`}
      >
        {status === 'em-andamento' ? `${lidos}/${total}` : nome}
      </span>
      {status === 'em-andamento' && (
        <span className="absolute inset-x-0 bottom-0 h-[2px] bg-line" aria-hidden>
          <span className="block h-full bg-detalhe" style={{ width: `${pct}%` }} />
        </span>
      )}
    </button>
  );
}

const NOME_GRUPO: Record<string, string> = {
  'Livros históricos': 'Históricos',
  'Poéticos e sapienciais': 'Poéticos',
  'Profetas maiores': 'Profetas Maiores',
  'Profetas menores': 'Profetas Menores',
  Histórico: 'Atos',
  'Cartas gerais': 'Cartas Gerais',
  Profecia: 'Apocalipse',
};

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
      className="m-0 mt-auto max-h-[85svh] w-full max-w-none rounded-t-md bg-bg p-0 text-ink backdrop:bg-black/50 md:m-auto md:max-w-lg md:rounded-md"
    >
      <div className="p-5 pb-[calc(20px+env(safe-area-inset-bottom))]">
        <div className="flex items-start justify-between">
          <div>
            <h2 id="titulo-livro" className="titulo-marca text-[1.25rem] leading-tight">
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
                  lido ? 'bg-ink text-bg' : 'border border-line text-ink'
                } ${doDia.has(c) ? 'outline outline-2 outline-offset-1 outline-detalhe' : ''}`}
              >
                {i + 1}
              </button>
            );
          })}
        </div>
        {doDia.size > 0 && caps.some((c) => doDia.has(c)) && (
          <p className="mt-3 text-[0.8125rem] text-ink-muted">
            Contorno vinho: capítulos da leitura de hoje.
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
              className="botao-secundario text-ink"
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

export default function Progresso() {
  const { lidos, pronto } = useLeitor();
  const [filtro, setFiltro] = useState<Filtro>('todos');
  const [aberto, setAberto] = useState<string | null>(null);
  const p = useMemo(() => resumoProgresso(new Set(lidos.keys())), [lidos]);
  if (!pronto) return <Carregando />;

  return (
    <main className="mx-auto max-w-5xl px-4 pb-10 pt-[max(env(safe-area-inset-top),20px)] sm:px-8">
      <header className="pr-28 pt-4 md:pr-0">
        <p className="sobrelinha text-ink-muted">Meu progresso</p>
      </header>
      <div className="entra mt-8 flex items-end gap-6 sm:gap-8">
        <Porta fracao={p.total / 1189} largura={76} />
        <div className="pb-8">
          <h1 className="text-ink">
            <span className="frase block text-[clamp(4.5rem,20vw,7rem)] leading-[0.9]">
              {formatarNumero(p.total)}
            </span>
            <span className="sobrelinha mt-5 block text-ink-muted">de 1.189 capítulos</span>
          </h1>
        </div>
      </div>
      <dl className="mt-10 grid grid-cols-3 border-y border-line">
        {[
          { rotulo: 'Antigo Testamento', valor: p.at, total: 929 },
          { rotulo: 'Novo Testamento', valor: p.nt, total: 260 },
          { rotulo: 'Livros concluídos', valor: p.livrosConcluidos, total: 66 },
        ].map((m) => (
          <div key={m.rotulo} className="py-5 pr-3 [&+&]:border-l [&+&]:border-line [&+&]:pl-4">
            <dt className="text-[0.75rem] leading-tight text-ink-muted">{m.rotulo}</dt>
            <dd className="mt-2 text-ink">
              <span className="frase text-[1.75rem] leading-none">{formatarNumero(m.valor)}</span>
              <span className="ml-1 text-[0.8125rem] text-ink-muted">
                / {formatarNumero(m.total)}
              </span>
            </dd>
            <dd className="mt-3 h-[2px] bg-line" aria-hidden>
              <span
                className="block h-full bg-ink"
                style={{ width: `${(m.valor / m.total) * 100}%` }}
              />
            </dd>
          </div>
        ))}
      </dl>
      <div
        role="group"
        aria-label="Filtrar livros"
        className="-mx-4 mt-8 flex gap-2 overflow-x-auto px-4 pb-2"
      >
        {FILTROS.map((f) => (
          <button
            key={f.id}
            type="button"
            aria-pressed={filtro === f.id}
            onClick={() => setFiltro(f.id)}
            className={`min-h-11 shrink-0 rounded-sm px-4 text-[0.875rem] font-medium ${filtro === f.id ? 'bg-ink text-bg' : 'border border-line text-ink-muted'}`}
          >
            {f.rotulo}
          </button>
        ))}
      </div>

      {secoes.map((t) => (
        <section key={t.testamento} className="mt-10">
          <h2 className="sobrelinha border-b border-line pb-3 text-ink">{t.titulo}</h2>
          {t.grupos.map((g) => {
            const livros = g.livros.filter(
              (ab) => filtro === 'todos' || p.porLivro[ab]?.status === filtro,
            );
            if (!livros.length) return null;
            return (
              <div key={g.nome} className="mt-5">
                <h3 className="mb-3 flex items-baseline justify-between gap-3">
                  <span className="sobrelinha text-ink-muted">{NOME_GRUPO[g.nome] ?? g.nome}</span>
                  <span className="text-[0.75rem] tabular-nums text-ink-muted">
                    {g.livros.filter((ab) => p.porLivro[ab]?.status === 'concluido').length} de{' '}
                    {g.livros.length} concluídos
                  </span>
                </h3>
                <div className="grid grid-cols-3 gap-2 sm:grid-cols-5 lg:grid-cols-7">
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
