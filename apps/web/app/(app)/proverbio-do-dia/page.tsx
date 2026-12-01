'use client';

import { CabecalhoArte } from '@/components/app/HeroArte';
import {
  CAPITULOS_PROVERBIOS,
  PROVERBIO_DESTAQUE,
  proverbioDoDia,
  refProverbio,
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
} from '@/components/app/SalmoEProverbio';
import { nomeDoLivro, useIdioma } from '@/lib/i18n';
import { useAvulsas } from '@/lib/leituras-avulsas';

function Conteudo() {
  const a = useAvulsas();
  const { idioma, t } = useIdioma();
  const pedido = Number(useSearchParams().get('cap'));
  if (!a) return <Carregando />;

  const doDia = proverbioDoDia(a.hoje);
  const capitulo =
    Number.isInteger(pedido) && pedido >= 1 && pedido <= CAPITULOS_PROVERBIOS
      ? pedido
      : doDia.capitulo;
  const ehDoDia = capitulo === doDia.capitulo;
  const titulo = `${nomeDoLivro('Pv', idioma)} ${capitulo}`;
  const referencia = refProverbio(capitulo);
  const lida = a.lidaHoje('proverbio', referencia);

  return (
    <main>
      <CabecalhoArte
        arte="proverbio"
        rotulo={
          ehDoDia
            ? `${t('navegacao.proverbioDoDia')} · ${dataPorExtenso(a.hoje, idioma)}`
            : nomeDoLivro('Pv', idioma)
        }
        titulo={titulo}
        texto={
          ehDoDia
            ? t('avulsas.proverbioTexto')
            : t('avulsas.capituloDeHojeE', { n: doDia.capitulo })
        }
      />
      <div className="mx-auto max-w-3xl px-5 pb-16 sm:px-10">
        {!ehDoDia && (
          <p className="mt-4">
            <Link href="/proverbio-do-dia" className="text-ink underline underline-offset-4">
              {t('avulsas.irParaCapituloDeHoje')}
            </Link>
          </p>
        )}

        <div className="mt-8 flex flex-col gap-6">
          <CartaoLeituraDoDia
            Titulo="h2"
            sobrelinha={t('avulsas.destaque')}
            titulo={titulo}
            ab="Pv"
            capitulo={capitulo}
            destaque={PROVERBIO_DESTAQUE[capitulo] ?? { de: 1, ate: 1 }}
            tipo="proverbio"
            referencia={referencia}
            lida={lida}
          />
          <ChipsLeitura
            titulo={
              doDia.tambem.length === 1
                ? t('avulsas.mesTerminaUmAMais')
                : t('avulsas.mesTerminaFaltam')
            }
            itens={doDia.tambem.map((c) => ({
              href: `/proverbio-do-dia?cap=${c}`,
              rotulo: t('avulsas.lerTambem', { n: c }),
              lida: a.lidaHoje('proverbio', refProverbio(c)),
              atual: c === capitulo,
            }))}
          />
        </div>

        <p className="mt-10 text-[0.875rem] text-ink-suave">
          Toque num versículo para destacar, anotar ou criar uma imagem.
        </p>
        <div className="mt-6">
          <Leitor capitulos={[{ ab: 'Pv', capitulo }]} />
        </div>
        <NotaColchetes className="mt-10 text-[0.8125rem] text-ink-suave" />

        <div className="mt-10 flex flex-col items-start gap-4 border-t border-line pt-8">
          <BotaoMarcarLido
            tipo="proverbio"
            referencia={referencia}
            lida={lida}
            rotulo={titulo}
            className="botao-principal"
          />
          <FraseSequencia dias={a.sequencia.dias} />
          <p className="text-[0.875rem] text-ink-suave">{t('avulsas.sequenciaSo')}</p>
          <Link href="/salmo-do-dia" className="text-ink underline underline-offset-4">
            {t('avulsas.lerSalmoDoDia')}
          </Link>
        </div>
      </div>
    </main>
  );
}

export default function ProverbioDoDia() {
  return (
    <Suspense fallback={<Carregando />}>
      <Conteudo />
    </Suspense>
  );
}
