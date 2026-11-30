'use client';

import {
  dataPrevista,
  diaCompleto,
  diaDoPlano,
  formatarDataCurta,
  formatarDataExtenso,
  formatarNumero,
  FRASE_SEQUENCIA_QUEBRADA,
  livroPorAb,
  plural,
  separarCapId,
} from '@back-to-base/core';
import Link from 'next/link';
import { useState } from 'react';
import { AudioDia } from '@/components/app/AudioDia';
import { Celebracao } from '@/components/app/Celebracao';
import { Carregando } from '@/components/app/Estados';
import { EstudoPrevia } from '@/components/app/EstudoPrevia';
import { cenaDoDia, Ilustracao } from '@/components/app/Ilustracao';
import { IconeAvancar, IconeCheck, IconeVoltar } from '@/components/app/Icones';
import { Porta } from '@/components/app/Porta';
import { VersiculoParaLevar } from '@/components/app/VersiculoParaLevar';
import { useLeitor } from '@/lib/leitor';
import { useMarcarDia } from '@/lib/marcar-dia';

/** Trechos do dia agrupados por livro: "Gênesis", capítulos 1 e 2. */
function trechosDoDia(dia: number, lidos: Set<string>) {
  const grupos: { ab: string; caps: number[] }[] = [];
  for (const c of diaDoPlano(dia).chs.map(separarCapId)) {
    const g = grupos.at(-1);
    if (g && g.ab === c.ab) g.caps.push(c.capitulo);
    else grupos.push({ ab: c.ab, caps: [c.capitulo] });
  }
  return grupos.map((g) => {
    const n = g.caps.length;
    const caps =
      n === 1
        ? `Capítulo ${g.caps[0]}`
        : n === 2
          ? `Capítulos ${g.caps[0]} e ${g.caps[1]}`
          : `Capítulos ${g.caps[0]} a ${g.caps.at(-1)}`;
    return {
      livro: livroPorAb(g.ab)?.nome ?? g.ab,
      caps,
      ancora: `cap-${g.ab}-${g.caps[0]}`,
      lido: g.caps.every((c) => lidos.has(`${g.ab}.${c}`)),
    };
  });
}

const DIA_SEMANA = new Intl.DateTimeFormat('pt-BR', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
});

