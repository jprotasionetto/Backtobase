'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useState } from 'react';
import { Carregando, ErroComTentar } from '@/components/app/Estados';
import { useLeitor } from '@/lib/leitor';

/** Retorno do link mágico e do Google: o cliente troca o código pela sessão (PKCE). */
function Retorno() {
  const { pronto, sessao, perfil } = useLeitor();
  const router = useRouter();
  const params = useSearchParams();
  const voltar = params.get('voltar') ?? '/inicio';
  const [demorou, setDemorou] = useState(false);

  useEffect(() => {
    if (!pronto || !sessao) return;
    if (perfil && !perfil.data_inicio) router.replace('/boas-vindas');
    else if (perfil) router.replace(voltar.startsWith('/') ? voltar : '/inicio');
  }, [pronto, sessao, perfil, router, voltar]);

  useEffect(() => {
    const t = setTimeout(() => setDemorou(true), 10_000);
    return () => clearTimeout(t);
  }, []);

  if (params.get('error') || demorou) {
    return (
      <main className="p-4 pt-24">
        <ErroComTentar
          mensagem="O link de acesso expirou ou já foi usado. Peça um novo."
          aoTentar={() => router.replace('/entrar')}
        />
      </main>
    );
  }
  return <Carregando texto="Entrando…" />;
}

export default function PaginaRetorno() {
  return (
    <Suspense>
      <Retorno />
    </Suspense>
  );
}
