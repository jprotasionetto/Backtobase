import Link from 'next/link';
import { Rodape } from '@/components/app/Rodape';
import { Revela } from '@/components/landing/Revela';
import { TextoComColchetes } from '@/components/landing/TextoComColchetes';
import { TrilhaDoAno } from '@/components/landing/TrilhaDoAno';
import { Assinatura, LogoVertical } from '@/components/marca/Logo';
import { diasDaTrilha, nomesDosGrupos, versiculo } from '@/lib/landing-dados';

export const dynamic = 'force-static';

const PASSOS = [
  [
    'Leia',
    'Os capítulos do dia em letra confortável, com a Bíblia Livre completa guardada no aparelho.',
  ],
  [
    'Ouça e entenda',
    'O áudio narrado da leitura e um estudo para cada dia: contexto, o que o texto diz, aplicação e oração.',
  ],
  [
    'Volte à base',
    'Marque a leitura e siga. O plano só avança quando você marca. Se um dia passar, ele espera por você.',
  ],
] as const;

const RECURSOS = [
  [
    'Plano Dois Trilhos',
    'Antigo Testamento todos os dias; Novo Testamento de segunda a sexta e Salmos no fim de semana.',
  ],
  [
    'Estudo do dia',
    'Um estudo para cada leitura, escrito a partir do texto. Fica guardado e não muda.',
  ],
  ['Áudio do dia', 'A leitura e o estudo narrados, para ouvir no caminho.'],
  ['Meu progresso', 'Os 66 livros agrupados, com cada capítulo para marcar ou desmarcar.'],
  [
    'Passagem aleatória',
    '72 passagens para quando você precisa de uma palavra, sem repetir até ver todas.',
  ],
  [
    'Bíblia completa',
    'Navegue por livro e capítulo e busque qualquer palavra, mesmo sem internet.',
  ],
] as const;

