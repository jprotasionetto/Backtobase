'use client';

import Image from 'next/image';
import Link from 'next/link';
import { BotaoRastreado } from '@/components/landing/BotaoRastreado';
import { Cabecalho } from '@/components/landing/Cabecalho';
import { VideoTopo } from '@/components/landing/VideoTopo';
import { useIdioma, type Tradutor } from '@/lib/i18n';

const ROTULO = 'font-display text-[0.75rem] font-semibold uppercase tracking-[0.25em]';
const TITULO = 'frase m-0 leading-[1.02]';
const BOTAO =
  'inline-flex min-h-[58px] items-center justify-center rounded-full bg-[#7A1E3A] px-[34px] font-display text-[0.8125rem] font-semibold uppercase tracking-[0.18em] text-[#F2EFE8] transition-colors hover:bg-[#8c2445]';
const CONTEUDO = 'mx-auto w-full max-w-[1320px] px-5 py-24 sm:px-10 lg:px-14 lg:py-[120px]';

function Check({ tamanho = 16, traco = 2.4 }: { tamanho?: number; traco?: number }) {
  return (
    <svg
      aria-hidden
      width={tamanho}
      height={tamanho}
      viewBox="0 0 24 24"
      fill="none"
      stroke="#D4A857"
      strokeWidth={traco}
      className="mt-[3px] shrink-0"
    >
      <path d="M5 12l5 5 9-10" />
    </svg>
  );
}

const telas = (t: Tradutor) =>
  [
    {
      arquivo: 'tela-hoje',
      nome: t('landing.telaHoje'),
      texto: t('landing.telaHojeTexto'),
      alt: t('landing.telaHojeAlt'),
    },
    {
      arquivo: 'tela-passagem',
      nome: t('landing.telaPassagem'),
      texto: t('landing.telaPassagemTexto'),
      alt: t('landing.telaPassagemAlt'),
    },
    {
      arquivo: 'tela-biblia',
      nome: t('landing.telaBiblia'),
      texto: t('landing.telaBibliaTexto'),
      alt: t('landing.telaBibliaAlt'),
    },
    {
      arquivo: 'tela-progresso',
      nome: t('landing.telaProgresso'),
      texto: t('landing.telaProgressoTexto'),
      alt: t('landing.telaProgressoAlt'),
    },
  ] as const;

const momentos = (t: Tradutor) =>
  [
    {
      arquivo: 'leia',
      quando: t('landing.manha'),
      titulo: t('landing.leia'),
      texto: t('landing.leiaTexto'),
      alt: t('landing.leiaAlt'),
    },
    {
      arquivo: 'ouca',
      quando: t('landing.duranteODia'),
      titulo: t('landing.ouca'),
      texto: t('landing.oucaTexto'),
      alt: t('landing.oucaAlt'),
    },
    {
      arquivo: 'ore',
      quando: t('landing.aNoite'),
      titulo: t('landing.ore'),
      texto: t('landing.oreTexto'),
      alt: t('landing.oreAlt'),
    },
  ] as const;

/** [dia da semana, é dia de Salmos?] */
const SEMANA = [
  ['landing.seg', false],
  ['landing.ter', false],
  ['landing.qua', false],
  ['landing.qui', false],
  ['landing.sex', false],
  ['landing.sab', true],
  ['landing.dom', true],
] as const;

const perguntas = (t: Tradutor) =>
  [
    [t('landing.p1'), t('landing.r1')],
    [t('landing.p2'), t('landing.r2')],
    [t('landing.p3'), t('landing.r3')],
    [t('landing.p4'), t('landing.r4')],
    [t('landing.p5'), t('landing.r5')],
    [t('landing.p6'), t('landing.r6')],
    [t('landing.p7'), t('landing.r7')],
    [t('landing.p8'), t('landing.r8')],
  ] as const;

