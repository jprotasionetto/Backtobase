'use client';

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { Carregando } from '@/components/app/Estados';
import { Assinatura } from '@/components/marca/Logo';
import { SeletorIdioma } from '@/components/SeletorIdioma';
import { limparPedido, pedidoFeitoAqui } from '@/lib/acesso';
import { EXIGIR_CADASTRO } from '@/lib/config';
import { useIdioma } from '@/lib/i18n';
import { useLeitor } from '@/lib/leitor';
import { destinoDepoisDeEntrar, retornoSeguro } from '@/lib/porta';
import { CHAVE_RECUPERACAO, marcarNaAba } from '@/lib/senha';
import { supabase } from '@/lib/supabase';

const TIPOS = ['email', 'signup', 'magiclink', 'recovery', 'invite', 'email_change'] as const;
type TipoLink = (typeof TIPOS)[number];
const tipoDoLink = (v: string | null): TipoLink => TIPOS.find((x) => x === v) ?? 'email';

type Fase =
  | { nome: 'entrando' }
  /** Link aberto em navegador diferente do que pediu: confirma antes de gastar o link. */
  | { nome: 'confirmar' }
  | { nome: 'erro'; mensagem: string; motivo?: string };

/** Erro que o Supabase devolve na URL (na busca ou depois do #). */
function erroDaUrl(params: URLSearchParams): { codigo: string; descricao: string } | null {
  const doHash = new URLSearchParams(window.location.hash.replace(/^#/, ''));
  const pegar = (k: string) => params.get(k) ?? doHash.get(k) ?? '';
  if (!pegar('error') && !pegar('error_code')) return null;
  return {
    codigo: pegar('error_code') || pegar('error'),
    descricao: pegar('error_description').replace(/\+/g, ' '),
  };
}

/**
 * Retorno do login:
 *  - link do e-mail com `token_hash` e `type`: troca pela sessão com verifyOtp, em qualquer navegador;
 *  - `code` do Google, da Apple ou de um link antigo (PKCE): o cliente do Supabase troca sozinho,
 *    mas só no navegador que começou o login;
 *  - erro na URL: mostra o motivo de verdade, com o caminho para pedir um código.
 */
function Retorno() {
  const { pronto, sessao, perfil } = useLeitor();
  const router = useRouter();
  const params = useSearchParams();
  const { t } = useIdioma();
  const voltar = retornoSeguro(params.get('voltar'));
  const tokenHash = params.get('token_hash');
  const tipo = tipoDoLink(params.get('type'));
  const temCode = Boolean(params.get('code'));
  const [fase, setFase] = useState<Fase>({ nome: 'entrando' });
  // "Esqueci a senha": o link traz type=recovery (token_hash) ou a volta para /conta/senha (PKCE).
  const [recuperacao, setRecuperacao] = useState(
    tipo === 'recovery' || voltar.startsWith('/conta/senha'),
  );
  useEffect(() => {
    const { data } = supabase().auth.onAuthStateChange((evento) => {
      if (evento === 'PASSWORD_RECOVERY') setRecuperacao(true);
    });
    return () => data.subscription.unsubscribe();
  }, []);
  const comecou = useRef(false);

  const idConta = sessao?.user.id;
  const perfilDaConta = idConta && perfil?.id === idConta ? perfil : null;
  useEffect(() => {
    if (!pronto || !idConta || !perfilDaConta) return;
    limparPedido();
    if (recuperacao) {
      // Vai criar a senha nova antes de qualquer outra tela (mesmo sem cadastro concluído).
      marcarNaAba(CHAVE_RECUPERACAO, true);
      router.replace('/conta/senha');
      return;
    }
    router.replace(
      destinoDepoisDeEntrar(
        {
          exigirCadastro: EXIGIR_CADASTRO,
          cadastroConcluido: Boolean(perfilDaConta.cadastro_concluido_em),
          temPlano: Boolean(perfilDaConta.data_inicio),
        },
        voltar,
      ),
    );
  }, [pronto, idConta, perfilDaConta, router, voltar, recuperacao]);

  const entrarComLink = useCallback(async () => {
    if (!tokenHash) return;
    setFase({ nome: 'entrando' });
    const { error } = await supabase().auth.verifyOtp({ token_hash: tokenHash, type: tipo });
    if (!error) return; // a sessão chega pelo ProvedorLeitor e o efeito acima redireciona
    const vencido = error.code === 'otp_expired' || /expired|invalid/i.test(error.message);
    setFase({
      nome: 'erro',
      mensagem: vencido ? t('acesso.linkExpirado') : t('acesso.retornoErro'),
      ...(vencido ? {} : { motivo: error.message }),
    });
  }, [tokenHash, tipo, t]);

  useEffect(() => {
    if (comecou.current) return;
    comecou.current = true;
    void (async () => {
      const erro = erroDaUrl(params);
      if (erro) {
        const vencido = erro.codigo === 'otp_expired' || /expired|invalid/i.test(erro.descricao);
        setFase({
          nome: 'erro',
          mensagem: vencido ? t('acesso.linkExpirado') : t('acesso.retornoErro'),
          ...(!vencido && (erro.descricao || erro.codigo)
            ? { motivo: erro.descricao || erro.codigo }
            : {}),
        });
        return;
      }
      // Espera o cliente terminar de olhar a URL (troca do `code`, quando há).
      const { data } = await supabase().auth.getSession();
      if (data.session) return;
      if (tokenHash) {
        // No mesmo navegador que pediu o código, entra direto. Em outro, pede um toque:
        // assim um leitor automático de e-mail não gasta o link (e o código junto).
        if (pedidoFeitoAqui()) await entrarComLink();
        else setFase({ nome: 'confirmar' });
        return;
      }
      setFase({
        nome: 'erro',
        mensagem: temCode ? t('acesso.retornoOutroNavegador') : t('acesso.linkExpirado'),
      });
    })();
  }, [params, tokenHash, temCode, entrarComLink, t]);

  if (fase.nome === 'entrando') return <Carregando texto={t('acesso.entrando')} />;

  return (
    <main className="palco flex min-h-[100svh] flex-col px-4 pb-10 pt-[max(env(safe-area-inset-top),16px)]">
      <header className="flex items-center justify-between py-4">
        <Link href="/" className="text-ink">
          <Assinatura />
        </Link>
        <SeletorIdioma />
      </header>
      <div className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center">
        <p className="rotulo-ouro">{t('acesso.entrarRotulo')}</p>
        {fase.nome === 'confirmar' ? (
          <>
            <h1 className="mt-3 frase text-[2rem] leading-tight text-ink">
              {t('acesso.retornoConfirmarTitulo')}
            </h1>
            <p className="mt-3 text-ink-suave">{t('acesso.retornoConfirmarTexto')}</p>
            <button
              type="button"
              onClick={() => void entrarComLink()}
              className="botao-principal mt-8"
            >
              {t('acesso.retornoEntrarAqui')}
            </button>
          </>
        ) : (
          <>
            <h1 className="mt-3 frase text-[2rem] leading-tight text-ink">
              {t('acesso.retornoErro')}
            </h1>
            <div role="alert" className="mt-3">
              {fase.mensagem !== t('acesso.retornoErro') && (
                <p className="text-ink">{fase.mensagem}</p>
              )}
              {fase.motivo && (
                <p className="mt-2 text-[0.875rem] text-ink-muted">
                  {t('acesso.retornoMotivo', { motivo: fase.motivo })}
                </p>
              )}
            </div>
            <p className="mt-3 text-[0.9375rem] text-ink-suave">{t('acesso.retornoDicaCodigo')}</p>
            <Link
              href={voltar === '/hoje' ? '/entrar' : `/entrar?voltar=${encodeURIComponent(voltar)}`}
              className="botao-principal mt-8"
            >
              {t('acesso.pedirCodigo')}
            </Link>
          </>
        )}
      </div>
    </main>
  );
}

export default function PaginaRetorno() {
  return (
    <Suspense>
      <Retorno />
    </Suspense>
  );
}
