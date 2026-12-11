'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Assinatura } from '@/components/marca/Logo';
import { SeletorIdioma } from '@/components/SeletorIdioma';
import { EXIGIR_CADASTRO } from '@/lib/config';
import { FERRAMENTAS } from '@/lib/ferramentas';
import { useIdioma, type Chave } from '@/lib/i18n';
import { useLeitor } from '@/lib/leitor';
import { useDestinoDaTroca } from '@/lib/troca-de-pagina';
import { IconeBiblia, IconeEu, IconeIgreja, IconeInicio, IconeJornadas } from './Icones';

interface GrupoMenu {
  titulo: string;
  /** Chave do dicionário (lib/i18n/dicionarios/navegacao.ts). */
  chave: Chave;
  itens: readonly { href: string; rotulo: string; chave: Chave }[];
}

/** Menu lateral em grupos (design "Back to Base · Redesign"), mais Ferramentas (Etapa 7). */
export const GRUPOS = [
  {
    titulo: 'Leitura',
    chave: 'navegacao.grupoLeitura',
    itens: [
      { href: '/hoje', rotulo: 'Meu plano diário', chave: 'navegacao.planoDiario' },
      { href: '/biblia', rotulo: 'Bíblia completa', chave: 'navegacao.bibliaCompleta' },
      { href: '/sorteio', rotulo: 'Passagem do dia', chave: 'navegacao.passagemDoDia' },
      { href: '/salmo-do-dia', rotulo: 'Salmo do dia', chave: 'navegacao.salmoDoDia' },
      { href: '/proverbio-do-dia', rotulo: 'Provérbio do dia', chave: 'navegacao.proverbioDoDia' },
      { href: '/progresso', rotulo: 'Meu progresso', chave: 'navegacao.meuProgresso' },
    ],
  },
  {
    titulo: 'Jornadas',
    chave: 'navegacao.grupoJornadas',
    itens: [
      { href: '/jornadas#temas', rotulo: 'Temas da vida', chave: 'navegacao.temasDaVida' },
      { href: '/jornadas#trilhas', rotulo: 'Trilhas de dias', chave: 'navegacao.trilhasDeDias' },
      { href: '/explorar', rotulo: 'Explorar pastores', chave: 'navegacao.explorarPastores' },
      { href: '/seguindo', rotulo: 'Seguindo', chave: 'navegacao.seguindo' },
    ],
  },
  {
    titulo: 'Minha igreja',
    chave: 'navegacao.grupoIgreja',
    itens: [
      { href: '/igreja/sermao', rotulo: 'Sermão de domingo', chave: 'navegacao.sermaoDeDomingo' },
      { href: '/igreja/celula', rotulo: 'Minha célula', chave: 'navegacao.minhaCelula' },
      { href: '/igreja/pedidos', rotulo: 'Pedidos de oração', chave: 'navegacao.pedidosDeOracao' },
    ],
  },
  // Ferramentas da Bíblia: a lista fica em lib/ferramentas.ts (acrescente itens lá).
  {
    titulo: 'Ferramentas',
    chave: 'navegacao.grupoFerramentas',
    itens: FERRAMENTAS.map(({ href, rotulo, chave }) => ({ href, rotulo, chave })),
  },
  {
    titulo: 'Eu',
    chave: 'navegacao.grupoEu',
    itens: [
      {
        href: '/eu/destaques',
        rotulo: 'Destaques e anotações',
        chave: 'navegacao.destaquesEAnotacoes',
      },
      { href: '/eu/diario', rotulo: 'Diário de oração', chave: 'navegacao.diarioDeOracao' },
    ],
  },
] as const satisfies readonly GrupoMenu[];

