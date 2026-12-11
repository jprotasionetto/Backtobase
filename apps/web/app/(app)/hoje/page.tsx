'use client';

import {
  dataPrevista,
  diaCompleto,
  diaDoPlano,
  parseReferencia,
  rotuloReferencia,
  separarCapId,
} from '@back-to-base/core';
import dynamic from 'next/dynamic';
import Image from 'next/image';
import { HeroArte } from '@/components/app/HeroArte';
import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { Anel } from '@/components/app/Anel';
import { AudioDia } from '@/components/app/AudioDia';
import { useAviso } from '@/components/app/Avisos';
import { Celebracao } from '@/components/app/Celebracao';
import { Carregando } from '@/components/app/Estados';
import { IconeAvancar, IconeCheck, IconeTocar, IconeVoltar } from '@/components/app/Icones';
import { arte, ARTE, arteDoLivro, arteDoTopo, ehNovoTestamento, MARCOS } from '@/lib/arte';
import { useAudio } from '@/lib/audio';
import { buscarEstudo, partesDoEstudo } from '@/lib/estudos';
import { useFaixaDoDia } from '@/lib/faixa-dia';
import { compartilharImagem, gerarImagemVersiculo } from '@/lib/imagem-compartilhar';
import {
  dataCurta,
  nomeDoLivro,
  numero,
  percentualNoIdioma,
  temaDoLivro,
  tituloDoLivro,
  useIdioma,
  type Chave,
  type Idioma,
  type Tradutor,
} from '@/lib/i18n';
import { carregarLivro } from '@/lib/biblia';
import { textoDosVersos } from '@/lib/trecho';
import { useLeitor } from '@/lib/leitor';
import { DevocionalDoDia } from '@/components/app/DevocionalDoDia';
import { DosPastoresHoje } from '@/components/app/DosPastores';
import { SalmoEProverbioDoDia } from '@/components/app/SalmoEProverbio';
import { useMarcarDia } from '@/lib/marcar-dia';
import { minutosDeFala, semanaAtual, useMinutosLeitura } from '@/lib/tempo';

// O conteúdo das jornadas (cerca de 190 KB) só entra depois de a tela abrir.
const JornadasAtivas = dynamic(
  () => import('@/components/app/JornadasAtivas').then((m) => m.JornadasAtivas),
  { ssr: false },
);

const maiuscula = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** Trechos do dia agrupados por livro. */
function trechosDoDia(
  dia: number,
  lidos: ReadonlyMap<string, string>,
  idioma: Idioma,
  t: Tradutor,
) {
  const grupos: { ab: string; caps: number[] }[] = [];
  for (const c of diaDoPlano(dia).chs.map(separarCapId)) {
    const g = grupos.at(-1);
    if (g && g.ab === c.ab) g.caps.push(c.capitulo);
    else grupos.push({ ab: c.ab, caps: [c.capitulo] });
  }
  return grupos.map((g) => {
    const n = g.caps.length;
    return {
      ab: g.ab,
      livro: nomeDoLivro(g.ab, idioma),
      caps:
        n === 1
          ? t('comum.capitulo', { n: g.caps[0] ?? 1 })
          : t(n === 2 ? 'hoje.capitulosDois' : 'hoje.capitulosFaixa', {
              a: g.caps[0] ?? 1,
              b: g.caps.at(-1) ?? 1,
            }),
      ancora: `cap-${g.ab}-${g.caps[0]}`,
      primeiro: g.caps[0] ?? 1,
      lido: g.caps.every((c) => lidos.has(`${g.ab}.${c}`)),
    };
  });
}

/** Em que dia do plano um capítulo é lido. */
function diaDoCapitulo(id: string): number | null {
  for (let d = 1; d <= 365; d++)
    if ((diaDoPlano(d).chs as readonly string[]).includes(id)) return d;
  return null;
}

function IconeCadeado({ className = '' }: { className?: string }) {
  return (
    <svg
      aria-hidden
      width="12"
      height="12"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      className={className}
    >
      <rect x="5" y="11" width="14" height="10" rx="2" />
      <path d="M8 11V8a4 4 0 0 1 8 0v3" />
    </svg>
  );
}

