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
import { formatarData, nomeDoLivro, useIdioma, type Idioma } from '@/lib/i18n';
import { rotuloTrecho, useTrecho } from '@/lib/trecho';
import { useAviso } from './Avisos';
import { JanelaImagem } from './CriarImagem';
import { IconeAvancar, IconeCheck } from './Icones';

/** "1 de dezembro" | "December 1" a partir de yyyy-mm-dd. */
export const dataPorExtenso = (iso: string, idioma: Idioma = 'pt') =>
  formatarData(iso, idioma, { day: 'numeric', month: 'long' });

/** "Salmo 23", "Salmo 119.1-8" (do core, em português) no idioma: "Psalm 23", "Psalm 119:1-8". */
export const salmoNoIdioma = (rotulo: string, idioma: Idioma) =>
  idioma === 'pt' ? rotulo : rotulo.replace(/^Salmo /, 'Psalm ').replace('.', ':');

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
  const { t } = useIdioma();
  return (
    <button
      type="button"
      aria-pressed={lida}
      onClick={() => {
        marcarAvulsa(tipo, referencia, !lida);
        avisar(t(lida ? 'avulsas.desmarcado' : 'avulsas.marcado', { rotulo }), 'sucesso');
      }}
      className={className}
    >
      {lida && <IconeCheck className={`h-4 w-4 ${className === botaoLinha ? 'text-ouro' : ''}`} />}
      {lida ? t('avulsas.lidoHoje') : t('comum.marcarComoLido')}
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
  const { idioma, t } = useIdioma();
  const trecho = useTrecho(ab, capitulo, destaque.de, destaque.ate);
  const [imagem, setImagem] = useState(false);
  const rotulo = rotuloTrecho(ab, capitulo, destaque.de, destaque.ate, idioma);
  return (
    <article className="cartao flex flex-col gap-5 p-6 sm:p-8">
      <div className="flex items-baseline justify-between gap-3">
        <Titulo className="rotulo-ouro">{sobrelinha}</Titulo>
        <span className="text-[0.875rem] text-ink-suave">{titulo}</span>
      </div>
      {trecho?.erro ? (
        <p className="text-ink-suave">
          {navigator.onLine ? t('biblia.erroAbrirTexto') : t('biblia.erroSemInternetLivro')}
        </p>
      ) : (
        <blockquote className="frase min-h-[3.5em] text-[1.5rem] leading-[1.3] text-ink sm:text-[1.75rem]">
          {trecho ? (
            `“${trecho.texto}”`
          ) : (
            <span className="sr-only">{t('avulsas.carregandoTexto')}</span>
          )}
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
          {t('biblia.criarImagem')}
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
  const { t } = useIdioma();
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
              {i.lida && <span className="sr-only">{t('avulsas.sufixoLidoHoje')}</span>}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function FraseSequencia({ dias }: { dias: number }) {
  const { t } = useIdioma();
  if (!dias) return null;
  return (
    <p className="text-[0.875rem] text-ink-suave">
      <strong className="text-ink">{dias}</strong> {t('avulsas.diasSeguidos', { n: dias })}
    </p>
  );
}

/** Tela Hoje: os cards do Salmo do dia e do Provérbio do dia, iguais para todos na mesma data. */
export function SalmoEProverbioDoDia() {
  const a = useAvulsas();
  const { idioma, t } = useIdioma();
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
          {t('avulsas.titulo')}
        </h2>
        <FraseSequencia dias={a.sequencia.dias} />
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        <CartaoLeituraDoDia
          sobrelinha={cinco ? t('avulsas.salmosDoDia') : t('navegacao.salmoDoDia')}
          titulo={salmoNoIdioma(rotuloSalmo(primeiro), idioma)}
          ab="Sl"
          capitulo={primeiro.salmo}
          destaque={destaqueDoSalmo(primeiro)}
          href={cinco ? `/salmo-do-dia?salmo=${primeiro.salmo}` : '/salmo-do-dia'}
          textoLer={t('avulsas.lerSalmoInteiro')}
          tipo="salmo"
          referencia={refSalmo(primeiro)}
          lida={a.lidaHoje('salmo', refSalmo(primeiro))}
        >
          {cinco && (
            <ChipsLeitura
              titulo="Salmos em 30 dias: os cinco de hoje"
              itens={cinco.salmos.map((s) => ({
                href: `/salmo-do-dia?salmo=${s}`,
                rotulo: t('avulsas.salmoN', { n: s }),
                lida: a.lidaHoje('salmo', `Sl.${s}`),
              }))}
            />
          )}
        </CartaoLeituraDoDia>
        <CartaoLeituraDoDia
          sobrelinha={t('navegacao.proverbioDoDia')}
          titulo={`${nomeDoLivro('Pv', idioma)} ${prov.capitulo}`}
          ab="Pv"
          capitulo={prov.capitulo}
          destaque={prov.destaque}
          href="/proverbio-do-dia"
          textoLer={t('avulsas.lerCapituloInteiro')}
          tipo="proverbio"
          referencia={refProverbio(prov.capitulo)}
          lida={a.lidaHoje('proverbio', refProverbio(prov.capitulo))}
        >
          <ChipsLeitura
            titulo={
              prov.tambem.length === 1 ? t('avulsas.mesTermina') : t('avulsas.mesTerminaFaltam')
            }
            itens={prov.tambem.map((c) => ({
              href: `/proverbio-do-dia?cap=${c}`,
              rotulo: t('avulsas.lerTambem', { n: c }),
              lida: a.lidaHoje('proverbio', refProverbio(c)),
            }))}
          />
        </CartaoLeituraDoDia>
      </div>
    </section>
  );
}
