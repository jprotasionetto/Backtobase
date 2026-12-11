'use client';

import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useRef } from 'react';
import { AvisoDaRota } from '@/components/app/AvisoSoPortugues';
import {
  Carregando,
  ErroComTentar,
  EsqueletoDePagina,
  FaixaOffline,
} from '@/components/app/Estados';
import { chaveDaRota, Navegacao } from '@/components/app/Navegacao';
import { PainelAudio } from '@/components/app/PainelAudio';
import { MiniPlayer } from '@/components/app/PlayerAudio';
import { Provedores } from '@/components/app/Provedores';
import { Rodape } from '@/components/app/Rodape';
import { ProvedorAudio } from '@/lib/audio';
import { EXIGIR_CADASTRO } from '@/lib/config';
import { useIdioma } from '@/lib/i18n';
import { useLeitor } from '@/lib/leitor';
import { decidirPorta } from '@/lib/porta';
import {
  destinoDoClique,
  encerrarTroca,
  iniciarTroca,
  lerTroca,
  ouvirTroca,
} from '@/lib/troca-de-pagina';

/**
 * Enquanto a página de destino não chega (primeira visita, rede lenta), mostra o esqueleto dela
 * com o título, em vez de deixar a tela anterior parada. A tela anterior fica guardada (só
 * escondida), então nada se perde se a troca não acontecer.
 *
 * O esqueleto já está montado e é ligado direto no DOM, sem estado do React: uma atualização de
 * estado no meio da troca faria o React recomeçar o desenho da página nova, e a troca das telas
 * pesadas ficava mais lenta do que sem esqueleto.
 */
function TrocaDePagina({ children }: { children: React.ReactNode }) {
  const caminho = usePathname();
  const { t } = useIdioma();
  const esqueleto = useRef<HTMLDivElement>(null);
  const pagina = useRef<HTMLDivElement>(null);
  const traduzir = useRef(t);
  traduzir.current = t;

  useEffect(() => {
    const aplicar = () => {
      const troca = lerTroca();
      const esperando = Boolean(troca?.visivel && troca.destino !== window.location.pathname);
      if (esqueleto.current) {
        const chave = esperando && troca ? chaveDaRota(troca.destino) : null;
        const titulo = esqueleto.current.querySelector('[data-titulo]');
        if (titulo) titulo.textContent = chave ? traduzir.current(chave) : '';
        esqueleto.current.hidden = !esperando;
      }
      if (pagina.current) pagina.current.style.display = esperando ? 'none' : '';
    };
    const aoClicar = (e: MouseEvent) => {
      const destino = destinoDoClique(e, window.location.origin, window.location.pathname);
      if (destino) iniciarTroca(destino);
    };
    document.addEventListener('click', aoClicar);
    const parar = ouvirTroca(aplicar);
    return () => {
      document.removeEventListener('click', aoClicar);
      parar();
    };
  }, []);
  // A rota mudou (ou a pessoa voltou pelo navegador): a troca acabou.
  useEffect(() => {
    encerrarTroca();
  }, [caminho]);

  return (
    <>
      <div ref={esqueleto} hidden>
        <EsqueletoDePagina />
      </div>
      <div ref={pagina} className="contents">
        {children}
      </div>
    </>
  );
}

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
      <TrocaDePagina>
        <AvisoDaRota />
        {children}
      </TrocaDePagina>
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