/** Versículo do dia: o primeiro versículo-chave do estudo, sobre a pintura de Tanner. */
function VersiculoDoDia({ dia }: { dia: number }) {
  const avisar = useAviso();
  const { idioma, t } = useIdioma();
  const { local } = useLeitor();
  const [v, setV] = useState<{
    texto: string;
    referencia: string;
    ab: string;
    cap: number;
    n: number;
  } | null>(null);
  useEffect(() => {
    let vivo = true;
    setV(null);
    void buscarEstudo('dia', dia).then(async (estudo) => {
      const p = estudo ? partesDoEstudo(estudo).versiculo : undefined;
      const ref = p ? parseReferencia(p.ref) : null;
      if (!p || !ref) return;
      // O estudo traz o versículo em português; em inglês o texto vem da WEB.
      let texto = p.texto;
      if (idioma !== 'pt') {
        try {
          const de = ref.versiculoInicio ?? 1;
          texto = textoDosVersos(
            await carregarLivro(ref.livro.ab, idioma),
            ref.capitulo,
            de,
            ref.versiculoFim ?? de,
          );
        } catch {
          return;
        }
      }
      if (vivo && texto)
        setV({
          texto,
          referencia: rotuloReferencia(ref, true, idioma),
          ab: ref.livro.ab,
          cap: ref.capitulo,
          n: ref.versiculoInicio ?? 1,
        });
    });
    return () => {
      vivo = false;
    };
  }, [dia, idioma]);
  if (!v) return null;
  const fundo = ARTE.tumulo;

  async function compartilhar() {
    if (!v) return;
    try {
      const r = await compartilharImagem(
        await gerarImagemVersiculo(v),
        `back-to-base-dia-${dia}.png`,
        `${v.referencia} (${t('comum.siglaVersao')})`,
      );
      if (r === 'baixado') avisar(t('hoje.imagemSalva'), 'sucesso');
    } catch {
      avisar(t('hoje.erroImagem'), 'erro');
    }
  }
  async function salvar() {
    if (!v) return;
    if (local) {
      try {
        const salvos = JSON.parse(localStorage.getItem('bb-salvos') ?? '[]') as string[];
        if (!salvos.includes(v.referencia))
          localStorage.setItem('bb-salvos', JSON.stringify([...salvos, v.referencia]));
      } catch {
        /* sem armazenamento */
      }
      return avisar(t('hoje.versiculoSalvoLocal'), 'sucesso');
    }
    try {
      const { grifar } = await import('@back-to-base/api');
      const { supabase } = await import('@/lib/supabase');
      await grifar(supabase(), v.ab, v.cap, [v.n], 'laranja');
      avisar(t('hoje.versiculoGrifado'), 'sucesso');
    } catch {
      avisar(t('hoje.erroSalvar'), 'erro');
    }
  }

  return (
    <section
      aria-labelledby="t-versiculo"
      className="relative mt-14 flex min-h-[380px] items-center overflow-hidden rounded-xl md:mx-0"
    >
      <Image
        src={fundo.arquivo}
        alt={fundo.alt}
        fill
        sizes="(min-width: 1024px) 900px, 100vw"
        className="object-cover"
        style={{ objectPosition: fundo.foco }}
      />
      <div
        aria-hidden
        className="absolute inset-0 bg-[linear-gradient(0deg,rgb(10_10_10/0.95)_0%,rgb(10_10_10/0.85)_60%,rgb(10_10_10/0.4)_100%)] md:bg-[linear-gradient(270deg,rgb(10_10_10/0.94)_0%,rgb(10_10_10/0.8)_50%,rgb(10_10_10/0.25)_100%)]"
      />
      <div className="relative ml-auto flex max-w-[560px] flex-col gap-4 p-7 pb-14 sm:p-14 sm:pb-16">
        <h2 id="t-versiculo" className="rotulo-ouro">
          {t('hoje.versiculoDoDia')}
        </h2>
        <p className="frase text-[clamp(1.9rem,5vw,2.75rem)] leading-[1.15] text-[#F2EFE8]">
          “{v.texto}”
        </p>
        <p className="text-[0.9375rem] text-[#D9D4CA]">{v.referencia}</p>
        <div className="mt-2 flex flex-wrap gap-2.5">
          <button
            type="button"
            onClick={() => void compartilhar()}
            className="botao-secundario min-h-11 text-[#F2EFE8]"
          >
            {t('hoje.compartilhar')}
          </button>
          <button
            type="button"
            onClick={() => void salvar()}
            className="botao-secundario min-h-11 text-[#F2EFE8]"
          >
            {t('hoje.salvar')}
          </button>
        </div>
      </div>
    </section>
  );
}

