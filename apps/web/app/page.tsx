import Image from 'next/image';
import Link from 'next/link';
import { CREDITO_TEXTO_BIBLICO } from '@/components/app/Rodape';
import { BotaoRastreado } from '@/components/landing/BotaoRastreado';
import { Cabecalho } from '@/components/landing/Cabecalho';
import { VideoTopo } from '@/components/landing/VideoTopo';

export const dynamic = 'force-static';

const ROTULO = 'font-display text-[0.75rem] font-semibold uppercase tracking-[0.25em]';
const TITULO = 'frase m-0 leading-[1.02]';
const BOTAO =
  'inline-flex min-h-[58px] items-center justify-center rounded-full bg-[#7A1E3A] px-[34px] font-display text-[0.8125rem] font-semibold uppercase tracking-[0.18em] text-[#F2EFE8] transition-colors hover:bg-[#8c2445]';
const CONTEUDO = 'mx-auto w-full max-w-[1320px] px-5 py-24 sm:px-10 lg:px-14 lg:py-[120px]';

function Check({ tamanho = 16, traco = 2.4 }: { tamanho?: number; traco?: number }) {
  return (
    <svg
      aria-hidden
      width={tamanho}
      height={tamanho}
      viewBox="0 0 24 24"
      fill="none"
      stroke="#D4A857"
      strokeWidth={traco}
      className="mt-[3px] shrink-0"
    >
      <path d="M5 12l5 5 9-10" />
    </svg>
  );
}

const TELAS = [
  {
    arquivo: 'tela-hoje',
    nome: 'Hoje',
    texto: 'A leitura do dia, o áudio e o progresso.',
    alt: 'Tela Hoje do app: Dia 1, No princípio, com o botão Começar leitura',
  },
  {
    arquivo: 'tela-passagem',
    nome: 'Passagem',
    texto: 'Um texto para meditar, sem repetir.',
    alt: 'Tela Passagem aleatória: Romanos 5, Justificados, temos paz',
  },
  {
    arquivo: 'tela-biblia',
    nome: 'Bíblia',
    texto: 'Os 66 livros, também sem internet.',
    alt: 'Tela Bíblia completa: busca por livro, referência ou palavra e os capítulos de Salmos',
  },
  {
    arquivo: 'tela-progresso',
    nome: 'Progresso',
    texto: 'Cada capítulo marcado, cada livro concluído.',
    alt: 'Tela Meu progresso: capítulos lidos e livros concluídos com o anel dourado',
  },
] as const;

const MOMENTOS = [
  {
    arquivo: 'leia',
    quando: 'Manhã',
    titulo: 'Leia',
    texto:
      'Os capítulos do dia em letra confortável, do Antigo e do Novo Testamento, com um estudo para cada leitura.',
    alt: 'Homem lendo no celular ao lado de uma Bíblia aberta e uma caneca de café, junto à janela',
  },
  {
    arquivo: 'ouca',
    quando: 'Durante o dia',
    titulo: 'Ouça e leve',
    texto: 'A leitura e o estudo em voz, no carro ou na caminhada, mesmo com a tela apagada.',
    alt: 'Mulher caminhando à beira de um lago ao amanhecer',
  },
  {
    arquivo: 'ore',
    quando: 'À noite',
    titulo: 'Ore',
    texto:
      'Cinco minutos em quatro passos: pausa, gratidão, pedido e entrega, com a oração do estudo do dia.',
    alt: 'Mãos postas sobre uma Bíblia aberta à luz de um abajur',
  },
] as const;

const SEMANA = [
  ['Seg', 'Novo'],
  ['Ter', 'Novo'],
  ['Qua', 'Novo'],
  ['Qui', 'Novo'],
  ['Sex', 'Novo'],
  ['Sáb', 'Salmos'],
  ['Dom', 'Salmos'],
] as const;