/** Barra de baixo do celular: cinco destinos. */
const BARRA = [
  {
    href: '/hoje',
    chave: 'navegacao.barraHoje',
    Icone: IconeInicio,
    prefixos: ['/hoje', '/leitura', '/oracao', '/salmo-do-dia', '/proverbio-do-dia'],
  },
  { href: '/biblia', chave: 'navegacao.barraBiblia', Icone: IconeBiblia, prefixos: ['/biblia'] },
  {
    href: '/jornadas',
    chave: 'navegacao.barraJornadas',
    Icone: IconeJornadas,
    prefixos: ['/jornadas', '/explorar', '/seguindo', '/estudio'],
  },
  { href: '/igreja', chave: 'navegacao.barraIgreja', Icone: IconeIgreja, prefixos: ['/igreja'] },
  {
    href: '/eu',
    chave: 'navegacao.barraEu',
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
] as const satisfies readonly {
  href: string;
  chave: Chave;
  Icone: unknown;
  prefixos: readonly string[];
}[];

/** Título de uma rota do menu (para o esqueleto da troca de página). */
export function chaveDaRota(caminho: string): Chave | null {
  if (caminho === '/conta') return 'comum.conta';
  for (const g of GRUPOS)
    for (const i of g.itens) if (!i.href.includes('#') && i.href === caminho) return i.chave;
  return BARRA.find((b) => b.href === caminho)?.chave ?? null;
}

/**
 * Rotas buscadas com antecedência, com o navegador ocioso: todas as do menu, inclusive as que
 * estão fora da tela (o menu lateral rola e fica escondido no celular), mais as centrais. Sem
 * isto, o primeiro toque em cada uma esperava a rede.
 */
const ROTAS_ANTECIPADAS = [
  ...new Set([
    ...BARRA.map((b) => b.href as string),
    ...GRUPOS.flatMap((g) => g.itens.map((i) => i.href.split('#')[0] ?? i.href)),
    '/leitura',
    '/ferramentas',
    '/eu/memorizar',
    '/conta',
  ]),
];

function useAnteciparRotas() {
  const router = useRouter();
  useEffect(() => {
    const conexao = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
    if (conexao?.saveData) return;
    let i = 0;
    let relogio: ReturnType<typeof setTimeout>;
    const passo = () => {
      const rota = ROTAS_ANTECIPADAS[i++];
      if (!rota) return;
      if (navigator.onLine) router.prefetch(rota);
      relogio = setTimeout(passo, 120);
    };
    // Depois de a tela atual assentar, uma rota por vez, para não disputar com ela.
    relogio = setTimeout(passo, 1200);
    return () => clearTimeout(relogio);
  }, [router]);
}

function Avatar() {
  const { perfil, sessao, local } = useLeitor();
  const { t } = useIdioma();
  if (local)
    return (
      <Link
        href={EXIGIR_CADASTRO ? '/entrar' : '/conta'}
        aria-label={EXIGIR_CADASTRO ? t('comum.entrar') : t('navegacao.contaEEntrar')}
        className="sobrelinha grid h-11 min-w-11 place-items-center rounded-full border border-[rgb(242_239_232/0.35)] bg-[rgb(10_10_10/0.72)] px-4 text-[#F2EFE8] backdrop-blur"
      >
        {t('comum.entrar')}
      </Link>
    );
  const nome = perfil?.nome || sessao?.user.email || '';
  return (
    <Link
      href="/conta"
      aria-label={t('navegacao.suaConta')}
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
  const rotaReal = usePathname();
  // A aba tocada fica marcada na hora, antes de a página nova chegar.
  const rota = useDestinoDaTroca() ?? rotaReal;
  useAnteciparRotas();
  const { sequencia } = useLeitor();
  const { t } = useIdioma();
  const [hash, setHash] = useState('');
  useEffect(() => {
    const ler = () => setHash(window.location.hash);
    ler();
    window.addEventListener('hashchange', ler);
    return () => window.removeEventListener('hashchange', ler);
  }, [rotaReal]);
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
        aria-label={t('navegacao.menu')}
        className="fixed inset-y-0 left-0 z-30 hidden w-[264px] flex-col gap-[26px] overflow-y-auto border-r border-[#1E1E1E] bg-bg px-[18px] py-8 md:flex"
      >
        <div className="flex flex-col gap-1">
          <Link href="/hoje" className="px-2.5 text-ink">
            <Assinatura />
          </Link>
          <SeletorIdioma className="-mb-3 self-start" />
        </div>
        {GRUPOS.map((g) => (
          <nav key={g.titulo} aria-label={t(g.chave)} className="flex flex-col gap-0.5">
            <span className="sobrelinha px-3 pb-1.5 text-[0.625rem] text-ink-muted">
              {t(g.chave)}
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
                  {t(it.chave)}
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
              {t('navegacao.diasSeguidos', { n: dias })}
            </span>
          </div>
          <div className="flex items-center gap-3 px-1">
            <Avatar />
            <Link
              href="/conta"
              className="text-[0.9375rem] font-semibold text-ink-muted hover:text-ink"
            >
              {t('comum.conta')}
            </Link>
          </div>
        </div>
      </aside>

      {/* Celular: faixa do topo com o seletor de idioma (rola com a página) e o avatar fixo à direita. */}
      <header className="flex h-[calc(max(env(safe-area-inset-top),12px)+44px)] items-end px-2 md:hidden">
        <SeletorIdioma />
      </header>
      <div
        role="navigation"
        aria-label={t('comum.conta')}
        className="fixed right-4 top-[max(env(safe-area-inset-top),12px)] z-30 md:hidden"
      >
        <Avatar />
      </div>

      <nav
        aria-label={t('navegacao.principal')}
        className="fixed inset-x-0 bottom-0 z-30 border-t border-[#1E1E1E] bg-bg/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden"
      >
        <ul className="grid grid-cols-5">
          {BARRA.map(({ href, chave, Icone, prefixos }) => {
            const on = prefixos.some((p) => rota === p || rota.startsWith(`${p}/`));
            return (
              <li key={href}>
                <Link
                  href={href}
                  aria-current={on ? 'page' : undefined}
                  className={`flex min-h-[60px] flex-col items-center justify-center gap-1 text-[0.6875rem] font-semibold ${on ? 'text-ink' : 'text-ink-muted'}`}
                >
                  <Icone className={on ? 'text-ouro' : ''} />
                  {t(chave)}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </>
  );
}
