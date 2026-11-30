import Link from 'next/link';
import { Rodape } from '@/components/app/Rodape';
import Image from 'next/image';
import { ARTE, type IdArte } from '@/lib/arte';
import { Revela } from '@/components/landing/Revela';
import { TextoComColchetes } from '@/components/landing/TextoComColchetes';
import { TrilhaDoAno } from '@/components/landing/TrilhaDoAno';
import { Assinatura } from '@/components/marca/Logo';
import { diasDaTrilha, nomesDosGrupos, versiculo } from '@/lib/landing-dados';

export const dynamic = 'force-static';

/** Um dia com a Palavra: os três momentos que o app acompanha. */
const MOMENTOS: { quando: string; titulo: string; texto: string; arte: IdArte }[] = [
  {
    quando: 'Manhã',
    titulo: 'Leia',
    texto:
      'Os capítulos do dia em letra confortável, do Antigo e do Novo Testamento, com um estudo escrito para cada leitura.',
    arte: 'criacao',
  },
  {
    quando: 'Durante o dia',
    titulo: 'Ouça e leve',
    texto:
      'A leitura e o estudo em voz, no carro ou na caminhada, mesmo com a tela apagada. E um versículo do dia para levar e compartilhar.',
    arte: 'criancas',
  },
  {
    quando: 'À noite',
    titulo: 'Ore',
    texto:
      'Cinco minutos em quatro passos: pausa, gratidão, pedido e entrega, com a oração do estudo do dia.',
    arte: 'pedro',
  },
];

const RECURSOS = [
  [
    '365 estudos',
    'Um estudo para cada dia do plano: contexto, o que o texto diz, Cristo em toda a Bíblia, aplicação e oração.',
  ],
  [
    'Áudio em todos os dias',
    'A leitura e o estudo em voz, começando de qualquer capítulo, em 1x, 1,5x ou 2x.',
  ],
  [
    'Oração da noite',
    'Quatro passos guiados com um minuto de silêncio, para fechar o dia com Deus.',
  ],
  [
    'Passagem aleatória',
    '1.120 textos de toda a Bíblia, cada um com a análise do estudo de onde vem, sem repetir.',
  ],
  [
    'Bíblia completa',
    'Busca enquanto você digita, por livro, referência ou palavra. Funciona sem internet.',
  ],
  [
    'Meu progresso',
    'Os 66 livros em grupos, com cada capítulo para marcar. O plano só avança quando você marca.',
  ],
] as const;

