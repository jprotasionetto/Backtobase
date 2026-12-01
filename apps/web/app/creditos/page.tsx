import type { Metadata } from 'next';
import Link from 'next/link';
import { ListaFontes } from '@/components/app/ListaFontes';
import { Rodape } from '@/components/app/Rodape';
import { Assinatura } from '@/components/marca/Logo';
import type { Fonte } from '@/lib/dados';
import fontes from '../../public/dados/fontes.json' with { type: 'json' };

export const metadata: Metadata = { title: 'Créditos e licenças' };

/** Fontes de dados do app, com a atribuição que cada licença exige. */
export default function Creditos() {
  return (
    <>
      <main className="mx-auto max-w-2xl px-4 pb-16 pt-[max(env(safe-area-inset-top),24px)] sm:px-8">
        <Link href="/" className="text-ink" aria-label="Back to Base: página inicial">
          <Assinatura />
        </Link>
        <p className="sobrelinha mt-12 text-accent-text">Créditos e licenças</p>
        <h1 className="mt-2 font-ui text-h1 font-extrabold leading-tight text-ink">
          De onde vêm os dados do app
        </h1>
        <p className="mt-4 text-ink-muted">
          O Back to Base usa textos e dados que outras pessoas prepararam e liberaram para uso.
          Somos gratos a cada uma. Abaixo estão as fontes, a licença de cada uma e a atribuição que
          ela pede.
        </p>
        <p className="mt-3 text-ink-muted">
          Nada disso é consultado em tempo real: cada conjunto foi baixado uma vez, de uma versão
          fixa, por um script de importação, e vai junto com o app.
        </p>
        <ListaFontes iniciais={fontes as Fonte[]} />
        <section className="mt-10 space-y-3">
          <h2 className="font-ui text-h3 font-semibold text-ink">O que está em revisão</h2>
          <p className="text-ink-muted">
            Os verbetes do Easton e as palavras mais usadas do léxico foram traduzidos para o app e
            levam o aviso “Tradução em revisão”. As demais definições do léxico e os resumos de
            pessoas e lugares aparecem no original em inglês. Os verbetes do Dicionário, as coleções
            e as páginas especiais foram escritos para o app e levam o selo “Em revisão” até serem
            conferidos.
          </p>
        </section>
        <p className="mt-10">
          <Link href="/sobre" className="font-semibold text-ink underline underline-offset-4">
            Sobre o Back to Base
          </Link>
        </p>
      </main>
      <Rodape />
    </>
  );
}
