'use client';

import {
  dataPrevista,
  diaCompleto,
  diaDoPlano,
  formatarDataCurta,
  formatarDataExtenso,
  formatarNumero,
  FRASE_SEQUENCIA_QUEBRADA,
  leituraDoDia,
  plural,
  TOTAL_AT,
  TOTAL_NT,
} from '@back-to-base/core';
import Link from 'next/link';
import { useState } from 'react';
import { AnelProgresso } from '@/components/app/AnelProgresso';
import { Carregando } from '@/components/app/Estados';
import {
  IconeAvancar,
  IconeBiblia,
  IconeMapa,
  IconeSorteio,
  IconeVoltar,
} from '@/components/app/Icones';
import { useLeitor } from '@/lib/leitor';

export default function Inicio() {
  const { estado, sequencia, perfil, lidos } = useLeitor();
  const [deslocamento, setDeslocamento] = useState(0);
  if (!estado || !perfil?.data_inicio) return <Carregando />;

  const D = estado.D;
  const visto = D === null ? null : Math.min(365, Math.max(1, D + deslocamento));
  const p = estado.progresso;
  const lidosSet = new Set(lidos.keys());
  const nome = perfil.nome?.split(' ')[0];

  return (
    <main>
      {/* Topo em gradiente palco nos dois modos */}
      <section className="palco px-4 pb-14 pt-[max(env(safe-area-inset-top),20px)] sm:px-8">
        <div className="mx-auto max-w-3xl pt-6">
          <p className="sobrelinha text-[#A49CA6]">
            {D === null ? 'Back to Base · Bíblia completa' : `Back to Base · Dia ${D} de 365`}
          </p>
          <p className="mt-2 font-display text-[clamp(5rem,26vw,9rem)] leading-[0.9] tabular-nums text-[#EDE6DA]">
            {D ?? 365}
          </p>
          <p className="mt-2 font-accent text-xl italic text-[#EDE6DA]">
            {nome ? `${nome}, todo dia, de volta à base.` : 'Todo dia, de volta à base.'}
          </p>
        </div>
      </section>

      <div className="mx-auto -mt-8 max-w-3xl space-y-5 px-4 pb-10 sm:px-8">
        {/* Leitura de hoje / do dia visto */}
        {visto === null ? (
          <section className="rounded-md bg-surface p-6 shadow-card">
            <p className="sobrelinha text-success">Plano concluído</p>
            <h2 className="mt-2 font-ui text-h2 font-extrabold text-ink">
              Você leu a Bíblia inteira.
            </h2>
            <p className="mt-2 text-ink-muted">
              Que caminhada, família. Para a próxima volta, que tal um plano cronológico ou o
              M’Cheyne, que lê a Bíblia em ordem diferente?
            </p>
          </section>
        ) : (
          <section
            aria-labelledby="titulo-leitura"
            className="rounded-md bg-surface p-5 shadow-card sm:p-6"
          >
            <div className="flex items-center justify-between gap-2">
              <p id="titulo-leitura" className="sobrelinha text-accent-text">
                {deslocamento === 0 ? 'Leitura de hoje' : `Dia ${visto}`}
              </p>
              <div
                className="flex items-center gap-1"
                role="group"
                aria-label="Ver outros dias do plano"
              >
                <button
                  type="button"
                  aria-label="Dia anterior"
                  disabled={visto <= 1}
                  onClick={() => setDeslocamento((d) => d - 1)}
                  className="grid h-11 w-11 place-items-center rounded-full text-ink-muted hover:bg-surface-2 disabled:opacity-30"
                >
                  <IconeVoltar />
                </button>
                <button
                  type="button"
                  onClick={() => setDeslocamento(0)}
                  disabled={deslocamento === 0}
                  className="min-h-11 rounded-pill px-3 text-[0.8125rem] font-semibold text-ink-muted hover:bg-surface-2 disabled:opacity-40"
                >
                  Atual
                </button>
                <button
                  type="button"
                  aria-label="Próximo dia"
                  disabled={visto >= 365}
                  onClick={() => setDeslocamento((d) => d + 1)}
                  className="grid h-11 w-11 place-items-center rounded-full text-ink-muted hover:bg-surface-2 disabled:opacity-30"
                >
                  <IconeAvancar />
                </button>
              </div>
            </div>
            <h2 className="mt-3 font-ui text-[1.75rem] font-extrabold leading-tight text-ink">
              {leituraDoDia(visto)}
            </h2>
            <p className="mt-1 text-[0.9375rem] text-ink-muted">
              {plural(diaDoPlano(visto).chs.length, 'capítulo', 'capítulos')} · previsto para{' '}
              {formatarDataCurta(dataPrevista(perfil.data_inicio, visto))}
              {diaCompleto(visto, lidosSet) ? ' · lida' : ''}
            </p>
            <Link href={`/leitura?dia=${visto}`} className="botao-principal mt-5 w-full sm:w-auto">
              {deslocamento === 0
                ? 'Começar'
                : diaCompleto(visto, lidosSet)
                  ? 'Ler de novo'
                  : 'Abrir este dia'}
            </Link>
          </section>
        )}

        {/* Progresso do ano */}
        <section
          aria-labelledby="titulo-progresso"
          className="grid gap-6 rounded-md bg-surface p-5 shadow-card sm:grid-cols-[auto_1fr] sm:p-6"
        >
          <h2 id="titulo-progresso" className="sr-only">
            Seu progresso
          </h2>
          <AnelProgresso percentual={p.percentual}>
            <div>
              <p className="font-display text-[2rem] leading-none text-ink">{p.percentualTexto}</p>
              <p className="mt-1 text-[0.75rem] text-ink-muted">do ano</p>
            </div>
          </AnelProgresso>
          <div className="space-y-3">
            <p className="text-ink">
              <strong className="font-semibold">{formatarNumero(p.total)}</strong> de 1.189
              capítulos · <strong className="font-semibold">{p.livrosConcluidos}</strong> de 66
              livros
            </p>
            <dl className="grid grid-cols-2 gap-3 text-[0.9375rem]">
              <div>
                <dt className="text-ink-muted">Antigo Testamento</dt>
                <dd className="font-semibold text-ink">
                  {p.at}/{TOTAL_AT}
                </dd>
              </div>
              <div>
                <dt className="text-ink-muted">Novo Testamento</dt>
                <dd className="font-semibold text-ink">
                  {p.nt}/{TOTAL_NT}
                </dd>
              </div>
            </dl>
            <p className="text-[0.9375rem] text-ink-muted">{estado.mensagem}</p>
            {estado.proximoMarco && (
              <p className="text-[0.9375rem] text-info">
                Próximo marco: {estado.proximoMarco.texto}.
              </p>
            )}
          </div>
        </section>

        {/* Sequência */}
        {sequencia && (
          <section className="flex items-center gap-4 rounded-md bg-surface p-5 shadow-card">
            <span className="grid h-14 w-14 shrink-0 place-items-center rounded-full bg-success font-display text-2xl text-bg">
              {sequencia.dias}
            </span>
            <p className="text-ink">
              {sequencia.dias > 0
                ? `${plural(sequencia.dias, 'dia seguido', 'dias seguidos')} com leitura marcada.${sequencia.feitaHoje ? '' : ' Hoje ainda dá tempo.'}`
                : sequencia.quebrou
                  ? FRASE_SEQUENCIA_QUEBRADA
                  : 'Sua sequência começa na primeira leitura marcada.'}
            </p>
          </section>
        )}

        {!estado.comecou && (
          <p className="rounded-md bg-surface-2 p-4 text-[0.9375rem] text-ink">
            Seu plano começa em {formatarDataExtenso(perfil.data_inicio)}. Se quiser, já pode ler o
            dia 1.
          </p>
        )}

        {/* Atalhos */}
        <nav aria-label="Atalhos" className="grid grid-cols-3 gap-3">
          {[
            { href: '/mapa', rotulo: 'Mapa', Icone: IconeMapa },
            { href: '/sorteio', rotulo: 'Sorteio', Icone: IconeSorteio },
            { href: '/biblia', rotulo: 'Bíblia completa', Icone: IconeBiblia },
          ].map(({ href, rotulo, Icone }) => (
            <Link
              key={href}
              href={href}
              className="flex min-h-[88px] flex-col items-start justify-between rounded-md bg-surface p-4 font-semibold text-ink shadow-card transition-transform hover:-translate-y-0.5"
            >
              <Icone className="text-info" />
              <span className="text-[0.9375rem]">{rotulo}</span>
            </Link>
          ))}
        </nav>
      </div>
    </main>
  );
}
