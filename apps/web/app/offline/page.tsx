import Link from 'next/link';
import { Rodape } from '@/components/app/Rodape';
import { FaixaIdioma } from '@/components/SeletorIdioma';
import { T } from '@/lib/i18n';

export default function Offline() {
  return (
    <>
      <FaixaIdioma className="absolute inset-x-0 top-0" />
      <main className="mx-auto flex min-h-[100svh] max-w-md flex-col justify-center px-4">
        <p className="sobrelinha text-info">
          <T c="comum.offlineRotulo" />
        </p>
        <h1 className="mt-3 frase text-[2rem] leading-tight">
          <T c="comum.offlineTitulo" />
        </h1>
        <p className="mt-3 text-ink-muted">
          <T c="comum.offlineTexto" />
        </p>
        <Link href="/hoje" className="botao-principal mt-8 self-start">
          <T c="comum.offlineVoltar" />
        </Link>
      </main>
      <Rodape />
    </>
  );
}
