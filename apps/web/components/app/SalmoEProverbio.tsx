'use client';

import {
  destaqueDoSalmo,
  proverbioDoDia,
  refProverbio,
  refSalmo,
  rotuloSalmo,
  salmoDoDia,
  salmosEm30Dias,
  type FaixaVersos,
  type TipoAvulsa,
} from '@back-to-base/core';
import Link from 'next/link';
import { useState } from 'react';
import { marcarAvulsa, useAvulsas } from '@/lib/leituras-avulsas';
import { rotuloTrecho, useTrecho } from '@/lib/trecho';
import { useAviso } from './Avisos';
import { JanelaImagem } from './CriarImagem';
import { IconeAvancar, IconeCheck } from './Icones';

const DIA_MES = new Intl.DateTimeFormat('pt-BR', {
  day: 'numeric',
  month: 'long',
  timeZone: 'UTC',
});
/** "1 de dezembro" a partir de yyyy-mm-dd. */
export const dataPorExtenso = (iso: string) => DIA_MES.format(new Date(`${iso}T12:00:00Z`));

const botaoLinha =
  'inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-line px-4 text-[0.875rem] font-semibold text-ink transition-colors hover:border-ink-muted';

/** Botão "Marcar como lido" de uma leitura avulsa (vale para a data de hoje). */
export function BotaoMarcarLido({
  tipo,
  referencia,
  lida,
  rotulo,
  className = botaoLinha,
}: {
  tipo: TipoAvulsa;
  referencia: string;
  lida: boolean;
  /** Nome da leitura para o aviso, ex.: "Salmo 23". */
  rotulo: string;
  className?: string;
}) {
  const avisar = useAviso();
  return (
    <button
      type="button"
      aria-pressed={lida}
      onClick={() => {
        marcarAvulsa(tipo, referencia, !lida);
        avisar(lida ? `${rotulo} desmarcado.` : `${rotulo} marcado como lido.`, 'sucesso');
      }}
      className={className}
    >
      {lida && <IconeCheck className={`h-4 w-4 ${className === botaoLinha ? 'text-ouro' : ''}`} />}
      {lida ? 'Lido hoje' : 'Marcar como lido'}
    </button>
  );
}

