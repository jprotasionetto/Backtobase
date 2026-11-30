'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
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
        className="sobrelinha grid h-11 min-w-11 place-items-center rounded-sm border border-line px-3 text-ink"
      >
        Entrar
      </Link>
    );
  const nome = perfil?.nome || sessao?.user.email || '';
  return (
    <Link
      href="/conta"
      aria-label="Sua conta"
      className="grid h-11 w-11 place-items-center rounded-full bg-surface-2 font-ui text-[0.9375rem] font-semibold text-ink ring-1 ring-line"
    >
      {nome.trim().charAt(0).toUpperCase() || 'B'}
    </Link>
  );
}

/** Navegação inferior no celular, lateral no desktop; Conta pelo avatar. */
export function Navegacao() {
  const rota = usePathname();
  const ativo = (href: string) => rota === href || rota.startsWith(`${href}/`);
  return (
    <>
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-60 flex-col border-r border-line bg-surface px-4 py-6 md:flex">
        <Link href="/hoje" className="px-3 text-ink">
          <Assinatura />
        </Link>
        <nav aria-label="Principal" className="mt-10 flex flex-col gap-1">
          {ITENS.map(({ href, rotulo, Icone }) => (
            <Link
              key={href}
              href={href}
              aria-current={ativo(href) ? 'page' : undefined}
              className={`flex min-h-11 items-center gap-3 rounded-md px-3 font-semibold transition-colors ${ativo(href) ? 'bg-surface-2 text-ink' : 'text-ink-muted hover:text-ink'}`}
            >
              <Icone className={ativo(href) ? 'text-accent-text' : ''} />
              {rotulo}
            </Link>
          ))}
        </nav>
        <div className="mt-auto flex items-center gap-3 px-1">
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
        className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden"
      >
        <ul className="grid grid-cols-4">
          {ITENS.map(({ href, rotulo, Icone }) => (
            <li key={href}>
              <Link
                href={href}
                aria-current={ativo(href) ? 'page' : undefined}
                className={`flex min-h-[60px] flex-col items-center justify-center gap-1 text-[0.6875rem] font-semibold ${ativo(href) ? 'text-ink' : 'text-ink-muted'}`}
              >
                <Icone className={ativo(href) ? 'text-accent-text' : ''} />
                {rotulo}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </>
  );
}
