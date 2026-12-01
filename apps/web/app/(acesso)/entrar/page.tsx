'use client';

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useRef, useState } from 'react';
import { BotaoApple, BotaoGoogle } from '@/components/acesso/BotoesProvedor';
import { CampoSenha } from '@/components/acesso/CampoSenha';
import { Assinatura } from '@/components/marca/Logo';
import { SeletorIdioma } from '@/components/SeletorIdioma';
import {
  DIGITOS_CODIGO,
  ESPERA_REENVIO_S,
  limparCodigo,
  limparPedido,
  marcarPedido,
  mensagemErroAuth,
} from '@/lib/acesso';
import { EXIGIR_CADASTRO, LOGIN_APPLE, LOGIN_GOOGLE } from '@/lib/config';
import { useIdioma } from '@/lib/i18n';
import { useLeitor } from '@/lib/leitor';
import { destinoDepoisDeEntrar, retornoSeguro } from '@/lib/porta';
import { mensagemErroEntrarSenha } from '@/lib/senha';
import { supabase } from '@/lib/supabase';

type Etapa = 'email' | 'codigo' | 'senha' | 'recuperar' | 'recuperado';
type Estado = 'livre' | 'enviando' | 'verificando' | 'entrando';

/** Lembra, neste aparelho, se a pessoa entrou com senha da última vez (só o jeito, nunca o e-mail). */
const CHAVE_JEITO = 'bb-entrada';
function guardarJeito(jeito: 'senha' | 'codigo') {
  try {
    localStorage.setItem(CHAVE_JEITO, jeito);
  } catch {
    /* modo privado */
  }
}

