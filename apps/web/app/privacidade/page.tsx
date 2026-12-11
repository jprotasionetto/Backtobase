import Link from 'next/link';
import { SeletorIdioma } from '@/components/SeletorIdioma';
import { CONTATO } from '@/lib/config';
import { T, type Chave } from '@/lib/i18n';

export const metadata = { title: 'Privacidade · Back to Base' };

const SECOES: { titulo: Chave; textos: Chave[] }[] = [
  {
    titulo: 'institucional.privColetaTitulo',
    textos: ['institucional.privColeta1', 'institucional.privColeta2'],
  },
  {
    titulo: 'institucional.privUsoTitulo',
    textos: ['institucional.privUso1', 'institucional.privUso2'],
  },
  {
    titulo: 'institucional.privCompartilhaTitulo',
    textos: [
      'institucional.privCompartilha1',
      'institucional.privCompartilha2',
      'institucional.privCompartilha3',
    ],
  },
  {
    titulo: 'institucional.privDireitosTitulo',
    textos: ['institucional.privDireitos1', 'institucional.privDireitos2'],
  },
];

/** Política de Privacidade (texto curto; precisa da revisão de um advogado antes de valer como definitivo). */
export default function Privacidade() {
  return (
    <main className="mx-auto min-h-[100svh] max-w-2xl px-5 py-20 text-ink">
      <div className="flex items-center justify-between gap-3">
        <Link href="/" className="rotulo-ouro">
          Back to Base
        </Link>
        <SeletorIdioma />
      </div>
      <h1 className="frase mt-6 text-[3rem] leading-none">
        <T c="institucional.privacidade" />
      </h1>
      <p className="mt-3 text-[0.875rem] text-ink-muted">
        <T c="institucional.privAtualizada" />
      </p>
      <p className="mt-6 text-ink-suave">
        <T c="institucional.privResumo" />
      </p>
      {SECOES.map((s) => (
        <section key={s.titulo} className="mt-10">
          <h2 className="font-ui text-h3 font-semibold text-ink">
            <T c={s.titulo} />
          </h2>
          {s.textos.map((c) => (
            <p key={c} className="mt-3 text-ink-suave">
              <T c={c} />
            </p>
          ))}
        </section>
      ))}
      {CONTATO.email && (
        <p className="mt-10 text-ink-suave">
          <T c="institucional.privContato" />{' '}
          <a
            href={`mailto:${CONTATO.email}`}
            className="font-semibold text-ink underline underline-offset-4"
          >
            {CONTATO.email}
          </a>
          .
        </p>
      )}
      <p className="mt-10">
        <Link href="/conta" className="font-semibold underline underline-offset-4">
          <T c="institucional.privIrParaConta" />
        </Link>
      </p>
    </main>
  );
}
