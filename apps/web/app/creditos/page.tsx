import type { Metadata } from 'next';
import Link from 'next/link';
import { ListaFontes } from '@/components/app/ListaFontes';
import { Rodape } from '@/components/app/Rodape';
import { Assinatura } from '@/components/marca/Logo';
import { SeletorIdioma } from '@/components/SeletorIdioma';
import { T } from '@/lib/i18n';
import type { Fonte } from '@/lib/dados';
import fontes from '../../public/dados/fontes.json' with { type: 'json' };

export const metadata: Metadata = { title: 'Créditos e licenças' };

/** Fontes de dados do app, com a atribuição que cada licença exige. */
export default function Creditos() {
  return (
    <>
      <main className="mx-auto max-w-2xl px-4 pb-16 pt-[max(env(safe-area-inset-top),24px)] sm:px-8">
        <div className="flex items-center justify-between gap-3">
          <Link href="/" className="text-ink" aria-label="Back to Base: página inicial">
            <Assinatura />
          </Link>
          <SeletorIdioma />
        </div>
        <p className="sobrelinha mt-12 text-accent-text">
          <T c="institucional.creditosRotulo" />
        </p>
        <h1 className="mt-2 font-ui text-h1 font-extrabold leading-tight text-ink">
          <T c="institucional.creditosTitulo" />
        </h1>
        <p className="mt-4 text-ink-muted">
          <T c="institucional.creditosTexto1" />
        </p>
        <p className="mt-3 text-ink-muted">
          <T c="institucional.creditosTexto2" />
        </p>
        <ListaFontes iniciais={fontes as Fonte[]} />
        <section className="mt-10 space-y-3">
          <h2 className="font-ui text-h3 font-semibold text-ink">
            <T c="institucional.revisaoTitulo" />
          </h2>
          <p className="text-ink-muted">
            <T c="institucional.revisaoTexto" />
          </p>
        </section>
        <p className="mt-10">
          <Link href="/sobre" className="font-semibold text-ink underline underline-offset-4">
            <T c="institucional.sobre" />
          </Link>
        </p>
      </main>
      <Rodape />
    </>
  );
}
