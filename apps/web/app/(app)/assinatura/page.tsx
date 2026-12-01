'use client';

import { formatarReais } from '@back-to-base/core';
import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { useAviso } from '@/components/app/Avisos';
import { Carregando } from '@/components/app/Estados';
import { CabecalhoPagina } from '@/components/app/Hub';
import { AvisoSimulacao, AvisosAssinatura, EscolhaIgreja, Selo } from '@/components/app/RepasseUI';
import { useLeitor } from '@/lib/leitor';
import {
  dataCurta,
  NOME_MEIO,
  nomeDoMes,
  repasse,
  type IgrejaListada,
  type MinhaAssinatura,
} from '@/lib/repasse';

type Assinatura = NonNullable<MinhaAssinatura['assinatura']>;

function Troca({ a, aoMudar }: { a: Assinatura; aoMudar: (m: MinhaAssinatura) => void }) {
  const avisar = useAviso();
  const [aberta, setAberta] = useState(false);
  const [escolhida, setEscolhida] = useState<IgrejaListada | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const foraDaLista = a.igreja !== null && a.igreja.listagem !== 'listada';

  async function trocar(igreja: string | null) {
    setOcupado(true);
    try {
      aoMudar(await repasse.trocar(igreja));
      setAberta(false);
      setEscolhida(null);
      avisar(
        foraDaLista
          ? 'Escolha atualizada.'
          : `Troca registrada. Ela vale a partir de ${dataCurta(a.proxima_troca_em)}.`,
        'sucesso',
      );
    } catch (e) {
      avisar((e as Error).message, 'erro');
    } finally {
      setOcupado(false);
    }
  }

  if (!a.pode_trocar)
    return (
      <p className="m-0 text-[0.9375rem] text-ink-suave">
        Você já trocou de igreja neste mês. A próxima troca pode ser feita a partir de{' '}
        {dataCurta(a.proxima_troca_em)}.
      </p>
    );
  if (!aberta)
    return (
      <button type="button" onClick={() => setAberta(true)} className="botao-secundario self-start">
        {a.igreja ? 'Trocar de igreja' : 'Vincular a uma igreja'}
      </button>
    );
  return (
    <div className="flex flex-col gap-4 border-t border-line pt-5">
      <p className="m-0 text-ink-suave">
        {foraDaLista
          ? 'A igreja escolhida saiu da lista. A nova escolha vale na hora.'
          : `Você pode trocar uma vez por mês. A troca vale no ciclo seguinte, a partir de ${dataCurta(a.proxima_troca_em)}.`}
      </p>
      <EscolhaIgreja escolhida={escolhida} aoEscolher={setEscolhida} />
      <div className="flex flex-wrap gap-3">
        <button
          type="button"
          disabled={ocupado || !escolhida || escolhida.id === a.igreja?.id}
          onClick={() => escolhida && void trocar(escolhida.id)}
          className="botao-principal disabled:opacity-60"
        >
          Confirmar a troca
        </button>
        {a.igreja && (
          <button
            type="button"
            disabled={ocupado}
            onClick={() => void trocar(null)}
            className="botao-secundario disabled:opacity-60"
          >
            Virar Fiel individual
          </button>
        )}
        <button
          type="button"
          onClick={() => setAberta(false)}
          className="min-h-11 px-3 text-ink-suave underline underline-offset-4"
        >
          Voltar
        </button>
      </div>
    </div>
  );
}

