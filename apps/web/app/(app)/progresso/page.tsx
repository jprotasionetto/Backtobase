'use client';

import {
  diaDoPlano,
  formatarNumero,
  livroPorAb,
  resumoProgresso,
  type StatusLivro,
} from '@back-to-base/core';
import { secoes } from '@back-to-base/data';
import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Carregando } from '@/components/app/Estados';
import { Anel } from '@/components/app/Anel';
import { ARTE } from '@/lib/arte';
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
      className={`relative flex min-h-[84px] flex-col items-start justify-between overflow-hidden rounded-md p-3.5 text-left transition-colors ${
        concluido ? 'bg-[var(--btb-gold)] text-[#0A0A0A]' : 'cartao text-ink hover:border-ink-muted'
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
        <span className="absolute inset-x-0 bottom-0 h-[3px] bg-line" aria-hidden>
          <span className="block h-full bg-vinho" style={{ width: `${pct}%` }} />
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
                  lido ? 'bg-[var(--btb-gold)] text-[#0A0A0A]' : 'border border-line text-ink'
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
    <main className="pb-10">
      {/* Topo: a pintura da caminhada e o anel dourado */}
      <section
        aria-labelledby="t-progresso"
        className="relative flex min-h-[420px] items-end overflow-hidden"
      >
        <Image
          src={ARTE.criacao.arquivo}
          alt={ARTE.criacao.alt}
          fill
          priority
          sizes="(min-width: 768px) calc(100vw - 260px), 100vw"
          className="object-cover"
        />
        <div
          aria-hidden
          className="absolute inset-0 bg-[linear-gradient(0deg,#0a0a0a_0%,rgb(10_10_10/0.85)_45%,rgb(10_10_10/0.3)_100%)] md:bg-[linear-gradient(90deg,rgb(10_10_10/0.96)_0%,rgb(10_10_10/0.75)_45%,rgb(10_10_10/0.15)_100%)]"
        />
        <div
          aria-hidden
          className="absolute inset-0 bg-[linear-gradient(0deg,#0a0a0a_0%,rgb(10_10_10/0)_45%)]"
        />
        <div className="relative flex w-full flex-wrap items-end justify-between gap-8 px-5 pb-10 pt-40 sm:px-10 md:px-16 md:pt-24">
          <div className="entra">
            <p className="rotulo-ouro">Meu progresso</p>
            <h1
              id="t-progresso"
              className="frase mt-4 text-[clamp(3.25rem,11vw,5.5rem)] leading-[0.95] text-[#F2EFE8]"
            >
              {formatarNumero(p.total)} de 1.189
            </h1>
            <p className="mt-3 text-[1.0625rem] text-[#D9D4CA]">
              capítulos lidos, um dia de cada vez.
            </p>
          </div>
          <div className="flex items-center gap-5 rounded-md border border-[rgb(242_239_232/0.14)] bg-[rgb(10_10_10/0.6)] px-6 py-5 backdrop-blur-sm">
            <Anel fracao={p.total / 1189} numero={p.percentualTexto.replace(/,0%$/, '%')} />
            <div className="flex flex-col gap-1">
              <span className="sobrelinha text-[#B9B4AA]">Livros</span>
              <span className="frase text-[1.875rem] leading-none text-[#F2EFE8]">
                {p.livrosConcluidos} de 66
              </span>
              <span className="text-[0.8125rem] text-[#B9B4AA]">concluídos</span>
            </div>
          </div>
        </div>
      </section>

      <div className="px-5 sm:px-10 md:px-16">
        <dl className="mt-6 grid gap-4 sm:grid-cols-3">
          {[
            { rotulo: 'Antigo Testamento', valor: p.at, total: 929 },
            { rotulo: 'Novo Testamento', valor: p.nt, total: 260 },
            { rotulo: 'Livros concluídos', valor: p.livrosConcluidos, total: 66 },
          ].map((m) => (
            <div key={m.rotulo} className="cartao px-6 py-5">
              <dt className="sobrelinha text-ink-muted">{m.rotulo}</dt>
              <dd className="mt-3 text-ink">
                <span className="frase text-[2.25rem] leading-none">{formatarNumero(m.valor)}</span>
                <span className="ml-1.5 text-[0.875rem] text-ink-muted">
                  de {formatarNumero(m.total)}
                </span>
              </dd>
              <dd
                className="mt-4 h-[3px] overflow-hidden rounded-full bg-[rgb(242_239_232/0.12)]"
                aria-hidden
              >
                <span
                  className="block h-full rounded-full bg-[var(--btb-gold)]"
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
              className={`min-h-11 shrink-0 rounded-full px-5 text-[0.875rem] font-medium ${filtro === f.id ? 'bg-ink text-bg' : 'border border-line text-ink-muted'}`}
            >
              {f.rotulo}
            </button>
          ))}
        </div>

        {secoes.map((t) => (
          <section key={t.testamento} className="mt-10">
            <h2 className="rotulo-ouro border-b border-line pb-3">{t.titulo}</h2>
            {t.grupos.map((g) => {
              const livros = g.livros.filter(
                (ab) => filtro === 'todos' || p.porLivro[ab]?.status === filtro,
              );
              if (!livros.length) return null;
              return (
                <div key={g.nome} className="mt-5">
                  <h3 className="mb-3 flex items-baseline justify-between gap-3">
                    <span className="sobrelinha text-ink-muted">
                      {NOME_GRUPO[g.nome] ?? g.nome}
                    </span>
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
      </div>
    </main>
  );
}
