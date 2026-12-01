'use client';

import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { AvisoDaRota } from '@/components/app/AvisoSoPortugues';
import { Carregando, ErroComTentar, FaixaOffline } from '@/components/app/Estados';
import { Navegacao } from '@/components/app/Navegacao';
import { PainelAudio } from '@/components/app/PainelAudio';
import { MiniPlayer } from '@/components/app/PlayerAudio';
import { Provedores } from '@/components/app/Provedores';
import { Rodape } from '@/components/app/Rodape';
import { ProvedorAudio } from '@/lib/audio';
import { useLeitor } from '@/lib/leitor';

function Guarda({ children }: { children: React.ReactNode }) {
  const { pronto, perfil, erro, online, recarregar } = useLeitor();
  const router = useRouter();
  useEffect(() => {
    // Sem login também funciona: o progresso fica no aparelho. Só falta escolher a data de início.
    if (pronto && perfil && !perfil.data_inicio) router.replace('/boas-vindas');
  }, [pronto, perfil, router]);

  if (!pronto || !perfil?.data_inicio) return <Carregando />;
  if (erro && !perfil)
    return (
      <div className="p-4 pt-16">
        <ErroComTentar mensagem={erro} aoTentar={() => void recarregar()} />
      </div>
    );
  return (
    <>
      {!online && <FaixaOffline />}
      <AvisoDaRota />
      {children}
    </>
  );
}

export default function LayoutApp({ children }: { children: React.ReactNode }) {
  return (
    <Provedores>
      <ProvedorAudio>
        <Navegacao />
        <div className="min-h-[100svh] pb-[calc(76px+env(safe-area-inset-bottom))] md:pb-0 md:pl-[264px]">
          <Guarda>{children}</Guarda>
          <Rodape />
        </div>
        <MiniPlayer />
        <PainelAudio />
      </ProvedorAudio>
    </Provedores>
  );
}
