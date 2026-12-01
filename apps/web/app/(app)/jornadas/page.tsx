import Image from 'next/image';
import Link from 'next/link';
import { CardTema, CardTrilha, imagemDa } from '@/components/app/CardJornada';
import { Contagem, JornadasAtivas } from '@/components/app/JornadasAtivas';
import { JORNADAS } from '@/lib/jornadas';

/** O nome da igreja só aparece com autorização da liderança (mesma chave do Sobre). */
const IGREJA =
  process.env.NEXT_PUBLIC_MOSTRAR_MARCA_IGREJA === 'true' ? 'Base Church' : 'Sua igreja';

export default function Jornadas() {
  const sazonal = JORNADAS.find((j) => j.tipo === 'campanha');
  const temas = JORNADAS.filter((j) => j.tipo === 'tema');
  const trilhas = JORNADAS.filter((j) => j.tipo === 'trilha');
  return (
    <main className="flex flex-col gap-12 px-5 pb-16 pt-[max(env(safe-area-inset-top),24px)] sm:px-10 md:px-12 md:pt-10">
      <h1 className="sr-only">Jornadas</h1>
      <JornadasAtivas />
      {sazonal && (
        <section
          aria-labelledby="t-sazonal"
          className="relative flex min-h-[380px] items-end overflow-hidden rounded-lg md:min-h-[340px]"
        >
          <Image
            src={imagemDa(sazonal).src}
            alt={imagemDa(sazonal).alt}
            fill
            priority
            sizes="(min-width: 768px) calc(100vw - 360px), 100vw"
            className="object-cover"
          />
          <div
            aria-hidden
            className="absolute inset-0 bg-[linear-gradient(0deg,rgb(10_10_10/0.95)_0%,rgb(10_10_10/0.7)_55%,rgb(10_10_10/0.2)_100%)] md:bg-[linear-gradient(90deg,rgb(10_10_10/0.94)_0%,rgb(10_10_10/0.6)_50%,rgb(10_10_10/0.1)_100%)]"
          />
          <div className="relative flex max-w-[560px] flex-col gap-3.5 p-7 pt-24 sm:p-10">
            <span className="rotulo-ouro text-[0.6875rem]">Jornada da igreja · Janeiro</span>
            <h2
              id="t-sazonal"
              className="frase m-0 text-[clamp(2.75rem,7vw,3.75rem)] leading-[1.02] text-[#F2EFE8]"
            >
              {sazonal.nome}
            </h2>
            <p className="m-0 text-[1rem] leading-relaxed text-[#D9D4CA]">{sazonal.descricao}</p>
            <div className="mt-1.5 flex flex-wrap items-center gap-3">
              <Link href={`/jornadas/${sazonal.id}`} className="botao-principal min-h-[50px]">
                Entrar na jornada
              </Link>
              <span className="text-[0.875rem] text-[#D9D4CA]">
                {IGREJA} · {sazonal.duracao} dias · 10 min por dia
              </span>
              <Contagem id={sazonal.id} />
            </div>
          </div>
        </section>
      )}

      <section
        id="temas"
        aria-labelledby="t-temas"
        className="flex scroll-mt-6 flex-col gap-[18px]"
      >
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 id="t-temas" className="frase m-0 text-[2.5rem] leading-none text-ink">
            Temas da vida
          </h2>
          <span className="text-[0.875rem] text-ink-muted">7 dias cada · grátis</span>
        </div>
        <div className="grid gap-[18px] sm:grid-cols-2 xl:grid-cols-3">
          {temas.map((j) => (
            <CardTema key={j.id} j={j} />
          ))}
        </div>
      </section>

      <section
        id="trilhas"
        aria-labelledby="t-trilhas"
        className="flex scroll-mt-6 flex-col gap-[18px]"
      >
        <h2 id="t-trilhas" className="frase m-0 text-[2.5rem] leading-none text-ink">
          Trilhas de dias
        </h2>
        <div className="grid gap-[18px] sm:grid-cols-2 xl:grid-cols-4">
          {trilhas.map((j) => (
            <CardTrilha key={j.id} j={j} />
          ))}
        </div>
      </section>

      {/* Etapa 5: pastores na plataforma */}
      <section id="pastores" aria-labelledby="t-pastores" className="flex flex-col gap-[18px]">
        <h2 id="t-pastores" className="frase m-0 text-[2.5rem] leading-none text-ink">
          Pastores
        </h2>
        <p className="m-0 max-w-[52ch] text-ink-suave">
          Siga pastores verificados, entre nos planos de leitura deles e receba devocionais,
          reflexões e pregações no seu Hoje.
        </p>
        <div className="flex flex-wrap gap-3">
          <Link href="/explorar" className="botao-principal">
            Explorar pastores
          </Link>
          <Link href="/seguindo" className="botao-secundario">
            Seguindo
          </Link>
        </div>
      </section>
    </main>
  );
}