/** Card de uma leitura do dia: destaque, ler inteiro, criar imagem e marcar como lido. */
export function CartaoLeituraDoDia({
  sobrelinha,
  titulo,
  ab,
  capitulo,
  destaque,
  href,
  textoLer,
  tipo,
  referencia,
  lida,
  Titulo = 'h3',
  children,
}: {
  sobrelinha: string;
  titulo: string;
  ab: string;
  capitulo: number;
  destaque: FaixaVersos;
  /** Sem `href`, o card não mostra o botão de ler (já está na página da leitura). */
  href?: string;
  textoLer?: string;
  tipo: TipoAvulsa;
  referencia: string;
  lida: boolean;
  /** Nível do título do card (h2 quando vem logo depois do título da página). */
  Titulo?: 'h2' | 'h3';
  children?: React.ReactNode;
}) {
  const trecho = useTrecho(ab, capitulo, destaque.de, destaque.ate);
  const [imagem, setImagem] = useState(false);
  const rotulo = rotuloTrecho(ab, capitulo, destaque.de, destaque.ate);
  return (
    <article className="cartao flex flex-col gap-5 p-6 sm:p-8">
      <div className="flex items-baseline justify-between gap-3">
        <Titulo className="rotulo-ouro">{sobrelinha}</Titulo>
        <span className="text-[0.875rem] text-ink-suave">{titulo}</span>
      </div>
      {trecho?.erro ? (
        <p className="text-ink-suave">
          {navigator.onLine
            ? 'Não deu para abrir o texto agora.'
            : 'Sem internet e este livro ainda não foi guardado no aparelho.'}
        </p>
      ) : (
        <blockquote className="frase min-h-[3.5em] text-[1.5rem] leading-[1.3] text-ink sm:text-[1.75rem]">
          {trecho ? `“${trecho.texto}”` : <span className="sr-only">Carregando o texto…</span>}
          {trecho && (
            <footer className="mt-3 font-ui text-[0.875rem] not-italic text-ink-suave">
              {rotulo}
            </footer>
          )}
        </blockquote>
      )}
      {children}
      <div className="mt-auto flex flex-wrap gap-2.5">
        {href && (
          <Link
            href={href}
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-vinho px-5 text-[0.875rem] font-semibold text-[#F2EFE8]"
          >
            {textoLer} <IconeAvancar className="h-4 w-4" />
          </Link>
        )}
        <button
          type="button"
          disabled={!trecho || trecho.erro}
          onClick={() => setImagem(true)}
          className={`${botaoLinha} disabled:opacity-50`}
        >
          Criar imagem
        </button>
        <BotaoMarcarLido tipo={tipo} referencia={referencia} lida={lida} rotulo={titulo} />
      </div>
      {imagem && trecho && !trecho.erro && (
        <JanelaImagem
          trecho={{ texto: trecho.texto, referencia: rotulo, ab, capitulo }}
          aoFechar={() => setImagem(false)}
        />
      )}
    </article>
  );
}

/** Lista de leituras em chips (os 5 salmos do dia, "Ler também o 31"). */
export function ChipsLeitura({
  titulo,
  itens,
}: {
  titulo: string;
  itens: { href: string; rotulo: string; lida?: boolean; atual?: boolean }[];
}) {
  if (!itens.length) return null;
  return (
    <div>
      <p className="mb-2 text-[0.8125rem] text-ink-suave">{titulo}</p>
      <ul className="flex flex-wrap gap-2">
        {itens.map((i) => (
          <li key={i.href}>
            <Link
              href={i.href}
              aria-current={i.atual ? 'page' : undefined}
              className={`inline-flex min-h-11 items-center gap-1.5 rounded-full border px-4 text-[0.875rem] font-semibold ${i.atual ? 'border-ink bg-ink text-bg' : 'border-line text-ink hover:border-ink-muted'}`}
            >
              {i.lida && <IconeCheck className={`h-4 w-4 ${i.atual ? '' : 'text-ouro'}`} />}
              {i.rotulo}
              {i.lida && <span className="sr-only"> (lido hoje)</span>}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function FraseSequencia({ dias }: { dias: number }) {
  if (!dias) return null;
  return (
    <p className="text-[0.875rem] text-ink-suave">
      <strong className="text-ink">{dias}</strong> {dias === 1 ? 'dia seguido' : 'dias seguidos'} de
      Salmo e Provérbio.
    </p>
  );
}

/** Tela Hoje: os cards do Salmo do dia e do Provérbio do dia, iguais para todos na mesma data. */
export function SalmoEProverbioDoDia() {
  const a = useAvulsas();
  if (!a) return null;
  const salmo = salmoDoDia(a.hoje);
  const em30 = a.salmos30 ? salmosEm30Dias(a.hoje) : null;
  const cinco = em30?.salmos.length ? em30 : null;
  const primeiro = cinco ? { ordem: 0, salmo: cinco.salmos[0] ?? salmo.salmo } : salmo;
  const prov = proverbioDoDia(a.hoje);
  return (
    <section aria-labelledby="t-salmo-proverbio" className="mt-14 flex flex-col gap-6">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h2 id="t-salmo-proverbio" className="sobrelinha text-ink">
          Salmo e Provérbio do dia
        </h2>
        <FraseSequencia dias={a.sequencia.dias} />
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        <CartaoLeituraDoDia
          sobrelinha={cinco ? 'Salmos do dia' : 'Salmo do dia'}
          titulo={rotuloSalmo(primeiro)}
          ab="Sl"
          capitulo={primeiro.salmo}
          destaque={destaqueDoSalmo(primeiro)}
          href={cinco ? `/salmo-do-dia?salmo=${primeiro.salmo}` : '/salmo-do-dia'}
          textoLer="Ler o salmo inteiro"
          tipo="salmo"
          referencia={refSalmo(primeiro)}
          lida={a.lidaHoje('salmo', refSalmo(primeiro))}
        >
          {cinco && (
            <ChipsLeitura
              titulo="Salmos em 30 dias: os cinco de hoje"
              itens={cinco.salmos.map((s) => ({
                href: `/salmo-do-dia?salmo=${s}`,
                rotulo: `Salmo ${s}`,
                lida: a.lidaHoje('salmo', `Sl.${s}`),
              }))}
            />
          )}
        </CartaoLeituraDoDia>
        <CartaoLeituraDoDia
          sobrelinha="Provérbio do dia"
          titulo={`Provérbios ${prov.capitulo}`}
          ab="Pv"
          capitulo={prov.capitulo}
          destaque={prov.destaque}
          href="/proverbio-do-dia"
          textoLer="Ler o capítulo inteiro"
          tipo="proverbio"
          referencia={refProverbio(prov.capitulo)}
          lida={a.lidaHoje('proverbio', refProverbio(prov.capitulo))}
        >
          <ChipsLeitura
            titulo={
              prov.tambem.length === 1
                ? 'O mês termina hoje.'
                : 'O mês termina hoje: os capítulos que faltam.'
            }
            itens={prov.tambem.map((c) => ({
              href: `/proverbio-do-dia?cap=${c}`,
              rotulo: `Ler também o ${c}`,
              lida: a.lidaHoje('proverbio', refProverbio(c)),
            }))}
          />
        </CartaoLeituraDoDia>
      </div>
    </section>
  );
}