const PERGUNTAS = [
  ['É grátis?', 'Sim. Ler, ouvir e acompanhar o seu progresso não custa nada.'],
  [
    'Preciso criar conta?',
    'Não para começar. Seu progresso fica salvo no aparelho; crie uma conta quando quiser continuar em outro celular ou computador.',
  ],
  ['Qual tradução da Bíblia?', 'A Bíblia Livre (BLIVRE), uma tradução em português de uso livre.'],
  ['Funciona sem internet?', 'Sim. A Bíblia completa funciona sem internet.'],
  [
    'Como coloco na tela do celular?',
    'Abra o site no navegador do celular e toque em Adicionar à tela de início. Ele passa a abrir como um aplicativo.',
  ],
  [
    'Posso ajudar a minha igreja?',
    'Sim. Ao assinar o Back to Base+, você escolhe a sua igreja na lista de igrejas cadastradas, e todo mês 30% do valor líquido da sua assinatura é repassado a ela.',
  ],
  [
    'Como sei que o pastor é pastor de verdade?',
    'Todo pastor passa por verificação antes de publicar: conferimos a igreja e a credencial ministerial. Só perfis aprovados recebem o selo de verificado.',
  ],
  [
    'Quem está por trás do Back to Base?',
    'Uma plataforma cristã criada em Palmas-TO, aberta a pastores e igrejas de todo o Brasil.',
  ],
] as const;