function Entrar() {
  const { pronto, sessao, perfil } = useLeitor();
  const router = useRouter();
  const { t } = useIdioma();
  const params = useSearchParams();
  const voltar = retornoSeguro(params.get('voltar'));
  const pedeDeNovo = params.get('motivo') === 'senha';
  const [etapa, setEtapa] = useState<Etapa>('email');
  const [email, setEmail] = useState('');
  const [codigo, setCodigo] = useState('');
  const [senha, setSenha] = useState('');
  const [estado, setEstado] = useState<Estado>('livre');
  const [erro, setErro] = useState('');
  const [aviso, setAviso] = useState('');
  const [enviadoEm, setEnviadoEm] = useState(0);
  const [restante, setRestante] = useState(0);
  const campoCodigo = useRef<HTMLInputElement>(null);
  const campoEmail = useRef<HTMLInputElement>(null);
  const campoSenha = useRef<HTMLInputElement>(null);

  // Quem entrou com senha da última vez já encontra o formulário de senha.
  useEffect(() => {
    try {
      if (localStorage.getItem(CHAVE_JEITO) === 'senha') setEtapa('senha');
    } catch {
      /* modo privado */
    }
  }, []);

  // Já entrou: segue para o cadastro (primeiro acesso) ou para onde ia.
  const idConta = sessao?.user.id;
  const perfilDaConta = idConta && perfil?.id === idConta ? perfil : null;
  useEffect(() => {
    if (!pronto || !idConta || !perfilDaConta) return;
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
  }, [pronto, idConta, perfilDaConta, router, voltar]);

  // Contagem para reenviar (código ou link de senha).
  useEffect(() => {
    if (!enviadoEm) return;
    const atualizar = () =>
      setRestante(Math.max(0, ESPERA_REENVIO_S - Math.floor((Date.now() - enviadoEm) / 1000)));
    atualizar();
    const id = setInterval(atualizar, 500);
    return () => clearInterval(id);
  }, [enviadoEm]);

  useEffect(() => {
    if (etapa === 'codigo') campoCodigo.current?.focus();
  }, [etapa]);

  const retorno = (destino = voltar) =>
    `${window.location.origin}/auth/callback?voltar=${encodeURIComponent(destino)}`;

  function irPara(nova: Etapa) {
    setEtapa(nova);
    setCodigo('');
    setSenha('');
    setErro('');
    setAviso('');
    if (nova !== 'codigo' && nova !== 'recuperado')
      setTimeout(() => campoEmail.current?.focus(), 0);
  }

  /** O e-mail é o mesmo campo nos três formulários: confere antes de qualquer pedido. */
  function emailValido(): boolean {
    if (campoEmail.current && !campoEmail.current.checkValidity()) {
      setErro(t('acesso.erroEmailInvalido'));
      campoEmail.current.focus();
      return false;
    }
    return true;
  }

  async function pedirCodigo(reenvio: boolean) {
    if (!reenvio && !emailValido()) return;
    setErro('');
    setAviso('');
    setEstado('enviando');
    const { error } = await supabase().auth.signInWithOtp({
      email: email.trim(),
      options: { emailRedirectTo: retorno(), shouldCreateUser: true },
    });
    setEstado('livre');
    if (error) {
      setErro(mensagemErroAuth(error, t, 'enviar', navigator.onLine));
      return;
    }
    marcarPedido();
    setEnviadoEm(Date.now());
    setCodigo('');
    setEtapa('codigo');
    if (reenvio) setAviso(t('acesso.codigoReenviado'));
    campoCodigo.current?.focus();
  }

  async function verificar(valor: string) {
    if (estado === 'verificando' || estado === 'entrando') return;
    if (valor.length < DIGITOS_CODIGO) {
      setErro(t('acesso.erroCodigoIncompleto'));
      campoCodigo.current?.focus();
      return;
    }
    setErro('');
    setAviso('');
    setEstado('verificando');
    const { error } = await supabase().auth.verifyOtp({
      email: email.trim(),
      token: valor,
      type: 'email',
    });
    if (error) {
      setEstado('livre');
      setErro(mensagemErroAuth(error, t, 'verificar', navigator.onLine));
      setCodigo('');
      campoCodigo.current?.focus();
      return;
    }
    limparPedido();
    guardarJeito('codigo');
    // A sessão chega pelo ProvedorLeitor; o efeito lá em cima leva a pessoa adiante.
    setEstado('entrando');
  }

  async function entrarComSenha() {
    if (!emailValido()) return;
    if (!senha) {
      setErro(t('acesso.erroSenhaVazia'));
      campoSenha.current?.focus();
      return;
    }
    setErro('');
    setEstado('verificando');
    const { error } = await supabase().auth.signInWithPassword({
      email: email.trim(),
      password: senha,
    });
    if (error) {
      setEstado('livre');
      setErro(mensagemErroEntrarSenha(error, t, navigator.onLine));
      campoSenha.current?.focus();
      return;
    }
    guardarJeito('senha');
    setEstado('entrando');
  }

  async function pedirLinkDaSenha(reenvio: boolean) {
    if (!reenvio && !emailValido()) return;
    setErro('');
    setAviso('');
    setEstado('enviando');
    const { error } = await supabase().auth.resetPasswordForEmail(email.trim(), {
      redirectTo: retorno('/conta/senha'),
    });
    setEstado('livre');
    if (error) {
      // Só erros que não dizem nada sobre a conta (limite de envios, rede, e-mail malformado).
      const mensagem = mensagemErroAuth(error, t, 'enviar', navigator.onLine);
      setErro(mensagem === t('acesso.erroEnviar') ? t('acesso.erroRecuperar') : mensagem);
      return;
    }
    marcarPedido();
    setEnviadoEm(Date.now());
    setEtapa('recuperado');
    if (reenvio) setAviso(t('acesso.linkReenviado'));
  }

  async function entrarCom(provedor: 'google' | 'apple') {
    setErro('');
    const { error } = await supabase().auth.signInWithOAuth({
      provider: provedor,
      options: { redirectTo: retorno() },
    });
    if (error) setErro(t(provedor === 'google' ? 'acesso.erroGoogle' : 'acesso.erroApple'));
  }

  const ocupado = estado !== 'livre';
  const temProvedor = LOGIN_GOOGLE || LOGIN_APPLE;
  const campo =
    'min-h-12 rounded-sm border border-line bg-surface px-4 text-ink placeholder:text-ink-muted';
  const elo = 'min-h-11 text-[0.9375rem] font-semibold text-ink underline underline-offset-4';

  const campoDoEmail = (
    <>
      <label htmlFor="email" className="text-[0.9375rem] font-semibold text-ink">
        {t('acesso.seuEmail')}
      </label>
      <input
        ref={campoEmail}
        id="email"
        name="email"
        type="email"
        required
        autoComplete={etapa === 'senha' ? 'username' : 'email'}
        inputMode="email"
        value={email}
        onChange={(e) => {
          setEmail(e.target.value);
          if (erro) setErro('');
        }}
        placeholder={t('acesso.emailExemplo')}
        aria-describedby={etapa === 'email' ? 'texto-entrar' : undefined}
        className={campo}
      />
    </>
  );
  const alerta = erro && (
    <p id="erro-acesso" role="alert" className="mt-4 text-[0.9375rem] text-ink">
      {erro}
    </p>
  );
  const reenvio = (aoReenviar: () => void, rotulo: 'codigo' | 'link') => (
    <button
      type="button"
      disabled={restante > 0 || ocupado}
      onClick={aoReenviar}
      className={`${elo} text-left disabled:text-ink-muted disabled:no-underline`}
    >
      {restante > 0
        ? t(rotulo === 'codigo' ? 'acesso.reenviarEm' : 'acesso.reenviarLinkEm', { n: restante })
        : estado === 'enviando'
          ? t('acesso.enviando')
          : t(rotulo === 'codigo' ? 'acesso.reenviar' : 'acesso.reenviarLink')}
    </button>
  );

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

        {etapa === 'codigo' && (
          <>
            <h1 className="mt-3 frase text-[2rem] leading-tight text-ink">
              {t('acesso.codigoTitulo')}
            </h1>
            <p className="mt-3 font-semibold text-ink" data-teste="codigo-enviado">
              {t('acesso.codigoEnviado', { email: email.trim() })}
            </p>
            <p className="mt-1 text-[0.9375rem] text-ink-muted">{t('acesso.codigoTexto')}</p>
            <form
              noValidate
              onSubmit={(e) => {
                e.preventDefault();
                void verificar(codigo);
              }}
              className="mt-8 flex flex-col gap-3"
            >
              <label htmlFor="codigo" className="text-[0.9375rem] font-semibold text-ink">
                {t('acesso.codigoRotulo')}
              </label>
              <input
                ref={campoCodigo}
                id="codigo"
                name="codigo"
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                pattern="[0-9]*"
                enterKeyHint="done"
                spellCheck={false}
                value={codigo}
                disabled={estado === 'verificando' || estado === 'entrando'}
                aria-invalid={erro ? true : undefined}
                aria-describedby={erro ? 'erro-acesso' : undefined}
                onChange={(e) => {
                  const v = limparCodigo(e.target.value);
                  setCodigo(v);
                  if (erro) setErro('');
                  if (v.length === DIGITOS_CODIGO) void verificar(v);
                }}
                placeholder={'0'.repeat(DIGITOS_CODIGO)}
                className={`${campo} text-center font-ui text-[1.75rem] font-semibold tracking-[0.4em] placeholder:tracking-[0.4em] placeholder:opacity-40`}
              />
              <button
                type="submit"
                disabled={estado === 'verificando' || estado === 'entrando'}
                className="botao-principal mt-1 disabled:opacity-60"
              >
                {estado === 'verificando'
                  ? t('acesso.verificando')
                  : estado === 'entrando'
                    ? t('acesso.entrando')
                    : t('acesso.verificar')}
              </button>
            </form>
            {alerta}
            <p role="status" className="mt-4 text-[0.9375rem] text-ink-suave empty:hidden">
              {aviso}
            </p>
            <div className="mt-4 flex flex-wrap items-center justify-between gap-x-6 gap-y-1">
              {reenvio(() => void pedirCodigo(true), 'codigo')}
              <button type="button" onClick={() => irPara('email')} className={elo}>
                {t('acesso.trocarEmail')}
              </button>
            </div>
          </>
        )}

        {etapa === 'recuperado' && (
          <>
            <h1 className="mt-3 frase text-[2rem] leading-tight text-ink">
              {t('acesso.recuperarEnviadoTitulo')}
            </h1>
            <p className="mt-3 font-semibold text-ink" data-teste="link-enviado">
              {t('acesso.recuperarEnviado', { email: email.trim() })}
            </p>
            <p className="mt-1 text-[0.9375rem] text-ink-muted">
              {t('acesso.recuperarEnviadoTexto')}
            </p>
            {alerta}
            <p role="status" className="mt-4 text-[0.9375rem] text-ink-suave empty:hidden">
              {aviso}
            </p>
            <div className="mt-6 flex flex-wrap items-center justify-between gap-x-6 gap-y-1">
              {reenvio(() => void pedirLinkDaSenha(true), 'link')}
              <button type="button" onClick={() => irPara('email')} className={elo}>
                {t('acesso.entrarComCodigo')}
              </button>
            </div>
          </>
        )}

        {etapa === 'recuperar' && (
          <>
            <h1 className="mt-3 frase text-[2rem] leading-tight text-ink">
              {t('acesso.recuperarTitulo')}
            </h1>
            <p className="mt-2 text-[0.9375rem] text-ink-muted">{t('acesso.recuperarTexto')}</p>
            <form
              noValidate
              onSubmit={(e) => {
                e.preventDefault();
                void pedirLinkDaSenha(false);
              }}
              className="mt-8 flex flex-col gap-3"
            >
              {campoDoEmail}
              <button
                type="submit"
                disabled={ocupado}
                className="botao-principal mt-1 disabled:opacity-60"
              >
                {estado === 'enviando' ? t('acesso.enviando') : t('acesso.recuperarBotao')}
              </button>
            </form>
            {alerta}
            <div className="mt-4 flex flex-wrap items-center justify-between gap-x-6 gap-y-1">
              <button type="button" onClick={() => irPara('senha')} className={elo}>
                {t('acesso.entrarComSenha')}
              </button>
              <button type="button" onClick={() => irPara('email')} className={elo}>
                {t('acesso.entrarComCodigo')}
              </button>
            </div>
          </>
        )}

        {etapa === 'senha' && (
          <>
            <h1 className="mt-3 frase text-[2rem] leading-tight text-ink">
              {t('acesso.senhaTitulo')}
            </h1>
            <form
              noValidate
              onSubmit={(e) => {
                e.preventDefault();
                void entrarComSenha();
              }}
              className="mt-8 flex flex-col gap-3"
            >
              {campoDoEmail}
              <CampoSenha
                id="senha"
                rotulo={t('acesso.senha')}
                valor={senha}
                aoMudar={(v) => {
                  setSenha(v);
                  if (erro) setErro('');
                }}
                autoComplete="current-password"
                desligado={estado === 'verificando' || estado === 'entrando'}
                referencia={campoSenha}
              />
              <button
                type="submit"
                disabled={ocupado}
                className="botao-principal mt-1 disabled:opacity-60"
              >
                {estado === 'verificando'
                  ? t('acesso.verificando')
                  : estado === 'entrando'
                    ? t('acesso.entrando')
                    : t('acesso.entrarBotao')}
              </button>
            </form>
            {alerta}
            <div className="mt-4 flex flex-wrap items-center justify-between gap-x-6 gap-y-1">
              <button type="button" onClick={() => irPara('recuperar')} className={elo}>
                {t('acesso.esqueciSenha')}
              </button>
              <button type="button" onClick={() => irPara('email')} className={elo}>
                {t('acesso.entrarComCodigo')}
              </button>
            </div>
          </>
        )}

        {etapa === 'email' && (
          <>
            <h1 className="mt-3 frase text-[2rem] leading-tight text-ink">
              {t('acesso.entrarTitulo')}
            </h1>
            <p className="mt-2 font-accent text-lg italic text-ink">{t('acesso.lema')}</p>
            {pedeDeNovo && (
              <p role="status" className="mt-4 border border-line p-3 text-[0.9375rem] text-ink">
                {t('acesso.senhaEntrarDeNovo')}
              </p>
            )}

            {temProvedor && (
              <>
                <div className="mt-10 flex flex-col gap-3">
                  {LOGIN_GOOGLE && (
                    <BotaoGoogle
                      rotulo={t('acesso.continuarGoogle')}
                      aoClicar={() => void entrarCom('google')}
                      desligado={ocupado}
                    />
                  )}
                  {LOGIN_APPLE && (
                    <BotaoApple
                      rotulo={t('acesso.continuarApple')}
                      aoClicar={() => void entrarCom('apple')}
                      desligado={ocupado}
                    />
                  )}
                </div>
                <div className="my-6 flex items-center gap-3 text-[0.8125rem] text-ink-muted">
                  <span className="h-px flex-1 bg-line" />
                  {t('acesso.ouComEmail')}
                  <span className="h-px flex-1 bg-line" />
                </div>
              </>
            )}

            <form
              noValidate
              onSubmit={(e) => {
                e.preventDefault();
                void pedirCodigo(false);
              }}
              className={`${temProvedor ? '' : 'mt-10 '}flex flex-col gap-3`}
            >
              {campoDoEmail}
              <p id="texto-entrar" className="text-[0.875rem] text-ink-muted">
                {t('acesso.entrarTexto')}
              </p>
              <button
                type="submit"
                disabled={ocupado}
                className="botao-principal mt-1 disabled:opacity-60"
              >
                {estado === 'enviando' ? t('acesso.enviando') : t('acesso.receberCodigo')}
              </button>
              <button
                type="button"
                disabled={ocupado}
                onClick={() => irPara('senha')}
                className="botao-secundario text-ink disabled:opacity-60"
              >
                {t('acesso.entrarComSenha')}
              </button>
            </form>
            {alerta}
            <p className="mt-8 border-t border-line pt-5 text-[0.9375rem] text-ink-suave">
              {t('acesso.ehPastor')}{' '}
              <Link
                href="/pastor/cadastro"
                className="inline-block min-h-11 content-center font-semibold text-ink underline underline-offset-4"
              >
                {t('acesso.souPastor')}
              </Link>
            </p>
          </>
        )}
      </div>
    </main>
  );
}

export default function PaginaEntrar() {
  return (
    <Suspense>
      <Entrar />
    </Suspense>
  );
}
