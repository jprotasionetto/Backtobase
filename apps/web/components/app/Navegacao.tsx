'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Assinatura } from '@/components/marca/Logo';
import { FERRAMENTAS } from '@/lib/ferramentas';
import { useLeitor } from '@/lib/leitor';
import { IconeBiblia, IconeEu, IconeIgreja, IconeInicio, IconeJornadas } from './Icones';

/** Menu lateral em grupos (design "Back to Base · Redesign"), mais Ferramentas (Etapa 7). */
export const GRUPOS = [
  {
    titulo: 'Leitura',
    itens: [
      { href: '/hoje', rotulo: 'Meu plano diário' },
      { href: '/biblia', rotulo: 'Bíblia completa' },
      { href: '/sorteio', rotulo: 'Passagem do dia' },
      { href: '/salmo-do-dia', rotulo: 'Salmo do dia' },
      { href: '/proverbio-do-dia', rotulo: 'Provérbio do dia' },
      { href: '/progresso', rotulo: 'Meu progresso' },
    ],
  },
  {
    titulo: 'Jornadas',
    itens: [
      { href: '/jornadas#temas', rotulo: 'Temas da vida' },
      { href: '/jornadas#trilhas', rotulo: 'Trilhas de dias' },
      { href: '/explorar', rotulo: 'Explorar pastores' },
      { href: '/seguindo', rotulo: 'Seguindo' },
    ],
  },
  {
    titulo: 'Minha igreja',
    itens: [
      { href: '/igreja/sermao', rotulo: 'Sermão de domingo' },
      { href: '/igreja/celula', rotulo: 'Minha célula' },
      { href: '/igreja/pedidos', rotulo: 'Pedidos de oração' },
    ],
  },
  // Ferramentas da Bíblia: a lista fica em lib/ferramentas.ts (acrescente itens lá).
  { titulo: 'Ferramentas', itens: FERRAMENTAS.map(({ href, rotulo }) => ({ href, rotulo })) },
  {
    titulo: 'Eu',
    itens: [
      { href: '/eu/destaques', rotulo: 'Destaques e anotações' },
      { href: '/eu/diario', rotulo: 'Diário de oração' },
    ],
  },
] as const;

/** Barra de baixo do celular: cinco destinos. */
const BARRA = [
  {
    href: '/hoje',
    rotulo: 'Hoje',
    Icone: IconeInicio,
    prefixos: ['/hoje', '/leitura', '/oracao', '/salmo-do-dia', '/proverbio-do-dia'],
  },
  { href: '/biblia', rotulo: 'Bíblia', Icone: IconeBiblia, prefixos: ['/biblia'] },
  {
    href: '/jornadas',
    rotulo: 'Jornadas',
    Icone: IconeJornadas,
    prefixos: ['/jornadas', '/explorar', '/seguindo', '/estudio'],
  },
  { href: '/igreja', rotulo: 'Igreja', Icone: IconeIgreja, prefixos: ['/igreja'] },
  {
    href: '/eu',
    rotulo: 'Eu',
    Icone: IconeEu,
    prefixos: [
      '/eu',
      '/progresso',
      '/sorteio',
      '/conta',
      '/ferramentas',
      '/busca',
      '/dicionario',
      '/enciclopedia',
    ],
  },
] as const;

