import Image from 'next/image';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { imagemDa } from '@/components/app/CardJornada';
import { IconeVoltar } from '@/components/app/Icones';
import { PainelJornada } from '@/components/app/PainelJornada';
import { JORNADAS, jornadaPorId } from '@/lib/jornadas';

export function generateStaticParams() {
  return JORNADAS.map((j) => ({ id: j.id }));
}

export default async function PaginaJornada({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const j = jornadaPorId(id);
  if (!j) notFound();
  const img = imagemDa(j);
  return (
    <main className="pb-16">
      <section
        aria-labelledby="t-jornada"
        className="relative flex min-h-[420px] items-end overflow-hidden"
      >
        <Image
          src={img.src}
          alt={img.alt}
          fill
          priority
          sizes="(min-width: 768px) calc(100vw - 264px), 100vw"
          className="object-cover"
        />
        <div
          aria-hidden
          className="absolute inset-0 bg-[linear-gradient(0deg,#0a0a0a_0%,rgb(10_10_10/0.75)_50%,rgb(10_10_10/0.2)_100%)]"
        />
        <div className="relative flex max-w-[640px] flex-col gap-4 px-5 pb-10 pt-32 sm:px-10 md:px-12">
          <Link
            href="/jornadas"
            className="flex min-h-11 items-center gap-1 self-start text-[0.875rem] text-[#D9D4CA] hover:text-[#F2EFE8]"
          >
            <IconeVoltar className="h-4 w-4" /> Jornadas
          </Link>
          <span className="rotulo-ouro">
            {j.tipo === 'tema'
              ? 'Tema da vida'
              : j.tipo === 'trilha'
                ? 'Trilha de dias'
                : 'Jornada da igreja'}{' '}
            · {j.duracao} dias
          </span>
          <h1
            id="t-jornada"
            className="frase m-0 text-[clamp(2.75rem,8vw,4rem)] leading-[1.02] text-[#F2EFE8]"
          >
            {j.nome}
          </h1>
          <p className="m-0 text-[1.0625rem] leading-relaxed text-[#D9D4CA]">{j.descricao}</p>
        </div>
      </section>
      <div className="mx-auto max-w-3xl px-4 sm:px-10 md:mx-0 md:px-12">
        <PainelJornada id={j.id} />
      </div>
    </main>
  );
}