export default function Hoje() {
  const { estado, perfil, lidos, local } = useLeitor();
  const { marcar, desmarcar, festa, fecharFesta } = useMarcarDia();
  const audio = useAudio();
  const { idioma, locale, t } = useIdioma();
  const [deslocamento, setDeslocamento] = useState(0);
  const D = estado?.D ?? null;
  const dia = Math.min(365, Math.max(1, (D ?? 1) + deslocamento));
  const chs = useMemo(() => diaDoPlano(dia).chs, [dia]);
  const minutos = useMinutosLeitura(chs);
  const { faixa, pronta } = useFaixaDoDia(dia);
  if (!estado || !perfil?.data_inicio) return <Carregando />;

  const p = estado.progresso;
  const feito = diaCompleto(dia, new Set(lidos.keys()));
  const trechos = trechosDoDia(dia, lidos, idioma, t);
  const atual = deslocamento === 0;
  // Dia 1 do plano: o topo recebe a pessoa (é a tela de boas-vindas depois do cadastro inicial).
  const boasVindas = atual && D === 1 && !feito;
  const livrosDia = trechos.map((x) => x.ab);
  const idArte = arteDoTopo(livrosDia, chs);
  const arteTopo = arte(idArte);
  const titulo = tituloDoLivro(livrosDia[0] ?? '', t) ?? t('landing.titulo');
  const frase = `${maiuscula(
    trechos
      .map((x) =>
        t('hoje.temaEmLivro', { tema: temaDoLivro(x.ab, t) ?? t('hoje.aLeitura'), livro: x.livro }),
      )
      .join(t('hoje.e')),
  )}. ${dia === 1 ? t('hoje.fraseDia1') : t('hoje.fraseDiaN', { dia })}`;
  const caracteresFala = faixa?.trechos?.reduce((s, x) => s + x.texto.length, 0) ?? 0;
  const DATA = new Intl.DateTimeFormat(locale, { weekday: 'long', day: 'numeric', month: 'long' });
  const MES_ANO = new Intl.DateTimeFormat(locale, { month: 'long', year: 'numeric' });
  const ativa = !!audio.faixa && audio.faixa.dia === dia;
  const semana = semanaAtual(lidos);
  const lidasSemana = semana.filter((s) => s.lido).length;
  const fim = dataPrevista(perfil.data_inicio, 365);

  if (D === null)
    return (
      <main className="px-4 pb-16 pt-[max(env(safe-area-inset-top),28px)] sm:px-10">
        <p className="rotulo-ouro">{t('biblia.titulo')}</p>
        <h1 className="frase mt-4 text-[clamp(3rem,10vw,5.5rem)] leading-[0.95] text-ink">
          {t('hoje.leuTudoTitulo')}
        </h1>
        <p className="mt-6 max-w-[48ch] text-ink-suave">{t('hoje.leuTudoTexto')}</p>
      </main>
    );

  return (
    <main className="pb-16">
      {/* ===== Topo: a pintura do dia */}
      <HeroArte
        src={arteTopo.arquivo}
        alt={arteTopo.alt}
        rotuladoPor="t-dia"
        className="min-h-[560px] md:min-h-[640px]"
        sizes="(min-width: 768px) calc(100vw - 260px), 100vw"
        foco={arteTopo.foco}
        mascara={
          <>
            <div
              aria-hidden
              className="absolute inset-0 hidden bg-[linear-gradient(90deg,rgb(10_10_10/0.96)_0%,rgb(10_10_10/0.82)_40%,rgb(10_10_10/0.2)_75%,rgb(10_10_10/0.05)_100%)] md:block"
            />
            <div
              aria-hidden
              className="absolute inset-0 bg-[linear-gradient(0deg,#0a0a0a_0%,rgb(10_10_10/0.9)_45%,rgb(10_10_10/0.35)_70%,rgb(10_10_10/0.1)_100%)] md:bg-[linear-gradient(0deg,#0a0a0a_0%,rgb(10_10_10/0.55)_35%,rgb(10_10_10/0)_60%)]"
            />
            <div aria-hidden className="grao absolute inset-0" />
          </>
        }
      >
        <div className="relative flex w-full flex-wrap items-end justify-between gap-8 px-5 pb-12 pt-56 sm:px-10 md:px-16 md:pb-16 md:pt-24">
          <div className="entra flex max-w-[600px] flex-col gap-5">
            <p className="rotulo-ouro">
              {atual
                ? t('hoje.hojeData', { data: DATA.format(new Date()) })
                : t('hoje.diaDoPlano', { dia })}
            </p>
            <h1
              id="t-dia"
              className="frase m-0 text-[clamp(3.25rem,11vw,5.5rem)] leading-[0.95] text-[#F2EFE8]"
            >
              {boasVindas ? t('hoje.boasVindasTitulo') : titulo}
            </h1>
            <p className="m-0 text-[1.0625rem] leading-relaxed text-[#D9D4CA] md:text-[1.125rem]">
              {boasVindas ? t('hoje.boasVindasTexto') : frase}
            </p>
            <div className="mt-2 flex flex-wrap gap-3">
              <Link href={`/leitura?dia=${dia}`} className="botao-principal">
                {boasVindas
                  ? t('hoje.lerDia1')
                  : feito
                    ? t('hoje.lerDeNovo')
                    : t('hoje.comecarLeitura')}{' '}
                <IconeAvancar className="h-4 w-4" />
              </Link>
              {faixa && (
                <button
                  type="button"
                  disabled={!pronta}
                  onClick={() => audio.abrirPainel(faixa)}
                  aria-haspopup="dialog"
                  className="botao-secundario text-[#F2EFE8] disabled:opacity-60"
                >
                  <IconeTocar className="h-4 w-4" />
                  {ativa && audio.tocando
                    ? t('leitura.ouvindo')
                    : caracteresFala
                      ? `${t('comum.ouvir')} · ${t('comum.minutos', { n: minutosDeFala(caracteresFala) })}`
                      : t('comum.ouvir')}
                </button>
              )}
            </div>
          </div>

          <div className="flex items-center gap-5 rounded-md border border-[rgb(242_239_232/0.14)] bg-[rgb(10_10_10/0.6)] px-6 py-5 backdrop-blur-sm">
            <Anel fracao={p.total / 1189} numero={dia} />
            <div className="flex flex-col gap-1">
              <span className="sobrelinha text-[#B9B4AA]">{t('comum.dia')}</span>
              <span className="frase text-[1.875rem] leading-none text-[#F2EFE8]">
                {t('hoje.diaDe365', { dia })}
              </span>
              <span className="text-[0.8125rem] text-[#B9B4AA]">
                {t('hoje.capitulosEPercentual', {
                  n: chs.length,
                  pct: percentualNoIdioma(p.percentualTexto, idioma),
                })}
              </span>
            </div>
          </div>
        </div>
      </HeroArte>

      <div className="px-5 sm:px-10 md:px-16">
        {/* ===== Outros dias */}
        <nav
          aria-label={t('hoje.outrosDias')}
          className="flex items-center justify-between gap-2 border-b border-line py-2"
        >
          <button
            type="button"
            aria-label={t('hoje.diaAnterior')}
            disabled={dia <= 1}
            onClick={() => setDeslocamento((d) => d - 1)}
            className="grid h-11 w-11 place-items-center rounded-full text-ink-muted hover:text-ink disabled:opacity-30"
          >
            <IconeVoltar />
          </button>
          <p className="text-center text-[0.8125rem] text-ink-muted">
            {t('hoje.previstoPara', {
              data: dataCurta(dataPrevista(perfil.data_inicio, dia), idioma),
            })}
            {!atual && (
              <>
                {' · '}
                <button
                  type="button"
                  onClick={() => setDeslocamento(0)}
                  className="min-h-11 text-ink underline underline-offset-4"
                >
                  {t('hoje.voltarAoDia', { dia: D })}
                </button>
              </>
            )}
          </p>
          <button
            type="button"
            aria-label={t('hoje.proximoDia')}
            disabled={dia >= 365}
            onClick={() => setDeslocamento((d) => d + 1)}
            className="grid h-11 w-11 place-items-center rounded-full text-ink-muted hover:text-ink disabled:opacity-30"
          >
            <IconeAvancar />
          </button>
        </nav>

        {/* ===== Sua leitura de hoje */}
        <section aria-labelledby="t-ler" className="mt-8 flex flex-col gap-6">
          <div className="flex flex-wrap items-baseline justify-between gap-3">
            <h2 id="t-ler" className="sobrelinha text-ink">
              {t('hoje.suaLeitura')}
            </h2>
            <span className="text-[0.875rem] text-ink-muted">{t('hoje.toqueNumCard')}</span>
          </div>
          <div className="grid gap-6 lg:grid-cols-2">
            {trechos.map((x) => {
              const a = arte(arteDoLivro(x.ab, x.primeiro));
              const nt = ehNovoTestamento(x.ab);
              const min = minutos[x.ab];
              return (
                <Link
                  key={x.ancora}
                  href={`/leitura?dia=${dia}#${x.ancora}`}
                  className="group relative flex min-h-[300px] flex-col justify-end overflow-hidden rounded-lg p-7 sm:p-8"
                >
                  <Image
                    src={a.arquivo}
                    style={{ objectPosition: a.foco }}
                    alt={a.alt}
                    fill
                    sizes="(min-width: 1024px) 45vw, 100vw"
                    className="object-cover transition-transform duration-700 group-hover:scale-[1.03] motion-reduce:transition-none"
                  />
                  <div
                    aria-hidden
                    className="absolute inset-0 bg-[linear-gradient(180deg,rgb(10_10_10/0.15)_0%,rgb(10_10_10/0.92)_80%)]"
                  />
                  <span
                    className={`relative mb-auto self-start rounded-full px-3 py-1.5 font-display text-[0.625rem] font-semibold uppercase tracking-[0.2em] ${nt ? 'bg-[#F2EFE8] text-[#0A0A0A]' : 'bg-vinho text-[#F2EFE8]'}`}
                  >
                    {nt ? t('comum.novoTestamento') : t('comum.antigoTestamento')}
                  </span>
                  <span className="relative rotulo-ouro mt-10">{x.livro}</span>
                  <span className="frase relative mt-1 text-[clamp(2.25rem,7vw,2.875rem)] leading-[1.1] text-[#F2EFE8]">
                    {x.caps}
                  </span>
                  <span className="relative mt-1.5 flex items-center gap-2 text-[0.9375rem] text-[#D9D4CA]">
                    {x.lido && <IconeCheck className="h-4 w-4" />}
                    {maiuscula(temaDoLivro(x.ab, t) ?? '')}
                    {min ? ` · ${t('comum.minutos', { n: min })}` : ''}
                  </span>
                </Link>
              );
            })}
          </div>
          {feito ? (
            <div className="cartao flex flex-wrap items-center justify-between gap-4 px-6 py-5">
              <p className="flex items-center gap-3 text-ink">
                <IconeCheck className="h-5 w-5 text-ouro" /> {t('hoje.diaMarcado', { dia })}
              </p>
              <button
                type="button"
                onClick={() => void desmarcar(dia)}
                className="min-h-11 text-[0.875rem] text-ink-muted underline-offset-4 hover:text-ink hover:underline"
              >
                {t('comum.desmarcar')}
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => void marcar(dia).then((ok) => ok && setDeslocamento(0))}
              className="botao-principal w-full"
            >
              {t('comum.marcarComoLido')}
            </button>
          )}
        </section>

        {/* ===== Salmo do dia e Provérbio do dia (iguais para todos na mesma data) */}
        <SalmoEProverbioDoDia />

        {/* ===== Jornadas em andamento: o dia de cada uma, sem substituir o plano */}
        <div className="mt-14 empty:hidden">
          <JornadasAtivas titulo={t('hoje.suaJornada')} />
        </div>

        {/* ===== Etapa 5: plano do pastor escolhido e publicações de quem a pessoa segue */}
        <div className="mt-14 empty:hidden">
          <DosPastoresHoje />
        </div>

        {/* ===== Ouvir */}
        <section aria-labelledby="t-ouvir" className="mt-14">
          <h2 id="t-ouvir" className="sobrelinha text-ink">
            {t('comum.ouvir')}
          </h2>
          <AudioDia dia={dia} />
        </section>

        {/* ===== Versículo do dia */}
        <VersiculoDoDia dia={dia} />

        {/* ===== Estudo do dia */}
        <section aria-labelledby="t-estudo" className="cartao mt-14 px-6 py-9 sm:px-10">
          <div className="flex items-baseline justify-between gap-4 border-b border-line pb-5">
            <h2 id="t-estudo" className="sobrelinha text-ink">
              {t('hoje.estudoDoDia')}
            </h2>
            <span className="rotulo-ouro">{t('comum.diaN', { n: dia })}</span>
          </div>
          <div className="mt-8">
            <DevocionalDoDia dia={dia} />
          </div>
        </section>

        {/* ===== Esta semana e meta do ano */}
        <section className="mt-14 grid gap-6 lg:grid-cols-3">
          <div className="cartao flex flex-col gap-6 p-7 sm:p-8 lg:col-span-2">
            <div className="flex items-baseline justify-between gap-3">
              <h2 className="sobrelinha text-ink">{t('hoje.estaSemana')}</h2>
              <span className="text-[0.875rem] text-ink-muted">
                {t('hoje.leiturasDaSemana', { n: lidasSemana })}
              </span>
            </div>
            <ol className="grid grid-cols-7 gap-2 sm:gap-3">
              {semana.map((s) => {
                const nomeDia = t(`comum.sem${s.indice}` as Chave);
                return (
                  <li key={s.indice} className="flex flex-col items-center gap-2.5">
                    <span className="text-[0.75rem] font-semibold uppercase text-ink-muted">
                      {nomeDia}
                    </span>
                    <span
                      aria-label={`${nomeDia}, ${t('hoje.diaDoMes', { dia: s.dia })}${s.lido ? t('hoje.sufixoLeituraMarcada') : ''}${s.hoje ? t('hoje.sufixoHoje') : ''}`}
                      className={`grid h-10 w-10 place-items-center rounded-full text-[0.9375rem] font-semibold sm:h-11 sm:w-11 ${s.lido ? 'bg-[#D4A857] text-[#0A0A0A]' : s.hoje ? 'border border-ink-muted text-ink' : 'border border-line text-ink-muted'}`}
                    >
                      {s.dia}
                    </span>
                  </li>
                );
              })}
            </ol>
          </div>
          <div className="flex flex-col justify-center gap-3 rounded-lg bg-vinho p-7 text-[#F2EFE8] sm:p-8">
            <span className="font-display text-[0.6875rem] font-semibold uppercase tracking-[0.25em] text-[#F2D9A0]">
              {t('hoje.metaDoAno')}
            </span>
            <span className="frase text-[2.25rem] leading-[1.05]">
              {t('hoje.metaTexto', { data: MES_ANO.format(new Date(`${fim}T12:00:00`)) })}
            </span>
            <span className="text-[0.875rem] text-[#F2E4E8]">
              {p.total >= 1189
                ? t('hoje.metaCumprida')
                : t('hoje.faltam', { n: numero(1189 - p.total, idioma) })}
            </span>
          </div>
        </section>

        {/* ===== Marcos da jornada */}
        <section aria-labelledby="t-marcos" className="mt-14 flex flex-col gap-6">
          <h2 id="t-marcos" className="sobrelinha text-ink">
            {t('hoje.marcos')}
          </h2>
          <ul className="grid grid-cols-2 gap-4 sm:gap-5 lg:grid-cols-4">
            {MARCOS.map((m) => {
              const a = arte(m.arte);
              const liberado = lidos.has(m.id);
              const nome = `${nomeDoLivro(m.ab, idioma)} ${m.cap}`;
              const diaM = diaDoCapitulo(m.id);
              const conteudo = (
                <>
                  <Image
                    src={a.arquivo}
                    style={{ objectPosition: a.foco }}
                    alt={a.alt}
                    fill
                    sizes="(min-width: 1024px) 22vw, 50vw"
                    className={`object-cover ${liberado ? '' : 'grayscale-[0.6]'}`}
                  />
                  <div
                    aria-hidden
                    className="absolute inset-0 bg-[linear-gradient(180deg,rgb(10_10_10/0.05)_30%,rgb(10_10_10/0.92)_90%)]"
                  />
                  <span className="relative font-display text-[0.625rem] font-semibold uppercase tracking-[0.22em] text-[#D4A857]">
                    {nome}
                  </span>
                  <span className="frase relative mt-1 text-[1.75rem] leading-[1.1] text-[#F2EFE8]">
                    {t(`hoje.marcoArte_${m.arte}` as Chave)}
                  </span>
                  <span className="relative mt-2 flex items-center gap-1.5 text-[0.75rem] text-[#B9B4AA]">
                    {liberado ? (
                      <>
                        <IconeCheck className="h-3.5 w-3.5" /> {t('hoje.liberadoAbrir')}
                      </>
                    ) : (
                      <>
                        <IconeCadeado />{' '}
                        {diaM
                          ? t('hoje.liberaNoDia', { dia: diaM })
                          : t('hoje.liberaAoLer', { nome })}
                      </>
                    )}
                  </span>
                </>
              );
              const cls =
                'relative flex h-[260px] flex-col justify-end overflow-hidden rounded-md p-5 sm:h-[320px]';
              return (
                <li key={m.id}>
                  {liberado ? (
                    <Link
                      href={`/biblia?livro=${encodeURIComponent(m.ab)}&cap=${m.cap}`}
                      className={cls}
                    >
                      {conteudo}
                    </Link>
                  ) : (
                    <div className={cls}>{conteudo}</div>
                  )}
                </li>
              );
            })}
          </ul>
        </section>

        {/* ===== À noite */}
        <Link
          href={`/oracao?dia=${dia}`}
          className="cartao group mt-14 flex items-center justify-between gap-6 px-7 py-7 transition-colors hover:border-ink-muted"
        >
          <span>
            <span className="rotulo-ouro block">{t('landing.aNoite')}</span>
            <span className="frase mt-2 block text-[2rem] leading-tight text-ink">
              {t('hoje.oracaoGuiada')}
            </span>
            <span className="mt-2 block text-[0.9375rem] text-ink-muted">
              {t('hoje.oracaoTexto')}
            </span>
          </span>
          <IconeAvancar className="h-6 w-6 shrink-0 text-ink transition-transform group-hover:translate-x-1" />
        </Link>

        {local && (
          <p className="mt-12 text-[0.875rem] text-ink-muted">
            {t('hoje.progressoNoAparelho')}{' '}
            <Link href="/entrar?voltar=/hoje" className="text-ink underline underline-offset-4">
              {t('hoje.entreComEmail')}
            </Link>{' '}
            {t('hoje.paraLevar')}
          </p>
        )}
      </div>

      {festa && (
        <Celebracao
          titulo={festa.titulo}
          {...(festa.texto ? { texto: festa.texto } : {})}
          duracao={festa.duracao}
          aoFim={fecharFesta}
        />
      )}
    </main>
  );
}