export function Abertura() {
  const { t } = useIdioma();
  return (
    <main className="overflow-x-clip bg-[#0A0A0A] font-ui text-[1.0625rem] leading-[1.6] text-[#F2EFE8]">
      <Cabecalho />

      {/* ===== Topo: o vídeo da porta */}
      <section className="relative flex min-h-[100svh] items-center overflow-hidden lg:min-h-[820px]">
        <VideoTopo />
        <div
          aria-hidden
          className="absolute inset-0 bg-[linear-gradient(0deg,rgb(10_10_10/0.96)_0%,rgb(10_10_10/0.82)_50%,rgb(10_10_10/0.35)_100%)] md:bg-[linear-gradient(90deg,rgb(10_10_10/0.95)_0%,rgb(10_10_10/0.8)_38%,rgb(10_10_10/0.1)_75%)]"
        />
        <div
          aria-hidden
          className="absolute inset-0 bg-[linear-gradient(0deg,#0A0A0A_0%,rgb(10_10_10/0)_30%)]"
        />
        <div className="relative mx-auto w-full max-w-[1320px] px-5 pb-20 pt-40 sm:px-10 lg:px-14 lg:pt-[140px]">
          <div className="flex max-w-[620px] flex-col gap-6">
            <span className={`${ROTULO} entra text-[#D4A857]`}>{t('landing.rotuloTopo')}</span>
            <h1
              className={`${TITULO} entra text-[clamp(4rem,9vw,7rem)]`}
              style={{ ['--i' as string]: 1 }}
            >
              {t('landing.titulo')}
            </h1>
            <p
              className="entra m-0 text-[1.1875rem] text-[#D9D4CA] sm:text-[1.25rem]"
              style={{ ['--i' as string]: 2 }}
            >
              {t('landing.subtitulo')}
            </p>
            <div className="entra mt-2 flex flex-wrap gap-3" style={{ ['--i' as string]: 3 }}>
              <BotaoRastreado href="/hoje" evento="comecar_agora" origem="topo" className={BOTAO}>
                {t('landing.comecarAgora')}
              </BotaoRastreado>
              <a
                href="#como-funciona"
                className="inline-flex min-h-[58px] items-center justify-center rounded-full border border-[rgb(242_239_232/0.4)] bg-[rgb(10_10_10/0.35)] px-[30px] font-display text-[0.8125rem] font-semibold uppercase tracking-[0.18em] hover:bg-[rgb(242_239_232/0.08)]"
              >
                {t('landing.comoFunciona')}
              </a>
            </div>
            <ul
              className="entra m-0 mt-1.5 flex list-none flex-wrap gap-x-[22px] gap-y-2 p-0 text-[0.875rem] text-[#D9D4CA]"
              style={{ ['--i' as string]: 4 }}
            >
              {[t('landing.gratis'), t('landing.cadastroGratis'), t('landing.semInternet')].map(
                (s) => (
                  <li key={s} className="flex items-center gap-2">
                    <Check />
                    {s}
                  </li>
                ),
              )}
            </ul>
          </div>
        </div>
      </section>

      {/* ===== Sem culpa */}
      <section className="bg-[#F2EFE8] text-[#0A0A0A]">
        <div className={`${CONTEUDO} flex flex-wrap items-center gap-16`}>
          <div className="relative min-h-[300px] flex-[1_1_520px] overflow-hidden rounded-lg sm:min-h-[440px]">
            <Image
              src="/arte/landing/espera.webp"
              alt={t('landing.esperaAlt')}
              fill
              sizes="(min-width: 1024px) 640px, 100vw"
              className="object-cover"
            />
          </div>
          <div className="flex flex-[1_1_440px] flex-col gap-[22px]">
            <span className={`${ROTULO} text-[#7A1E3A]`}>{t('landing.semCulpa')}</span>
            <h2 className={`${TITULO} text-[clamp(2.5rem,5.5vw,4rem)]`}>
              {t('landing.semCulpaTitulo')}
            </h2>
            <p className="m-0 text-[#3D3A35]">{t('landing.semCulpaTexto')}</p>
            <div className="mt-2 grid gap-4 sm:grid-cols-2">
              <div className="rounded-[16px] bg-[#E8E3D9] p-5">
                <p className="m-0 font-semibold">{t('landing.seuRitmo')}</p>
                <p className="m-0 mt-1 text-[0.9375rem] text-[#3D3A35]">
                  {t('landing.seuRitmoTexto')}
                </p>
              </div>
              <div className="rounded-[16px] bg-[#E8E3D9] p-5">
                <p className="m-0 font-semibold">{t('landing.progressoSalvo')}</p>
                <p className="m-0 mt-1 text-[0.9375rem] text-[#3D3A35]">
                  {t('landing.progressoSalvoTexto')}
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ===== Veja o app: capturas reais das telas */}
      <section id="app" className="scroll-mt-4 bg-[#0A0A0A]">
        <div className={`${CONTEUDO} flex flex-col gap-14`}>
          <div className="flex max-w-[720px] flex-col gap-[18px]">
            <span className={`${ROTULO} text-[#D4A857]`}>{t('landing.vejaOApp')}</span>
            <h2 className={`${TITULO} text-[clamp(2.5rem,5.5vw,4rem)]`}>
              {t('landing.vejaOAppTitulo')}
            </h2>
          </div>
          <div className="grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-7 lg:grid-cols-4">
            {telas(t).map((tela) => (
              <figure key={tela.arquivo} className="m-0 flex flex-col gap-[18px]">
                <div className="relative aspect-[9/18] overflow-hidden rounded-[28px] border-[6px] border-[#1E1E1E] bg-[#0A0A0A] shadow-[0_30px_60px_rgba(0,0,0,0.5)] sm:rounded-[36px] sm:border-8">
                  <Image
                    src={`/arte/landing/${tela.arquivo}.webp`}
                    alt={tela.alt}
                    fill
                    sizes="(min-width: 1024px) 300px, 50vw"
                    className="object-cover object-top"
                  />
                </div>
                <figcaption>
                  <p className="m-0 font-semibold">{tela.nome}</p>
                  <p className="m-0 mt-0.5 text-[0.9375rem] text-[#B9B4AA]">{tela.texto}</p>
                </figcaption>
              </figure>
            ))}
          </div>
        </div>
      </section>

      {/* ===== Um dia com a Palavra */}
      <section id="como-funciona" className="scroll-mt-4 bg-[#F2EFE8] text-[#0A0A0A]">
        <div className={`${CONTEUDO} flex flex-col gap-14`}>
          <div className="flex max-w-[760px] flex-col gap-[18px]">
            <span className={`${ROTULO} text-[#7A1E3A]`}>{t('landing.umDia')}</span>
            <h2 className={`${TITULO} text-[clamp(2.5rem,5.5vw,4rem)]`}>
              {t('landing.umDiaTitulo')}
            </h2>
          </div>
          <div className="grid gap-7 md:grid-cols-3">
            {momentos(t).map((m) => (
              <article key={m.arquivo} className="flex flex-col gap-3.5">
                <div className="relative aspect-[4/5] overflow-hidden rounded-[20px]">
                  <Image
                    src={`/arte/landing/${m.arquivo}.webp`}
                    alt={m.alt}
                    fill
                    sizes="(min-width: 768px) 33vw, 100vw"
                    className="object-cover"
                  />
                </div>
                <span className={`${ROTULO} text-[0.6875rem] text-[#5E5951]`}>{m.quando}</span>
                <h3 className={`${TITULO} text-[2.5rem]`}>{m.titulo}</h3>
                <p className="m-0 text-[#3D3A35]">{m.texto}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* ===== Plano dois trilhos */}
      <section className="bg-[#0A0A0A]">
        <div className={`${CONTEUDO} flex flex-wrap items-center gap-14`}>
          <div className="flex flex-[1_1_420px] flex-col gap-5">
            <span className={`${ROTULO} text-[#D4A857]`}>{t('landing.doisTrilhos')}</span>
            <h2 className={`${TITULO} text-[clamp(2.5rem,5.2vw,3.75rem)]`}>
              {t('landing.doisTrilhosTitulo')}
            </h2>
            <p className="m-0 text-[#D9D4CA]">{t('landing.doisTrilhosTexto')}</p>
          </div>
          <div
            className="grid flex-[1_1_520px] grid-cols-7 gap-1.5 sm:gap-2"
            role="table"
            aria-label={t('landing.semanaDoPlano')}
          >
            {SEMANA.map(([dia, salmos]) => (
              <div key={dia} role="row" className="flex flex-col gap-2">
                <span
                  role="columnheader"
                  className="text-center text-[0.75rem] font-semibold uppercase text-[#B9B4AA]"
                >
                  {t(dia)}
                </span>
                <span
                  role="cell"
                  className="rounded-sm bg-[#1E1E1E] px-0.5 py-4 text-center text-[0.6875rem] font-semibold sm:text-[0.75rem]"
                >
                  {t('landing.antigo')}
                </span>
                <span
                  role="cell"
                  className={`rounded-sm px-0.5 py-4 text-center text-[0.6875rem] font-semibold sm:text-[0.75rem] ${salmos ? 'bg-[#7A1E3A]' : 'bg-[#2A2A2A] text-[#D9D4CA]'}`}
                >
                  {salmos ? t('landing.salmos') : t('landing.novo')}
                </span>
              </div>
            ))}
            <p className="col-span-7 m-0 mt-2 text-[0.875rem] text-[#B9B4AA]">
              {t('landing.primeiroDia')}
            </p>
          </div>
        </div>
      </section>

      {/* ===== Pastores que você confia */}
      <section id="pastores" className="scroll-mt-4 bg-[#141414]">
        <div className={`${CONTEUDO} flex flex-col gap-14`}>
          <div className="flex flex-wrap items-center gap-14">
            <div className="flex flex-[1_1_460px] flex-col gap-5">
              <span className={`${ROTULO} text-[#D4A857]`}>{t('landing.pastoresRotulo')}</span>
              <h2 className={`${TITULO} text-[clamp(2.5rem,5.2vw,3.75rem)]`}>
                {t('landing.pastoresTitulo')}
              </h2>
              <p className="m-0 text-[#D9D4CA]">{t('landing.pastoresTexto')}</p>
              <ul className="m-0 flex list-none flex-col gap-3 p-0">
                {[
                  t('landing.pastoresItem1'),
                  t('landing.pastoresItem2'),
                  t('landing.pastoresItem3'),
                  t('landing.pastoresItem4'),
                ].map((b) => (
                  <li key={b} className="flex gap-3">
                    <Check tamanho={20} traco={2} />
                    {b}
                  </li>
                ))}
              </ul>
              <div className="mt-1.5 flex flex-wrap items-center gap-3.5">
                <BotaoRastreado
                  href="/hoje"
                  evento="comecar_agora"
                  origem="pastores"
                  className={BOTAO}
                >
                  {t('landing.comecarAgora')}
                </BotaoRastreado>
                <BotaoRastreado
                  href="/pastores"
                  evento="para_pastores"
                  origem="secao_pastores"
                  className="min-h-11 content-center text-[0.875rem] text-[#D9D4CA] underline underline-offset-4 hover:text-[#F2EFE8]"
                >
                  {t('landing.ehPastor')}
                </BotaoRastreado>
              </div>
            </div>
            <div className="relative min-h-[460px] flex-[1_1_520px] overflow-hidden rounded-lg">
              <Image
                src="/arte/landing/pastor.webp"
                alt={t('landing.pastorAlt')}
                fill
                sizes="(min-width: 1024px) 640px, 100vw"
                className="object-cover"
              />
              <div className="absolute bottom-5 right-5 flex w-[min(300px,calc(100%-40px))] flex-col gap-2.5 rounded-[18px] border border-[#2A2A2A] bg-[rgb(10_10_10/0.88)] p-5">
                <span className="font-display text-[0.625rem] font-semibold uppercase tracking-[0.2em] text-[#D4A857]">
                  {t('landing.cartaoRotulo')}
                </span>
                <span className="frase text-[1.625rem] leading-[1.1]">
                  {t('landing.cartaoTitulo')}
                </span>
                <span className="text-[0.8125rem] text-[#B9B4AA]">{t('landing.cartaoRef')}</span>
                <div className="flex flex-wrap gap-1.5 text-[0.75rem]">
                  <span className="rounded-full bg-[#1E1E1E] px-2.5 py-1">
                    {t('landing.pastorVerificado')}
                  </span>
                </div>
                <span
                  aria-hidden
                  className="mt-1 rounded-full bg-[#F2EFE8] p-2.5 text-center text-[0.8125rem] font-semibold text-[#0A0A0A]"
                >
                  {t('landing.lerAgora')}
                </span>
              </div>
            </div>
          </div>
          <div className="relative flex min-h-[380px] items-end overflow-hidden rounded-lg">
            <Image
              src="/arte/landing/celula.webp"
              alt={t('landing.celulaAlt')}
              fill
              sizes="(min-width: 1320px) 1210px, 100vw"
              className="object-cover"
            />
            <div
              aria-hidden
              className="absolute inset-0 bg-[linear-gradient(0deg,rgb(10_10_10/0.92)_0%,rgb(10_10_10/0.55)_45%,rgb(10_10_10/0)_75%)]"
            />
            <p
              className={`${TITULO} relative max-w-[760px] p-7 text-[clamp(1.75rem,4vw,2.5rem)] sm:p-10`}
            >
              {t('landing.igrejasInteiras')}
            </p>
          </div>
        </div>
      </section>

      {/* ===== Perguntas frequentes */}
      <section id="perguntas" className="scroll-mt-4 bg-[#F2EFE8] text-[#0A0A0A]">
        <div className="mx-auto flex max-w-[980px] flex-col gap-9 px-5 py-24 sm:px-10 lg:px-14 lg:py-[120px]">
          <div className="flex flex-col gap-3.5">
            <span className={`${ROTULO} text-[#7A1E3A]`}>{t('landing.perguntasRotulo')}</span>
            <h2 className={`${TITULO} text-[clamp(2.5rem,5vw,3.5rem)]`}>
              {t('landing.perguntasTitulo')}
            </h2>
          </div>
          <div className="flex flex-col border-t border-[#CFC9BD]">
            {perguntas(t).map(([p, r]) => (
              <details key={p} className="group border-b border-[#CFC9BD] py-6">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 rounded-sm text-[1.25rem] font-semibold [&::-webkit-details-marker]:hidden">
                  {p}
                  <span
                    aria-hidden
                    className="text-[1.5rem] leading-none text-[#7A1E3A] transition-transform group-open:rotate-45"
                  >
                    +
                  </span>
                </summary>
                <p className="m-0 mt-3 text-[#3D3A35]">{r}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* ===== Fechamento */}
      <section className="relative flex min-h-[620px] items-center justify-center overflow-hidden text-center">
        <Image
          src="/arte/landing/amanhecer.webp"
          alt={t('landing.amanhecerAlt')}
          fill
          sizes="100vw"
          className="object-cover"
        />
        <div
          aria-hidden
          className="absolute inset-0 bg-[linear-gradient(180deg,rgb(10_10_10/0.9)_0%,rgb(10_10_10/0.6)_60%,rgb(10_10_10/0.85)_100%)]"
        />
        <div className="relative flex max-w-[860px] flex-col items-center gap-[26px] px-6 py-20 sm:px-10">
          <span className={`${ROTULO} text-[#D4A857]`}>{t('landing.fechoRotulo')}</span>
          <h2 className={`${TITULO} text-[clamp(2.5rem,7vw,4.5rem)]`}>
            <span className="block">{t('landing.fechoLinha1')}</span>
            <span className="block">{t('landing.fechoLinha2')}</span>
          </h2>
          <BotaoRastreado
            href="/hoje"
            evento="comecar_agora"
            origem="fechamento"
            className={`${BOTAO} mt-2.5`}
          >
            {t('landing.comecarHoje')}
          </BotaoRastreado>
        </div>
      </section>

      {/* ===== Rodapé */}
      <footer className="border-t border-[#1E1E1E]">
        <div className="mx-auto flex max-w-[1320px] flex-wrap items-center justify-between gap-6 px-5 py-12 text-[0.875rem] text-[#B9B4AA] sm:px-10 lg:px-14">
          <div className="flex items-center gap-3">
            <img src="/brand/svg/simbolo-escuro.svg" alt="" width={22} height={27} />
            <span>{t('landing.feitoEm')}</span>
          </div>
          <nav aria-label={t('landing.rodape')} className="flex flex-wrap gap-x-6 gap-y-2">
            <Link href="/sobre" className="min-h-11 content-center hover:text-[#F2EFE8]">
              {t('landing.sobre')}
            </Link>
            <Link href="/pastores" className="min-h-11 content-center hover:text-[#F2EFE8]">
              {t('landing.paraPastores')}
            </Link>
            <Link href="/privacidade" className="min-h-11 content-center hover:text-[#F2EFE8]">
              {t('landing.privacidade')}
            </Link>
            <Link href="/termos" className="min-h-11 content-center hover:text-[#F2EFE8]">
              {t('landing.termos')}
            </Link>
            <Link href="/entrar" className="min-h-11 content-center hover:text-[#F2EFE8]">
              {t('comum.entrar')}
            </Link>
          </nav>
          <p className="m-0 w-full text-[0.75rem] leading-relaxed text-[#8F8A82]">
            {t('comum.creditoTextoBiblico')}
          </p>
        </div>
      </footer>
    </main>
  );
}
