import Image from 'next/image';
import Link from 'next/link';
import { arte } from '@/lib/arte';
import { emBreve, type Jornada } from '@/lib/jornadas';

export const imagemDa = (j: Jornada) =>
  j.imagem.startsWith('/')
    ? { src: j.imagem, alt: j.alt ?? '' }
    : { src: arte(j.imagem).arquivo, alt: j.alt ?? arte(j.imagem).alt };

function SeloEmBreve() {
  return (
    <span className="rounded-full border border-[var(--btb-gold)] bg-[rgb(10_10_10/0.6)] px-2.5 py-0.5 text-[0.6875rem] font-semibold text-[#D4A857]">
      Em breve
    </span>
  );
}

/** Card de tema da vida: imagem inteira com o nome por cima. */
export function CardTema({ j }: { j: Jornada }) {
  const img = imagemDa(j);
  return (
    <Link
      href={`/jornadas/${j.id}`}
      className="group relative flex h-[220px] items-end overflow-hidden rounded-[18px]"
    >
      <Image
        src={img.src}
        alt={img.alt}
        fill
        sizes="(min-width: 1024px) 30vw, 100vw"
        className="object-cover transition-transform duration-700 group-hover:scale-[1.03] motion-reduce:transition-none"
      />
      <span
        aria-hidden
        className="absolute inset-0 bg-[linear-gradient(0deg,rgb(10_10_10/0.92)_12%,rgb(10_10_10/0)_70%)]"
      />
      {emBreve(j) && (
        <span className="absolute right-4 top-4">
          <SeloEmBreve />
        </span>
      )}
      <span className="relative flex flex-col gap-1 p-5">
        <span className="frase text-[1.875rem] leading-none text-[#F2EFE8]">{j.nome}</span>
        <span className="text-[0.8125rem] text-[#D9D4CA]">{j.detalhe}</span>
      </span>
    </Link>
  );
}

/** Card de trilha de dias: imagem, selo, nome e duração. */
export function CardTrilha({ j }: { j: Jornada }) {
  const img = imagemDa(j);
  const guiada = j.selo?.startsWith('Jornada guiada');
  return (
    <Link
      href={`/jornadas/${j.id}`}
      className="cartao group flex flex-col gap-3 rounded-[18px] p-3 transition-colors hover:border-ink-muted"
    >
      <span className="relative block h-40 overflow-hidden rounded-sm">
        <Image
          src={img.src}
          alt={img.alt}
          fill
          sizes="(min-width: 1024px) 24vw, 100vw"
          className="object-cover"
        />
        {emBreve(j) && (
          <span className="absolute right-3 top-3">
            <SeloEmBreve />
          </span>
        )}
      </span>
      {j.selo && (
        <span
          className={`mx-1.5 self-start rounded-full px-2.5 py-1 text-[0.6875rem] font-semibold ${guiada ? 'bg-[rgb(212_168_87/0.16)] text-ouro' : 'bg-[#1E1E1E] text-ink-suave'}`}
        >
          {j.selo}
        </span>
      )}
      <span className="frase px-1.5 text-[1.625rem] leading-tight text-ink">{j.nome}</span>
      <span className="px-1.5 pb-2 text-[0.875rem] text-ink-muted">{j.detalhe}</span>
    </Link>
  );
}
