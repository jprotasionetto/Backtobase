'use client';

import { livroPorAb, parseReferencia, type ResultadoBusca } from '@back-to-base/core';
import { livros, secoes } from '@back-to-base/data';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useRef, useState } from 'react';
import { useAviso } from '@/components/app/Avisos';
import { Carregando } from '@/components/app/Estados';
import { IconeAvancar, IconeBusca, IconeVoltar } from '@/components/app/Icones';
import { ControleFonte } from '@/components/app/ControleFonte';
import { CREDITO_BLIVRE, Leitor, NOTA_COLCHETES } from '@/components/app/Leitor';
import { useLeitor } from '@/lib/leitor';

const CHAVE_POS = 'bb-biblia-posicao';

function Destaque({ r }: { r: ResultadoBusca }) {
  const partes: React.ReactNode[] = [];
  let i = 0;
  r.destaques.forEach(([a, b], k) => {
    partes.push(
      r.texto.slice(i, a),
      <mark key={k} className="rounded-[2px] bg-[rgb(122_30_58/0.5)] text-ink">
        {r.texto.slice(a, b)}
      </mark>,
    );
    i = b;
  });
  partes.push(r.texto.slice(i));
  return <>{partes}</>;
}

function Biblia() {
  const params = useSearchParams();
  const router = useRouter();
  const avisar = useAviso();
  const { lidos, alternar } = useLeitor();
  const [pos, setPos] = useState<{ ab: string; cap: number } | null>(null);
  const [irPara, setIrPara] = useState('');
  const [consulta, setConsulta] = useState('');
  const [busca, setBusca] = useState<{
    estado: 'parado' | 'buscando' | 'pronto' | 'erro';
    total: number;
    resultados: ResultadoBusca[];
    mensagem?: string;
    progresso?: string;
  }>({ estado: 'parado', total: 0, resultados: [] });
  const worker = useRef<Worker | null>(null);
  const pedido = useRef(0);

  // Posição: URL > última lida > Gênesis 1.
  useEffect(() => {
    const ab = params.get('livro');
    const cap = Number(params.get('cap'));
    if (ab && livroPorAb(ab))
      return setPos({ ab, cap: Math.min(livroPorAb(ab)?.caps ?? 1, Math.max(1, cap || 1)) });
    try {
      const salvo = JSON.parse(localStorage.getItem(CHAVE_POS) ?? 'null') as {
        ab: string;
        cap: number;
      } | null;
      if (salvo && livroPorAb(salvo.ab)) return setPos(salvo);
    } catch {
      /* ok */
    }
    setPos({ ab: 'Gn', cap: 1 });
  }, [params]);

  useEffect(() => {
    if (!pos) return;
    try {
      localStorage.setItem(CHAVE_POS, JSON.stringify(pos));
    } catch {
      /* ok */
    }
    window.scrollTo({ top: 0 });
  }, [pos]);

  useEffect(() => () => worker.current?.terminate(), []);

  if (!pos) return <Carregando />;
  const livro = livroPorAb(pos.ab);
  if (!livro) return null;
  const idx = livros.findIndex((l) => l.ab === pos.ab);
  const id = `${pos.ab}.${pos.cap}`;
  const lido = lidos.has(id);

  const ir = (ab: string, cap: number) =>
    router.push(`/biblia?livro=${encodeURIComponent(ab)}&cap=${cap}`);
  const anterior =
    pos.cap > 1
      ? { ab: pos.ab, cap: pos.cap - 1 }
      : idx > 0
        ? { ab: livros[idx - 1]?.ab ?? 'Gn', cap: livros[idx - 1]?.caps ?? 1 }
        : null;
  const proximo =
    pos.cap < livro.caps
      ? { ab: pos.ab, cap: pos.cap + 1 }
      : idx < livros.length - 1
        ? { ab: livros[idx + 1]?.ab ?? 'Ap', cap: 1 }
        : null;

  function enviarIrPara(e: React.FormEvent) {
    e.preventDefault();
    const r = parseReferencia(irPara);
    if (!r)
      return avisar(
        'Não encontrei essa referência. Tente “Jo 3.16”, “Sl 23” ou “1 Coríntios 13”.',
        'erro',
      );
    ir(r.livro.ab, r.capitulo);
    setIrPara('');
    if (r.versiculoInicio)
      setTimeout(
        () =>
          document
            .querySelector(
              `#cap-${r.livro.ab}-${r.capitulo} [aria-label^="Versículo ${r.versiculoInicio}"]`,
            )
            ?.scrollIntoView({ block: 'center' }),
        500,
      );
  }

  function buscar(e: React.FormEvent) {
    e.preventDefault();
    const q = consulta.trim();
    if (q.length < 2) return;
    worker.current ??= new Worker(new URL('../../../lib/busca.worker.ts', import.meta.url), {
      type: 'module',
    });
    const meu = ++pedido.current;
    setBusca({ estado: 'buscando', total: 0, resultados: [] });
    worker.current.onmessage = (m: MessageEvent) => {
      const d = m.data as {
        tipo: string;
        id?: number;
        total: number;
        resultados: ResultadoBusca[];
        mensagem?: string;
        feitos?: number;
      };
      if (d.tipo === 'progresso')
        return setBusca((b) => ({
          ...b,
          progresso: `Preparando a busca: ${d.feitos} de 66 livros`,
        }));
      if (d.id !== meu) return;
      if (d.tipo === 'erro')
        return setBusca({
          estado: 'erro',
          total: 0,
          resultados: [],
          ...(d.mensagem ? { mensagem: d.mensagem } : {}),
        });
      setBusca({ estado: 'pronto', total: d.total, resultados: d.resultados });
    };
    worker.current.postMessage({ id: meu, consulta: q });
  }

  const campo =
    'min-h-11 w-full rounded-sm border border-line bg-surface px-4 text-ink placeholder:text-ink-muted';

  return (
    <main className="mx-auto max-w-6xl px-4 pb-10 pt-[max(env(safe-area-inset-top),20px)] sm:px-8 lg:grid lg:grid-cols-[220px_1fr] lg:gap-10">
      {/* Livros: lateral no desktop */}
      <aside
        aria-label="Livros"
        className="hidden max-h-[calc(100svh-40px)] overflow-y-auto pt-4 lg:sticky lg:top-5 lg:block"
      >
        {secoes.map((t) => (
          <div key={t.testamento} className="mb-6">
            <p className="sobrelinha mb-2 text-ink-muted">{t.titulo}</p>
            <ul>
              {t.grupos
                .flatMap((g) => g.livros)
                .map((ab) => (
                  <li key={ab}>
                    <button
                      type="button"
                      onClick={() => ir(ab, 1)}
                      aria-current={ab === pos.ab ? 'true' : undefined}
                      className={`min-h-9 w-full rounded-sm px-2 text-left text-[0.9375rem] ${ab === pos.ab ? 'bg-surface-2 font-semibold text-ink' : 'text-ink-muted hover:text-ink'}`}
                    >
                      {livroPorAb(ab)?.nome}
                    </button>
                  </li>
                ))}
            </ul>
          </div>
        ))}
      </aside>

      <div>
        <p className="sobrelinha flex min-h-11 items-center pr-28 pt-1 text-ink-muted md:pr-0">Bíblia completa</p>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <form onSubmit={enviarIrPara} role="search" aria-label="Ir para referência">
            <label htmlFor="ir-para" className="sr-only">
              Ir para
            </label>
            <input
              id="ir-para"
              className={campo}
              value={irPara}
              onChange={(e) => setIrPara(e.target.value)}
              placeholder="Ir para: Jo 3.16, Sl 23"
            />
          </form>
          <form onSubmit={buscar} role="search" aria-label="Buscar no texto" className="relative">
            <label htmlFor="busca" className="sr-only">
              Buscar palavras
            </label>
            <input
              id="busca"
              type="search"
              className={`${campo} pr-12`}
              value={consulta}
              onChange={(e) => setConsulta(e.target.value)}
              placeholder="Buscar: amou o mundo"
            />
            <button
              type="submit"
              aria-label="Buscar"
              className="absolute right-1 top-0 grid h-11 w-11 place-items-center text-ink-muted"
            >
              <IconeBusca />
            </button>
          </form>
        </div>

        {busca.estado !== 'parado' && (
          <section aria-live="polite" className="mt-5 rounded-md bg-surface p-4 shadow-card">
            <div className="flex items-center justify-between">
              <h2 className="font-semibold text-ink">
                {busca.estado === 'buscando'
                  ? (busca.progresso ?? 'Buscando…')
                  : busca.estado === 'erro'
                    ? 'Busca indisponível'
                    : `${busca.total} ${busca.total === 1 ? 'versículo encontrado' : 'versículos encontrados'}${busca.total > 60 ? ' (mostrando 60)' : ''}`}
              </h2>
              <button
                type="button"
                onClick={() => setBusca({ estado: 'parado', total: 0, resultados: [] })}
                className="min-h-11 px-2 text-[0.8125rem] font-semibold text-ink-muted"
              >
                Fechar
              </button>
            </div>
            {busca.estado === 'erro' && <p className="mt-2 text-ink-muted">{busca.mensagem}</p>}
            {busca.estado === 'pronto' && busca.total === 0 && (
              <p className="mt-2 text-ink-muted">Nada encontrado. Tente outras palavras.</p>
            )}
            <ul className="mt-2 max-h-[50svh] divide-y divide-line overflow-y-auto">
              {busca.resultados.map((r) => (
                <li key={`${r.ab}${r.capitulo}.${r.versiculo}`}>
                  <button
                    type="button"
                    onClick={() => {
                      ir(r.ab, r.capitulo);
                      setBusca((b) => ({ ...b, estado: 'parado' }));
                    }}
                    className="w-full py-3 text-left"
                  >
                    <span className="font-ui text-[0.8125rem] font-semibold text-accent-text">
                      {livroPorAb(r.ab)?.nome} {r.capitulo}.{r.versiculo}
                    </span>
                    <span className="mt-1 block font-read text-[1rem] leading-relaxed text-ink">
                      <Destaque r={r} />
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </section>
        )}

        {/* Livro e capítulos */}
        <div className="mt-8">
          <label htmlFor="livro" className="sr-only">
            Livro
          </label>
          <select
            id="livro"
            value={pos.ab}
            onChange={(e) => ir(e.target.value, 1)}
            className="min-h-11 w-full rounded-md border border-line bg-surface px-3 font-display text-[1.5rem] uppercase text-ink lg:hidden"
          >
            {livros.map((l) => (
              <option key={l.ab} value={l.ab}>
                {l.nome}
              </option>
            ))}
          </select>
          <h1 className="hidden titulo-marca text-[1.375rem] text-ink lg:block">
            {livro.nome}
          </h1>
          <nav aria-label="Capítulos" className="mt-4 flex flex-wrap gap-1.5">
            {Array.from({ length: livro.caps }, (_, i) => i + 1).map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => ir(pos.ab, c)}
                aria-current={c === pos.cap ? 'true' : undefined}
                aria-label={`Capítulo ${c}${lidos.has(`${pos.ab}.${c}`) ? ', lido' : ''}`}
                className={`grid h-10 min-w-10 place-items-center rounded-sm px-1 text-[0.8125rem] font-semibold tabular-nums ${
                  c === pos.cap
                    ? 'bg-ink text-bg'
                    : lidos.has(`${pos.ab}.${c}`)
                      ? 'bg-ink text-bg'
                      : 'bg-surface text-ink-muted ring-1 ring-line'
                }`}
              >
                {c}
              </button>
            ))}
          </nav>
        </div>

        <div className="mt-10 flex items-center justify-between">
          <p className="text-[0.8125rem] text-ink-muted">
            {livro.nome} {pos.cap}
          </p>
          <ControleFonte />
        </div>
        <div className="mt-6">
          <Leitor key={id} capitulos={[{ ab: pos.ab, capitulo: pos.cap }]} />
        </div>
        <p className="mt-8 text-[0.8125rem] text-ink-muted">{NOTA_COLCHETES}</p>

        <div className="mt-8 flex flex-wrap items-center gap-3 border-t border-line pt-6">
          <button
            type="button"
            onClick={() => void alternar([id], !lido)}
            aria-pressed={lido}
            className={lido ? 'botao-secundario text-ink' : 'botao-principal'}
          >
            {lido ? 'Lido · desmarcar' : 'Marcar capítulo como lido'}
          </button>
          <div className="ml-auto flex gap-2">
            <button
              type="button"
              disabled={!anterior}
              onClick={() => anterior && ir(anterior.ab, anterior.cap)}
              className="botao-secundario text-ink disabled:opacity-30"
              aria-label="Capítulo anterior"
            >
              <IconeVoltar />
            </button>
            <button
              type="button"
              disabled={!proximo}
              onClick={() => proximo && ir(proximo.ab, proximo.cap)}
              className="botao-secundario text-ink disabled:opacity-30"
              aria-label="Próximo capítulo"
            >
              <IconeAvancar />
            </button>
          </div>
        </div>
        <p className="mt-12 text-[0.75rem] leading-relaxed text-ink-muted">{CREDITO_BLIVRE}</p>
      </div>
    </main>
  );
}

export default function PaginaBiblia() {
  return (
    <Suspense fallback={<Carregando />}>
      <Biblia />
    </Suspense>
  );
}
