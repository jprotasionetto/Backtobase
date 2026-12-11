import Link from 'next/link';
import { SeletorIdioma } from '@/components/SeletorIdioma';
import { CONTATO } from '@/lib/config';
import { T, type Chave } from '@/lib/i18n';

export const metadata = { title: 'Termos de uso · Back to Base' };

const SECOES: { titulo: Chave; textos: Chave[] }[] = [
  {
    titulo: 'institucional.termosServicoTitulo',
    textos: ['institucional.termosServico1', 'institucional.termosServico2'],
  },
  {
    titulo: 'institucional.termosContaTitulo',
    textos: [
      'institucional.termosConta1',
      'institucional.termosConta2',
      'institucional.termosConta3',
    ],
  },
  {
    titulo: 'institucional.termosPlanosTitulo',
    textos: ['institucional.termosPlanos1', 'institucional.termosPlanos2'],
  },
  {
    titulo: 'institucional.termosCancelarTitulo',
    textos: ['institucional.termosCancelar1', 'institucional.termosCancelar2'],
  },
  {
    titulo: 'institucional.termosRepasseTitulo',
    textos: ['institucional.termosRepasse1', 'institucional.termosRepasse2'],
  },
  {
    titulo: 'institucional.termosConteudoTitulo',
    textos: [
      'institucional.termosConteudo1',
      'institucional.termosConteudo2',
      'institucional.termosConteudo3',
    ],
  },
  { titulo: 'institucional.termosBibliaTitulo', textos: ['institucional.termosBiblia1'] },
  {
    titulo: 'institucional.termosLimitesTitulo',
    textos: ['institucional.termosLimites1', 'institucional.termosLimites2'],
  },
  {
    titulo: 'institucional.termosResponsabilidadeTitulo',
    textos: ['institucional.termosResponsabilidade1'],
  },
  { titulo: 'institucional.termosAlteracoesTitulo', textos: ['institucional.termosAlteracoes1'] },
  { titulo: 'institucional.termosLeiTitulo', textos: ['institucional.termosLei1'] },
];

/**
 * Termos de uso. RASCUNHO: texto curto escrito para o lançamento, que precisa da revisão de um
 * advogado antes de valer como definitivo. Os dados da empresa e o e-mail de contato vêm de
 * CONTATO (lib/config.ts, marcador PREENCHER_DONO); o que não estiver preenchido não aparece.
 */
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
      <p className="mt-3 text-[0.875rem] text-ink-muted">
        <T c="institucional.termosAtualizados" />
      </p>
      <p className="mt-6 text-ink-suave">
        <T c="institucional.termosResumo" />
      </p>
      {CONTATO.razaoSocial && CONTATO.cnpj && (
        <p className="mt-3 text-ink-suave">
          <T
            c="institucional.termosEmpresa"
            v={{ razao: CONTATO.razaoSocial, cnpj: CONTATO.cnpj }}
          />
        </p>
      )}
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
          {s.titulo === 'institucional.termosBibliaTitulo' && (
            <p className="mt-3">
              <Link href="/creditos" className="font-semibold underline underline-offset-4">
                <T c="institucional.termosBibliaLink" />
              </Link>
            </p>
          )}
        </section>
      ))}
      <section className="mt-10">
        <h2 className="font-ui text-h3 font-semibold text-ink">
          <T c="institucional.termosContatoTitulo" />
        </h2>
        {CONTATO.email ? (
          <p className="mt-3 text-ink-suave">
            <T c="institucional.termosContatoEmail" />{' '}
            <a
              href={`mailto:${CONTATO.email}`}
              className="font-semibold text-ink underline underline-offset-4"
            >
              {CONTATO.email}
            </a>
            .
          </p>
        ) : (
          <p className="mt-3 text-ink-suave">
            <T c="institucional.termosContatoSemEmail" />
          </p>
        )}
      </section>
      <p className="mt-10">
        <Link href="/privacidade" className="font-semibold underline underline-offset-4">
          <T c="institucional.termosVerPrivacidade" />
        </Link>
      </p>
    </main>
  );
}
