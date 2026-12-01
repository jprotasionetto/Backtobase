'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { CampoSenha } from '@/components/acesso/CampoSenha';
import { Carregando } from '@/components/app/Estados';
import { Assinatura } from '@/components/marca/Logo';
import { SeletorIdioma } from '@/components/SeletorIdioma';
import { EXIGIR_CADASTRO } from '@/lib/config';
import { useIdioma } from '@/lib/i18n';
import { useLeitor } from '@/lib/leitor';
import { destinoDepoisDeEntrar } from '@/lib/porta';
import {
  CHAVE_ERRO_SENHA,
  CHAVE_RECUPERACAO,
  CHAVE_SENHA_SALVA,
  erroSenha,
  marcadoNaAba,
  marcarNaAba,
  mensagemErroSalvarSenha,
  precisaEntrarDeNovo,
} from '@/lib/senha';
import { supabase } from '@/lib/supabase';

const ENTRAR = '/entrar?voltar=%2Fconta%2Fsenha';

/**
 * Criar ou trocar a senha da conta (opcional: o código por e-mail continua valendo).
 * Fica fora da porta do app de propósito: quem chega pelo link de "esqueci a senha" precisa
 * abrir esta tela mesmo sem ter concluído o cadastro. Só exige sessão.
 */
export default function PaginaSenha() {
  const { pronto, sessao, perfil } = useLeitor();
  const router = useRouter();
  const { t } = useIdioma();
  const [senha, setSenha] = useState('');
  const [confirmar, setConfirmar] = useState('');
  const [erros, setErros] = useState<{ senha?: string; confirmar?: string }>({});
  const [erroGeral, setErroGeral] = useState('');
  const [salvando, setSalvando] = useState(false);
  const [recuperacao, setRecuperacao] = useState(false);
  const campoSenha = useRef<HTMLInputElement>(null);
  const campoConfirmar = useRef<HTMLInputElement>(null);
  const saindo = useRef(false);

  useEffect(() => setRecuperacao(marcadoNaAba(CHAVE_RECUPERACAO)), []);

  const idConta = sessao?.user.id;
  useEffect(() => {
    if (pronto && !idConta && !saindo.current) router.replace(ENTRAR);
  }, [pronto, idConta, router]);

  if (!pronto || !idConta) return <Carregando />;

  const temSenha = sessao.user.user_metadata.tem_senha === true;
  const perfilDaConta = perfil?.id === idConta ? perfil : null;

  async function salvar(e: React.FormEvent) {
    e.preventDefault();
    setErroGeral('');
    const novos: typeof erros = {};
    const regra = erroSenha(senha);
    if (regra) novos.senha = t(CHAVE_ERRO_SENHA[regra]);
    else if (confirmar !== senha) novos.confirmar = t('acesso.erroSenhaDiferente');
    setErros(novos);
    if (novos.senha) return campoSenha.current?.focus();
    if (novos.confirmar) return campoConfirmar.current?.focus();

    setSalvando(true);
    const { error } = await supabase().auth.updateUser({
      password: senha,
      data: { tem_senha: true },
    });
    if (error) {
      if (precisaEntrarDeNovo(error)) {
        // Sessão antiga: sai e pede para entrar de novo, voltando para cá.
        saindo.current = true;
        await supabase()
          .auth.signOut()
          .catch(() => undefined);
        router.replace(`${ENTRAR}&motivo=senha`);
        return;
      }
      setSalvando(false);
      const mensagem = mensagemErroSalvarSenha(error, t, navigator.onLine);
      if (mensagem === t('acesso.erroSenhaFraca') || mensagem === t('acesso.erroSenhaIgual')) {
        setErros({ senha: mensagem });
        campoSenha.current?.focus();
      } else setErroGeral(mensagem);
      return;
    }
    marcarNaAba(CHAVE_RECUPERACAO, false);
    marcarNaAba(CHAVE_SENHA_SALVA, true);
    saindo.current = true;
    // Depois da senha, o destino normal: o cadastro, se ainda faltar; senão a Conta.
    router.replace(
      destinoDepoisDeEntrar(
        {
          exigirCadastro: EXIGIR_CADASTRO,
          cadastroConcluido: Boolean(perfilDaConta?.cadastro_concluido_em),
          temPlano: Boolean(perfilDaConta?.data_inicio),
        },
        '/conta',
      ),
    );
  }

  return (
    <main className="palco flex min-h-[100svh] flex-col px-4 pb-10 pt-[max(env(safe-area-inset-top),16px)]">
      <header className="flex items-center justify-between py-4">
        <Link href="/" className="text-ink">
          <Assinatura />
        </Link>
        <SeletorIdioma />
      </header>
      <div className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center">
        <p className="rotulo-ouro">{t('acesso.senhaRotulo')}</p>
        <h1 className="mt-3 frase text-[2rem] leading-tight text-ink">
          {recuperacao
            ? t('acesso.senhaRecuperarTitulo')
            : temSenha
              ? t('acesso.senhaTrocarTitulo')
              : t('acesso.senhaDefinirTitulo')}
        </h1>
        <p className="mt-2 text-[0.9375rem] text-ink-muted">
          {recuperacao ? t('acesso.senhaRecuperarTexto') : t('acesso.senhaDefinirTexto')}
        </p>
        <form noValidate onSubmit={salvar} className="mt-8 flex flex-col gap-5">
          {/* Ajuda o gerenciador de senhas a ligar a senha ao e-mail certo. */}
          <input
            type="email"
            name="email"
            autoComplete="username"
            value={sessao.user.email ?? ''}
            readOnly
            hidden
          />
          <CampoSenha
            id="nova-senha"
            rotulo={t('acesso.novaSenha')}
            valor={senha}
            aoMudar={(v) => {
              setSenha(v);
              if (erros.senha) setErros({});
            }}
            autoComplete="new-password"
            erro={erros.senha}
            dica={t('acesso.senhaRegra')}
            desligado={salvando}
            referencia={campoSenha}
          />
          <CampoSenha
            id="confirmar-senha"
            rotulo={t('acesso.confirmarSenha')}
            valor={confirmar}
            aoMudar={(v) => {
              setConfirmar(v);
              if (erros.confirmar) setErros({});
            }}
            autoComplete="new-password"
            erro={erros.confirmar}
            desligado={salvando}
            referencia={campoConfirmar}
          />
          {erroGeral && (
            <p role="alert" className="text-[0.9375rem] font-semibold text-ink">
              {erroGeral}
            </p>
          )}
          <button type="submit" disabled={salvando} className="botao-principal disabled:opacity-60">
            {salvando ? t('comum.salvando') : t('acesso.salvarSenha')}
          </button>
        </form>
        {!recuperacao && (
          <Link
            href="/conta"
            className="mt-4 inline-block min-h-11 content-center text-[0.9375rem] font-semibold text-ink underline underline-offset-4"
          >
            {t('acesso.voltarParaConta')}
          </Link>
        )}
      </div>
    </main>
  );
}