function Painel({ m, aoMudar }: { m: MinhaAssinatura; aoMudar: (m: MinhaAssinatura) => void }) {
  const avisar = useAviso();
  const a = m.assinatura;
  if (!a)
    return (
      <section className="cartao mt-8 flex flex-col gap-4 p-6">
        <p className="m-0 text-ink">Você ainda não tem uma assinatura.</p>
        <Link href="/assinar" className="botao-principal self-start">
          Conhecer o Back to Base+
        </Link>
      </section>
    );
  const pct = Number(m.config.pct_igreja);
  const foraDaLista = a.igreja !== null && a.igreja.listagem !== 'listada';
  return (
    <>
      <div className="mt-6">
        <AvisoSimulacao texto="Esta é uma assinatura simulada: os pagamentos abaixo são de demonstração e nada foi debitado." />
      </div>

      <section aria-labelledby="t-igreja" className="cartao mt-8 flex flex-col gap-4 p-6 sm:p-7">
        <h2 id="t-igreja" className="rotulo-ouro m-0">
          Igreja escolhida
        </h2>
        {a.igreja ? (
          <>
            <p className="m-0">
              <span className="frase block text-[2rem] leading-tight text-ink">
                {a.igreja.nome}
              </span>
              <span className="text-ink-suave">
                {[
                  a.igreja.cidade && a.igreja.uf
                    ? `${a.igreja.cidade}, ${a.igreja.uf}`
                    : a.igreja.cidade,
                  a.igreja.denominacao,
                ]
                  .filter(Boolean)
                  .join(' · ')}
              </span>
            </p>
            {foraDaLista ? (
              <p role="alert" className="m-0 text-ink">
                Esta igreja saiu da lista. Enquanto isso, a sua parte fica com a plataforma. Escolha
                outra igreja ou siga como Fiel individual.
              </p>
            ) : (
              <p className="m-0 text-ink">
                {pct}% do valor líquido da sua assinatura vai para esta igreja.
              </p>
            )}
          </>
        ) : (
          <>
            <p className="frase m-0 text-[2rem] leading-tight text-ink">Fiel individual</p>
            <p className="m-0 text-ink-suave">
              Assinatura pessoal, sem igreja vinculada. Você pode vincular uma igreja quando quiser.
            </p>
          </>
        )}
        {a.troca && (
          <p className="m-0 text-ink">
            <Selo tom="atencao">Troca agendada</Selo>{' '}
            {a.troca.igreja
              ? `A partir de ${dataCurta(a.troca.vale_em)}, a sua parte vai para ${a.troca.igreja.nome}.`
              : `A partir de ${dataCurta(a.troca.vale_em)}, você passa a Fiel individual.`}
          </p>
        )}
        <Troca a={a} aoMudar={aoMudar} />
      </section>

      <section aria-labelledby="t-plano" className="mt-10">
        <h2 id="t-plano" className="frase m-0 text-[2rem] text-ink">
          Plano e pagamentos
        </h2>
        <p className="mt-3 text-ink-suave">
          Plano anual · {NOME_MEIO[a.meio]} · desde {dataCurta(a.iniciada_em)}
        </p>
        <ul className="m-0 mt-4 flex list-none flex-col gap-2 p-0">
          {a.pagamentos.map((p) => (
            <li
              key={p.parcela}
              className="cartao flex flex-wrap items-center justify-between gap-2 p-4"
            >
              <span className="text-ink">
                {a.plano === 'anual_12x' ? `Parcela ${p.parcela}` : 'Pagamento único'} ·{' '}
                {nomeDoMes(p.competencia)}
                <span className="block text-[0.875rem] text-ink-suave">
                  {p.igreja ? `Parte destinada a ${p.igreja}` : 'Sem igreja vinculada'}
                </span>
              </span>
              <span className="flex items-center gap-3">
                <span className="font-semibold text-ink">{formatarReais(p.bruto_centavos)}</span>
                <Selo tom={p.status === 'confirmado' ? 'ok' : 'neutro'}>
                  {p.status === 'confirmado' ? 'Simulado' : 'Estornado'}
                </Selo>
              </span>
            </li>
          ))}
        </ul>
      </section>

      <button
        type="button"
        onClick={() => {
          if (!confirm('Cancelar a simulação da assinatura? Você pode simular de novo depois.'))
            return;
          void repasse
            .cancelar()
            .then((r) => {
              aoMudar(r);
              avisar('Simulação cancelada.', 'sucesso');
            })
            .catch((e: Error) => avisar(e.message, 'erro'));
        }}
        className="mt-10 min-h-11 text-[0.9375rem] text-ink-suave underline underline-offset-4 hover:text-ink"
      >
        Cancelar a simulação
      </button>
    </>
  );
}

export default function MinhaAssinaturaPagina() {
  const { pronto, local } = useLeitor();
  const [m, setM] = useState<MinhaAssinatura | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const carregar = useCallback(() => {
    setErro(null);
    repasse
      .minha()
      .then(setM)
      .catch((e: Error) => setErro(e.message));
  }, []);
  useEffect(() => {
    if (pronto && !local) carregar();
  }, [pronto, local, carregar]);

  if (!pronto) return <Carregando />;
  return (
    <main className="mx-auto max-w-3xl px-4 pb-16 pt-[max(env(safe-area-inset-top),32px)] sm:px-10">
      <CabecalhoPagina rotulo="Back to Base+" titulo="Minha assinatura" />
      {local ? (
        <section className="cartao mt-8 flex flex-col gap-4 p-6">
          <p className="m-0 text-ink-suave">
            Entre com o seu e-mail para ver a sua assinatura. Quem ainda não assina pode conhecer o
            Back to Base+ sem entrar.
          </p>
          <div className="flex flex-wrap gap-3">
            <Link href="/entrar?voltar=/assinatura" className="botao-principal">
              Entrar com e-mail
            </Link>
            <Link href="/assinar" className="botao-secundario text-ink">
              Conhecer o Back to Base+
            </Link>
          </div>
        </section>
      ) : erro ? (
        <div role="alert" className="cartao mt-8 flex flex-col gap-4 p-6">
          <p className="m-0 text-ink">{erro}</p>
          <button type="button" onClick={carregar} className="botao-secundario self-start text-ink">
            Tentar de novo
          </button>
        </div>
      ) : m === null ? (
        <p role="status" className="mt-8 text-ink-muted">
          Carregando…
        </p>
      ) : (
        <>
          <AvisosAssinatura />
          <Painel m={m} aoMudar={setM} />
        </>
      )}
    </main>
  );
}
