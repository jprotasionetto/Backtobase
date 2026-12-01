'use client';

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
import { CabecalhoPagina } from '@/components/app/Hub';
import { Leitor, NOTA_COLCHETES } from '@/components/app/Leitor';
import {
  BotaoMarcarLido,
  CartaoLeituraDoDia,
  ChipsLeitura,
  dataPorExtenso,
  FraseSequencia,
} from '@/components/app/SalmoEProverbio';
import { useAvulsas } from '@/lib/leituras-avulsas';

function Conteudo() {
  const a = useAvulsas();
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
  const titulo = rotuloSalmo(leitura);
  const referencia = refSalmo(leitura);
  const lida = a.lidaHoje('salmo', referencia);
  const chips = (salmos: number[]) =>
    salmos.map((s) => ({
      href: `/salmo-do-dia?salmo=${s}`,
      rotulo: `Salmo ${s}`,
      lida: a.lidaHoje('salmo', `Sl.${s}`),
      atual: s === leitura.salmo,
    }));

  return (
    <main className="mx-auto max-w-3xl px-5 pb-16 pt-[max(env(safe-area-inset-top),32px)] sm:px-10">
      <CabecalhoPagina
        rotulo={ehDoDia ? `Salmo do dia · ${dataPorExtenso(a.hoje)}` : 'Salmos'}
        titulo={titulo}
        texto={
          ehDoDia
            ? 'A mesma leitura para todos hoje, para a igreja comentar a mesma passagem.'
            : 'Este não é o salmo de hoje.'
        }
      />
      {!ehDoDia && (
        <p className="mt-4">
          <Link href="/salmo-do-dia" className="text-ink underline underline-offset-4">
            Ir para o salmo de hoje
          </Link>
        </p>
      )}

      <div className="mt-8 flex flex-col gap-6">
        {cinco && (
          <ChipsLeitura titulo="Salmos em 30 dias: os cinco de hoje" itens={chips(cinco.salmos)} />
        )}
        {em30 && em30.tambem.length > 0 && (
          <ChipsLeitura
            titulo="O mês termina hoje: os salmos dos dias que faltam"
            itens={chips(em30.tambem)}
          />
        )}
        <CartaoLeituraDoDia
          Titulo="h2"
          sobrelinha="Destaque"
          titulo={titulo}
          ab="Sl"
          capitulo={leitura.salmo}
          destaque={destaqueDoSalmo(leitura)}
          tipo="salmo"
          referencia={referencia}
          lida={lida}
        />
      </div>

      <p className="mt-10 text-[0.875rem] text-ink-suave">
        Toque num versículo para destacar, anotar ou criar uma imagem.
      </p>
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
      <p className="mt-10 text-[0.8125rem] text-ink-suave">{NOTA_COLCHETES}</p>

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
          Esta sequência é só do Salmo e do Provérbio do dia: não muda o seu plano anual.{' '}
          {a.salmos30 ? (
            <>Você está lendo os Salmos em 30 dias. Para voltar a um por dia, abra a </>
          ) : (
            <>Quer ler os 150 em um mês? Ative “Salmos em 30 dias” na </>
          )}
          <Link href="/conta#t-salmos" className="text-ink underline underline-offset-4">
            Conta
          </Link>
          .
        </p>
        <Link href="/proverbio-do-dia" className="text-ink underline underline-offset-4">
          Ler o Provérbio do dia
        </Link>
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
