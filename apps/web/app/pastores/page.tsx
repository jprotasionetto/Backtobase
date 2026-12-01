import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { CREDITO_TEXTO_BIBLICO } from '@/components/app/Rodape';
import { BotaoRastreado } from '@/components/landing/BotaoRastreado';
import { Cabecalho } from '@/components/landing/Cabecalho';

export const dynamic = 'force-static';
export const metadata: Metadata = {
  title: 'Para pastores · Back to Base',
  description:
    'Crie seu perfil de pastor, monte seu plano de 365 dias e publique devocionais, pregações e reflexões. Grátis para pastores.',
};

/** Para onde vai "Criar meu perfil grátis". */
const CADASTRO = '/pastor/cadastro';

const ROTULO = 'font-display text-[0.75rem] font-semibold uppercase tracking-[0.25em]';
const TITULO = 'frase m-0 leading-[1.04]';
const BOTAO =
  'inline-flex min-h-[58px] items-center justify-center rounded-full bg-[#7A1E3A] px-[34px] font-display text-[0.8125rem] font-semibold uppercase tracking-[0.18em] text-[#F2EFE8] transition-colors hover:bg-[#8c2445]';
const CONTEUDO = 'mx-auto w-full max-w-[1320px] px-5 py-24 sm:px-10 lg:px-14 lg:py-[120px]';

const LINKS = [
  { href: '/', rotulo: 'O app' },
  { href: '#como', rotulo: 'Como funciona' },
  { href: '#selo', rotulo: 'Verificação' },
  { href: '#repasse', rotulo: 'Repasse à igreja' },
  { href: '#perguntas-pastor', rotulo: 'Perguntas' },
];

const PASSOS = [
  ['Crie o perfil', 'Nome, foto, capa, igreja, cidade e uma breve apresentação.'],
  [
    'Envie a credencial',
    'Comprove que é pastor e cadastre sua igreja. Analisamos e liberamos o selo.',
  ],
  ['Monte seu plano', '365 dias na ordem em que você ensina, ou parta de um modelo pronto.'],
  ['Publique', 'Devocional de cada dia, pregações, palavras e reflexões.'],
  ['Divulgue seu link', 'Compartilhe no culto, no Instagram e no WhatsApp. Acompanhe no painel.'],
] as const;

const PUBLICA = [
  [
    'Plano de leitura',
    '365 dias do seu jeito',
    'Arraste livros e capítulos. O sistema avisa o que faltou e o que repetiu.',
  ],
  [
    'Devocional',
    'Um texto por dia',
    'Contexto, aplicação e oração em cada dia do seu plano, com áudio se quiser.',
  ],
  [
    'Pregações',
    'Vídeo ou áudio',
    'Link do culto no YouTube ou áudio gravado, ligado ao texto pregado.',
  ],
  [
    'Palavras e reflexões',
    'Para o dia a dia',
    'Textos curtos para quem te segue, agendados quando você quiser.',
  ],
] as const;

const CONFERENCIAS = [
  [
    'Igreja',
    'CNPJ ativo como organização religiosa, conferido na base da Receita, ou igreja reconhecida por uma convenção.',
  ],
  [
    'Credencial ministerial',
    'Credencial da convenção ou denominação, certificado de consagração ou carta da liderança da igreja.',
  ],
  [
    'Identidade',
    'O nome do perfil confere com o nome da credencial. Em caso de dúvida, falamos com a igreja.',
  ],
] as const;

const PERGUNTAS = [
  [
    'Quanto custa para o pastor?',
    'Nada. Perfil, planos, devocionais, publicações e painel são gratuitos para pastores.',
  ],
  [
    'Quem pode ter o selo de verificado?',
    'Pastores titulares e auxiliares com credencial da igreja, da denominação ou da convenção.',
  ],
  [
    'Como a igreja recebe o repasse?',
    'O representante legal faz o cadastro completo da igreja: CNPJ, cartão CNPJ, estatuto ou ata da diretoria atual, documento pessoal, conta corrente em nome do CNPJ (banco, agência e conta) e chave PIX aleatória, de telefone ou do CNPJ. Assim que o cadastro é enviado e o CNPJ é confirmado automaticamente, a igreja entra na lista e já pode ser escolhida. O repasse de 30% do valor líquido é liberado depois da conferência dos documentos e da conta, com o valor acumulado desde o primeiro mês e extrato no painel.',
  ],
  [
    'Minha igreja não tem CNPJ. Posso participar?',
    'Você pode criar seu perfil de pastor e publicar normalmente. Para aparecer na lista de igrejas e receber repasse, a igreja precisa de CNPJ ativo e conta em nome dela.',
  ],
  [
    'O app segue alguma linha doutrinária?',
    'Não impõe nenhuma. Cada pastor publica o que ensina, dentro das regras de uso da plataforma.',
  ],
  [
    'Vou saber quem me segue?',
    'Você vê o número de seguidores e de leitores do seu plano. A lista de nomes é privada, para proteger quem lê.',
  ],
  [
    'Posso pedir ofertas nas publicações?',
    'Não. As publicações são para ensinar a Palavra. O apoio à igreja acontece pelo repasse das assinaturas.',
  ],
] as const;

