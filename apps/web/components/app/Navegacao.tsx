'use client';

import { plural } from '@back-to-base/core';
import Image from 'next/image';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ARTE } from '@/lib/arte';
import { useLeitor } from '@/lib/leitor';
import { Assinatura } from '@/components/marca/Logo';
import { IconeBiblia, IconeInicio, IconeMapa, IconeSorteio } from './Icones';

const ITENS = [
  { href: '/hoje', rotulo: 'Hoje', Icone: IconeInicio },
  { href: '/progresso', rotulo: 'Progresso', Icone: IconeMapa },
  { href: '/sorteio', rotulo: 'Passagem', Icone: IconeSorteio },
  { href: '/biblia', rotulo: 'Bíblia', Icone: IconeBiblia },
] as const;

function Avatar() {
  const { perfil, sessao, local } = useLeitor();
  if (local)
    return (
      <Link
        href="/conta"
        aria-label="Conta e entrar"
        className="sobrelinha grid h-11 min-w-11 place-items-center rounded-full border border-[rgb(242_239_232/0.35)] bg-[rgb(10_10_10/0.5)] px-4 text-[#F2EFE8] backdrop-blur"
      >
        Entrar
      </Link>
    );
  const nome = perfil?.nome || sessao?.user.email || '';
  return (
    <Link
      href="/conta"
      aria-label="Sua conta"
      className="grid h-11 w-11 place-items-center rounded-full bg-vinho font-ui text-[0.9375rem] font-semibold text-[#F2EFE8]"
    >
      {nome.trim().charAt(0).toUpperCase() || 'B'}
    </Link>
  );
}

function Chama({ className = '' }: { className?: string }) {
  return (
    <svg
      aria-hidden
      width="22"
      height="22"
      viewBox="0 0 24 24"
      fill="var(--btb-gold)"
      className={className}
    >
      <path d="M12 2c1 4 5 5.5 5 11a5 5 0 0 1-10 0c0-3 2-4.5 2-7 2 1.5 3 3 3 5 1-1 1-2.5 0-9z" />
    </svg>
  );
}

/** Card da sequência de dias, com a pintura de Pedro junto ao fogo. */
function CardSequencia() {
  const { sequencia } = useLeitor();
  const dias = sequencia?.dias ?? 0;
  const arte = ARTE.pedro;
  return (
    <div className="relative mt-auto flex min-h-[180px] flex-col justify-end overflow-hidden rounded-md p-[18px]">
      <Image
        src={arte.arquivo}
        alt=""
        fill
        sizes="220px"
        className="object-cover"
        style={{ objectPosition: arte.foco }}
      />
      <div
        aria-hidden
        className="absolute inset-0 bg-[linear-gradient(180deg,rgb(10_10_10/0.1)_0%,rgb(10_10_10/0.92)_75%)]"
      />
      <p className="relative flex items-center gap-2">
        <Chama />
        <span className="frase text-[2.125rem] font-semibold leading-none text-[#F2EFE8]">
          {dias}
        </span>
        <span className="text-[0.8125rem] text-[#D9D4CA]">
          {dias === 1 ? 'dia seguido' : 'dias seguidos'}
        </span>
      </p>
      <p className="relative mt-1.5 text-[0.75rem] leading-snug text-[#B9B4AA]">
        {sequencia?.feitaHoje
          ? 'Volte amanhã para manter a chama acesa.'
          : dias > 0
            ? `Leia hoje para chegar a ${plural(dias + 1, 'dia', 'dias')}.`
            : 'Marque a leitura de hoje e acenda a chama.'}
      </p>
    </div>
  );
}

/** Navegação inferior no celular, lateral no desktop; Conta pelo avatar. */
export function Navegacao() {
  const rota = usePathname();
  const ativo = (href: string) => rota === href || rota.startsWith(`${href}/`);
  return (
    <>
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[260px] flex-col gap-10 border-r border-[#1E1E1E] bg-bg px-[22px] py-9 md:flex">
        <Link href="/hoje" className="px-1 text-ink">
          <Assinatura />
        </Link>
        <nav aria-label="Principal" className="flex flex-col gap-1.5">
          {ITENS.map(({ href, rotulo, Icone }) => (
            <Link
              key={href}
              href={href}
              aria-current={ativo(href) ? 'page' : undefined}
              className={`flex min-h-[52px] items-center gap-3.5 rounded-sm px-4 text-[1rem] transition-colors ${ativo(href) ? 'bg-surface-2 font-semibold text-ink shadow-[inset_3px_0_0_var(--btb-wine)]' : 'text-ink-muted hover:text-ink'}`}
            >
              <Icone className={ativo(href) ? 'text-ouro' : ''} />
              {rotulo}
            </Link>
          ))}
        </nav>
        <CardSequencia />
        <div className="-mt-4 flex items-center gap-3 px-1">
          <Avatar />
          <Link
            href="/conta"
            className="text-[0.9375rem] font-semibold text-ink-muted hover:text-ink"
          >
            Conta
          </Link>
        </div>
      </aside>

      <div
        role="navigation"
        aria-label="Conta"
        className="fixed right-4 top-[max(env(safe-area-inset-top),12px)] z-30 md:hidden"
      >
        <Avatar />
      </div>

      <nav
        aria-label="Principal"
        className="fixed inset-x-0 bottom-0 z-30 border-t border-[#1E1E1E] bg-bg/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden"
      >
        <ul className="grid grid-cols-4">
          {ITENS.map(({ href, rotulo, Icone }) => (
            <li key={href}>
              <Link
                href={href}
                aria-current={ativo(href) ? 'page' : undefined}
                className={`flex min-h-[60px] flex-col items-center justify-center gap-1 text-[0.6875rem] font-semibold ${ativo(href) ? 'text-ink' : 'text-ink-muted'}`}
              >
                <Icone className={ativo(href) ? 'text-ouro' : ''} />
                {rotulo}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </>
  );
}
