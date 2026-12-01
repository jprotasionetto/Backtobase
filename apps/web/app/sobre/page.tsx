import type { Metadata } from 'next';
import Link from 'next/link';
import { Rodape } from '@/components/app/Rodape';
import { Assinatura } from '@/components/marca/Logo';
import { SeletorIdioma } from '@/components/SeletorIdioma';

export const metadata: Metadata = { title: 'Sobre' };
const MOSTRAR_IGREJA = process.env.NEXT_PUBLIC_MOSTRAR_MARCA_IGREJA === 'true';

export default function Sobre() {
  return (
    <>
      <main className="mx-auto max-w-2xl px-4 pb-16 pt-[max(env(safe-area-inset-top),24px)] sm:px-8">
        <div className="flex items-center justify-between gap-3">
          <Link href="/" className="text-ink">
            <Assinatura />
          </Link>
          <SeletorIdioma />
        </div>
        <p className="sobrelinha mt-12 text-accent-text">Sobre</p>
        <h1 className="mt-2 font-ui text-h1 font-extrabold leading-tight text-ink">
          Back to Base: a Bíblia em 1 ano
        </h1>
        <p className="mt-3 font-accent text-xl italic text-ink">Todo dia, de volta à base.</p>

        <section className="mt-10 space-y-3 text-ink">
          <h2 className="font-ui text-h3 font-semibold">O plano Dois Trilhos</h2>
          <p className="text-ink-muted">
            São 365 leituras para os 1.189 capítulos da Bíblia. O Antigo Testamento segue em ordem
            todos os dias. Ao lado, o Novo Testamento acompanha de segunda a sexta, e os Salmos
            chegam no fim de semana.
          </p>
          <p className="text-ink-muted">
            O plano só avança quando você marca a leitura. A data de início serve de referência para
            o calendário, sem cobrança: se um dia ficar para trás, amanhã você continua de onde
            parou.
          </p>
          <p className="text-ink-muted">
            Cada leitura tem um estudo escrito a partir do texto da Bíblia Livre. Ele é preparado
            uma vez, fica guardado e não muda.
          </p>
        </section>

        <section className="mt-10 space-y-3">
          <h2 className="font-ui text-h3 font-semibold text-ink">Texto bíblico</h2>
          <p className="text-ink-muted">
            Bíblia Livre (BLIVRE), Copyright Diego Santos, Mario Sérgio e Marco Teles, licença
            Creative Commons Atribuição 3.0 Brasil. Palavras entre colchetes foram acrescentadas
            pelos tradutores.
          </p>
        </section>

        {MOSTRAR_IGREJA && (
          <p className="mt-10 font-semibold text-ink">Uma iniciativa de leitura da Base Church.</p>
        )}
      </main>
      <Rodape />
    </>
  );
}
