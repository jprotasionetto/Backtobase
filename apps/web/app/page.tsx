import Link from 'next/link';
import { Assinatura } from '@/components/marca/Logo';
import { CelularLeitura } from '@/components/landing/CelularLeitura';
import { Revela } from '@/components/landing/Revela';
import { TextoComColchetes } from '@/components/landing/TextoComColchetes';
import { TrilhaDoAno } from '@/components/landing/TrilhaDoAno';
import { diasDaTrilha, nomesDosGrupos, versiculo } from '@/lib/landing-dados';
import './landing.css';

export const dynamic = 'force-static';

const MOSTRAR_IGREJA = process.env.NEXT_PUBLIC_MOSTRAR_MARCA_IGREJA === 'true';

export default function Landing() {
  const inicio = versiculo('GEN', 1, 1);
  const fim = versiculo('REV', 22, 21);
  const promessa = versiculo('GEN', 50, 20);
  const genesis8 = [1, 2, 3].map((v) => versiculo('GEN', 8, v));
  const dias = diasDaTrilha();

  return (
    <main className="overflow-x-clip">
      {/* ===== 1. No princípio: a luz nasce enquanto Gn 1.1 aparece (Gn 1.3) */}
      <section
        className="palco abertura relative isolate flex min-h-[100svh] flex-col px-4 pb-10 pt-[max(env(safe-area-inset-top),16px)] sm:px-8"
        style={{ background: 'var(--bb-noite)' }}
      >
        <div aria-hidden className="abertura-luz pointer-events-none absolute inset-0 -z-10">
          <div
            className="abertura-luz-rolagem absolute inset-0"
            style={{ background: 'var(--bb-palco)' }}
          />
        </div>
        <header
          className="entra flex items-center justify-between py-4"
          style={{ ['--i' as string]: 0 }}
        >
          <Assinatura />
          <Link
            href="/entrar"
            className="min-h-11 content-center px-2 text-[0.9375rem] font-semibold text-[#EDE6DA] underline-offset-4 hover:underline"
          >
            Entrar
          </Link>
        </header>

        <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col justify-center py-12">
          <p className="sobrelinha entra text-[#A49CA6]" style={{ ['--i' as string]: 1 }}>
            Back to Base · a Bíblia em 1 ano
          </p>
          <div className="abertura-titulo">
            <h1 className="mt-10 font-display uppercase leading-[0.96] text-[#EDE6DA]">
              <span
                className="entra block text-[clamp(4.25rem,19vw,11rem)]"
                style={{ ['--i' as string]: 2 }}
              >
                Gênesis
              </span>
              <span
                className="entra mt-1 flex flex-col sm:mt-3 sm:flex-row sm:items-baseline sm:gap-5"
                style={{ ['--i' as string]: 3 }}
              >
                <span className="font-accent text-[clamp(1.75rem,5vw,3.5rem)] normal-case italic leading-none text-base-laranja-claro">
                  até
                </span>
                <span className="text-[clamp(4.25rem,19vw,11rem)]">Apocalipse</span>
              </span>
            </h1>
            <p
              className="entra mt-6 font-accent text-[clamp(1.25rem,3vw,1.75rem)] italic text-[#EDE6DA]"
              style={{ ['--i' as string]: 4 }}
            >
              Todo dia, de volta à base.
            </p>
          </div>

          <div className="mt-12 grid items-end gap-10 md:grid-cols-[1fr_auto]">
            <figure className="abertura-frase max-w-[34ch] border-l border-[rgb(237_230_218/0.25)] pl-5">
              <blockquote className="font-read text-[1.375rem] italic leading-[1.55] text-[#EDE6DA]">
                <TextoComColchetes texto={inicio} palavras />
              </blockquote>
              <figcaption
                className="entra mt-3 font-ui text-[0.8125rem] font-semibold tracking-wide text-[#A49CA6]"
                style={{ ['--i' as string]: 8 }}
              >
                Gênesis 1.1 · BLIVRE
              </figcaption>
            </figure>
            <div className="entra flex flex-wrap gap-3" style={{ ['--i' as string]: 6 }}>
              <Link href="/entrar" className="botao-principal">
                Começar meu plano
              </Link>
              <a href="#trilha" className="botao-secundario text-[#EDE6DA]">
                Ver o ano inteiro
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* ===== 2. O ano inteiro em uma linha (assinatura) */}
      <section
        id="trilha"
        className="palco scroll-mt-4 px-4 pb-24 pt-20 sm:px-8"
        style={{ background: 'var(--bb-noite)' }}
      >
        <div className="mx-auto max-w-6xl">
          <p className="sobrelinha text-[#A49CA6]">Plano Dois Trilhos</p>
          <h2 className="mt-3 max-w-[22ch] font-ui text-[clamp(1.75rem,4vw,2.75rem)] font-extrabold leading-[1.1] tracking-[-0.01em] text-[#EDE6DA]">
            1.189 capítulos em 365 dias. Dois trilhos lado a lado.
          </h2>
          <p className="mt-4 max-w-[58ch] text-[#A49CA6]">
            Toque em qualquer dia para ver a leitura. O Antigo Testamento segue em ordem todos os
            dias; o Novo Testamento acompanha durante a semana e os Salmos chegam no fim de semana.
          </p>
          <div className="mt-12">
            <TrilhaDoAno dias={dias} grupos={nomesDosGrupos} />
          </div>
        </div>
      </section>

      {/* ===== 3. Um dia de leitura */}
      <Revela as="section" className="px-4 py-24 sm:px-8">
        <div className="mx-auto grid max-w-6xl items-center gap-16 md:grid-cols-[1fr_auto]">
          <div>
            <p className="sobrelinha revela text-accent-text">Um dia de leitura</p>
            <h2
              className="revela mt-3 max-w-[18ch] font-ui text-h2 font-extrabold text-ink"
              style={{ ['--i' as string]: 1 }}
            >
              Poucos capítulos por dia, e um estudo para entender.
            </h2>
            <ol className="mt-10 space-y-8">
              {[
                [
                  'Ler',
                  'Os capítulos do dia em sequência, em letra boa de ler, com o tamanho que você escolher. Toque e segure um versículo para grifar ou copiar.',
                ],
                [
                  'Entender',
                  'Cada leitura tem um estudo: contexto, o que o texto diz, a ligação com Cristo, aplicação, uma pergunta e uma oração. Ele fica guardado e não muda.',
                ],
                [
                  'Marcar',
                  'Ao marcar a leitura, o dia seguinte vira o seu dia. Anotações ficam salvas no dia, em todos os seus aparelhos.',
                ],
              ].map(([titulo, texto], i) => (
                <li
                  key={titulo}
                  className="revela grid grid-cols-[auto_1fr] gap-x-5"
                  style={{ ['--i' as string]: i + 2 }}
                >
                  <span className="font-display text-[2.25rem] leading-none text-ink-muted tabular-nums">
                    {i + 1}
                  </span>
                  <div>
                    <h3 className="font-ui text-h3 font-semibold text-ink">{titulo}</h3>
                    <p className="mt-1 max-w-[52ch] text-ink-muted">{texto}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
          <div className="revela" style={{ ['--i' as string]: 3 }}>
            <CelularLeitura versos={genesis8} />
          </div>
        </div>
      </Revela>

      {/* ===== 4. Sem pressa */}
      <Revela as="section" className="bg-surface-2 px-4 py-24 sm:px-8">
        <div className="mx-auto max-w-4xl">
          <p className="sobrelinha revela text-info">Sem pressa</p>
          <p
            className="revela mt-6 font-accent text-[clamp(1.75rem,4.5vw,3rem)] italic leading-[1.2] text-ink"
            style={{ ['--i' as string]: 1 }}
          >
            Perdeu um dia? Sem culpa. Volta pra casa e segue a trilha.
          </p>
          <div
            className="revela mt-10 grid gap-8 text-ink-muted md:grid-cols-2"
            style={{ ['--i' as string]: 2 }}
          >
            <p>
              O plano só anda quando você marca a leitura. Se a semana apertou, o dia de amanhã
              continua sendo o próximo capítulo, não um capítulo atrasado.
            </p>
            <p>
              O calendário aparece só como referência, do seu jeito:{' '}
              <span className="text-ink">
                “Pelo calendário hoje seria o dia 47. Sem pressa: o plano segue de onde você parou.”
              </span>
            </p>
          </div>
        </div>
      </Revela>

      {/* ===== 5. Sorteio */}
      <Revela as="section" className="palco px-4 py-24 sm:px-8">
        <div className="mx-auto grid max-w-6xl items-center gap-14 md:grid-cols-2">
          <div>
            <p className="sobrelinha revela text-[#A49CA6]">Sorteio</p>
            <h2
              className="revela mt-3 max-w-[16ch] font-ui text-h2 font-extrabold text-[#EDE6DA]"
              style={{ ['--i' as string]: 1 }}
            >
              Uma passagem para hoje, quando você precisar.
            </h2>
            <p className="revela mt-4 max-w-[46ch] text-[#A49CA6]" style={{ ['--i' as string]: 2 }}>
              72 passagens escolhidas, com resumo, aplicação e estudo. O sorteio não repete até você
              ver todas. Dá para compartilhar como imagem nos stories.
            </p>
          </div>
          <figure
            className="revela relative mx-auto w-full max-w-md rounded-lg border border-[rgb(237_230_218/0.14)] bg-[#18151B] p-8 shadow-float"
            style={{ ['--i' as string]: 2 }}
          >
            <span
              aria-hidden
              className="absolute -top-6 left-6 font-accent text-[5rem] leading-none text-base-laranja-claro"
            >
              “
            </span>
            <blockquote className="font-read text-verse italic text-[#EDE6DA]">
              <TextoComColchetes texto={promessa} />
            </blockquote>
            <figcaption className="mt-5 font-ui text-[0.9375rem] font-semibold text-[#EDE6DA]">
              Gênesis 50.20{' '}
              <span className="ml-2 text-[0.75rem] tracking-[0.12em] text-[#A49CA6]">BLIVRE</span>
            </figcaption>
            <p className="mt-6 border-t border-[rgb(237_230_218/0.14)] pt-4 text-[0.8125rem] text-[#A49CA6]">
              A grande promessa no meio da dor
            </p>
          </figure>
        </div>
      </Revela>

      {/* ===== 6. Instalar */}
      <Revela as="section" className="px-4 py-24 sm:px-8">
        <div className="mx-auto grid max-w-6xl gap-12 md:grid-cols-3">
          {[
            [
              'No seu celular',
              'Instale pela tela de início, sem loja. No iPhone: Compartilhar, Adicionar à Tela de Início.',
            ],
            [
              'Funciona sem internet',
              'Os livros que você abre ficam guardados. Se quiser, baixe a Bíblia inteira de uma vez.',
            ],
            [
              'Em todos os aparelhos',
              'Marcou no celular, aparece no computador. Seu progresso fica salvo na sua conta.',
            ],
          ].map(([t, x], i) => (
            <div
              key={t}
              className="revela border-t border-line pt-6"
              style={{ ['--i' as string]: i }}
            >
              <h3 className="font-ui text-h3 font-semibold text-ink">{t}</h3>
              <p className="mt-2 text-ink-muted">{x}</p>
            </div>
          ))}
        </div>
      </Revela>

      {/* ===== 7. Amém: Ap 22.21 acende palavra a palavra e a luz do palco se recolhe */}
      <Revela
        as="section"
        className="palco fim relative isolate px-4 pb-10 pt-28 text-center sm:px-8"
        style={{ background: 'var(--bb-noite)' }}
      >
        <div
          aria-hidden
          className="fim-luz pointer-events-none absolute inset-0 -z-10"
          style={{ background: 'var(--bb-palco)' }}
        />
        <figure className="mx-auto max-w-3xl">
          <blockquote className="fim-versiculo font-read text-[clamp(1.5rem,4vw,2.25rem)] italic leading-[1.4] text-[#EDE6DA]">
            <TextoComColchetes texto={fim} palavras classePalavra="palavra-rolagem" />
          </blockquote>
          <figcaption className="mt-4 font-ui text-[0.8125rem] font-semibold tracking-wide text-[#A49CA6]">
            Apocalipse 22.21 · BLIVRE · Dia 364
          </figcaption>
        </figure>
        <p className="mx-auto mt-14 max-w-[30ch] font-ui text-h3 font-semibold text-[#EDE6DA]">
          A gente chega junto no Apocalipse.
        </p>
        <Link href="/entrar" className="botao-principal mt-8">
          Começar meu plano
        </Link>

        <footer className="mx-auto mt-28 max-w-4xl border-t border-[rgb(237_230_218/0.14)] pt-8 text-left text-[0.8125rem] text-[#A49CA6]">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <Assinatura className="text-[#EDE6DA]" />
            <nav className="flex gap-6">
              <Link href="/sobre" className="min-h-11 content-center hover:text-[#EDE6DA]">
                Sobre
              </Link>
              <Link href="/entrar" className="min-h-11 content-center hover:text-[#EDE6DA]">
                Entrar
              </Link>
            </nav>
          </div>
          {MOSTRAR_IGREJA && <p className="mt-6">Uma iniciativa de leitura da Base Church.</p>}
          <p className="mt-6 max-w-[80ch]">
            Bíblia Livre (BLIVRE), Copyright Diego Santos, Mario Sérgio e Marco Teles, licença
            Creative Commons Atribuição 3.0 Brasil. Palavras entre colchetes foram acrescentadas
            pelos tradutores.
          </p>
        </footer>
      </Revela>
    </main>
  );
}
