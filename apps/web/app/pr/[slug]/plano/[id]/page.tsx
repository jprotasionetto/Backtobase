'use client';

import { dataNoFuso, textoDasLeituras, validarPlano } from '@back-to-base/core';
import { FUSO_PADRAO } from '@back-to-base/data';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useAviso } from '@/components/app/Avisos';
import { Carregando, ErroComTentar } from '@/components/app/Estados';
import { BotaoDenunciar, FotoPastor, pilula, SeloVerificado } from '@/components/app/Pastores';
import { DevocionalDoPastor, linksDasLeituras } from '@/components/app/PlanoDoPastor';
import { useLeitor } from '@/lib/leitor';
import { api, plural, type PlanoCompleto } from '@/lib/pastores';

const POR_PAGINA = 30;

/** Plano de leitura de um pastor: visão geral, entrar no plano e marcar os dias. */
export default function PaginaPlano() {
  const { slug, id } = useParams<{ slug: string; id: string }>();
  const { local } = useLeitor();
  const avisar = useAviso();
  const [p, setP] = useState<PlanoCompleto | null | undefined>(undefined);
  const [erro, setErro] = useState<string | null>(null);
  const [pagina, setPagina] = useState(0);
  const [aberto, setAberto] = useState<number | null>(null);
  const [inicio, setInicio] = useState(() => dataNoFuso(new Date(), FUSO_PADRAO));
  const [ocupado, setOcupado] = useState(false);
  const dialogo = useRef<HTMLDialogElement>(null);

  const carregar = useCallback(
    () =>
      api
        .plano(id)
        .then((x) => {
          setP(x);
          setErro(null);
        })
        .catch((e: Error) => setErro(e.message)),
    [id],
  );
  useEffect(() => {
    void carregar();
  }, [carregar]);

  if (erro)
    return (
      <main className="px-4 py-16">
        <ErroComTentar mensagem={erro} aoTentar={() => void carregar()} />
      </main>
    );
  if (p === undefined) return <Carregando />;
  if (p === null)
    return (
      <main className="mx-auto max-w-2xl px-4 py-20 sm:px-8">
        <p className="rotulo-ouro">Plano indisponível</p>
        <h1 className="frase mt-3 text-[2.5rem] leading-tight text-ink">
          Este plano não existe, não foi publicado ou é só para seguidores.
        </h1>
        <Link href={`/pr/${slug}`} className="botao-secundario mt-8">
          Ver o perfil do pastor
        </Link>
      </main>
    );

  const v = validarPlano(p.dias, false);
  const ativa = p.inscricao?.ativa === true;
  const feitos = new Set(p.inscricao?.dias_concluidos ?? []);
  const paginas = Math.ceil(p.total_dias / POR_PAGINA);
  const dias = p.dias.slice(pagina * POR_PAGINA, (pagina + 1) * POR_PAGINA);
  const noAr = p.status === 'publicado' && !p.oculto;

  async function entrar() {
    setOcupado(true);
    try {
      const r = await api.entrarNoPlano(id, inicio);
      await carregar();
      dialogo.current?.close();
      avisar(
        r.trocou
          ? 'Você entrou neste plano. O progresso do plano anterior ficou guardado.'
          : 'Você entrou neste plano. Ele aparece no seu Hoje.',
        'sucesso',
      );
    } catch (e) {
      avisar((e as Error).message, 'erro');
    } finally {
      setOcupado(false);
    }
  }
  async function sair() {
    if (!confirm('Sair deste plano? O seu progresso fica guardado para quando você voltar.'))
      return;
    try {
      await api.sairDoPlano(id);
      await carregar();
      avisar('Você saiu do plano. O progresso ficou guardado.', 'sucesso');
    } catch (e) {
      avisar((e as Error).message, 'erro');
    }
  }
  async function marcar(dia: number, feito: boolean) {
    if (!p?.inscricao) return;
    try {
      const concluidos = await api.marcarDia(id, dia, feito);
      setP({ ...p, inscricao: { ...p.inscricao, dias_concluidos: concluidos } });
    } catch (e) {
      avisar((e as Error).message, 'erro');
    }
  }

  return (
    <main className="mx-auto max-w-4xl px-4 pb-16 pt-8 sm:px-10">
      <p className="rotulo-ouro">
        Plano de leitura · {plural(p.total_dias, 'dia', 'dias')}
        {p.biblia_inteira ? ' · Bíblia inteira' : ''}
      </p>
      <h1 className="frase mt-3 text-[clamp(2.25rem,7vw,3.25rem)] leading-[1.05] text-ink">
        {p.titulo}
      </h1>
      <p className="m-0 mt-4 flex items-center gap-3 text-ink-suave">
        <FotoPastor autor={p.autor} tamanho={40} />
        <span>
          <Link href={`/pr/${p.autor.slug}`} className="font-semibold text-ink hover:underline">
            {p.autor.nome}
          </Link>{' '}
          {p.autor.verificado && <SeloVerificado curto />}
          <span className="block text-[0.8125rem] text-ink-muted">{p.autor.igreja}</span>
        </span>
      </p>
      {p.descricao && (
        <p className="mt-5 max-w-[60ch] whitespace-pre-line text-ink">{p.descricao}</p>
      )}
      <p className="mt-4 text-[0.9375rem] text-ink-muted">
        {v.cobertos.toLocaleString('pt-BR')} capítulos · média de{' '}
        {v.media.toLocaleString('pt-BR', { maximumFractionDigits: 1 })} por dia (cerca de{' '}
        {Math.max(1, Math.round(v.minutosMedia))} min) ·{' '}
        {plural(p.inscritos, 'pessoa neste plano', 'pessoas neste plano')}
      </p>
      {p.meu && (
        <p role="status" className="cartao mt-6 border-[var(--btb-gold)] p-4 text-ink">
          Este plano é seu
          {noAr
            ? ' e está no ar.'
            : p.oculto
              ? ' e está oculto por denúncias, aguardando a revisão.'
              : ' e ainda é rascunho: só você vê.'}{' '}
          <Link href={`/estudio/planos/editar?id=${p.id}`} className="underline underline-offset-4">
            Editar no Estúdio
          </Link>
        </p>
      )}

      <div className="mt-6 flex flex-wrap items-center gap-3">
        {ativa ? (
          <>
            <span className="rounded-full border border-[var(--btb-gold)] px-4 py-2 text-[0.875rem] font-semibold text-ouro">
              Você está neste plano · {feitos.size} de {v.diasComLeitura} dias
            </span>
            <button type="button" onClick={() => void sair()} className="botao-secundario min-h-11">
              Sair do plano
            </button>
          </>
        ) : local ? (
          <Link
            href={`/entrar?voltar=${encodeURIComponent(`/pr/${slug}/plano/${id}`)}`}
            className="botao-principal min-h-11"
          >
            Entrar para seguir este plano
          </Link>
        ) : (
          noAr && (
            <button
              type="button"
              onClick={() => dialogo.current?.showModal()}
              className="botao-principal min-h-11"
            >
              {p.inscricao ? 'Voltar a este plano' : 'Entrar neste plano'}
            </button>
          )
        )}
      </div>

      <dialog
        ref={dialogo}
        aria-labelledby="t-entrar-plano"
        className="m-auto w-[min(92vw,520px)] rounded-lg border border-line bg-surface p-0 text-ink backdrop:bg-black/60"
      >
        <div className="flex flex-col gap-4 p-6">
          <h2 id="t-entrar-plano" className="rotulo-ouro m-0">
            Entrar neste plano
          </h2>
          <p className="m-0 text-ink-suave">
            Este plano passa a ser o seu plano de pastor no Hoje, no lugar do que estiver ativo
            agora. <strong className="text-ink">O progresso do plano anterior fica guardado</strong>
            : se você voltar para ele, continua de onde parou. O que você já leu no plano do app
            também continua marcado.
          </p>
          <label className="flex flex-col gap-2">
            <span className="font-semibold text-ink">Quando você começa</span>
            <input
              type="date"
              value={inicio}
              onChange={(e) => setInicio(e.target.value)}
              className="min-h-12 max-w-[220px] rounded-sm border border-line bg-bg px-4 text-ink"
            />
          </label>
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              disabled={ocupado || !inicio}
              onClick={() => void entrar()}
              className="botao-principal min-h-11 disabled:opacity-60"
            >
              {ocupado ? 'Entrando…' : 'Entrar no plano'}
            </button>
            <button
              type="button"
              onClick={() => dialogo.current?.close()}
              className="botao-secundario min-h-11"
            >
              Cancelar
            </button>
          </div>
        </div>
      </dialog>

      <section aria-labelledby="t-dias" className="mt-12">
        <h2 id="t-dias" className="frase m-0 text-[2rem] text-ink">
          Leituras
        </h2>
        {paginas > 1 && (
          <div role="group" aria-label="Período do plano" className="mt-4 flex flex-wrap gap-2">
            {Array.from({ length: paginas }, (_, i) => (
              <button
                key={i}
                type="button"
                aria-pressed={pagina === i}
                onClick={() => {
                  setPagina(i);
                  setAberto(null);
                }}
                className={pilula(pagina === i)}
              >
                {i * POR_PAGINA + 1} a {Math.min(p.total_dias, (i + 1) * POR_PAGINA)}
              </button>
            ))}
          </div>
        )}
        <ol className="m-0 mt-5 flex list-none flex-col gap-2 p-0">
          {dias.map((caps, i) => {
            const dia = pagina * POR_PAGINA + i + 1;
            const temDevocional = p.devocionais.includes(dia);
            return (
              <li key={dia} className="cartao p-4">
                <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
                  <p className="m-0 min-w-0">
                    <span className="sobrelinha text-ink-muted">Dia {dia}</span>
                    <span className="block text-ink">
                      {caps.length ? linksDasLeituras(caps) : 'Descanso'}
                    </span>
                    <span className="sr-only">{textoDasLeituras(caps)}</span>
                  </p>
                  <span className="flex flex-wrap items-center gap-x-4">
                    {temDevocional && (
                      <button
                        type="button"
                        aria-expanded={aberto === dia}
                        onClick={() => setAberto(aberto === dia ? null : dia)}
                        className="min-h-11 text-[0.875rem] text-ink-suave underline underline-offset-4 hover:text-ink"
                      >
                        {aberto === dia ? 'Fechar devocional' : 'Devocional'}
                      </button>
                    )}
                    {ativa && caps.length > 0 && (
                      <label className="flex min-h-11 items-center gap-2 text-[0.875rem] text-ink-suave">
                        <input
                          type="checkbox"
                          checked={feitos.has(dia)}
                          onChange={(e) => void marcar(dia, e.target.checked)}
                          className="h-5 w-5"
                        />
                        Lido
                      </label>
                    )}
                  </span>
                </div>
                {aberto === dia && (
                  <div className="mt-4 border-t border-line pt-4">
                    <DevocionalDoPastor plano={p.id} dia={dia} />
                  </div>
                )}
              </li>
            );
          })}
        </ol>
      </section>

      {!p.meu && (
        <p className="mt-10 border-t border-line pt-4">
          <BotaoDenunciar tipo="plano" id={p.id} />
        </p>
      )}
    </main>
  );
}
