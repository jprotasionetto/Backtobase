'use client';

import {
  diaDoPlano,
  abLivro,
  livroPorAb,
  nomeLivro,
  secoesEstudo,
  normalizarBusca,
  parseReferencia,
  rotuloReferencia,
  type ResultadoBusca,
} from '@back-to-base/core';
import { livros, secoes } from '@back-to-base/data';
import Image from 'next/image';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { Suspense, useEffect, useRef, useState } from 'react';
import { useAviso } from '@/components/app/Avisos';
import { Carregando } from '@/components/app/Estados';
import { IconeBusca, IconePausar, IconeTocar } from '@/components/app/Icones';
import { IndiceLivros } from '@/components/app/IndiceLivros';
import { AvisoSoPortugues } from '@/components/app/AvisoSoPortugues';
import { CreditoTexto, Leitor, NotaColchetes } from '@/components/app/Leitor';
import { arte, arteDoCapitulo, ehNovoTestamento } from '@/lib/arte';
import { useAudio } from '@/lib/audio';
import { buscarEstudo } from '@/lib/estudos';
import { nomeDoGrupo, nomeDoLivro, temaDoLivro, useIdioma, type Tradutor } from '@/lib/i18n';
import { useLeitor } from '@/lib/leitor';
import { trechosDoCapitulo } from '@/lib/voz';

const CHAVE_POS = 'bb-biblia-posicao';

const maiuscula = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);
function grupoDe(ab: string, t: Tradutor) {
  for (const s of secoes)
    for (const g of s.grupos) if (g.livros.includes(ab)) return nomeDoGrupo(g.nome, t);
  return '';
}

/** Dia do plano em que um capítulo é lido. */
function diaDoCapitulo(id: string): number | null {
  for (let d = 1; d <= 365; d++)
    if ((diaDoPlano(d).chs as readonly string[]).includes(id)) return d;
  return null;
}

/** "Neste capítulo": resumo curto tirado do estudo do dia em que o capítulo é lido. */
function NesteCapitulo({ ab, cap }: { ab: string; cap: number }) {
  const { t } = useIdioma();
  const dia = diaDoCapitulo(`${ab}.${cap}`);
  const [resumo, setResumo] = useState<string | null>(null);
  useEffect(() => {
    let vivo = true;
    setResumo(null);
    if (!dia) return;
    void buscarEstudo('dia', dia).then((estudo) => {
      if (!vivo || !estudo) return;
      const corpo = secoesEstudo(estudo).find((s) => /texto diz/i.test(s.titulo))?.corpo ?? '';
      const nome = livroPorAb(ab)?.nome ?? ab;
      const pars = corpo
        .split(/\n{2,}/)
        .map((p) => p.trim())
        .filter(Boolean);
      const par = pars.find((p) => p.includes(`${nome} ${cap}`)) ?? pars[0] ?? '';
      const frases = par.match(/[^.!?]+[.!?]+/g) ?? [par];
      let r = '';
      for (const f of frases) {
        if ((r + f).length > 260 && r) break;
        r += f;
      }
      setResumo(r.trim() || null);
    });
    return () => {
      vivo = false;
    };
  }, [ab, cap, dia]);
  if (!dia) return null;
  return (
    <div className="cartao flex flex-col gap-2.5 rounded-[20px] p-[22px]">
      <h2 className="rotulo-ouro m-0 text-[0.6875rem]">{t('biblia.neste')}</h2>
      {resumo && (
        <>
          <AvisoSoPortugues />
          <p lang="pt-BR" className="m-0 text-[0.9375rem] leading-[1.6] text-ink-suave">
            {resumo}
          </p>
        </>
      )}
      <Link
        href={`/leitura?dia=${dia}&aba=estudo`}
        className="text-[0.875rem] font-semibold text-ink hover:underline"
      >
        {t('biblia.abrirEstudoDoDia', { dia })} →
      </Link>
    </div>
  );
}

