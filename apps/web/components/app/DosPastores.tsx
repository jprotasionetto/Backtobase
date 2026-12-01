'use client';

import { AvisoSoPortugues } from './AvisoSoPortugues';
import Link from 'next/link';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useLeitor } from '@/lib/leitor';
import { api, type PlanoDoLeitor, type Publicacao } from '@/lib/pastores';
import { useAviso } from './Avisos';
import { Esqueleto } from './Estados';
import { IconeFechar } from './Icones';
import { CartaoPublicacao, FotoPastor, SeloVerificado } from './Pastores';
import { CorpoDevocional, linksDasLeituras } from './PlanoDoPastor';

/**
 * Bloco da tela Hoje (Etapa 5): a leitura e o devocional do plano de pastor em que a pessoa
 * entrou, com o nome e a foto do autor, e as publicações novas dos pastores que ela segue.
 * Sem conta, ou sem plano e sem seguir ninguém, não mostra nada.
 */
export function DosPastoresHoje() {
  const { local, pronto } = useLeitor();
  const avisar = useAviso();
  const [plano, setPlano] = useState<PlanoDoLeitor | null>(null);
  const [novas, setNovas] = useState<Publicacao[]>([]);
  const [aberto, setAberto] = useState(false);
  const [ocupado, setOcupado] = useState(false);

  const carregar = useCallback(async () => {
    const [p, n] = await Promise.all([
      api.meuPlano().catch(() => null),
      api.publicacoesSeguindo(null, 3).catch(() => []),
    ]);
    setPlano(p);
    setNovas(n);
  }, []);
  useEffect(() => {
    if (pronto && !local) void carregar();
  }, [pronto, local, carregar]);

  if (local || (!plano && novas.length === 0)) return null;

  async function marcar() {
    if (!plano?.dia_atual) return;
    setOcupado(true);
    try {
      await api.marcarDia(plano.plano_id, plano.dia_atual, true);
      setAberto(false);
      await carregar();
      avisar(`Dia ${plano.dia_atual} marcado como lido.`, 'sucesso');
    } catch (e) {
      avisar((e as Error).message, 'erro');
    } finally {
      setOcupado(false);
    }
  }

  return (
    <div className="flex flex-col gap-14">
      {plano && (
        <section aria-labelledby="t-plano-pastor" className="cartao px-6 py-8 sm:px-10">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-5">
            <h2 id="t-plano-pastor" className="sobrelinha m-0 text-ink">
              Seu plano com o pastor
            </h2>
            <span className="rotulo-ouro">
              {plano.dia_atual
                ? `Dia ${plano.dia_atual} de ${plano.total_dias}`
                : 'Plano concluído'}
            </span>
          </div>
          <p className="m-0 mt-5 flex items-center gap-3">
            <FotoPastor autor={plano.autor} tamanho={44} />
            <span className="min-w-0">
              <Link
                href={`/pr/${plano.autor.slug}/plano/${plano.plano_id}`}
                className="frase block text-[1.5rem] leading-tight text-ink hover:underline"
              >
                {plano.titulo}
              </Link>
              <span className="text-[0.875rem] text-ink-suave">
                <Link href={`/pr/${plano.autor.slug}`} className="hover:underline">
                  {plano.autor.nome}
                </Link>{' '}
                {plano.autor.verificado && <SeloVerificado curto />}
              </span>
            </span>
          </p>
          {plano.dia_atual ? (
            <>
              <p className="mt-5 text-[1.125rem] text-ink">
                <span className="sobrelinha block text-ink-muted">Leitura de hoje</span>
                {linksDasLeituras(plano.leituras)}
              </p>
              {plano.devocional && (
                <div className="mt-5">
                  {aberto ? (
                    <div className="border-t border-line pt-5">
                      <CorpoDevocional d={plano.devocional} denunciar />
                    </div>
                  ) : (
                    <p className="m-0 text-ink-suave">
                      Devocional do dia:{' '}
                      <strong className="text-ink">{plano.devocional.titulo}</strong>
                    </p>
                  )}
                </div>
              )}
              <div className="mt-6 flex flex-wrap gap-3">
                <button
                  type="button"
                  disabled={ocupado}
                  onClick={() => void marcar()}
                  className="botao-principal min-h-11 disabled:opacity-60"
                >
                  Marcar o dia {plano.dia_atual} como lido
                </button>
                {plano.devocional && (
                  <button
                    type="button"
                    aria-expanded={aberto}
                    onClick={() => setAberto((a) => !a)}
                    className="botao-secundario min-h-11"
                  >
                    {aberto ? 'Fechar o devocional' : 'Ler o devocional'}
                  </button>
                )}
              </div>
            </>
          ) : (
            <p className="mt-5 text-ink-suave">
              Você concluiu este plano. Que tal escolher o próximo em{' '}
              <Link href="/explorar" className="text-ink underline underline-offset-4">
                Explorar pastores
              </Link>
              ?
            </p>
          )}
        </section>
      )}
      {novas.length > 0 && (
        <section aria-labelledby="t-dos-pastores">
          <AvisoSoPortugues className="mb-2" />
          <div className="flex items-baseline justify-between gap-4">
            <h2 id="t-dos-pastores" className="sobrelinha m-0 text-ink">
              Dos pastores que você segue
            </h2>
            <Link
              href="/seguindo"
              className="min-h-11 content-center text-[0.875rem] text-ink-suave underline underline-offset-4 hover:text-ink"
            >
              Ver tudo
            </Link>
          </div>
          <div className="mt-4 grid gap-4 lg:grid-cols-3">
            {novas.map((p) => (
              <CartaoPublicacao key={p.id} p={p} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

/** Aba "Dos pastores" do versículo: publicações de pastores ligadas à passagem tocada. */
export function DosPastoresVersiculo({
  ab,
  capitulo,
  versiculo,
  rotulo,
  aoFechar,
}: {
  ab: string;
  capitulo: number;
  versiculo: number;
  rotulo: string;
  aoFechar: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const [lista, setLista] = useState<Publicacao[] | null>(null);
  useEffect(() => {
    ref.current?.showModal();
    let vivo = true;
    api
      .publicacoesDaPassagem(ab, capitulo, versiculo)
      .then((l) => vivo && setLista(l))
      .catch(() => vivo && setLista([]));
    return () => {
      vivo = false;
    };
  }, [ab, capitulo, versiculo]);
  return (
    <dialog
      ref={ref}
      onClose={aoFechar}
      aria-labelledby="titulo-dos-pastores"
      className="m-0 mt-auto max-h-[85svh] w-full max-w-none overflow-y-auto rounded-t-lg border border-line bg-surface p-0 text-ink backdrop:bg-black/60 md:m-auto md:max-w-2xl md:rounded-lg"
    >
      <div className="flex flex-col gap-4 p-6 pb-[calc(24px+env(safe-area-inset-bottom))]">
        <div className="flex items-start justify-between gap-4">
          <h2 id="titulo-dos-pastores" className="rotulo-ouro m-0">
            Dos pastores · {rotulo}
          </h2>
          <button
            type="button"
            onClick={() => ref.current?.close()}
            aria-label="Fechar"
            className="-mr-2 -mt-2 grid h-11 w-11 place-items-center text-ink-muted"
          >
            <IconeFechar />
          </button>
        </div>
        {lista === null ? (
          <Esqueleto linhas={4} />
        ) : lista.length === 0 ? (
          <p className="m-0 text-ink-suave">
            Nenhum pastor publicou sobre esta passagem ainda.{' '}
            <Link href="/explorar" className="text-ink underline underline-offset-4">
              Explorar pastores
            </Link>
          </p>
        ) : (
          lista.map((p) => <CartaoPublicacao key={p.id} p={p} />)
        )}
      </div>
    </dialog>
  );
}