export default function Abertura() {
  return (
    <main className="overflow-x-clip bg-[#0A0A0A] font-ui text-[1.0625rem] leading-[1.6] text-[#F2EFE8]">
      <Cabecalho />

      {/* ===== Topo: o vídeo da porta */}
      <section className="relative flex min-h-[100svh] items-center overflow-hidden lg:min-h-[820px]">
        <VideoTopo />
        <div
          aria-hidden
          className="absolute inset-0 bg-[linear-gradient(0deg,rgb(10_10_10/0.96)_0%,rgb(10_10_10/0.82)_50%,rgb(10_10_10/0.35)_100%)] md:bg-[linear-gradient(90deg,rgb(10_10_10/0.95)_0%,rgb(10_10_10/0.8)_38%,rgb(10_10_10/0.1)_75%)]"
        />
        <div
          aria-hidden
          className="absolute inset-0 bg-[linear-gradient(0deg,#0A0A0A_0%,rgb(10_10_10/0)_30%)]"
        />
        <div className="relative mx-auto w-full max-w-[1320px] px-5 pb-20 pt-40 sm:px-10 lg:px-14 lg:pt-[140px]">
          <div className="flex max-w-[620px] flex-col gap-6">
            <span className={`${ROTULO} entra text-[#D4A857]`}>A Bíblia inteira em um ano</span>
            <h1
              className={`${TITULO} entra text-[clamp(4rem,9vw,7rem)]`}
              style={{ ['--i' as string]: 1 }}
            >
              Volte à base.
            </h1>
            <p
              className="entra m-0 text-[1.1875rem] text-[#D9D4CA] sm:text-[1.25rem]"
              style={{ ['--i' as string]: 2 }}
            >
              Gênesis ao Apocalipse em 365 dias, um dia de cada vez. Ler, ouvir e orar no mesmo
              lugar, com o devocional do pastor que você segue.
            </p>
            <div className="entra mt-2 flex flex-wrap gap-3" style={{ ['--i' as string]: 3 }}>
              <BotaoRastreado href="/hoje" evento="comecar_agora" origem="topo" className={BOTAO}>
                Começar agora
              </BotaoRastreado>
              <a
                href="#como-funciona"
                className="inline-flex min-h-[58px] items-center justify-center rounded-full border border-[rgb(242_239_232/0.4)] bg-[rgb(10_10_10/0.35)] px-[30px] font-display text-[0.8125rem] font-semibold uppercase tracking-[0.18em] hover:bg-[rgb(242_239_232/0.08)]"
              >
                Como funciona
              </a>
            </div>
            <ul
              className="entra m-0 mt-1.5 flex list-none flex-wrap gap-x-[22px] gap-y-2 p-0 text-[0.875rem] text-[#D9D4CA]"
              style={{ ['--i' as string]: 4 }}
            >
              {['Grátis', 'Sem cadastro para começar', 'Funciona sem internet'].map((s) => (
                <li key={s} className="flex items-center gap-2">
                  <Check />
                  {s}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* ===== Sem culpa */}
      <section className="bg-[#F2EFE8] text-[#0A0A0A]">
        <div className={`${CONTEUDO} flex flex-wrap items-center gap-16`}>
          <div className="relative min-h-[300px] flex-[1_1_520px] overflow-hidden rounded-lg sm:min-h-[440px]">
            <Image
              src="/arte/landing/espera.webp"
              alt="Mesa com a Bíblia aberta, óculos e café ao lado de uma cadeira vazia, iluminada pela luz da manhã"
              fill
              sizes="(min-width: 1024px) 640px, 100vw"
              className="object-cover"
            />
          </div>
          <div className="flex flex-[1_1_440px] flex-col gap-[22px]">
            <span className={`${ROTULO} text-[#7A1E3A]`}>Sem culpa</span>
            <h2 className={`${TITULO} text-[clamp(2.5rem,5.5vw,4rem)]`}>
              Perdeu um dia? O plano espera por você.
            </h2>
            <p className="m-0 text-[#3D3A35]">
              Quase todo mundo que tentou ler a Bíblia em um ano parou em algum momento. Aqui não
              existe atraso: o plano só avança quando você marca a leitura, e amanhã você continua
              de onde parou.
            </p>
            <div className="mt-2 grid gap-4 sm:grid-cols-2">
              <div className="rounded-[16px] bg-[#E8E3D9] p-5">
                <p className="m-0 font-semibold">Seu ritmo</p>
                <p className="m-0 mt-1 text-[0.9375rem] text-[#3D3A35]">
                  O dia 40 é o seu dia 40, quando ele chegar.
                </p>
              </div>
              <div className="rounded-[16px] bg-[#E8E3D9] p-5">
                <p className="m-0 font-semibold">Progresso salvo</p>
                <p className="m-0 mt-1 text-[0.9375rem] text-[#3D3A35]">
                  Fica no aparelho, mesmo sem cadastro.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ===== Veja o app: capturas reais das telas */}
      <section id="app" className="scroll-mt-4 bg-[#0A0A0A]">
        <div className={`${CONTEUDO} flex flex-col gap-14`}>
          <div className="flex max-w-[720px] flex-col gap-[18px]">
            <span className={`${ROTULO} text-[#D4A857]`}>Veja o app</span>
            <h2 className={`${TITULO} text-[clamp(2.5rem,5.5vw,4rem)]`}>
              Tudo o que você precisa para hoje, numa tela só.
            </h2>
          </div>
          <div className="grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-7 lg:grid-cols-4">
            {TELAS.map((t) => (
              <figure key={t.arquivo} className="m-0 flex flex-col gap-[18px]">
                <div className="relative aspect-[9/18] overflow-hidden rounded-[28px] border-[6px] border-[#1E1E1E] bg-[#0A0A0A] shadow-[0_30px_60px_rgba(0,0,0,0.5)] sm:rounded-[36px] sm:border-8">
                  <Image
                    src={`/arte/landing/${t.arquivo}.webp`}
                    alt={t.alt}
                    fill
                    sizes="(min-width: 1024px) 300px, 50vw"
                    className="object-cover object-top"
                  />
                </div>
                <figcaption>
                  <p className="m-0 font-semibold">{t.nome}</p>
                  <p className="m-0 mt-0.5 text-[0.9375rem] text-[#B9B4AA]">{t.texto}</p>
                </figcaption>
              </figure>
            ))}
          </div>
        </div>
      </section>

      {/* ===== Um dia com a Palavra */}
      <section id="como-funciona" className="scroll-mt-4 bg-[#F2EFE8] text-[#0A0A0A]">
        <div className={`${CONTEUDO} flex flex-col gap-14`}>
          <div className="flex max-w-[760px] flex-col gap-[18px]">
            <span className={`${ROTULO} text-[#7A1E3A]`}>Um dia com a Palavra</span>
            <h2 className={`${TITULO} text-[clamp(2.5rem,5.5vw,4rem)]`}>
              Da primeira luz da manhã à última oração da noite.
            </h2>
          </div>
          <div className="grid gap-7 md:grid-cols-3">
            {MOMENTOS.map((m) => (
              <article key={m.arquivo} className="flex flex-col gap-3.5">
                <div className="relative aspect-[4/5] overflow-hidden rounded-[20px]">
                  <Image
                    src={`/arte/landing/${m.arquivo}.webp`}
                    alt={m.alt}
                    fill
                    sizes="(min-width: 768px) 33vw, 100vw"
                    className="object-cover"
                  />
                </div>
                <span className={`${ROTULO} text-[0.6875rem] text-[#5E5951]`}>{m.quando}</span>
                <h3 className={`${TITULO} text-[2.5rem]`}>{m.titulo}</h3>
                <p className="m-0 text-[#3D3A35]">{m.texto}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* ===== Plano dois trilhos */}
      <section className="bg-[#0A0A0A]">
        <div className={`${CONTEUDO} flex flex-wrap items-center gap-14`}>
          <div className="flex flex-[1_1_420px] flex-col gap-5">
            <span className={`${ROTULO} text-[#D4A857]`}>Plano dois trilhos</span>
            <h2 className={`${TITULO} text-[clamp(2.5rem,5.2vw,3.75rem)]`}>
              1.189 capítulos em 365 dias, em dois trilhos lado a lado.
            </h2>
            <p className="m-0 text-[#D9D4CA]">
              O Antigo Testamento segue em ordem todos os dias. O Novo Testamento acompanha de
              segunda a sexta, e os Salmos chegam no fim de semana. São cerca de 3 capítulos por
              dia.
            </p>
          </div>
          <div
            className="grid flex-[1_1_520px] grid-cols-7 gap-1.5 sm:gap-2"
            role="table"
            aria-label="A semana do plano"
          >
            {SEMANA.map(([dia, segundo]) => (
              <div key={dia} role="row" className="flex flex-col gap-2">
                <span
                  role="columnheader"
                  className="text-center text-[0.75rem] font-semibold uppercase text-[#B9B4AA]"
                >
                  {dia}
                </span>
                <span
                  role="cell"
                  className="rounded-sm bg-[#1E1E1E] px-0.5 py-4 text-center text-[0.6875rem] font-semibold sm:text-[0.75rem]"
                >
                  Antigo
                </span>
                <span
                  role="cell"
                  className={`rounded-sm px-0.5 py-4 text-center text-[0.6875rem] font-semibold sm:text-[0.75rem] ${segundo === 'Salmos' ? 'bg-[#7A1E3A]' : 'bg-[#2A2A2A] text-[#D9D4CA]'}`}
                >
                  {segundo}
                </span>
              </div>
            ))}
            <p className="col-span-7 m-0 mt-2 text-[0.875rem] text-[#B9B4AA]">
              Primeiro dia: Gênesis 1 e 2 e Mateus 1.
            </p>
          </div>
        </div>
      </section>

      {/* ===== Pastores que você confia */}
      <section id="pastores" className="scroll-mt-4 bg-[#141414]">
        <div className={`${CONTEUDO} flex flex-col gap-14`}>
          <div className="flex flex-wrap items-center gap-14">
            <div className="flex flex-[1_1_460px] flex-col gap-5">
              <span className={`${ROTULO} text-[#D4A857]`}>Pastores que você confia</span>
              <h2 className={`${TITULO} text-[clamp(2.5rem,5.2vw,3.75rem)]`}>
                O devocional do pastor que você admira, todo dia no seu celular.
              </h2>
              <p className="m-0 text-[#D9D4CA]">
                Siga pastores verificados, entre no plano de leitura que eles montaram e receba
                devocionais, pregações e reflexões junto com a sua leitura do dia.
              </p>
              <ul className="m-0 flex list-none flex-col gap-3 p-0">
                {[
                  'Só pastores com selo de verificado',
                  'O plano e o devocional do pastor que você segue, todo dia',
                  'Pregações em vídeo ou áudio e reflexões curtas para o seu dia',
                  'No Back to Base+, você escolhe sua igreja e 30% do líquido da assinatura vai para ela',
                ].map((b) => (
                  <li key={b} className="flex gap-3">
                    <Check tamanho={20} traco={2} />
                    {b}
                  </li>
                ))}
              </ul>
              <div className="mt-1.5 flex flex-wrap items-center gap-3.5">
                <BotaoRastreado
                  href="/hoje"
                  evento="comecar_agora"
                  origem="pastores"
                  className={BOTAO}
                >
                  Começar agora
                </BotaoRastreado>
                <BotaoRastreado
                  href="/pastores"
                  evento="para_pastores"
                  origem="secao_pastores"
                  className="min-h-11 content-center text-[0.875rem] text-[#D9D4CA] underline underline-offset-4 hover:text-[#F2EFE8]"
                >
                  É pastor? Veja como funciona
                </BotaoRastreado>
              </div>
            </div>
            <div className="relative min-h-[460px] flex-[1_1_520px] overflow-hidden rounded-lg">
              <Image
                src="/arte/landing/pastor.webp"
                alt="Pastor preparando um estudo bíblico à mesa, com Bíblia anotada e notebook"
                fill
                sizes="(min-width: 1024px) 640px, 100vw"
                className="object-cover"
              />
              <div className="absolute bottom-5 right-5 flex w-[min(300px,calc(100%-40px))] flex-col gap-2.5 rounded-[18px] border border-[#2A2A2A] bg-[rgb(10_10_10/0.88)] p-5">
                <span className="font-display text-[0.625rem] font-semibold uppercase tracking-[0.2em] text-[#D4A857]">
                  De quem você segue · Nova reflexão
                </span>
                <span className="frase text-[1.625rem] leading-[1.1]">
                  Quando Deus parece demorar
                </span>
                <span className="text-[0.8125rem] text-[#B9B4AA]">
                  Habacuque 2.3 · 4 min de leitura
                </span>
                <div className="flex flex-wrap gap-1.5 text-[0.75rem]">
                  <span className="rounded-full bg-[#1E1E1E] px-2.5 py-1">Pastor verificado</span>
                </div>
                <span
                  aria-hidden
                  className="mt-1 rounded-full bg-[#F2EFE8] p-2.5 text-center text-[0.8125rem] font-semibold text-[#0A0A0A]"
                >
                  Ler agora
                </span>
              </div>
            </div>
          </div>
          <div className="relative flex min-h-[380px] items-end overflow-hidden rounded-lg">
            <Image
              src="/arte/landing/celula.webp"
              alt="Grupo de jovens lendo a Bíblia juntos numa sala de estar"
              fill
              sizes="(min-width: 1320px) 1210px, 100vw"
              className="object-cover"
            />
            <div
              aria-hidden
              className="absolute inset-0 bg-[linear-gradient(0deg,rgb(10_10_10/0.92)_0%,rgb(10_10_10/0.55)_45%,rgb(10_10_10/0)_75%)]"
            />
            <p
              className={`${TITULO} relative max-w-[760px] p-7 text-[clamp(1.75rem,4vw,2.5rem)] sm:p-10`}
            >
              Igrejas inteiras lendo a mesma porção, guiadas pelo próprio pastor.
            </p>
          </div>
        </div>
      </section>

      {/* ===== Perguntas frequentes */}
      <section id="perguntas" className="scroll-mt-4 bg-[#F2EFE8] text-[#0A0A0A]">
        <div className="mx-auto flex max-w-[980px] flex-col gap-9 px-5 py-24 sm:px-10 lg:px-14 lg:py-[120px]">
          <div className="flex flex-col gap-3.5">
            <span className={`${ROTULO} text-[#7A1E3A]`}>Perguntas frequentes</span>
            <h2 className={`${TITULO} text-[clamp(2.5rem,5vw,3.5rem)]`}>Antes de começar.</h2>
          </div>
          <div className="flex flex-col border-t border-[#CFC9BD]">
            {PERGUNTAS.map(([p, r]) => (
              <details key={p} className="group border-b border-[#CFC9BD] py-6">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 rounded-sm text-[1.25rem] font-semibold [&::-webkit-details-marker]:hidden">
                  {p}
                  <span
                    aria-hidden
                    className="text-[1.5rem] leading-none text-[#7A1E3A] transition-transform group-open:rotate-45"
                  >
                    +
                  </span>
                </summary>
                <p className="m-0 mt-3 text-[#3D3A35]">{r}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* ===== Fechamento */}
      <section className="relative flex min-h-[620px] items-center justify-center overflow-hidden text-center">
        <Image
          src="/arte/landing/amanhecer.webp"
          alt="Amanhecer sobre um lago, com o sol refletido na água"
          fill
          sizes="100vw"
          className="object-cover"
        />
        <div
          aria-hidden
          className="absolute inset-0 bg-[linear-gradient(180deg,rgb(10_10_10/0.9)_0%,rgb(10_10_10/0.6)_60%,rgb(10_10_10/0.85)_100%)]"
        />
        <div className="relative flex max-w-[860px] flex-col items-center gap-[26px] px-6 py-20 sm:px-10">
          <p className={`${TITULO} text-[clamp(2.25rem,5.5vw,3.75rem)]`}>
            “A graça do nosso Senhor Jesus Cristo seja com todos.”
          </p>
          <span className="text-[0.9375rem] text-[#D9D4CA]">
            Apocalipse 22.21 · o último versículo do seu ano
          </span>
          <BotaoRastreado
            href="/hoje"
            evento="comecar_agora"
            origem="fechamento"
            className={`${BOTAO} mt-2.5`}
          >
            Começar pelo dia 1
          </BotaoRastreado>
        </div>
      </section>

      {/* ===== Rodapé */}
      <footer className="border-t border-[#1E1E1E]">
        <div className="mx-auto flex max-w-[1320px] flex-wrap items-center justify-between gap-6 px-5 py-12 text-[0.875rem] text-[#B9B4AA] sm:px-10 lg:px-14">
          <div className="flex items-center gap-3">
            <img src="/brand/svg/simbolo-escuro.svg" alt="" width={22} height={27} />
            <span>Back to Base · Feito em Palmas-TO</span>
          </div>
          <nav aria-label="Rodapé" className="flex flex-wrap gap-x-6 gap-y-2">
            <Link href="/sobre" className="min-h-11 content-center hover:text-[#F2EFE8]">
              Sobre
            </Link>
            <Link href="/pastores" className="min-h-11 content-center hover:text-[#F2EFE8]">
              Para pastores
            </Link>
            <Link href="/privacidade" className="min-h-11 content-center hover:text-[#F2EFE8]">
              Privacidade
            </Link>
            <Link href="/termos" className="min-h-11 content-center hover:text-[#F2EFE8]">
              Termos
            </Link>
            <Link href="/entrar" className="min-h-11 content-center hover:text-[#F2EFE8]">
              Entrar
            </Link>
          </nav>
          <p className="m-0 w-full text-[0.75rem] leading-relaxed text-[#8F8A82]">
            {CREDITO_TEXTO_BIBLICO}
          </p>
        </div>
      </footer>
    </main>
  );
}
