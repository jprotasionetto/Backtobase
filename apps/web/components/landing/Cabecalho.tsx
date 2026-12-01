'use client';

import Link from 'next/link';
import { useState } from 'react';
import { IconeFechar } from '@/components/app/Icones';
import { Assinatura, Simbolo } from '@/components/marca/Logo';
import { SeletorIdioma } from '@/components/SeletorIdioma';
import { useIdioma, type Chave } from '@/lib/i18n';
import { BotaoRastreado } from './BotaoRastreado';

const LINKS_LEITOR: { href: string; rotulo: Chave }[] = [
  { href: '/#app', rotulo: 'landing.menuApp' },
  { href: '/#como-funciona', rotulo: 'landing.comoFunciona' },
  { href: '/#perguntas', rotulo: 'landing.menuPerguntas' },
  { href: '/pastores', rotulo: 'landing.paraPastores' },
];

interface Acao {
  href: string;
  /** Chave do dicionário. */
  rotulo: Chave;
  evento: string;
}
const COMECAR: Acao = { href: '/hoje', rotulo: 'landing.comecarAgora', evento: 'comecar_agora' };

/** Cabeçalho sobre o vídeo; no celular vira um menu compacto. */
export function Cabecalho({
  links = LINKS_LEITOR,
  acao = COMECAR,
}: {
  links?: { href: string; rotulo: Chave }[];
  acao?: Acao;
} = {}) {
  const [aberto, setAberto] = useState(false);
  const { t } = useIdioma();
  return (
    <header className="absolute inset-x-0 top-0 z-20 px-5 pt-[max(env(safe-area-inset-top),8px)] sm:px-10 lg:px-14 lg:pt-7">
      {/* Celular: o seletor de idioma fica numa linha própria, acima do menu (não cabe ao lado em 360 px). */}
      <div className="mx-auto -mr-3 flex max-w-[1320px] justify-end lg:hidden">
        <SeletorIdioma tom="claro" />
      </div>
      <div className="mx-auto flex max-w-[1320px] items-center justify-between gap-5">
        <Link href="/" aria-label={t('landing.inicio')} className="text-[#F2EFE8]">
          <span className="hidden min-[440px]:block">
            <Assinatura sempreEscuro />
          </span>
          <span className="block min-[440px]:hidden">
            <Simbolo sempreEscuro altura={34} />
          </span>
        </Link>
        <nav
          aria-label="Principal"
          className="hidden items-center gap-7 text-[0.9375rem] text-[#D9D4CA] lg:flex"
        >
          {links.map((l) => (
            <a key={l.href} href={l.href} className="hover:text-[#F2EFE8]">
              {t(l.rotulo)}
            </a>
          ))}
          <Link href="/entrar" className="hover:text-[#F2EFE8]">
            {t('comum.entrar')}
          </Link>
          <SeletorIdioma tom="claro" className="-mx-3" />
          <BotaoRastreado
            href={acao.href}
            evento={acao.evento}
            origem="cabecalho"
            className="rounded-full bg-[#F2EFE8] px-[22px] py-3 font-semibold text-[#0A0A0A] hover:opacity-90"
          >
            {t(acao.rotulo)}
          </BotaoRastreado>
        </nav>
        <div className="flex items-center gap-2 lg:hidden">
          <BotaoRastreado
            href={acao.href}
            evento={acao.evento}
            origem="cabecalho-celular"
            className="whitespace-nowrap rounded-full bg-[#F2EFE8] px-4 py-2.5 text-[0.875rem] font-semibold text-[#0A0A0A]"
          >
            {t(acao.rotulo)}
          </BotaoRastreado>
          <button
            type="button"
            onClick={() => setAberto((a) => !a)}
            aria-expanded={aberto}
            aria-controls="menu-celular"
            aria-label={aberto ? t('landing.fecharMenu') : t('landing.abrirMenu')}
            className="grid h-11 w-11 place-items-center rounded-full border border-[rgb(242_239_232/0.4)] text-[#F2EFE8]"
          >
            {aberto ? (
              <IconeFechar />
            ) : (
              <svg
                aria-hidden
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.75"
                strokeLinecap="round"
              >
                <path d="M4 7h16M4 12h16M4 17h16" />
              </svg>
            )}
          </button>
        </div>
      </div>
      {aberto && (
        <nav
          id="menu-celular"
          aria-label="Menu"
          className="mx-auto mt-3 flex max-w-[1320px] flex-col rounded-lg border border-[#262626] bg-[rgb(10_10_10/0.96)] p-2 text-[1.0625rem] text-[#F2EFE8] backdrop-blur lg:hidden"
        >
          {links.map((l) => (
            <a
              key={l.href}
              href={l.href}
              onClick={() => setAberto(false)}
              className="min-h-12 content-center rounded-sm px-4 hover:bg-[#1A1416]"
            >
              {t(l.rotulo)}
            </a>
          ))}
          <Link
            href="/entrar"
            className="min-h-12 content-center rounded-sm px-4 hover:bg-[#1A1416]"
          >
            {t('comum.entrar')}
          </Link>
        </nav>
      )}
    </header>
  );
}