export default function Abertura() {
  const rocha = versiculo('MAT', 7, 24);
  const fim = versiculo('REV', 22, 21);
  const dias = diasDaTrilha();

  return (
    <main className="overflow-x-clip bg-bg">
      {/* ===== Abertura: a primeira luz, em tela cheia */}
      <section className="palco relative flex min-h-[100svh] flex-col overflow-hidden px-5 pb-14 pt-[max(env(safe-area-inset-top),16px)] sm:px-10 md:px-16">
        <Image
          src={ARTE.criacao.arquivo}
          alt={ARTE.criacao.alt}
          fill
          priority
          sizes="100vw"
          className="object-cover"
          style={{ objectPosition: ARTE.criacao.foco }}
        />
        <div
          aria-hidden
          className="absolute inset-0 bg-[linear-gradient(0deg,#0a0a0a_0%,rgb(10_10_10/0.85)_40%,rgb(10_10_10/0.25)_100%)] md:bg-[linear-gradient(90deg,rgb(10_10_10/0.95)_0%,rgb(10_10_10/0.7)_45%,rgb(10_10_10/0.1)_100%)]"
        />
        <div
          aria-hidden
          className="absolute inset-0 bg-[linear-gradient(0deg,#0a0a0a_0%,rgb(10_10_10/0)_40%)]"
        />
        <div aria-hidden className="grao absolute inset-0" />
        <header
          className="entra relative flex items-center justify-between py-4"
          style={{ ['--i' as string]: 0 }}
        >
          <Assinatura sempreEscuro />
          <Link
            href="/entrar"
            className="sobrelinha min-h-11 content-center rounded-full border border-[rgb(242_239_232/0.35)] px-5 text-[#F2EFE8] hover:bg-[rgb(242_239_232/0.08)]"
          >
            Entrar
          </Link>
        </header>
        <div className="relative mt-auto max-w-[640px] pt-40">
          <p className="rotulo-ouro entra" style={{ ['--i' as string]: 1 }}>
            A Bíblia inteira em um ano
          </p>
          <h1
            className="frase entra mt-5 text-[clamp(4rem,13vw,8rem)] leading-[0.92] text-[#F2EFE8]"
            style={{ ['--i' as string]: 2 }}
          >
            Volte à base.
          </h1>
          <p
            className="entra mt-6 max-w-[46ch] text-[1.125rem] leading-relaxed text-[#D9D4CA]"
            style={{ ['--i' as string]: 3 }}
          >
            Gênesis ao Apocalipse em 365 dias, um dia de cada vez. Ler, ouvir e orar no mesmo lugar.
            Se um dia passar, o plano espera por você.
          </p>
          <div
            className="entra mt-10 flex flex-wrap items-center gap-3"
            style={{ ['--i' as string]: 4 }}
          >
            <Link href="/hoje" className="botao-principal">
              Começar agora
            </Link>
            <a href="#um-dia" className="botao-secundario text-[#F2EFE8]">
              Como funciona
            </a>
          </div>
          <p
            className="entra mt-4 text-[0.8125rem] text-[#B9B4AA]"
            style={{ ['--i' as string]: 5 }}
          >
            Sem cadastro: seu progresso fica no aparelho até você entrar.
          </p>
        </div>
      </section>

      {/* ===== Um dia com a Palavra */}
      <Revela as="section" className="px-4 py-24 sm:px-8 sm:py-32">
        <div id="um-dia" className="mx-auto max-w-6xl scroll-mt-8">
          <p className="rotulo-ouro revela">Um dia com a Palavra</p>
          <h2
            className="frase revela mt-4 max-w-[20ch] text-[clamp(2.2rem,5vw,3.5rem)] leading-[1.1] text-ink"
            style={{ ['--i' as string]: 1 }}
          >
            Da primeira luz da manhã à última oração da noite.
          </h2>
          <ol className="mt-16 grid gap-14 md:grid-cols-3 md:gap-10">
            {MOMENTOS.map((m, i) => (
              <li key={m.titulo} className="revela" style={{ ['--i' as string]: i + 2 }}>
                <div className="relative aspect-[4/3] overflow-hidden rounded-lg">
                  <Image
                    src={ARTE[m.arte].arquivo}
                    alt={ARTE[m.arte].alt}
                    fill
                    sizes="(min-width: 768px) 33vw, 100vw"
                    className="object-cover"
                    style={{ objectPosition: ARTE[m.arte].foco }}
                  />
                </div>
                <p className="rotulo-ouro mt-6">{m.quando}</p>
                <h3 className="frase mt-2 text-[2.25rem] leading-none text-ink">{m.titulo}</h3>
                <p className="mt-4 text-ink-muted">{m.texto}</p>
              </li>
            ))}
          </ol>
        </div>
      </Revela>

      {/* ===== O ano inteiro em uma linha */}
      <section id="trilha" className="palco px-4 py-24 sm:px-8 sm:py-32">
        <div className="mx-auto max-w-6xl">
          <p className="rotulo-ouro">Plano Dois Trilhos</p>
          <h2 className="frase mt-4 max-w-[22ch] text-[clamp(2.2rem,5vw,3.5rem)] leading-[1.1] text-ink">
            1.189 capítulos em 365 dias, em dois trilhos lado a lado.
          </h2>
          <p className="mt-6 max-w-[58ch] text-ink-muted">
            Toque em qualquer dia para ver a leitura. O Antigo Testamento segue em ordem todos os
            dias; o Novo Testamento acompanha durante a semana e os Salmos chegam no fim de semana.
          </p>
          <div className="mt-14">
            <TrilhaDoAno dias={dias} grupos={nomesDosGrupos} />
          </div>
        </div>
      </section>

      {/* ===== A porta está aberta */}
      <Revela as="section" className="px-4 py-24 sm:px-8 sm:py-32">
        <div className="mx-auto grid max-w-6xl items-center gap-14 md:grid-cols-[1fr_1.1fr] md:gap-20">
          <div className="revela relative aspect-[4/5] overflow-hidden rounded-xl">
            <Image
              src={ARTE.ressurreicao.arquivo}
              alt={ARTE.ressurreicao.alt}
              fill
              sizes="(min-width: 768px) 45vw, 100vw"
              className="object-cover"
              style={{ objectPosition: ARTE.ressurreicao.foco }}
            />
          </div>
          <div>
            <p className="sobrelinha revela text-ink-muted" style={{ ['--i' as string]: 1 }}>
              A marca
            </p>
            <h2
              className="frase revela mt-4 text-[clamp(2.2rem,5vw,3.5rem)] leading-[1.1] text-ink"
              style={{ ['--i' as string]: 2 }}
            >
              A porta está aberta.
            </h2>
            <p className="revela mt-6 max-w-[48ch] text-ink-muted" style={{ ['--i' as string]: 3 }}>
              O B esconde a porta de casa. A faixa vinho é a luz acesa na soleira: alguém esperando
              você voltar. Se um dia passar, o plano espera. A Palavra continua sendo a base.
            </p>
            <figure
              className="revela mt-10 border-l-2 border-detalhe pl-6"
              style={{ ['--i' as string]: 4 }}
            >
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
      <Revela as="section" className="border-t border-line px-4 py-24 sm:px-8 sm:py-32">
        <div className="mx-auto max-w-6xl">
          <p className="rotulo-ouro revela">Tudo no mesmo lugar</p>
          <div className="mt-12 grid gap-x-10 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
            {RECURSOS.map(([titulo, texto], i) => (
              <div
                key={titulo}
                className="revela border-t border-ink pt-6"
                style={{ ['--i' as string]: i }}
              >
                <h3 className="frase text-[1.75rem] leading-tight text-ink">{titulo}</h3>
                <p className="mt-3 text-ink-muted">{texto}</p>
              </div>
            ))}
          </div>
        </div>
      </Revela>

      {/* ===== Para igrejas */}
      <Revela as="section" className="palco px-4 py-24 sm:px-8 sm:py-32">
        <div className="mx-auto grid max-w-6xl gap-10 md:grid-cols-[1.2fr_1fr] md:gap-20">
          <div>
            <p className="rotulo-ouro revela">Para igrejas</p>
            <h2
              className="frase revela mt-4 text-[clamp(2.2rem,5vw,3.5rem)] leading-[1.1] text-ink"
              style={{ ['--i' as string]: 1 }}
            >
              Toda a igreja lendo a mesma porção, no mesmo ritmo.
            </h2>
          </div>
          <div
            className="revela space-y-4 self-end text-ink-muted"
            style={{ ['--i' as string]: 2 }}
          >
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
      <section className="px-4 pb-16 pt-24 text-center sm:px-8 sm:pt-32">
        <figure className="mx-auto max-w-3xl">
          <blockquote className="frase text-[clamp(1.8rem,4.5vw,2.8rem)] leading-[1.3] text-ink">
            <TextoComColchetes texto={fim} />
          </blockquote>
          <figcaption className="mt-4 text-[0.8125rem] text-ink-muted">
            Apocalipse 22.21 · BLIVRE · Dia 364
          </figcaption>
        </figure>
        <Link href="/hoje" className="botao-principal mt-14">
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
