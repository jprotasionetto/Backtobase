'use client';

import Image from 'next/image';
import Link from 'next/link';
import { BotaoRastreado } from '@/components/landing/BotaoRastreado';
import { Cabecalho } from '@/components/landing/Cabecalho';
import { useIdioma, type Chave, type Tradutor } from '@/lib/i18n';

/** Para onde vai "Criar meu perfil grátis". */
const CADASTRO = '/pastor/cadastro';

const ROTULO = 'font-display text-[0.75rem] font-semibold uppercase tracking-[0.25em]';
const TITULO = 'frase m-0 leading-[1.04]';
const BOTAO =
  'inline-flex min-h-[58px] items-center justify-center rounded-full bg-[#7A1E3A] px-[34px] font-display text-[0.8125rem] font-semibold uppercase tracking-[0.18em] text-[#F2EFE8] transition-colors hover:bg-[#8c2445]';
const CONTEUDO = 'mx-auto w-full max-w-[1320px] px-5 py-24 sm:px-10 lg:px-14 lg:py-[120px]';

const LINKS: { href: string; rotulo: Chave }[] = [
  { href: '/', rotulo: 'landing.menuApp' },
  { href: '#como', rotulo: 'landing.comoFunciona' },
  { href: '#selo', rotulo: 'pastores.verificacao' },
  { href: '#repasse', rotulo: 'pastores.repasse' },
  { href: '#perguntas-pastor', rotulo: 'landing.menuPerguntas' },
];

const passos = (t: Tradutor) =>
  [
    [t('pastores.passo1'), t('pastores.passo1Texto')],
    [t('pastores.passo2'), t('pastores.passo2Texto')],
    [t('pastores.passo3'), t('pastores.passo3Texto')],
    [t('pastores.passo4'), t('pastores.passo4Texto')],
    [t('pastores.passo5'), t('pastores.passo5Texto')],
  ] as const;

const publica = (t: Tradutor) =>
  [
    [t('pastores.pub1Rotulo'), t('pastores.pub1Titulo'), t('pastores.pub1Texto')],
    [t('pastores.pub2Rotulo'), t('pastores.pub2Titulo'), t('pastores.pub2Texto')],
    [t('pastores.pub3Rotulo'), t('pastores.pub3Titulo'), t('pastores.pub3Texto')],
    [t('pastores.pub4Rotulo'), t('pastores.pub4Titulo'), t('pastores.pub4Texto')],
  ] as const;

const conferencias = (t: Tradutor) =>
  [
    [t('pastores.conf1'), t('pastores.conf1Texto')],
    [t('pastores.conf2'), t('pastores.conf2Texto')],
    [t('pastores.conf3'), t('pastores.conf3Texto')],
  ] as const;

const perguntas = (t: Tradutor) =>
  [
    [t('pastores.p1'), t('pastores.r1')],
    [t('pastores.p2'), t('pastores.r2')],
    [t('pastores.p3'), t('pastores.r3')],
    [t('pastores.p4'), t('pastores.r4')],
    [t('pastores.p5'), t('pastores.r5')],
    [t('pastores.p6'), t('pastores.r6')],
    [t('pastores.p7'), t('pastores.r7')],
  ] as const;

function Check() {
  return (
    <svg
      aria-hidden
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="#D4A857"
      strokeWidth="2"
      className="mt-0.5 shrink-0"
    >
      <path d="M5 12l5 5 9-10" />
    </svg>
  );
}

function BotaoCadastro({ origem }: { origem: string }) {
  const { t } = useIdioma();
  return (
    <BotaoRastreado href={CADASTRO} evento="criar_perfil_pastor" origem={origem} className={BOTAO}>
      {t('pastores.criarPerfil')}
    </BotaoRastreado>
  );
}

