'use client';

import { usePathname, useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { Carregando, ErroComTentar, FaixaOffline } from '@/components/app/Estados';
import { Navegacao } from '@/components/app/Navegacao';
import { Provedores } from '@/components/app/Provedores';
import { Rodape } from '@/components/app/Rodape';
import { useLeitor } from '@/lib/leitor';

function Guarda({ children }: { children: React.ReactNode }) {
  const { pronto, sessao, perfil, erro, online, recarregar } = useLeitor();
  const router = useRouter();
  const rota = usePathname();
  useEffect(() => {
    if (!pronto) return;
    if (!sessao) router.replace(`/entrar?voltar=${encodeURIComponent(rota)}`);
    else if (perfil && !perfil.data_inicio) router.replace('/boas-vindas');
  }, [pronto, sessao, perfil, router, rota]);

  if (!pronto || !sessao) return <Carregando />;
  if (erro && !perfil)
    return (
      <div className="p-4 pt-16">
        <ErroComTentar mensagem={erro} aoTentar={() => void recarregar()} />
      </div>
    );
  return (
    <>
      {!online && <FaixaOffline />}
      {children}
    </>
  );
}

export default function LayoutApp({ children }: { children: React.ReactNode }) {
  return (
    <Provedores>
      <Navegacao />
      <div className="min-h-[100svh] pb-[calc(76px+env(safe-area-inset-bottom))] md:pb-0 md:pl-60">
        <Guarda>{children}</Guarda>
        <Rodape />
      </div>
    </Provedores>
  );
}
