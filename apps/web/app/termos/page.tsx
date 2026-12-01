import Link from 'next/link';
import { SeletorIdioma } from '@/components/SeletorIdioma';
import { T } from '@/lib/i18n';

export const metadata = { title: 'Termos de uso · Back to Base' };

/** Página em branco: o texto dos termos de uso ainda será definido. */
export default function Termos() {
  return (
    <main className="mx-auto min-h-[100svh] max-w-2xl px-5 py-20 text-ink">
      <div className="flex items-center justify-between gap-3">
        <Link href="/" className="rotulo-ouro">
          Back to Base
        </Link>
        <SeletorIdioma />
      </div>
      <h1 className="frase mt-6 text-[3rem] leading-none">
        <T c="institucional.termos" />
      </h1>
      <p className="mt-6 text-ink-muted">
        <T c="institucional.emBreve" />
      </p>
    </main>
  );
}