export function ParaPastores() {
  const { t } = useIdioma();
  return (
    <main className="overflow-x-clip bg-[#0A0A0A] font-ui text-[1.0625rem] leading-[1.6] text-[#F2EFE8]">
      <Cabecalho
        links={LINKS}
        acao={{
          href: CADASTRO,
          rotulo: 'pastores.criarPerfilPastor',
          evento: 'criar_perfil_pastor',
        }}
      />

      {/* ===== Topo */}
      <section className="relative flex min-h-[100svh] items-end overflow-hidden">
        <Image
          src="/arte/landing/pastor.webp"
          alt=""
          fill
          priority
          sizes="100vw"
          className="object-cover"
        />
        <div
          aria-hidden
          className="absolute inset-0 bg-[linear-gradient(90deg,rgb(10_10_10/0.95)_0%,rgb(10_10_10/0.7)_50%,rgb(10_10_10/0.25)_100%)]"
        />
        <div
          aria-hidden
          className="absolute inset-0 bg-[linear-gradient(0deg,#0A0A0A_0%,rgb(10_10_10/0)_40%)]"
        />
        <div className="relative mx-auto w-full max-w-[1320px] px-5 pb-20 pt-40 sm:px-10 lg:px-14 lg:pb-28">
          <div className="flex max-w-[720px] flex-col gap-6">
            <span className={`${ROTULO} text-[#D4A857]`}>{t('landing.paraPastores')}</span>
            <h1 className={`${TITULO} text-[clamp(3rem,7.5vw,5.5rem)]`}>{t('pastores.titulo')}</h1>
            <p className="m-0 text-[1.1875rem] text-[#D9D4CA] sm:text-[1.25rem]">
              {t('pastores.subtitulo')}
            </p>
            <div className="mt-2 flex flex-wrap gap-3">
              <BotaoCadastro origem="topo" />
              <a
                href="#repasse"
                className="inline-flex min-h-[58px] items-center justify-center rounded-full border border-[rgb(242_239_232/0.4)] bg-[rgb(10_10_10/0.35)] px-[30px] font-display text-[0.8125rem] font-semibold uppercase tracking-[0.18em] hover:bg-[rgb(242_239_232/0.08)]"
              >
                {t('pastores.repasse')}
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* ===== Como funciona */}
      <section id="como" className="scroll-mt-4 bg-[#F2EFE8] text-[#0A0A0A]">
        <div className={`${CONTEUDO} flex flex-col gap-14`}>
          <div className="flex max-w-[760px] flex-col gap-[18px]">
            <span className={`${ROTULO} text-[#7A1E3A]`}>{t('landing.comoFunciona')}</span>
            <h2 className={`${TITULO} text-[clamp(2.5rem,5.5vw,4rem)]`}>
              {t('pastores.comoTitulo')}
            </h2>
          </div>
          <ol className="m-0 grid list-none gap-5 p-0 sm:grid-cols-2 lg:grid-cols-5">
            {passos(t).map(([titulo, d], i) => (
              <li key={titulo} className="flex flex-col gap-2 rounded-[20px] bg-[#E8E3D9] p-6">
                <span className="frase text-[2.75rem] leading-none text-[#7A1E3A]">{i + 1}</span>
                <span className="font-semibold">{titulo}</span>
                <span className="text-[0.9375rem] text-[#3D3A35]">{d}</span>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* ===== O que você publica */}
      <section className="bg-[#0A0A0A]">
        <div className={`${CONTEUDO} flex flex-col gap-14`}>
          <div className="flex max-w-[760px] flex-col gap-[18px]">
            <span className={`${ROTULO} text-[#D4A857]`}>{t('pastores.publicaRotulo')}</span>
            <h2 className={`${TITULO} text-[clamp(2.5rem,5.5vw,4rem)]`}>
              {t('pastores.publicaTitulo')}
            </h2>
          </div>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {publica(t).map(([r, titulo, d]) => (
              <div
                key={r}
                className="flex flex-col gap-3 rounded-[20px] border border-[#262626] bg-[#141414] p-7"
              >
                <span className={`${ROTULO} text-[0.6875rem] text-[#D4A857]`}>{r}</span>
                <span className="frase text-[1.875rem] leading-[1.1]">{titulo}</span>
                <span className="text-[0.9375rem] text-[#B9B4AA]">{d}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ===== Selo */}
      <section id="selo" className="scroll-mt-4 bg-[#141414]">
        <div className={`${CONTEUDO} flex flex-wrap items-center gap-14`}>
          <div className="flex flex-[1_1_480px] flex-col gap-5">
            <span className={`${ROTULO} text-[#D4A857]`}>{t('pastores.seloRotulo')}</span>
            <h2 className={`${TITULO} text-[clamp(2.5rem,5.2vw,3.75rem)]`}>
              {t('pastores.seloTitulo')}
            </h2>
            <p className="m-0 text-[#D9D4CA]">{t('pastores.seloTexto')}</p>
            <div className="flex flex-col gap-3">
              {conferencias(t).map(([titulo, d]) => (
                <div
                  key={titulo}
                  className="flex gap-3 rounded-[16px] border border-[#262626] bg-[#0A0A0A] p-5"
                >
                  <Check />
                  <span>
                    <span className="block font-semibold">{titulo}</span>
                    <span className="block text-[0.9375rem] text-[#B9B4AA]">{d}</span>
                  </span>
                </div>
              ))}
            </div>
            <p className="m-0 text-[0.9375rem] text-[#B9B4AA]">{t('pastores.sigilo')}</p>
          </div>
          <div className="flex flex-[1_1_420px] justify-center">
            <div className="w-full max-w-[420px] overflow-hidden rounded-[24px] border border-[#262626] bg-[#0A0A0A]">
              <div className="relative h-40">
                <Image
                  src="/arte/livros/isaias-templo.webp"
                  alt=""
                  fill
                  sizes="420px"
                  className="object-cover"
                />
              </div>
              <div className="flex flex-col items-start gap-2 p-6 pt-0">
                <span
                  aria-hidden
                  className="frase -mt-10 grid h-20 w-20 place-items-center rounded-full border-4 border-[#0A0A0A] bg-[#7A1E3A] text-[2rem]"
                >
                  P
                </span>
                <span className="flex items-center gap-2 text-[1.25rem] font-semibold">
                  {t('pastores.exemploNome')}
                  <svg
                    aria-label={t('pastores.verificado')}
                    width="20"
                    height="20"
                    viewBox="0 0 24 24"
                  >
                    <circle cx="12" cy="12" r="11" fill="#D4A857" />
                    <path d="M7 12.5l3 3 7-7" stroke="#0A0A0A" strokeWidth="2.4" fill="none" />
                  </svg>
                </span>
                <span className="text-[0.9375rem] text-[#B9B4AA]">
                  {t('pastores.exemploIgreja')}
                </span>
                <span className="text-[0.9375rem] text-[#D9D4CA]">
                  {t('pastores.exemploTexto')}
                </span>
                <span
                  aria-hidden
                  className="mt-2 rounded-full bg-[#F2EFE8] px-6 py-2.5 font-semibold text-[#0A0A0A]"
                >
                  {t('pastores.seguir')}
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ===== Repasse */}
      <section id="repasse" className="scroll-mt-4 bg-[#F2EFE8] text-[#0A0A0A]">
        <div className={`${CONTEUDO} flex flex-wrap items-center gap-14`}>
          <div className="flex flex-[1_1_480px] flex-col gap-5">
            <span className={`${ROTULO} text-[#7A1E3A]`}>{t('pastores.repasse')}</span>
            <h2 className={`${TITULO} text-[clamp(2.5rem,5.2vw,3.75rem)]`}>
              {t('pastores.repasseTitulo')}
            </h2>
            <p className="m-0 text-[#3D3A35]">{t('pastores.repasseTexto')}</p>
            <ul className="m-0 flex list-none flex-col gap-3 p-0 text-[#3D3A35]">
              {[
                t('pastores.repasse1'),
                t('pastores.repasse2'),
                t('pastores.repasse3'),
                t('pastores.repasse4'),
              ].map((b) => (
                <li key={b} className="flex gap-3">
                  <svg
                    aria-hidden
                    width="20"
                    height="20"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="#7A1E3A"
                    strokeWidth="2"
                    className="mt-0.5 shrink-0"
                  >
                    <path d="M5 12l5 5 9-10" />
                  </svg>
                  {b}
                </li>
              ))}
            </ul>
          </div>
          <div className="relative flex min-h-[420px] flex-[1_1_480px] items-end overflow-hidden rounded-lg">
            <Image
              src="/arte/landing/celula.webp"
              alt={t('landing.celulaAlt')}
              fill
              sizes="(min-width: 1024px) 600px, 100vw"
              className="object-cover"
            />
            <div className="relative m-5 flex flex-col gap-2 rounded-[18px] bg-[rgb(10_10_10/0.9)] p-5 text-[#F2EFE8]">
              <span className={`${ROTULO} text-[0.625rem] text-[#D4A857]`}>
                {t('pastores.painelRotulo')}
              </span>
              <span className="text-[0.9375rem]">{t('pastores.painelTexto')}</span>
            </div>
          </div>
        </div>
      </section>

      {/* ===== Perguntas de pastores */}
      <section id="perguntas-pastor" className="scroll-mt-4 bg-[#0A0A0A]">
        <div className="mx-auto flex max-w-[980px] flex-col gap-9 px-5 py-24 sm:px-10 lg:px-14 lg:py-[120px]">
          <div className="flex flex-col gap-3.5">
            <span className={`${ROTULO} text-[#D4A857]`}>{t('pastores.perguntasRotulo')}</span>
            <h2 className={`${TITULO} text-[clamp(2.5rem,5vw,3.5rem)]`}>
              {t('pastores.perguntasTitulo')}
            </h2>
          </div>
          <div className="flex flex-col border-t border-[#262626]">
            {perguntas(t).map(([p, r]) => (
              <details key={p} className="group border-b border-[#262626] py-6">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 rounded-sm text-[1.25rem] font-semibold [&::-webkit-details-marker]:hidden">
                  {p}
                  <span
                    aria-hidden
                    className="text-[1.5rem] leading-none text-[#D4A857] transition-transform group-open:rotate-45"
                  >
                    +
                  </span>
                </summary>
                <p className="m-0 mt-3 text-[#B9B4AA]">{r}</p>
              </details>
            ))}
          </div>
          <div>
            <BotaoCadastro origem="final" />
          </div>
        </div>
      </section>

      <footer className="border-t border-[#1E1E1E]">
        <div className="mx-auto flex max-w-[1320px] flex-wrap items-center justify-between gap-6 px-5 py-12 text-[0.875rem] text-[#B9B4AA] sm:px-10 lg:px-14">
          <div className="flex items-center gap-3">
            <img src="/brand/svg/simbolo-escuro.svg" alt="" width={22} height={27} />
            <span>{t('landing.feitoEm')}</span>
          </div>
          <nav aria-label={t('landing.rodape')} className="flex flex-wrap gap-x-6 gap-y-2">
            <Link href="/" className="min-h-11 content-center hover:text-[#F2EFE8]">
              {t('landing.menuApp')}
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