/** Ouvir o capítulo: começa a ler na hora e abre o painel de áudio (pausar, velocidade e voz). */
function BotaoOuvirCapitulo({ ab, cap }: { ab: string; cap: number }) {
  const a = useAudio();
  const { idioma, t } = useIdioma();
  const idDia = -(livros.findIndex((l) => l.ab === ab) * 1000 + cap);
  const ativa = a.faixa?.dia === idDia;
  return (
    <button
      type="button"
      aria-haspopup="dialog"
      aria-label={ativa && a.tocando ? t('leitura.controlesDoAudio') : t('biblia.ouvirCapitulo')}
      onClick={() => {
        if (ativa && (a.faixa?.idioma ?? 'pt') === idioma) {
          if (!a.tocando) a.tocar();
          return a.abrirPainel();
        }
        // O roteiro ainda vai ser montado: libera o som dentro do toque (iPhone) e toca em seguida.
        a.destravar();
        void trechosDoCapitulo(ab, cap, idioma).then((trechos) => {
          const faixa = {
            dia: idDia,
            titulo: `${nomeDoLivro(ab, idioma)} ${cap}`,
            trechos,
            idioma,
          };
          a.tocar(faixa);
          a.abrirPainel(faixa);
        });
      }}
      className="grid h-[50px] w-[50px] shrink-0 place-items-center rounded-full bg-vinho text-[#F2EFE8]"
    >
      {ativa && a.tocando ? (
        <IconePausar className="h-4 w-4" />
      ) : (
        <IconeTocar className="h-4 w-4" />
      )}
    </button>
  );
}

const TAMANHOS = [19, 21, 23, 25];
/** Aa: alterna o tamanho da letra do texto (guarda no perfil). */
function BotaoLetra() {
  const { perfil, atualizarPerfil } = useLeitor();
  const { t } = useIdioma();
  const atual = perfil?.fonte_leitura ?? 21;
  const prox = TAMANHOS.find((tam) => tam > atual) ?? TAMANHOS[0] ?? 19;
  return (
    <button
      type="button"
      aria-label={t('biblia.tamanhoDaLetra', { atual, prox })}
      onClick={() => {
        document.documentElement.style.setProperty('--fs-read', `${prox / 16}rem`);
        void atualizarPerfil({ fonte_leitura: prox }).catch(() => undefined);
      }}
      className="grid h-[50px] w-[50px] shrink-0 place-items-center rounded-full border border-[#333] bg-surface text-[0.9375rem] font-semibold text-ink"
    >
      Aa
    </button>
  );
}

function Destaque({ r }: { r: ResultadoBusca }) {
  const partes: React.ReactNode[] = [];
  let i = 0;
  r.destaques.forEach(([a, b], k) => {
    partes.push(
      r.texto.slice(i, a),
      <mark key={k} className="rounded-[2px] bg-[rgb(122_30_58/0.5)] text-ink">
        {r.texto.slice(a, b)}
      </mark>,
    );
    i = b;
  });
  partes.push(r.texto.slice(i));
  return <>{partes}</>;
}

