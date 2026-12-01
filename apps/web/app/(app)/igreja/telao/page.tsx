'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { Carregando } from '@/components/app/Estados';
import { Simbolo } from '@/components/marca/Logo';
import { api } from '@/lib/igreja';
import { useLeitor } from '@/lib/leitor';

const MES = new Intl.DateTimeFormat('pt-BR', { month: 'long', year: 'numeric' });

/** Tela para projetar no culto: só o total de capítulos lidos pela igreja no mês. */
export default function Telao() {
  const { pronto, local } = useLeitor();
  const [c, setC] = useState<Awaited<ReturnType<typeof api.contador>> | undefined>(undefined);
  useEffect(() => {
    if (!pronto) return;
    if (local) return setC(null);
    const ler = () =>
      void api
        .contador()
        .then(setC)
        .catch(() => setC(null));
    ler();
    const t = setInterval(ler, 60_000);
    return () => clearInterval(t);
  }, [pronto, local]);
  if (c === undefined) return <Carregando />;
  if (!c)
    return (
      <main className="mx-auto max-w-2xl px-4 pb-16 pt-[max(env(safe-area-inset-top),32px)] sm:px-10">
        <h1 className="frase text-[2rem] text-ink">Telão da igreja</h1>
        <p className="mt-3 text-ink-muted">
          Entre na sua igreja para abrir o telão.{' '}
          <Link href="/igreja" className="text-ink underline underline-offset-4">
            Minha igreja
          </Link>
        </p>
      </main>
    );
  return (
    <main className="fixed inset-0 z-50 flex flex-col items-center justify-center gap-[3vh] bg-[#0A0A0A] p-8 text-center text-[#F2EFE8]">
      <Link
        href="/igreja"
        className="absolute left-5 top-5 min-h-11 content-center text-[0.875rem] text-[#B9B4AA] hover:text-[#F2EFE8]"
      >
        Fechar
      </Link>
      <Simbolo sempreEscuro altura={56} />
      <h1 className="rotulo-ouro m-0 text-[clamp(0.75rem,1.4vw,1.25rem)]">
        {c.igreja} · {MES.format(new Date())}
      </h1>
      <p className="frase m-0 text-[clamp(6rem,26vw,22rem)] leading-[0.9]" aria-live="polite">
        {c.capitulos_mes.toLocaleString('pt-BR')}
      </p>
      <p className="m-0 text-[clamp(1.25rem,3.2vw,3rem)] text-[#D9D4CA]">
        {c.capitulos_mes === 1 ? 'capítulo lido' : 'capítulos lidos'} pela igreja neste mês
      </p>
      <p className="m-0 text-[clamp(0.8125rem,1.2vw,1.125rem)] text-[#B9B4AA]">
        Volte à Base. Um dia de cada vez.
      </p>
    </main>
  );
}