export default function Abertura() {
  const rocha = versiculo('MAT', 7, 24);
  const fim = versiculo('REV', 22, 21);
  const dias = diasDaTrilha();

  return (
    <main className="palco overflow-x-clip">
      {/* ===== Abertura */}
      <section className="relative flex min-h-[100svh] flex-col px-4 pb-12 pt-[max(env(safe-area-inset-top),16px)] sm:px-8">
        <header
          className="entra flex items-center justify-between py-4"
          style={{ ['--i' as string]: 0 }}
        >
          <Assinatura sempreEscuro />
          <Link
            href="/entrar"
            className="sobrelinha min-h-11 content-center px-2 text-ink hover:opacity-80"
          >
            Entrar
          </Link>
        </header>

        <div className="mx-auto flex w-full max-w-3xl flex-1 flex-col items-center justify-center py-16 text-center">
          <h1 className="sr-only">Back to Base: a Bíblia inteira em um ano</h1>
          <div className="entra" style={{ ['--i' as string]: 1 }}>
            <LogoVertical largura={300} sempreEscuro />
          </div>
          <p className="sobrelinha entra mt-14 text-ink-muted" style={{ ['--i' as string]: 3 }}>
            A Bíblia inteira em um ano
          </p>
          <p
            className="frase entra mt-5 max-w-[24ch] text-[clamp(1.6rem,4.5vw,2.25rem)] leading-[1.25] text-ink"
            style={{ ['--i' as string]: 4 }}
          >
            Um dia de cada vez. Se um dia passar, o plano espera.
          </p>
          <div
            className="entra mt-12 flex flex-wrap justify-center gap-3"
            style={{ ['--i' as string]: 5 }}
          >
            <Link href="/inicio" className="botao-principal">
              Começar agora
            </Link>
            <a href="#como-funciona" className="botao-secundario text-ink">
              Como funciona
            </a>
          </div>
        </div>
      </section>

      {/* ===== Como funciona: a sequência de cada dia */}
      <Revela as="section" className="border-t border-line px-4 py-24 sm:px-8">
        <div id="como-funciona" className="mx-auto max-w-5xl scroll-mt-8">
          <p className="sobrelinha revela text-ink-muted">Como funciona</p>
          <ol className="mt-12 grid gap-12 md:grid-cols-3 md:gap-10">
            {PASSOS.map(([titulo, texto], i) => (
              <li
                key={titulo}
                className="revela border-t border-line pt-6"
                style={{ ['--i' as string]: i + 1 }}
              >
                <span className="titulo-marca text-[0.75rem] text-ink-muted">0{i + 1}</span>
                <h2 className="titulo-marca mt-4 text-[1rem] text-ink">{titulo}</h2>
                <p className="mt-3 text-ink-muted">{texto}</p>
              </li>
            ))}
          </ol>
        </div>
      </Revela>

      {/* ===== O ano inteiro em uma linha */}
      <section id="trilha" className="border-t border-line px-4 py-24 sm:px-8">
        <div className="mx-auto max-w-6xl">
          <p className="sobrelinha text-ink-muted">Plano Dois Trilhos</p>
          <h2 className="frase mt-4 max-w-[22ch] text-[clamp(1.9rem,4.5vw,3rem)] leading-[1.15] text-ink">
            1.189 capítulos em 365 dias, em dois trilhos lado a lado.
          </h2>
          <p className="mt-5 max-w-[58ch] text-ink-muted">
            Toque em qualquer dia para ver a leitura. O Antigo Testamento segue em ordem todos os
            dias; o Novo Testamento acompanha durante a semana e os Salmos chegam no fim de semana.
          </p>
          <div className="mt-14">
            <TrilhaDoAno dias={dias} grupos={nomesDosGrupos} />
          </div>
        </div>
      </section>

      {/* ===== A porta está aberta (faixa off-white) */}
      <Revela as="section" className="papel px-4 py-24 sm:px-8">
        <div className="mx-auto grid max-w-5xl items-center gap-14 md:grid-cols-[auto_1fr]">
          <div className="revela mx-auto">
            { }
            <img src="/brand/svg/simbolo-claro.svg" alt="" width={150} height={180} />
          </div>
          <div>
            <h2
              className="titulo-marca revela text-[1.125rem] text-ink"
              style={{ ['--i' as string]: 1 }}
            >
              A porta está aberta
            </h2>
            <p className="revela mt-5 max-w-[48ch] text-ink-muted" style={{ ['--i' as string]: 2 }}>
              O B esconde a porta de casa. A faixa vinho é a luz acesa na soleira: alguém esperando
              você voltar. Se um dia passar, o plano espera. A Palavra continua sendo a base.
            </p>
            <figure className="revela mt-10" style={{ ['--i' as string]: 3 }}>
              <blockquote className="frase max-w-[40ch] text-[1.5rem] leading-[1.4] text-ink">
                <TextoComColchetes texto={rocha} />
              </blockquote>
              <figcaption className="mt-3 text-[0.8125rem] text-ink-muted">
                Mateus 7.24 · BLIVRE
              </figcaption>
            </figure>
          </div>
        </div>
      </Revela>

      {/* ===== Recursos */}
      <Revela as="section" className="px-4 py-24 sm:px-8">
        <div className="mx-auto max-w-5xl">
          <p className="sobrelinha revela text-ink-muted">Recursos</p>
          <div className="mt-12 grid gap-x-10 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
            {RECURSOS.map(([titulo, texto], i) => (
              <div
                key={titulo}
                className="revela border-t border-line pt-5"
                style={{ ['--i' as string]: i }}
              >
                <h3 className="font-ui text-[1.0625rem] font-semibold text-ink">{titulo}</h3>
                <p className="mt-2 text-ink-muted">{texto}</p>
              </div>
            ))}
          </div>
        </div>
      </Revela>

      {/* ===== Para igrejas */}
      <Revela as="section" className="border-t border-line px-4 py-24 sm:px-8">
        <div className="mx-auto grid max-w-5xl gap-10 md:grid-cols-[1fr_1fr]">
          <div>
            <p className="sobrelinha revela text-ink-muted">Para igrejas</p>
            <h2
              className="frase revela mt-4 text-[clamp(1.9rem,4vw,2.75rem)] leading-[1.15] text-ink"
              style={{ ['--i' as string]: 1 }}
            >
              Toda a igreja lendo a mesma porção, no mesmo ritmo.
            </h2>
          </div>
          <div className="revela space-y-4 text-ink-muted" style={{ ['--i' as string]: 2 }}>
            <p>
              O plano padrão é o mesmo para todos: quem começa hoje lê com quem começou ontem, e
              cada um avança no seu ritmo, sem pressa e sem culpa.
            </p>
            <p>
              Em breve, pastores e líderes poderão montar planos próprios para seus grupos, células
              e ministérios.
            </p>
            <div className="soleira mt-8 w-12" aria-hidden />
          </div>
        </div>
      </Revela>

      {/* ===== Fechamento */}
      <section className="border-t border-line px-4 pb-16 pt-24 text-center sm:px-8">
        <figure className="mx-auto max-w-3xl">
          <blockquote className="frase text-[clamp(1.6rem,4vw,2.4rem)] leading-[1.35] text-ink">
            <TextoComColchetes texto={fim} />
          </blockquote>
          <figcaption className="mt-4 text-[0.8125rem] text-ink-muted">
            Apocalipse 22.21 · BLIVRE · Dia 364
          </figcaption>
        </figure>
        <Link href="/inicio" className="botao-principal mt-14">
          Começar agora
        </Link>
        <nav aria-label="Rodapé" className="mt-16 flex justify-center gap-8">
          <Link
            href="/sobre"
            className="sobrelinha min-h-11 content-center text-ink-muted hover:text-ink"
          >
            Sobre
          </Link>
          <Link
            href="/entrar"
            className="sobrelinha min-h-11 content-center text-ink-muted hover:text-ink"
          >
            Entrar
          </Link>
        </nav>
      </section>
      <Rodape />
    </main>
  );
}
