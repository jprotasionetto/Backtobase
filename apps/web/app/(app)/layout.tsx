'use client';

import { usePathname, useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { AvisoDaRota } from '@/components/app/AvisoSoPortugues';
import { Carregando, ErroComTentar, FaixaOffline } from '@/components/app/Estados';
import { Navegacao } from '@/components/app/Navegacao';
import { PainelAudio } from '@/components/app/PainelAudio';
import { MiniPlayer } from '@/components/app/PlayerAudio';
import { Provedores } from '@/components/app/Provedores';
import { Rodape } from '@/components/app/Rodape';
import { ProvedorAudio } from '@/lib/audio';
import { EXIGIR_CADASTRO } from '@/lib/config';
import { useLeitor } from '@/lib/leitor';
import { decidirPorta } from '@/lib/porta';

function Guarda({ children }: { children: React.ReactNode }) {
  const { pronto, perfil, sessao, erro, online, recarregar } = useLeitor();
  const router = useRouter();
  const caminho = usePathname();

  const idConta = sessao?.user.id;
  // Logo depois de entrar, o perfil na memória ainda pode ser o do aparelho: espera o da conta.
  const carregandoConta = Boolean(idConta && perfil && perfil.id !== idConta);
  const falhou = Boolean(erro && idConta && !perfil);
  const situacao =
    pronto && !carregandoConta && !falhou
      ? {
          exigirCadastro: EXIGIR_CADASTRO,
          temSessao: Boolean(idConta),
          cadastroConcluido: Boolean(idConta && perfil?.cadastro_concluido_em),
          temPlano: Boolean(perfil?.data_inicio),
        }
      : null;
  const decisao = situacao ? decidirPorta({ ...situacao, rota: caminho }) : null;
  const acao = decisao?.acao;
  const { exigirCadastro, temSessao, cadastroConcluido, temPlano } = situacao ?? {};

  useEffect(() => {
    if (acao !== 'ir' || exigirCadastro === undefined) return;
    // Refaz a conta com a busca da URL, para a pessoa voltar exatamente para onde ia.
    const d = decidirPorta({
      exigirCadastro,
      temSessao: Boolean(temSessao),
      cadastroConcluido: Boolean(cadastroConcluido),
      temPlano: Boolean(temPlano),
      rota: `${caminho}${window.location.search}`,
    });
    if (d.acao === 'ir') router.replace(d.destino);
  }, [acao, exigirCadastro, temSessao, cadastroConcluido, temPlano, caminho, router]);

  if (falhou)
    return (
      <div className="p-4 pt-16">
        <ErroComTentar mensagem={erro ?? ''} aoTentar={() => void recarregar()} />
      </div>
    );
  if (acao !== 'entrar' && acao !== 'aberta') return <Carregando />;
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