function Check() {
  return (
    <svg
      aria-hidden
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="#D4A857"
      strokeWidth="2"
      className="mt-0.5 shrink-0"
    >
      <path d="M5 12l5 5 9-10" />
    </svg>
  );
}

function BotaoCadastro({ origem }: { origem: string }) {
  return (
    <BotaoRastreado href={CADASTRO} evento="criar_perfil_pastor" origem={origem} className={BOTAO}>
      Criar meu perfil grátis
    </BotaoRastreado>
  );
}

export default function ParaPastores() {
  return (
    <main className="overflow-x-clip bg-[#0A0A0A] font-ui text-[1.0625rem] leading-[1.6] text-[#F2EFE8]">
      <Cabecalho
        links={LINKS}
        acao={{ href: CADASTRO, rotulo: 'Criar perfil de pastor', evento: 'criar_perfil_pastor' }}
      />

      {/* ===== Topo */}
      <section className="relative flex min-h-[100svh] items-end overflow-hidden">
        <Image
          src="/arte/landing/pastor.webp"
          alt=""
          fill
          priority
          sizes="100vw"
          className="object-cover"
        />
        <div
          aria-hidden
          className="absolute inset-0 bg-[linear-gradient(90deg,rgb(10_10_10/0.95)_0%,rgb(10_10_10/0.7)_50%,rgb(10_10_10/0.25)_100%)]"
        />
        <div
          aria-hidden
          className="absolute inset-0 bg-[linear-gradient(0deg,#0A0A0A_0%,rgb(10_10_10/0)_40%)]"
        />
        <div className="relative mx-auto w-full max-w-[1320px] px-5 pb-20 pt-40 sm:px-10 lg:px-14 lg:pb-28">
          <div className="flex max-w-[720px] flex-col gap-6">
            <span className={`${ROTULO} text-[#D4A857]`}>Para pastores</span>
            <h1 className={`${TITULO} text-[clamp(3rem,7.5vw,5.5rem)]`}>
              Sua palavra, todos os dias, com quem te segue.
            </h1>
            <p className="m-0 text-[1.1875rem] text-[#D9D4CA] sm:text-[1.25rem]">
              Crie seu perfil, monte o plano de leitura de 365 dias do jeito que você ensina e
              publique devocionais, pregações e reflexões. Grátis para pastores. E sua igreja recebe
              parte da receita de quem a escolhe.
            </p>
            <div className="mt-2 flex flex-wrap gap-3">
              <BotaoCadastro origem="topo" />
              <a
                href="#repasse"
                className="inline-flex min-h-[58px] items-center justify-center rounded-full border border-[rgb(242_239_232/0.4)] bg-[rgb(10_10_10/0.35)] px-[30px] font-display text-[0.8125rem] font-semibold uppercase tracking-[0.18em] hover:bg-[rgb(242_239_232/0.08)]"
              >
                Repasse à igreja
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* ===== Como funciona */}
      <section id="como" className="scroll-mt-4 bg-[#F2EFE8] text-[#0A0A0A]">
        <div className={`${CONTEUDO} flex flex-col gap-14`}>
          <div className="flex max-w-[760px] flex-col gap-[18px]">
            <span className={`${ROTULO} text-[#7A1E3A]`}>Como funciona</span>
            <h2 className={`${TITULO} text-[clamp(2.5rem,5.5vw,4rem)]`}>
              Do cadastro ao devocional do seu povo, em cinco passos.
            </h2>
          </div>
          <ol className="m-0 grid list-none gap-5 p-0 sm:grid-cols-2 lg:grid-cols-5">
            {PASSOS.map(([t, d], i) => (
              <li key={t} className="flex flex-col gap-2 rounded-[20px] bg-[#E8E3D9] p-6">
                <span className="frase text-[2.75rem] leading-none text-[#7A1E3A]">{i + 1}</span>
                <span className="font-semibold">{t}</span>
                <span className="text-[0.9375rem] text-[#3D3A35]">{d}</span>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* ===== O que você publica */}
      <section className="bg-[#0A0A0A]">
        <div className={`${CONTEUDO} flex flex-col gap-14`}>
          <div className="flex max-w-[760px] flex-col gap-[18px]">
            <span className={`${ROTULO} text-[#D4A857]`}>O que você publica</span>
            <h2 className={`${TITULO} text-[clamp(2.5rem,5.5vw,4rem)]`}>
              Tudo o que você já ensina, organizado num só lugar.
            </h2>
          </div>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {PUBLICA.map(([r, t, d]) => (
              <div
                key={r}
                className="flex flex-col gap-3 rounded-[20px] border border-[#262626] bg-[#141414] p-7"
              >
                <span className={`${ROTULO} text-[0.6875rem] text-[#D4A857]`}>{r}</span>
                <span className="frase text-[1.875rem] leading-[1.1]">{t}</span>
                <span className="text-[0.9375rem] text-[#B9B4AA]">{d}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ===== Selo */}
      <section id="selo" className="scroll-mt-4 bg-[#141414]">
        <div className={`${CONTEUDO} flex flex-wrap items-center gap-14`}>
          <div className="flex flex-[1_1_480px] flex-col gap-5">
            <span className={`${ROTULO} text-[#D4A857]`}>Selo de pastor verificado</span>
            <h2 className={`${TITULO} text-[clamp(2.5rem,5.2vw,3.75rem)]`}>
              Quem lê sabe que está ouvindo um pastor de verdade.
            </h2>
            <p className="m-0 text-[#D9D4CA]">
              Antes de publicar, todo pastor passa por uma verificação feita por pessoas. O selo
              aparece no perfil, em cada devocional e em cada publicação.
            </p>
            <div className="flex flex-col gap-3">
              {CONFERENCIAS.map(([t, d]) => (
                <div
                  key={t}
                  className="flex gap-3 rounded-[16px] border border-[#262626] bg-[#0A0A0A] p-5"
                >
                  <Check />
                  <span>
                    <span className="block font-semibold">{t}</span>
                    <span className="block text-[0.9375rem] text-[#B9B4AA]">{d}</span>
                  </span>
                </div>
              ))}
            </div>
            <p className="m-0 text-[0.9375rem] text-[#B9B4AA]">
              Os documentos ficam guardados em sigilo e são apagados depois da análise. Guardamos só
              o resultado.
            </p>
          </div>
          <div className="flex flex-[1_1_420px] justify-center">
            <div className="w-full max-w-[420px] overflow-hidden rounded-[24px] border border-[#262626] bg-[#0A0A0A]">
              <div className="relative h-40">
                <Image
                  src="/arte/livros/isaias-templo.webp"
                  alt=""
                  fill
                  sizes="420px"
                  className="object-cover"
                />
              </div>
              <div className="flex flex-col items-start gap-2 p-6 pt-0">
                <span
                  aria-hidden
                  className="frase -mt-10 grid h-20 w-20 place-items-center rounded-full border-4 border-[#0A0A0A] bg-[#7A1E3A] text-[2rem]"
                >
                  P
                </span>
                <span className="flex items-center gap-2 text-[1.25rem] font-semibold">
                  Pr. Nome do Pastor
                  <svg aria-label="Verificado" width="20" height="20" viewBox="0 0 24 24">
                    <circle cx="12" cy="12" r="11" fill="#D4A857" />
                    <path d="M7 12.5l3 3 7-7" stroke="#0A0A0A" strokeWidth="2.4" fill="none" />
                  </svg>
                </span>
                <span className="text-[0.9375rem] text-[#B9B4AA]">Igreja · Cidade, UF</span>
                <span className="text-[0.9375rem] text-[#D9D4CA]">
                  Exemplo de perfil público, com selo, plano de 365 dias e publicações.
                </span>
                <span
                  aria-hidden
                  className="mt-2 rounded-full bg-[#F2EFE8] px-6 py-2.5 font-semibold text-[#0A0A0A]"
                >
                  Seguir
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ===== Repasse */}
      <section id="repasse" className="scroll-mt-4 bg-[#F2EFE8] text-[#0A0A0A]">
        <div className={`${CONTEUDO} flex flex-wrap items-center gap-14`}>
          <div className="flex flex-[1_1_480px] flex-col gap-5">
            <span className={`${ROTULO} text-[#7A1E3A]`}>Repasse à igreja</span>
            <h2 className={`${TITULO} text-[clamp(2.5rem,5.2vw,3.75rem)]`}>
              30% do líquido de cada assinatura vai para a igreja que o leitor escolher.
            </h2>
            <p className="m-0 text-[#3D3A35]">
              O Back to Base é gratuito para ler. Quem quiser mais recursos assina o Back to Base+ e
              escolhe, numa lista de igrejas cadastradas, a igreja que quer abençoar. Todo mês, 30%
              do valor líquido dessas assinaturas é repassado à igreja.
            </p>
            <ul className="m-0 flex list-none flex-col gap-3 p-0 text-[#3D3A35]">
              {[
                'Líquido = valor pago menos impostos e taxas de pagamento.',
                'Extrato mensal no painel do pastor, com o total de assinantes que escolheram a igreja (sem nomes).',
                'Cadastro completo da igreja: CNPJ, cartão CNPJ anexado, estatuto ou ata da diretoria, documento do representante legal, conta corrente em nome da igreja e chave PIX (aleatória, telefone ou CNPJ).',
                'Repasse mensal por transferência ou PIX para a chave CNPJ da igreja, com comprovante.',
              ].map((b) => (
                <li key={b} className="flex gap-3">
                  <svg
                    aria-hidden
                    width="20"
                    height="20"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="#7A1E3A"
                    strokeWidth="2"
                    className="mt-0.5 shrink-0"
                  >
                    <path d="M5 12l5 5 9-10" />
                  </svg>
                  {b}
                </li>
              ))}
            </ul>
          </div>
          <div className="relative flex min-h-[420px] flex-[1_1_480px] items-end overflow-hidden rounded-lg">
            <Image
              src="/arte/landing/celula.webp"
              alt="Grupo de jovens lendo a Bíblia juntos numa sala de estar"
              fill
              sizes="(min-width: 1024px) 600px, 100vw"
              className="object-cover"
            />
            <div className="relative m-5 flex flex-col gap-2 rounded-[18px] bg-[rgb(10_10_10/0.9)] p-5 text-[#F2EFE8]">
              <span className={`${ROTULO} text-[0.625rem] text-[#D4A857]`}>
                Painel do pastor · Repasse
              </span>
              <span className="text-[0.9375rem]">
                Assinantes que escolheram sua igreja, valor líquido do mês e repasse previsto,
                sempre num só lugar.
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* ===== Perguntas de pastores */}
      <section id="perguntas-pastor" className="scroll-mt-4 bg-[#0A0A0A]">
        <div className="mx-auto flex max-w-[980px] flex-col gap-9 px-5 py-24 sm:px-10 lg:px-14 lg:py-[120px]">
          <div className="flex flex-col gap-3.5">
            <span className={`${ROTULO} text-[#D4A857]`}>Perguntas de pastores</span>
            <h2 className={`${TITULO} text-[clamp(2.5rem,5vw,3.5rem)]`}>
              Antes de criar seu perfil.
            </h2>
          </div>
          <div className="flex flex-col border-t border-[#262626]">
            {PERGUNTAS.map(([p, r]) => (
              <details key={p} className="group border-b border-[#262626] py-6">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 rounded-sm text-[1.25rem] font-semibold [&::-webkit-details-marker]:hidden">
                  {p}
                  <span
                    aria-hidden
                    className="text-[1.5rem] leading-none text-[#D4A857] transition-transform group-open:rotate-45"
                  >
                    +
                  </span>
                </summary>
                <p className="m-0 mt-3 text-[#B9B4AA]">{r}</p>
              </details>
            ))}
          </div>
          <div>
            <BotaoCadastro origem="final" />
          </div>
        </div>
      </section>

      <footer className="border-t border-[#1E1E1E]">
        <div className="mx-auto flex max-w-[1320px] flex-wrap items-center justify-between gap-6 px-5 py-12 text-[0.875rem] text-[#B9B4AA] sm:px-10 lg:px-14">
          <div className="flex items-center gap-3">
            <img src="/brand/svg/simbolo-escuro.svg" alt="" width={22} height={27} />
            <span>Back to Base · Feito em Palmas-TO</span>
          </div>
          <nav aria-label="Rodapé" className="flex flex-wrap gap-x-6 gap-y-2">
            <Link href="/" className="min-h-11 content-center hover:text-[#F2EFE8]">
              O app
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
