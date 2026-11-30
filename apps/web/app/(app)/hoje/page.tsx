'use client';

import { dataPrevista, diaCompleto, diaDoPlano, formatarDataCurta, formatarDataExtenso, formatarNumero, FRASE_SEQUENCIA_QUEBRADA, livroPorAb, plural, separarCapId } from '@back-to-base/core';
import Link from 'next/link';
import { useState } from 'react';
import { Celebracao } from '@/components/app/Celebracao';
import { Carregando } from '@/components/app/Estados';
import { EstudoPrevia } from '@/components/app/EstudoPrevia';
import { IconeAvancar, IconeVoltar } from '@/components/app/Icones';
import { useLeitor } from '@/lib/leitor';
import { useMarcarDia } from '@/lib/marcar-dia';

/** "Gn 8-9" -> trechos com nome por extenso e o primeiro capítulo (para a âncora do leitor). */
function trechosDoDia(dia: number) {
  const chs = diaDoPlano(dia).chs.map(separarCapId);
  const grupos: { ab: string; caps: number[] }[] = [];
  for (const c of chs) {
    const g = grupos.at(-1);
    if (g && g.ab === c.ab) g.caps.push(c.capitulo);
    else grupos.push({ ab: c.ab, caps: [c.capitulo] });
  }
  return grupos.map((g) => {
    const nome = livroPorAb(g.ab)?.nome ?? g.ab;
    const faixa = g.caps.length > 1 ? `${g.caps[0]}-${g.caps.at(-1)}` : `${g.caps[0]}`;
    return { rotulo: `${nome} ${faixa}`, ancora: `cap-${g.ab}-${g.caps[0]}`, quantos: g.caps.length };
  });
}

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
        <h1 className="frase mt-4 text-[2.5rem] leading-[1.15] text-ink">Você leu a Bíblia inteira.</h1>
        <div className="soleira mt-8 w-12" aria-hidden />
        <p className="mt-8 text-ink-muted">
          Um ano voltando à base, um dia de cada vez. Para a próxima volta, que tal um plano cronológico ou o M’Cheyne, que
          percorrem a Bíblia em outra ordem?
        </p>
      </main>
    );
  }

  const dia = Math.min(365, Math.max(1, D + deslocamento));
  const lidosSet = new Set(lidos.keys());
  const feito = diaCompleto(dia, lidosSet);
  const trechos = trechosDoDia(dia);
  const nCaps = diaDoPlano(dia).chs.length;

  return (
    <main className="mx-auto max-w-2xl px-4 pb-16 pt-[max(env(safe-area-inset-top),28px)] sm:px-8">
      {/* Cabeçalho do dia */}
      <header className="flex items-start justify-between gap-4 pr-28 md:pr-0">
        <div>
          <p className="sobrelinha text-ink-muted">{deslocamento === 0 ? 'Hoje' : 'Outro dia do plano'}</p>
          <h1 className="titulo-marca mt-3 text-[1.375rem] text-ink">
            Dia {dia} de 365
          </h1>
          <p className="frase mt-2 text-[1.5rem] text-ink">Sua leitura de hoje</p>
        </div>
      </header>
      <div className="mt-4 flex items-center gap-1" role="group" aria-label="Ver outros dias do plano">
        <button type="button" aria-label="Dia anterior" disabled={dia <= 1} onClick={() => setDeslocamento((d) => d - 1)} className="grid h-11 w-11 place-items-center text-ink-muted hover:text-ink disabled:opacity-30">
          <IconeVoltar />
        </button>
        <button type="button" onClick={() => setDeslocamento(0)} disabled={deslocamento === 0} className="sobrelinha min-h-11 px-3 text-ink-muted hover:text-ink disabled:opacity-40">
          Atual
        </button>
        <button type="button" aria-label="Próximo dia" disabled={dia >= 365} onClick={() => setDeslocamento((d) => d + 1)} className="grid h-11 w-11 place-items-center text-ink-muted hover:text-ink disabled:opacity-30">
          <IconeAvancar />
        </button>
        <span className="ml-2 text-[0.8125rem] text-ink-muted">
          {plural(nCaps, 'capítulo', 'capítulos')} · previsto para {formatarDataCurta(dataPrevista(perfil.data_inicio, dia))}
        </span>
      </div>

      {/* Referências */}
      <section aria-labelledby="t-ler" className="mt-10 border-t border-line">
        <h2 id="t-ler" className="sr-only">Ler</h2>
        <ul>
          {trechos.map((t) => (
            <li key={t.ancora} className="flex items-center justify-between gap-4 border-b border-line py-4">
              <span className="font-ui text-[1.125rem] font-medium text-ink">{t.rotulo}</span>
              <Link href={`/leitura?dia=${dia}#${t.ancora}`} className="botao-secundario min-h-11 px-4 text-ink">
                Ler
              </Link>
            </li>
          ))}
        </ul>
        <Link href={`/leitura?dia=${dia}`} className="botao-principal mt-6 w-full">
          {feito ? 'Ler de novo' : 'Começar a leitura'}
        </Link>
      </section>

      {/* Áudio (etapa 6: player do url_audio) */}
      <section aria-labelledby="t-ouvir" className="mt-12">
        <h2 id="t-ouvir" className="sobrelinha text-ink-muted">Ouvir</h2>
        <p className="mt-3 text-ink-muted">O áudio deste dia chega em breve.</p>
      </section>

      {/* Estudo do dia */}
      <section aria-labelledby="t-estudo" className="mt-12">
        <h2 id="t-estudo" className="sobrelinha mb-6 text-ink-muted">Estudo do dia</h2>
        <EstudoPrevia dia={dia} />
      </section>

      {/* Marcar */}
      <section className="mt-12 border-t border-line pt-8">
        {feito ? (
          <div className="flex flex-wrap items-center gap-4">
            <p className="font-ui font-medium text-ink">Leitura do dia {dia} marcada.</p>
            <button type="button" onClick={() => void desmarcar(dia)} className="min-h-11 text-[0.875rem] text-ink-muted underline-offset-4 hover:underline">
              Desmarcar
            </button>
          </div>
        ) : (
          <button type="button" onClick={() => void marcar(dia).then((ok) => ok && setDeslocamento(0))} className="botao-principal w-full">
            Marcar como lido
          </button>
        )}
      </section>

      {/* Progresso */}
      <section aria-labelledby="t-progresso" className="mt-12">
        <h2 id="t-progresso" className="sobrelinha text-ink-muted">Progresso</h2>
        <div className="mt-4 h-[3px] w-full bg-line" role="progressbar" aria-valuemin={0} aria-valuemax={1189} aria-valuenow={p.total} aria-label="Capítulos lidos">
          <div className="h-full bg-detalhe transition-[width] duration-500" style={{ width: `${p.percentual}%` }} />
        </div>
        <p className="mt-3 text-ink">
          {formatarNumero(p.total)} de 1.189 capítulos · {p.percentualTexto}
        </p>
        {estado.proximoMarco && <p className="mt-1 text-[0.9375rem] text-ink-muted">Próximo marco: {estado.proximoMarco.texto}.</p>}
        <p className="frase mt-6 text-[1.25rem] text-ink">{estado.mensagem}</p>
        {sequencia && (sequencia.dias > 0 || sequencia.quebrou) && (
          <p className="mt-3 text-[0.9375rem] text-ink-muted">
            {sequencia.dias > 0 ? `${plural(sequencia.dias, 'dia seguido', 'dias seguidos')} com leitura marcada.` : FRASE_SEQUENCIA_QUEBRADA}
          </p>
        )}
        {!estado.comecou && <p className="mt-3 text-[0.9375rem] text-ink-muted">Seu plano começa em {formatarDataExtenso(perfil.data_inicio)}.</p>}
      </section>

      {local && (
        <p className="mt-12 border-t border-line pt-6 text-[0.875rem] text-ink-muted">
          Seu progresso está guardado neste aparelho.{' '}
          <Link href="/entrar?voltar=/hoje" className="text-ink underline underline-offset-4">
            Entre com seu e-mail
          </Link>{' '}
          para levar para a sua conta e ler em outros aparelhos.
        </p>
      )}

      {festa && <Celebracao titulo={festa.titulo} {...(festa.texto ? { texto: festa.texto } : {})} duracao={festa.duracao} aoFim={fecharFesta} />}
    </main>
  );
}