function Biblia() {
  const params = useSearchParams();
  const router = useRouter();
  const avisar = useAviso();
  const { idioma, t } = useIdioma();
  const { lidos, alternar } = useLeitor();
  const [pos, setPos] = useState<{ ab: string; cap: number } | null>(null);
  const [indiceAberto, setIndiceAberto] = useState(false);
  const campoBusca = useRef<HTMLInputElement>(null);
  const [consulta, setConsulta] = useState('');
  const [busca, setBusca] = useState<{
    estado: 'parado' | 'buscando' | 'pronto' | 'erro';
    total: number;
    resultados: ResultadoBusca[];
    mensagem?: string;
    progresso?: string;
  }>({ estado: 'parado', total: 0, resultados: [] });
  const worker = useRef<Worker | null>(null);
  const pedido = useRef(0);

  // Posição: URL > última lida > Gênesis 1.
  useEffect(() => {
    const ab = params.get('livro');
    const cap = Number(params.get('cap'));
    if (ab && livroPorAb(ab))
      return setPos({ ab, cap: Math.min(livroPorAb(ab)?.caps ?? 1, Math.max(1, cap || 1)) });
    try {
      const salvo = JSON.parse(localStorage.getItem(CHAVE_POS) ?? 'null') as {
        ab: string;
        cap: number;
      } | null;
      if (salvo && livroPorAb(salvo.ab)) return setPos(salvo);
    } catch {
      /* ok */
    }
    setPos({ ab: 'Gn', cap: 1 });
  }, [params]);

  useEffect(() => {
    if (!pos) return;
    try {
      localStorage.setItem(CHAVE_POS, JSON.stringify(pos));
    } catch {
      /* ok */
    }
    window.scrollTo({ top: 0 });
    // Aberta por uma referência (?v=): leva ao versículo depois que o texto carrega.
    const v = Number(params.get('v'));
    if (v > 0) {
      const espera = setTimeout(
        () =>
          document
            .querySelector(`#cap-${pos.ab}-${pos.cap} [data-verso="${v}"]`)
            ?.scrollIntoView({ block: 'center', behavior: 'smooth' }),
        700,
      );
      return () => clearTimeout(espera);
    }
  }, [pos]);

  useEffect(() => () => worker.current?.terminate(), []);

  // Busca enquanto digita: referência e livros na hora; palavras a partir de 3 letras.
  const q = consulta.trim();
  const refDigitada = q ? parseReferencia(q) : null;
  useEffect(() => {
    if (q.length < 3 || refDigitada) {
      if (!q) setBusca({ estado: 'parado', total: 0, resultados: [] });
      return;
    }
    const espera = setTimeout(() => executarBusca(q), 300);
    return () => clearTimeout(espera);
    // executarBusca só usa refs estáveis (e o idioma)
  }, [q, !!refDigitada, idioma]);

  if (!pos) return <Carregando />;
  const livro = livroPorAb(pos.ab);
  if (!livro) return null;
  const idx = livros.findIndex((l) => l.ab === pos.ab);
  const id = `${pos.ab}.${pos.cap}`;
  const lido = lidos.has(id);

  const ir = (ab: string, cap: number, v?: number) =>
    router.push(`/biblia?livro=${encodeURIComponent(ab)}&cap=${cap}${v ? `&v=${v}` : ''}`);
  const anterior =
    pos.cap > 1
      ? { ab: pos.ab, cap: pos.cap - 1 }
      : idx > 0
        ? { ab: livros[idx - 1]?.ab ?? 'Gn', cap: livros[idx - 1]?.caps ?? 1 }
        : null;
  const proximo =
    pos.cap < livro.caps
      ? { ab: pos.ab, cap: pos.cap + 1 }
      : idx < livros.length - 1
        ? { ab: livros[idx + 1]?.ab ?? 'Ap', cap: 1 }
        : null;

  function irParaReferencia(r: NonNullable<ReturnType<typeof parseReferencia>>) {
    ir(r.livro.ab, r.capitulo);
    setConsulta('');
    if (r.versiculoInicio)
      setTimeout(
        () =>
          document
            .querySelector(`#cap-${r.livro.ab}-${r.capitulo} [data-verso="${r.versiculoInicio}"]`)
            ?.scrollIntoView({ block: 'center' }),
        500,
      );
  }

  function executarBusca(texto: string) {
    worker.current ??= new Worker(new URL('../../../lib/busca.worker.ts', import.meta.url), {
      type: 'module',
    });
    const meu = ++pedido.current;
    setBusca((b) => ({ ...b, estado: 'buscando' }));
    worker.current.onmessage = (m: MessageEvent) => {
      const d = m.data as {
        tipo: string;
        id?: number;
        total: number;
        resultados: ResultadoBusca[];
        mensagem?: string;
        feitos?: number;
      };
      if (d.tipo === 'progresso')
        return setBusca((b) => ({
          ...b,
          progresso: t('biblia.preparandoBusca', { feitos: d.feitos ?? 0 }),
        }));
      if (d.id !== meu) return;
      if (d.tipo === 'erro')
        return setBusca({
          estado: 'erro',
          total: 0,
          resultados: [],
          ...(d.mensagem ? { mensagem: d.mensagem } : {}),
        });
      setBusca({ estado: 'pronto', total: d.total, resultados: d.resultados });
    };
    worker.current.postMessage({ id: meu, consulta: texto, idioma });
  }

  const nq = normalizarBusca(q);
  const livrosSugeridos =
    nq && !/\d\s*$/.test(nq) && !refDigitada
      ? livros
          .filter(
            (l) =>
              normalizarBusca(l.nome).startsWith(nq) ||
              normalizarBusca(l.ab) === nq ||
              normalizarBusca(nomeLivro(l, 'en')).startsWith(nq) ||
              normalizarBusca(abLivro(l, 'en')) === nq,
          )
          .slice(0, 6)
      : [];

  function enviar(e: React.FormEvent) {
    e.preventDefault();
    if (refDigitada) return irParaReferencia(refDigitada);
    const unico = livrosSugeridos.length === 1 ? livrosSugeridos[0] : undefined;
    if (unico) {
      ir(unico.ab, 1);
      return setConsulta('');
    }
    if (/\d/.test(q)) return avisar(t('biblia.referenciaNaoEncontrada'), 'erro');
    if (q.length >= 2) executarBusca(q);
  }

  /** Toque duplo no texto: volta para a busca (como no NeuBible). */
  function focarBusca() {
    window.scrollTo({ top: 0, behavior: 'smooth' });
    setTimeout(() => campoBusca.current?.focus(), 250);
  }

  const lidosLivro = Array.from({ length: livro.caps }, (_, i) =>
    lidos.has(`${pos.ab}.${i + 1}`),
  ).filter(Boolean).length;
  const proximos = livros.slice(idx + 1, idx + 5);
  const grupo = grupoDe(pos.ab, t);
  const nomeAtual = nomeLivro(livro, idioma);
  const tema = temaDoLivro(pos.ab, t);
  const nt = ehNovoTestamento(pos.ab);
  const imgLivro = arte(arteDoCapitulo(pos.ab, pos.cap));

  return (
    <main className="flex flex-col gap-6 px-5 pb-16 pt-[max(env(safe-area-inset-top),20px)] sm:px-10 md:px-12 md:pt-8">
      <h1 className="sr-only">{t('biblia.titulo')}</h1>
      {/* Barra: seletor de livro, busca, ouvir e letra */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="basis-full pr-28 md:basis-auto md:pr-0">
          <button
            type="button"
            onClick={() => setIndiceAberto(true)}
            aria-haspopup="dialog"
            className="flex min-h-[50px] items-center gap-2.5 rounded-full border border-[#333] bg-surface px-5 text-[0.9375rem] font-semibold text-ink"
          >
            {nomeAtual} {pos.cap}
            <svg
              aria-hidden
              width="14"
              height="14"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
            >
              <path d="M6 9l6 6 6-6" />
            </svg>
          </button>
        </div>
        <form
          onSubmit={enviar}
          role="search"
          aria-label={t('biblia.buscarNaBiblia')}
          className="min-w-0 flex-1"
        >
          <label className="flex min-h-[50px] items-center gap-2.5 rounded-full border border-[#333] bg-surface px-5 text-ink-muted">
            <IconeBusca className="h-4 w-4 shrink-0" />
            <span className="sr-only">{t('biblia.campoBusca')}</span>
            <input
              ref={campoBusca}
              id="busca"
              type="search"
              autoComplete="off"
              value={consulta}
              onChange={(e) => setConsulta(e.target.value)}
              placeholder={t('biblia.campoBuscaExemplo')}
              className="min-w-0 flex-1 border-0 bg-transparent text-[0.9375rem] text-ink outline-none placeholder:text-ink-muted"
            />
          </label>
        </form>
        <BotaoOuvirCapitulo ab={pos.ab} cap={pos.cap} />
        <BotaoLetra />
      </div>

      {(refDigitada || livrosSugeridos.length > 0) && (
        <div className="-mt-2 flex flex-wrap gap-2" aria-label={t('biblia.sugestoes')}>
          {refDigitada && (
            <button
              type="button"
              onClick={() => irParaReferencia(refDigitada)}
              className="botao-principal min-h-11"
            >
              {t('biblia.irPara', { ref: rotuloReferencia(refDigitada, true, idioma) })}
            </button>
          )}
          {livrosSugeridos.map((l) => (
            <button
              key={l.ab}
              type="button"
              onClick={() => {
                ir(l.ab, 1);
                setConsulta('');
              }}
              className="frase min-h-11 rounded-full border border-line px-4 text-[1.25rem] text-ink hover:border-ink-muted"
            >
              {nomeLivro(l, idioma)}
            </button>
          ))}
        </div>
      )}

      {busca.estado !== 'parado' && (
        <section aria-live="polite" className="cartao p-5">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold text-ink">
              {busca.estado === 'buscando'
                ? (busca.progresso ?? t('biblia.buscando'))
                : busca.estado === 'erro'
                  ? t('biblia.buscaIndisponivel')
                  : `${t('biblia.versiculosEncontrados', { n: busca.total })}${busca.total > 60 ? t('biblia.mostrando60') : ''}`}
            </h2>
            <button
              type="button"
              onClick={() => {
                setBusca({ estado: 'parado', total: 0, resultados: [] });
                setConsulta('');
              }}
              className="min-h-11 px-2 text-[0.8125rem] font-semibold text-ink-muted"
            >
              {t('comum.fechar')}
            </button>
          </div>
          {busca.estado === 'erro' && <p className="mt-2 text-ink-muted">{busca.mensagem}</p>}
          {busca.estado === 'pronto' && busca.total === 0 && (
            <p className="mt-2 text-ink-muted">{t('biblia.nadaEncontrado')}</p>
          )}
          <ul className="mt-2 max-h-[50svh] divide-y divide-line overflow-y-auto">
            {busca.resultados.map((r) => (
              <li key={`${r.ab}${r.capitulo}.${r.versiculo}`}>
                <button
                  type="button"
                  onClick={() => {
                    ir(r.ab, r.capitulo, r.versiculo);
                    setConsulta('');
                    setBusca((b) => ({ ...b, estado: 'parado' }));
                  }}
                  className="w-full py-3 text-left"
                >
                  <span className="sobrelinha text-ink-muted">
                    {nomeDoLivro(r.ab, idioma)} {r.capitulo}
                    {idioma === 'en' ? ':' : '.'}
                    {r.versiculo}
                  </span>
                  <span className="mt-1 block font-read text-[1rem] leading-relaxed text-ink">
                    <Destaque r={r} />
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* Faixa do livro */}
      <section
        aria-labelledby="t-livro"
        className="relative flex min-h-[300px] items-end overflow-hidden rounded-lg"
      >
        <Image
          key={imgLivro.arquivo}
          src={imgLivro.arquivo}
          alt={imgLivro.alt}
          fill
          priority
          sizes="(min-width: 768px) calc(100vw - 360px), 100vw"
          className="object-cover"
          style={{ objectPosition: imgLivro.foco }}
        />
        <div
          aria-hidden
          className="absolute inset-0 bg-[linear-gradient(0deg,rgb(10_10_10/0.92)_0%,rgb(10_10_10/0.6)_55%,rgb(10_10_10/0.15)_100%)] md:bg-[linear-gradient(90deg,rgb(10_10_10/0.92)_0%,rgb(10_10_10/0.5)_50%,rgb(10_10_10/0.1)_100%)]"
        />
        <div className="relative flex max-w-[560px] flex-col gap-2.5 p-6 pt-24 sm:p-8">
          <span className="rotulo-ouro text-[0.6875rem]">
            {nt ? t('comum.novoTestamento') : t('comum.antigoTestamento')}
            {grupo ? ` · ${grupo}` : ''}
          </span>
          <h2
            id="t-livro"
            className="frase m-0 text-[clamp(3rem,9vw,4rem)] leading-none text-[#F2EFE8]"
          >
            {nomeAtual}
          </h2>
          {tema && <p className="m-0 text-[0.9375rem] text-[#D9D4CA]">{maiuscula(tema)}.</p>}
          <div className="mt-1 flex items-center gap-3">
            <div className="h-1 w-[200px] max-w-[45vw] rounded-full bg-[#333]" aria-hidden>
              <div
                className="h-1 rounded-full bg-[var(--btb-gold)]"
                style={{ width: `${(lidosLivro / livro.caps) * 100}%` }}
              />
            </div>
            <span className="text-[0.8125rem] text-[#D9D4CA]">
              {t('biblia.capitulosLidos', { lidos: lidosLivro, total: livro.caps })}
            </span>
          </div>
        </div>
      </section>

      {/* Capítulos */}
      <nav
        aria-label={t('biblia.capitulosDe', { livro: nomeAtual })}
        className="flex flex-wrap gap-1.5"
      >
        {Array.from({ length: livro.caps }, (_, i) => i + 1).map((c) => {
          const atual = c === pos.cap;
          const foiLido = lidos.has(`${pos.ab}.${c}`);
          return (
            <button
              key={c}
              type="button"
              onClick={() => ir(pos.ab, c)}
              aria-current={atual ? 'true' : undefined}
              aria-label={`${t('comum.capitulo', { n: c })}${foiLido ? t('biblia.sufixoLido') : ''}`}
              className={`grid h-10 w-10 place-items-center rounded-[10px] border text-[0.8125rem] font-semibold tabular-nums ${
                atual
                  ? 'border-[#F2EFE8] bg-[#F2EFE8] text-[#0A0A0A]'
                  : foiLido
                    ? 'border-[rgb(212_168_87/0.4)] bg-[rgb(212_168_87/0.14)] text-[var(--btb-gold)]'
                    : 'border-line bg-surface text-ink-muted'
              }`}
            >
              {c}
            </button>
          );
        })}
      </nav>

      <div className="flex flex-wrap items-start gap-10">
        <article className="flex min-w-0 max-w-[720px] flex-[2_1_520px] flex-col gap-6">
          <div onDoubleClick={focarBusca}>
            <Leitor key={id} capitulos={[{ ab: pos.ab, capitulo: pos.cap }]} />
          </div>
          <NotaColchetes className="text-[0.8125rem] text-ink-muted" />
          <nav
            aria-label={t('biblia.capitulosVizinhos')}
            className="mt-2 flex flex-wrap justify-between gap-3"
          >
            {anterior ? (
              <button
                type="button"
                onClick={() => ir(anterior.ab, anterior.cap)}
                className="min-h-[50px] rounded-full border border-[#333] px-5 text-[0.875rem] font-semibold text-ink"
              >
                ← {nomeDoLivro(anterior.ab, idioma)} {anterior.cap}
              </button>
            ) : (
              <span />
            )}
            {proximo ? (
              <button
                type="button"
                onClick={() => {
                  if (!lido) void alternar([id], true);
                  ir(proximo.ab, proximo.cap);
                }}
                className="min-h-[50px] rounded-full bg-[#F2EFE8] px-5 text-[0.875rem] font-semibold text-[#0A0A0A]"
              >
                {t(lido ? 'biblia.irPara' : 'biblia.marcarEIrPara', {
                  ref: `${nomeDoLivro(proximo.ab, idioma)} ${proximo.cap}`,
                })}{' '}
                →
              </button>
            ) : (
              !lido && (
                <button
                  type="button"
                  onClick={() => void alternar([id], true)}
                  className="min-h-[50px] rounded-full bg-[#F2EFE8] px-5 text-[0.875rem] font-semibold text-[#0A0A0A]"
                >
                  {t('biblia.marcarComoLido')}
                </button>
              )
            )}
          </nav>
          {lido && (
            <button
              type="button"
              onClick={() => void alternar([id], false)}
              className="self-start text-[0.8125rem] text-ink-muted underline-offset-4 hover:text-ink hover:underline"
            >
              {t('biblia.marcadoDesmarcar', { ref: `${nomeAtual} ${pos.cap}` })}
            </button>
          )}
        </article>

        <aside
          aria-label={t('biblia.nesteEProximos')}
          className="flex min-w-0 flex-[1_1_260px] flex-col gap-[18px]"
        >
          <NesteCapitulo ab={pos.ab} cap={pos.cap} />
          <div className="cartao flex flex-col gap-3 rounded-[20px] p-[22px]">
            <h2 className="sobrelinha m-0 text-ink-muted">{t('biblia.aoTocar')}</h2>
            <div className="grid grid-cols-2 gap-2 text-[0.8125rem]">
              {[
                t('biblia.destacar'),
                t('biblia.anotar'),
                t('comum.compartilhar'),
                t('biblia.memorizar'),
              ].map((a) => (
                <span
                  key={a}
                  className="rounded-[10px] bg-[#1E1E1E] p-2.5 text-center text-ink-suave"
                >
                  {a}
                </span>
              ))}
            </div>
            <p className="m-0 text-[0.8125rem] text-ink-muted">{t('biblia.toqueDuasVezes')}</p>
          </div>
        </aside>
      </div>

      {proximos.length > 0 && (
        <section aria-labelledby="t-proximos" className="mt-3 flex flex-col gap-3.5">
          <h2 id="t-proximos" className="sobrelinha m-0 text-ink-muted">
            {t('biblia.proximosLivros')}
          </h2>
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            {proximos.map((l) => {
              const a = arte(arteDoCapitulo(l.ab, 1));
              return (
                <button
                  key={l.ab}
                  type="button"
                  onClick={() => ir(l.ab, 1)}
                  className="relative flex h-[150px] items-end overflow-hidden rounded-[16px] text-left"
                >
                  <Image
                    src={a.arquivo}
                    alt=""
                    fill
                    sizes="(min-width: 1024px) 22vw, 50vw"
                    className="object-cover"
                  />
                  <span
                    aria-hidden
                    className="absolute inset-0 bg-[linear-gradient(0deg,rgb(10_10_10/0.9)_10%,rgb(10_10_10/0)_70%)]"
                  />
                  <span className="relative flex flex-col p-3.5">
                    <span className="frase text-[1.625rem] leading-none text-[#F2EFE8]">
                      {nomeLivro(l, idioma)}
                    </span>
                    <span className="text-[0.75rem] text-[#B9B4AA]">
                      {t('comum.capitulos', { n: l.caps })}
                    </span>
                  </span>
                </button>
              );
            })}
          </div>
        </section>
      )}

      <CreditoTexto className="mt-6 text-[0.75rem] leading-relaxed text-ink-muted" />
      {indiceAberto && (
        <IndiceLivros
          atual={pos.ab}
          aoEscolher={(ab) => {
            setIndiceAberto(false);
            ir(ab, 1);
          }}
          aoFechar={() => setIndiceAberto(false)}
        />
      )}
    </main>
  );
}

export default function PaginaBiblia() {
  return (
    <Suspense fallback={<Carregando />}>
      <Biblia />
    </Suspense>
  );
}
