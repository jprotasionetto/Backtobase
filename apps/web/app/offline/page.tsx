import Link from 'next/link';
import { Rodape } from '@/components/app/Rodape';

export default function Offline() {
  return (
    <>
      <main className="mx-auto flex min-h-[100svh] max-w-md flex-col justify-center px-4">
        <p className="sobrelinha text-info">Sem conexão</p>
        <h1 className="mt-3 font-ui text-h2 font-extrabold">
          Esta tela ainda não foi guardada no aparelho.
        </h1>
        <p className="mt-3 text-ink-muted">
          Os livros que você já abriu continuam disponíveis. Quando a internet voltar, tudo
          sincroniza.
        </p>
        <Link href="/inicio" className="botao-principal mt-8 self-start">
          Voltar para o início
        </Link>
      </main>
      <Rodape />
    </>
  );
}