export default function Hoje() {
  const { estado, sequencia, perfil, lidos, local } = useLeitor();
  const { marcar, desmarcar, festa, fecharFesta } = useMarcarDia();
  const [deslocamento, setDeslocamento] = useState(0);
  if (!estado || !perfil?.data_inicio) return <Carregando />;

  const D = estado.D;
  const p = estado.progresso;

  if (D === null) {
    return (
      <main className="mx-auto max-w-2xl px-4 pb-16 pt-[max(env(safe-area-inset-top),28px)] sm:px-8">
        <p className="sobrelinha text-ink-muted">Bíblia completa</p>
        <div className="mt-8 flex items-end gap-6">
          <Porta fracao={1} />
          <h1 className="frase text-[2.5rem] leading-[1.1] text-ink">Você leu a Bíblia inteira.</h1>
        </div>
        <p className="mt-10 text-ink-muted">
          Um ano voltando à base, um dia de cada vez. Para a próxima volta, que tal um plano
          cronológico ou o M’Cheyne, que percorrem a Bíblia em outra ordem?
        </p>
      </main>
    );
  }

  const dia = Math.min(365, Math.max(1, D + deslocamento));
  const lidosSet = new Set(lidos.keys());
  const feito = diaCompleto(dia, lidosSet);
  const trechos = trechosDoDia(dia, lidosSet);
  const nCaps = diaDoPlano(dia).chs.length;
  const atual = deslocamento === 0;
  const prevista = dataPrevista(perfil.data_inicio, dia);

  return (
    <main className="mx-auto max-w-2xl px-4 pb-16 pt-[max(env(safe-area-inset-top),28px)] sm:px-8">
      {/* Abertura do dia: a porta (o ano lido) e o número do dia */}
      <header className="pr-28 md:pr-0">
        <p className="sobrelinha text-ink-muted">
          {atual ? `Hoje · ${DIA_SEMANA.format(new Date())}` : 'Outro dia do plano'}
        </p>
      </header>
      {/* A faixa escura da abertura: a cena da leitura do dia, a porta e o número do dia */}
      <section
        aria-labelledby="t-dia"
        className="palco relative -mx-4 mt-6 overflow-hidden px-6 pb-9 pt-8 sm:mx-0 sm:px-10 sm:pb-11 sm:pt-14"
      >
        <div className="grid gap-8 sm:grid-cols-[auto_1fr] sm:items-end sm:gap-10">
          <Ilustracao
            key={cenaDoDia(dia)}
            cena={cenaDoDia(dia)}
            className="text-ink sm:order-2 sm:max-w-sm sm:justify-self-end"
          />
          <div className="entra flex items-end gap-6 sm:order-1">
            <figure className="shrink-0">
              <Porta fracao={p.total / 1189} largura={70} />
              <figcaption className="mt-3 text-center text-[0.75rem] tabular-nums text-ink-muted">
                {p.percentualTexto}
              </figcaption>
            </figure>
            <div className="min-w-0 pb-8">
              <h1 id="t-dia" className="text-ink">
                <span className="sr-only">Dia {dia} de 365</span>
                <span
                  aria-hidden
                  className="frase block text-[clamp(5rem,24vw,7.5rem)] leading-[0.9]"
                >
                  {dia}
                </span>
                <span aria-hidden className="sobrelinha mt-5 block text-ink-muted">
                  de 365 dias
                </span>
              </h1>
            </div>
          </div>
        </div>
        <p className="frase mt-8 text-[1.625rem] leading-snug text-ink">
          {feito ? 'Leitura feita. A porta continua aberta.' : 'Sua leitura de hoje.'}
        </p>
      </section>

      <nav
        className="mt-8 flex items-center border-y border-line"
        aria-label="Outros dias do plano"
      >
        <button
          type="button"
          aria-label="Dia anterior"
          disabled={dia <= 1}
          onClick={() => setDeslocamento((d) => d - 1)}
          className="grid h-12 w-12 place-items-center text-ink-muted hover:text-ink disabled:opacity-30"
        >
          <IconeVoltar />
        </button>
        <p className="flex-1 text-center text-[0.8125rem] text-ink-muted">
          {plural(nCaps, 'capítulo', 'capítulos')} · previsto para {formatarDataCurta(prevista)}
          {!atual && (
            <>
              {' · '}
              <button
                type="button"
                onClick={() => setDeslocamento(0)}
                className="min-h-11 text-ink underline underline-offset-4"
              >
                voltar ao dia {D}
              </button>
            </>
          )}
        </p>
        <button
          type="button"
          aria-label="Próximo dia"
          disabled={dia >= 365}
          onClick={() => setDeslocamento((d) => d + 1)}
          className="grid h-12 w-12 place-items-center text-ink-muted hover:text-ink disabled:opacity-30"
        >
          <IconeAvancar />
        </button>
      </nav>

      {/* Os textos do dia */}
      <section aria-labelledby="t-ler" className="mt-4">
        <h2 id="t-ler" className="sr-only">
          Textos do dia
        </h2>
        <ul>
          {trechos.map((t) => (
            <li key={t.ancora} className="border-b border-line">
              <Link
                href={`/leitura?dia=${dia}#${t.ancora}`}
                className="group flex min-h-[92px] items-center justify-between gap-4 py-5"
              >
                <span className="min-w-0">
                  <span className="sobrelinha block text-ink-muted">{t.livro}</span>
                  <span className="frase mt-1.5 block text-[1.875rem] leading-tight text-ink">
                    {t.caps}
                  </span>
                </span>
                {t.lido ? (
                  <span className="flex shrink-0 items-center gap-2 text-[0.8125rem] text-ink-muted">
                    <IconeCheck className="h-5 w-5" /> Lido
                  </span>
                ) : (
                  <span className="flex shrink-0 items-center gap-1 font-display text-[0.6875rem] font-semibold uppercase tracking-[0.2em] text-ink transition-transform group-hover:translate-x-1">
                    Ler <IconeAvancar className="h-5 w-5" />
                  </span>
                )}
              </Link>
            </li>
          ))}
        </ul>

        <div className="mt-8">
          {feito ? (
            <div className="flex flex-wrap items-center justify-between gap-4 border border-line px-5 py-4">
              <p className="flex items-center gap-3 text-ink">
                <IconeCheck className="h-5 w-5" /> Dia {dia} marcado como lido.
              </p>
              <button
                type="button"
                onClick={() => void desmarcar(dia)}
                className="min-h-11 text-[0.875rem] text-ink-muted underline-offset-4 hover:text-ink hover:underline"
              >
                Desmarcar
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => void marcar(dia).then((ok) => ok && setDeslocamento(0))}
              className="botao-principal w-full"
            >
              Marcar como lido
            </button>
          )}
        </div>
      </section>

      <VersiculoParaLevar dia={dia} />

      {/* Ouvir */}
      <section aria-labelledby="t-ouvir" className="mt-14">
        <h2 id="t-ouvir" className="sobrelinha text-ink-muted">
          Ouvir
        </h2>
        <AudioDia dia={dia} />
      </section>

      {/* Estudo: a folha de papel sobre a mesa escura */}
      <section
        aria-labelledby="t-estudo"
        className="papel -mx-4 mt-14 px-6 pb-10 pt-9 sm:mx-0 sm:px-10 sm:pb-12 sm:pt-11"
      >
        <div className="flex items-baseline justify-between gap-4 border-b border-line pb-5">
          <h2 id="t-estudo" className="sobrelinha text-ink">
            Estudo do dia
          </h2>
          <span className="frase text-[1.0625rem] text-ink-muted">Dia {dia}</span>
        </div>
        <div className="mt-8">
          <EstudoPrevia dia={dia} />
        </div>
      </section>

      {/* À noite: a oração guiada com o estudo do dia */}
      <section aria-labelledby="t-noite" className="mt-14">
        <Link
          href={`/oracao?dia=${dia}`}
          className="group flex items-center justify-between gap-6 border border-line px-6 py-7 transition-colors hover:border-ink-muted"
        >
          <span>
            <span id="t-noite" className="sobrelinha block text-ink-muted">
              À noite
            </span>
            <span className="frase mt-2 block text-[2rem] leading-tight text-ink">
              Oração guiada
            </span>
            <span className="mt-2 block text-[0.9375rem] text-ink-muted">
              Pausa, gratidão, pedido e entrega. Uns cinco minutos.
            </span>
          </span>
          <IconeAvancar className="h-6 w-6 shrink-0 text-ink transition-transform group-hover:translate-x-1" />
        </Link>
      </section>

      {/* Caminho percorrido */}
      <section aria-labelledby="t-progresso" className="mt-14">
        <h2 id="t-progresso" className="sobrelinha text-ink-muted">
          Caminho percorrido
        </h2>
        <p className="mt-4 flex items-baseline gap-3 text-ink">
          <span className="frase text-[3rem] leading-none">{formatarNumero(p.total)}</span>
          <span className="text-ink-muted">de 1.189 capítulos</span>
        </p>
        <div
          className="mt-5 h-[3px] w-full bg-line"
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={1189}
          aria-valuenow={p.total}
          aria-valuetext={`${p.total} de 1.189 capítulos, ${p.percentualTexto}`}
          aria-label="Capítulos lidos"
        >
          <div
            className="relative h-full bg-ink transition-[width] duration-500"
            style={{ width: `${p.percentual}%` }}
          >
            <span className="absolute -right-px -top-1.5 h-[15px] w-[2px] bg-detalhe" aria-hidden />
          </div>
        </div>
        {estado.proximoMarco && (
          <p className="mt-4 text-[0.9375rem] text-ink-muted">
            Próximo marco: {estado.proximoMarco.texto}.
          </p>
        )}
        <p className="frase mt-8 border-l-2 border-detalhe pl-5 text-[1.375rem] leading-snug text-ink">
          {estado.mensagem}
        </p>
        {sequencia && (sequencia.dias > 0 || sequencia.quebrou) && (
          <p className="mt-4 text-[0.9375rem] text-ink-muted">
            {sequencia.dias > 0
              ? `${plural(sequencia.dias, 'dia seguido', 'dias seguidos')} com leitura marcada.`
              : FRASE_SEQUENCIA_QUEBRADA}
          </p>
        )}
        {!estado.comecou && (
          <p className="mt-4 text-[0.9375rem] text-ink-muted">
            Seu plano começa em {formatarDataExtenso(perfil.data_inicio)}.
          </p>
        )}
      </section>

      {local && (
        <p className="mt-14 border-t border-line pt-6 text-[0.875rem] text-ink-muted">
          Seu progresso está guardado neste aparelho.{' '}
          <Link href="/entrar?voltar=/hoje" className="text-ink underline underline-offset-4">
            Entre com seu e-mail
          </Link>{' '}
          para levar para a sua conta e ler em outros aparelhos.
        </p>
      )}

      {festa && (
        <Celebracao
          titulo={festa.titulo}
          {...(festa.texto ? { texto: festa.texto } : {})}
          duracao={festa.duracao}
          aoFim={fecharFesta}
        />
      )}
    </main>
  );
}
