import Link from 'next/link';
import { T } from '@/lib/i18n';
import { IconeAvancar } from './Icones';

/** Cabeçalho de página simples (rótulo dourado e título em Cormorant). */
export function CabecalhoPagina({
  rotulo,
  titulo,
  texto,
}: {
  rotulo: string;
  titulo: string;
  texto?: string;
}) {
  return (
    <header className="pr-28 md:pr-0">
      <p className="rotulo-ouro">{rotulo}</p>
      <h1 className="frase mt-3 text-[clamp(2.75rem,8vw,3.5rem)] leading-[1.02] text-ink">
        {titulo}
      </h1>
      {texto && <p className="mt-4 max-w-[52ch] text-ink-suave">{texto}</p>}
    </header>
  );
}

/** Lista de destinos em cartões (central Igreja e Eu no celular). */
export function ListaDestinos({
  itens,
}: {
  itens: { href: string; rotulo: string; texto: string; emBreve?: boolean }[];
}) {
  return (
    <ul className="mt-10 grid gap-4 sm:grid-cols-2">
      {itens.map((i) => (
        <li key={i.href}>
          <Link
            href={i.href}
            className="cartao group flex min-h-[104px] items-center justify-between gap-4 px-6 py-5 transition-colors hover:border-ink-muted"
          >
            <span>
              <span className="frase block text-[1.75rem] leading-tight text-ink">{i.rotulo}</span>
              <span className="mt-1 block text-[0.9375rem] text-ink-muted">{i.texto}</span>
              {i.emBreve && (
                <span className="mt-2 inline-block rounded-full border border-[var(--btb-gold)] px-2.5 py-0.5 text-[0.75rem] font-semibold text-ouro">
                  <T c="comum.emBreve" />
                </span>
              )}
            </span>
            <IconeAvancar className="h-5 w-5 shrink-0 text-ink transition-transform group-hover:translate-x-1" />
          </Link>
        </li>
      ))}
    </ul>
  );
}

/** Página de recurso que ainda não existe. */
export function EmBreve({
  rotulo,
  titulo,
  texto,
}: {
  rotulo: string;
  titulo: string;
  texto: string;
}) {
  return (
    <main className="mx-auto max-w-3xl px-5 pb-16 pt-[max(env(safe-area-inset-top),32px)] sm:px-10">
      <CabecalhoPagina rotulo={rotulo} titulo={titulo} texto={texto} />
      <p className="mt-8 inline-block rounded-full border border-[var(--btb-gold)] px-4 py-1.5 text-[0.875rem] font-semibold text-ouro">
        <T c="comum.emBreve" />
      </p>
    </main>
  );
}