function Avatar() {
  const { perfil, sessao, local } = useLeitor();
  if (local)
    return (
      <Link
        href="/conta"
        aria-label="Conta e entrar"
        className="sobrelinha grid h-11 min-w-11 place-items-center rounded-full border border-[rgb(242_239_232/0.35)] bg-[rgb(10_10_10/0.72)] px-4 text-[#F2EFE8] backdrop-blur"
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

function Chama() {
  return (
    <svg
      aria-hidden
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="var(--btb-gold)"
      className="shrink-0"
    >
      <path d="M12 2c1 4 5 5.5 5 11a5 5 0 0 1-10 0c0-3 2-4.5 2-7 2 1.5 3 3 3 5 1-1 1-2.5 0-9z" />
    </svg>
  );
}

/** Navegação: lateral no desktop (5 grupos), barra de 5 itens no celular; Conta pelo avatar. */
export function Navegacao() {
  const rota = usePathname();
  const { sequencia } = useLeitor();
  const [hash, setHash] = useState('');
  useEffect(() => {
    const ler = () => setHash(window.location.hash);
    ler();
    window.addEventListener('hashchange', ler);
    return () => window.removeEventListener('hashchange', ler);
  }, [rota]);
  const ativoLateral = (href: string) => {
    const [caminho = '', ancora] = href.split('#');
    if (rota !== caminho && !rota.startsWith(`${caminho}/`)) return false;
    // Um item mais específico (Mapa da Bíblia, dentro da Enciclopédia) fica com a marca sozinho.
    const maisEspecifico = GRUPOS.some((g) =>
      g.itens.some(
        (i) =>
          i.href.startsWith(`${caminho}/`) && (rota === i.href || rota.startsWith(`${i.href}/`)),
      ),
    );
    if (maisEspecifico) return false;
    if (caminho === '/jornadas')
      return ancora === 'trilhas' ? hash === '#trilhas' : hash !== '#trilhas';
    return true;
  };
  const dias = sequencia?.dias ?? 0;

  return (
    <>
      <aside
        aria-label="Menu"
        className="fixed inset-y-0 left-0 z-30 hidden w-[264px] flex-col gap-[26px] overflow-y-auto border-r border-[#1E1E1E] bg-bg px-[18px] py-8 md:flex"
      >
        <Link href="/hoje" className="px-2.5 text-ink">
          <Assinatura />
        </Link>
        {GRUPOS.map((g) => (
          <nav key={g.titulo} aria-label={g.titulo} className="flex flex-col gap-0.5">
            <span className="sobrelinha px-3 pb-1.5 text-[0.625rem] text-ink-muted">
              {g.titulo}
            </span>
            {g.itens.map((it) => {
              const on = ativoLateral(it.href);
              return (
                <Link
                  key={it.href}
                  href={it.href}
                  aria-current={on ? 'page' : undefined}
                  className={`flex min-h-11 items-center gap-3 rounded-[10px] px-3 text-[0.9375rem] transition-colors ${on ? 'bg-surface-2 font-semibold text-ink shadow-[inset_3px_0_0_var(--btb-wine)]' : 'text-ink-muted hover:text-ink'}`}
                >
                  <span
                    aria-hidden
                    className={`h-1.5 w-1.5 shrink-0 rounded-full ${on ? 'bg-[var(--btb-gold)]' : 'bg-[#3A3A3A]'}`}
                  />
                  {it.rotulo}
                </Link>
              );
            })}
          </nav>
        ))}
        <div className="mt-auto flex flex-col gap-3">
          <div className="flex items-center gap-2.5 rounded-[14px] border border-line bg-surface p-3">
            <Chama />
            <span className="text-[0.8125rem] text-ink-suave">
              <strong className="text-ink">{dias}</strong>{' '}
              {dias === 1 ? 'dia seguido' : 'dias seguidos'}
            </span>
          </div>
          <div className="flex items-center gap-3 px-1">
            <Avatar />
            <Link
              href="/conta"
              className="text-[0.9375rem] font-semibold text-ink-muted hover:text-ink"
            >
              Conta
            </Link>
          </div>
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
        <ul className="grid grid-cols-5">
          {BARRA.map(({ href, rotulo, Icone, prefixos }) => {
            const on = prefixos.some((p) => rota === p || rota.startsWith(`${p}/`));
            return (
              <li key={href}>
                <Link
                  href={href}
                  aria-current={on ? 'page' : undefined}
                  className={`flex min-h-[60px] flex-col items-center justify-center gap-1 text-[0.6875rem] font-semibold ${on ? 'text-ink' : 'text-ink-muted'}`}
                >
                  <Icone className={on ? 'text-ouro' : ''} />
                  {rotulo}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </>
  );
}
