import Link from 'next/link';

export const metadata = { title: 'Privacidade · Back to Base' };

/** Página em branco: o texto da política de privacidade ainda será definido. */
export default function Privacidade() {
  return (
    <main className="mx-auto min-h-[100svh] max-w-2xl px-5 py-20 text-ink">
      <Link href="/" className="rotulo-ouro">
        Back to Base
      </Link>
      <h1 className="frase mt-6 text-[3rem] leading-none">Privacidade</h1>
      <p className="mt-6 text-ink-muted">Em breve.</p>
    </main>
  );
}
