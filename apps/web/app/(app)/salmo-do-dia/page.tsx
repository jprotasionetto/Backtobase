'use client';

import { CabecalhoArte } from '@/components/app/HeroArte';
import {
  destaqueDoSalmo,
  refSalmo,
  rotuloSalmo,
  salmoDoDia,
  salmosEm30Dias,
  type LeituraSalmo,
} from '@back-to-base/core';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Suspense } from 'react';
import { Carregando } from '@/components/app/Estados';
import { Leitor, NotaColchetes } from '@/components/app/Leitor';
import {
  BotaoMarcarLido,
  CartaoLeituraDoDia,
  ChipsLeitura,
  dataPorExtenso,
  FraseSequencia,
  salmoNoIdioma,
} from '@/components/app/SalmoEProverbio';
import { nomeDoLivro, useIdioma } from '@/lib/i18n';
import { useAvulsas } from '@/lib/leituras-avulsas';

function Conteudo() {
  const a = useAvulsas();
  const { idioma, t } = useIdioma();
  const pedido = Number(useSearchParams().get('salmo'));
  if (!a) return <Carregando />;

  const doDia = salmoDoDia(a.hoje);
  const em30 = a.salmos30 ? salmosEm30Dias(a.hoje) : null;
  const cinco = em30?.salmos.length ? em30 : null;
  const escolhido = Number.isInteger(pedido) && pedido >= 1 && pedido <= 150 ? pedido : null;
  const leitura: LeituraSalmo = escolhido
    ? { ordem: 0, salmo: escolhido }
    : cinco
      ? { ordem: 0, salmo: cinco.salmos[0] ?? doDia.salmo }
      : doDia;
  const ehDoDia =
    !escolhido ||
    (cinco ? cinco.salmos.includes(escolhido) : escolhido === doDia.salmo && !doDia.de);
  const titulo = salmoNoIdioma(rotuloSalmo(leitura), idioma);
  const referencia = refSalmo(leitura);
  const lida = a.lidaHoje('salmo', referencia);
  const chips = (salmos: number[]) =>
    salmos.map((s) => ({
      href: `/salmo-do-dia?salmo=${s}`,
      rotulo: t('avulsas.salmoN', { n: s }),
      lida: a.lidaHoje('salmo', `Sl.${s}`),
      atual: s === leitura.salmo,
    }));

  return (
    <main>
      <CabecalhoArte
        arte="salmo"
        rotulo={
          ehDoDia
            ? `${t('navegacao.salmoDoDia')} · ${dataPorExtenso(a.hoje, idioma)}`
            : nomeDoLivro('Sl', idioma)
        }
        titulo={titulo}
        texto={ehDoDia ? t('avulsas.salmoTexto') : t('avulsas.naoEOSalmoDeHoje')}
      />
      <div className="mx-auto max-w-3xl px-5 pb-16 sm:px-10">
        {!ehDoDia && (
          <p className="mt-4">
            <Link href="/salmo-do-dia" className="text-ink underline underline-offset-4">
              {t('avulsas.irParaSalmoDeHoje')}
            </Link>
          </p>
        )}

        <div className="mt-8 flex flex-col gap-6">
          {cinco && <ChipsLeitura titulo={t('avulsas.cincoDeHoje')} itens={chips(cinco.salmos)} />}
          {em30 && em30.tambem.length > 0 && (
            <ChipsLeitura titulo={t('avulsas.mesTerminaSalmos')} itens={chips(em30.tambem)} />
          )}
          <CartaoLeituraDoDia
            Titulo="h2"
            sobrelinha={t('avulsas.destaque')}
            titulo={titulo}
            ab="Sl"
            capitulo={leitura.salmo}
            destaque={destaqueDoSalmo(leitura)}
            tipo="salmo"
            referencia={referencia}
            lida={lida}
          />
        </div>

        <p className="mt-10 text-[0.875rem] text-ink-suave">{t('avulsas.toqueNumVersiculo')}</p>
        <div className="mt-6">
          <Leitor
            capitulos={[
              {
                ab: 'Sl',
                capitulo: leitura.salmo,
                ...(leitura.de && leitura.ate ? { de: leitura.de, ate: leitura.ate } : {}),
              },
            ]}
          />
        </div>
        <NotaColchetes className="mt-10 text-[0.8125rem] text-ink-suave" />

        <div className="mt-10 flex flex-col items-start gap-4 border-t border-line pt-8">
          <BotaoMarcarLido
            tipo="salmo"
            referencia={referencia}
            lida={lida}
            rotulo={titulo}
            className="botao-principal"
          />
          <FraseSequencia dias={a.sequencia.dias} />
          <p className="text-[0.875rem] text-ink-suave">
            {t('avulsas.sequenciaSo')}{' '}
            {a.salmos30 ? <>{t('avulsas.lendoEm30')} </> : <>{t('avulsas.querLer150')} </>}
            <Link href="/conta#t-salmos" className="text-ink underline underline-offset-4">
              {t('comum.conta')}
            </Link>
            .
          </p>
          <Link href="/proverbio-do-dia" className="text-ink underline underline-offset-4">
            {t('avulsas.lerProverbioDoDia')}
          </Link>
        </div>
      </div>
    </main>
  );
}

export default function SalmoDoDia() {
  return (
    <Suspense fallback={<Carregando />}>
      <Conteudo />
    </Suspense>
  );
}
