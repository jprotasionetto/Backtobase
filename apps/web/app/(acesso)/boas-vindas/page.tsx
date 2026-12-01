'use client';

import {
  dataNoFuso,
  erroNomeCompleto,
  limparCpf,
  mascararCpf,
  normalizarCidade,
  normalizarNomeCompleto,
  UFS,
  validarCidade,
  validarCpf,
  validarUf,
} from '@back-to-base/core';
import { FUSO_PADRAO } from '@back-to-base/data';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useRef, useState } from 'react';
import { CampoSenha } from '@/components/acesso/CampoSenha';
import { Carregando } from '@/components/app/Estados';
import { Assinatura } from '@/components/marca/Logo';
import { SeletorIdioma } from '@/components/SeletorIdioma';
import { concluirCadastro, MENSAGEM_CPF_REPETIDO } from '@/lib/cadastro';
import { EXIGIR_CADASTRO } from '@/lib/config';
import { dataExtenso, useIdioma, type Chave } from '@/lib/i18n';
import { registrar } from '@/lib/eventos';
import { useLeitor } from '@/lib/leitor';
import { retornoSeguro } from '@/lib/porta';
import {
  CHAVE_ERRO_SENHA,
  entraPorProvedor,
  erroSenha,
  mensagemErroSalvarSenha,
  precisaEntrarDeNovo,
} from '@/lib/senha';
import { supabase } from '@/lib/supabase';

const CAMPO = 'min-h-12 w-full rounded-sm border border-line bg-surface px-4 text-ink';

const ERRO_NOME: Record<'curto' | 'caracteres' | 'longo', Chave> = {
  curto: 'acesso.erroNomeCurto',
  caracteres: 'acesso.erroNomeCaracteres',
  longo: 'acesso.erroNomeLongo',
};

type CampoCadastro = 'nome' | 'senha' | 'confirmar' | 'cpf' | 'uf' | 'cidade' | 'aceite';

/**
 * Passo 1 (com o cadastro obrigatório), nesta ordem: nome completo, senha e repetir a senha
 * (só para quem entrou por e-mail e código; Google e Apple não criam senha), CPF, estado,
 * cidade, e-mail da conta e aceite. A senha é gravada antes: sem ela salva, o cadastro não conclui.
 */
function SeusDados({
  email,
  sugestao,
  pedeSenha,
}: {
  email: string;
  sugestao: string;
  pedeSenha: boolean;
}) {
  const { recarregar, sair } = useLeitor();
  const router = useRouter();
  const { t } = useIdioma();
  const [nome, setNome] = useState(sugestao);
  const [senha, setSenha] = useState('');
  const [confirmar, setConfirmar] = useState('');
  const [senhaSalva, setSenhaSalva] = useState(false);
  const [cpf, setCpf] = useState('');
  const [uf, setUf] = useState('');
  const [cidade, setCidade] = useState('');
  const [aceite, setAceite] = useState(false);
  const [erros, setErros] = useState<Partial<Record<CampoCadastro, string>>>({});
  const [erroGeral, setErroGeral] = useState('');
  const semErro = (campo: CampoCadastro) =>
    setErros((atual) => Object.fromEntries(Object.entries(atual).filter(([k]) => k !== campo)));
  const [salvando, setSalvando] = useState(false);
  const campos = {
    nome: useRef<HTMLInputElement>(null),
    senha: useRef<HTMLInputElement>(null),
    confirmar: useRef<HTMLInputElement>(null),
    cpf: useRef<HTMLInputElement>(null),
    uf: useRef<HTMLSelectElement>(null),
    cidade: useRef<HTMLInputElement>(null),
    aceite: useRef<HTMLInputElement>(null),
  };
  const ORDEM: CampoCadastro[] = ['nome', 'senha', 'confirmar', 'cpf', 'uf', 'cidade', 'aceite'];
  const focar = (e: Partial<Record<CampoCadastro, string>>) => {
    const primeiro = ORDEM.find((c) => e[c]);
    if (primeiro) campos[primeiro].current?.focus();
    return Boolean(primeiro);
  };

  // A sugestão (nome do Google/Apple ou o que a pessoa digitou antes) pode chegar depois.
  const mexeu = useRef(false);
  useEffect(() => {
    if (!mexeu.current && sugestao) setNome(sugestao);
  }, [sugestao]);

  const faltaSenha = pedeSenha && !senhaSalva;

  async function enviar(e: React.FormEvent) {
    e.preventDefault();
    setErroGeral('');
    const novos: Partial<Record<CampoCadastro, string>> = {};
    const erroNome = erroNomeCompleto(nome);
    if (erroNome) novos.nome = t(ERRO_NOME[erroNome]);
    if (faltaSenha) {
      const regra = erroSenha(senha);
      if (regra) novos.senha = t(CHAVE_ERRO_SENHA[regra]);
      else if (confirmar !== senha) novos.confirmar = t('acesso.erroSenhaDiferente');
    }
    if (limparCpf(cpf).length < 11) novos.cpf = t('acesso.erroCpfIncompleto');
    else if (!validarCpf(cpf)) novos.cpf = t('acesso.erroCpfInvalido');
    if (!validarUf(uf)) novos.uf = t('acesso.erroUf');
    if (!validarCidade(cidade)) novos.cidade = t('acesso.erroCidade');
    if (!aceite) novos.aceite = t('acesso.erroAceite');
    setErros(novos);
    if (focar(novos)) return;

    setSalvando(true);
    // 1. A senha primeiro: se ela não for salva, o cadastro não avança.
    if (faltaSenha) {
      const { error } = await supabase().auth.updateUser({
        password: senha,
        data: { tem_senha: true },
      });
      if (error) {
        if (precisaEntrarDeNovo(error)) {
          await sair().catch(() => undefined);
          router.replace('/entrar?voltar=%2Fboas-vindas');
          return;
        }
        setSalvando(false);
        const mensagem = mensagemErroSalvarSenha(error, t, navigator.onLine);
        setErros({ senha: mensagem });
        campos.senha.current?.focus();
        return;
      }
      setSenhaSalva(true);
    }
    // 2. Depois os dados do cadastro.
    try {
      await concluirCadastro({
        nome: normalizarNomeCompleto(nome),
        cpf: limparCpf(cpf),
        cidade: normalizarCidade(cidade),
        uf,
        aceite: true,
      });
      registrar('cadastro_concluido');
      await recarregar(); // o perfil novo leva ao passo 2 ou ao app
    } catch (err) {
      const mensagem = err instanceof Error ? err.message : '';
      if (mensagem === MENSAGEM_CPF_REPETIDO) {
        setErros({ cpf: t('acesso.erroCpfRepetido') });
        campos.cpf.current?.focus();
      } else if (/CPF inválido/.test(mensagem)) {
        setErros({ cpf: t('acesso.erroCpfInvalido') });
        campos.cpf.current?.focus();
      } else setErroGeral(mensagem || t('acesso.erroCadastro'));
      setSalvando(false);
    }
  }

  const erroDe = (id: string, texto?: string) =>
    texto ? (
      <span id={id} role="alert" className="text-[0.875rem] font-semibold text-ink">
        {texto}
      </span>
    ) : null;

  return (
    <form noValidate onSubmit={enviar} className="mt-12 flex flex-1 flex-col gap-6">
      <div>
        <p className="rotulo-ouro">{t('acesso.passoDados')}</p>
        <h1 className="mt-3 frase text-[2rem] leading-tight text-ink">
          {t('acesso.cadastroTitulo')}
        </h1>
        <p className="mt-2 text-ink-muted">{t('acesso.cadastroTexto')}</p>
      </div>
      <div className="flex flex-col gap-2">
        <label htmlFor="nome-completo" className="font-semibold text-ink">
          {t('acesso.nomeCompleto')}
        </label>
        <input
          ref={campos.nome}
          id="nome-completo"
          name="nome"
          className={CAMPO}
          value={nome}
          onChange={(e) => {
            mexeu.current = true;
            setNome(e.target.value);
            if (erros.nome) semErro('nome');
          }}
          autoComplete="name"
          autoCapitalize="words"
          maxLength={120}
          required
          aria-invalid={erros.nome ? true : undefined}
          aria-describedby={erros.nome ? 'erro-nome' : 'dica-nome'}
        />
        {erroDe('erro-nome', erros.nome) ?? (
          <span id="dica-nome" className="text-[0.8125rem] text-ink-muted">
            {t('acesso.nomeCompletoDica')}
          </span>
        )}
      </div>
      {faltaSenha && (
        <>
          {/* Ajuda o gerenciador de senhas a ligar a senha ao e-mail certo. */}
          <input type="email" name="email" autoComplete="username" value={email} readOnly hidden />
          <CampoSenha
            id="senha"
            rotulo={t('acesso.criarSenha')}
            valor={senha}
            aoMudar={(v) => {
              setSenha(v);
              if (erros.senha) semErro('senha');
            }}
            autoComplete="new-password"
            erro={erros.senha}
            dica={t('acesso.senhaRegra')}
            desligado={salvando}
            referencia={campos.senha}
          />
          <CampoSenha
            id="confirmar-senha"
            rotulo={t('acesso.repetirSenha')}
            valor={confirmar}
            aoMudar={(v) => {
              setConfirmar(v);
              if (erros.confirmar) semErro('confirmar');
            }}
            autoComplete="new-password"
            erro={erros.confirmar}
            desligado={salvando}
            referencia={campos.confirmar}
          />
        </>
      )}
      {pedeSenha && senhaSalva && (
        <p role="status" className="text-[0.9375rem] font-semibold text-ink">
          {t('acesso.senhaJaSalva')}
        </p>
      )}
      <div className="flex flex-col gap-2">
        <label htmlFor="cpf" className="font-semibold text-ink">
          {t('acesso.cpf')}
        </label>
        <input
          ref={campos.cpf}
          id="cpf"
          name="cpf"
          className={CAMPO}
          value={cpf}
          onChange={(e) => {
            setCpf(mascararCpf(e.target.value));
            if (erros.cpf) semErro('cpf');
          }}
          onBlur={() => {
            if (limparCpf(cpf).length === 11 && !validarCpf(cpf))
              setErros((a) => ({ ...a, cpf: t('acesso.erroCpfInvalido') }));
          }}
          inputMode="numeric"
          autoComplete="off"
          placeholder="000.000.000-00"
          maxLength={14}
          required
          aria-invalid={erros.cpf ? true : undefined}
          aria-describedby={erros.cpf ? 'erro-cpf dica-cpf' : 'dica-cpf'}
        />
        {erroDe('erro-cpf', erros.cpf)}
        <span id="dica-cpf" className="text-[0.8125rem] text-ink-muted">
          {t('acesso.cpfDica')}
        </span>
      </div>
      <div className="flex flex-col gap-2">
        <label htmlFor="uf" className="font-semibold text-ink">
          {t('acesso.estado')}
        </label>
        <select
          ref={campos.uf}
          id="uf"
          name="uf"
          className={CAMPO}
          value={uf}
          onChange={(e) => {
            setUf(e.target.value);
            if (erros.uf) semErro('uf');
          }}
          autoComplete="address-level1"
          required
          aria-invalid={erros.uf ? true : undefined}
          aria-describedby={erros.uf ? 'erro-uf' : undefined}
        >
          <option value="">{t('acesso.estadoEscolha')}</option>
          {UFS.map((u) => (
            <option key={u.sigla} value={u.sigla}>
              {u.nome}
            </option>
          ))}
        </select>
        {erroDe('erro-uf', erros.uf)}
      </div>
      <div className="flex flex-col gap-2">
        <label htmlFor="cidade" className="font-semibold text-ink">
          {t('acesso.cidade')}
        </label>
        <input
          ref={campos.cidade}
          id="cidade"
          name="cidade"
          className={CAMPO}
          value={cidade}
          onChange={(e) => {
            setCidade(e.target.value);
            if (erros.cidade) semErro('cidade');
          }}
          autoComplete="address-level2"
          autoCapitalize="words"
          maxLength={80}
          required
          aria-invalid={erros.cidade ? true : undefined}
          aria-describedby={erros.cidade ? 'erro-cidade' : undefined}
        />
        {erroDe('erro-cidade', erros.cidade)}
      </div>
      <div className="flex flex-col gap-2">
        <label htmlFor="email-conta" className="font-semibold text-ink">
          {t('acesso.emailDaConta')}
        </label>
        <input
          id="email-conta"
          type="email"
          className={`${CAMPO} text-ink-suave`}
          value={email}
          readOnly
          aria-describedby="dica-email"
        />
        <span id="dica-email" className="text-[0.8125rem] text-ink-muted">
          {t('acesso.emailDaContaDica')}
        </span>
      </div>
      <div className="flex flex-col gap-2">
        <div className="flex items-start gap-3">
          <input
            ref={campos.aceite}
            id="aceite"
            type="checkbox"
            checked={aceite}
            onChange={(e) => {
              setAceite(e.target.checked);
              if (erros.aceite) semErro('aceite');
            }}
            required
            aria-invalid={erros.aceite ? true : undefined}
            aria-labelledby="texto-aceite"
            aria-describedby={erros.aceite ? 'erro-aceite' : undefined}
            className="mt-3 h-5 w-5 shrink-0 accent-[var(--btb-wine)]"
          />
          <p id="texto-aceite" className="min-h-11 content-center text-[0.9375rem] text-ink">
            <label htmlFor="aceite">{t('acesso.aceiteAntes')}</label>{' '}
            <Link
              href="/privacidade"
              target="_blank"
              className="font-semibold underline underline-offset-4"
            >
              {t('acesso.aceitePolitica')}
            </Link>{' '}
            <label htmlFor="aceite">{t('acesso.aceiteMeio')}</label>{' '}
            <Link
              href="/termos"
              target="_blank"
              className="font-semibold underline underline-offset-4"
            >
              {t('acesso.aceiteTermos')}
            </Link>
            .
          </p>
        </div>
        {erroDe('erro-aceite', erros.aceite)}
      </div>
      {erroGeral && (
        <p role="alert" className="text-[0.9375rem] font-semibold text-ink">
          {erroGeral}
        </p>
      )}
      <div className="mt-auto flex flex-col gap-2">
        <button type="submit" disabled={salvando} className="botao-principal disabled:opacity-60">
          {salvando ? t('comum.salvando') : t('acesso.continuar')}
        </button>
        <button
          type="button"
          onClick={() => void sair().then(() => router.replace('/entrar'))}
          className="min-h-11 text-[0.9375rem] font-semibold text-ink-suave underline underline-offset-4"
        >
          {t('acesso.usarOutraConta')}
        </button>
      </div>
    </form>
  );
}

/** Passo do plano: cada pessoa escolhe a própria data de início (padrão: hoje). */
function SeuPlano({ voltar, emPassos }: { voltar: string; emPassos: boolean }) {
  const { perfil, local, atualizarPerfil } = useLeitor();
  const router = useRouter();
  const { idioma, t } = useIdioma();
  const hoje = dataNoFuso(new Date(), FUSO_PADRAO);
  const [nome, setNome] = useState(perfil?.nome ?? '');
  const [inicio, setInicio] = useState(hoje);
  const [hora, setHora] = useState('05:24');
  const [salvando, setSalvando] = useState(false);

  const nomeDoPerfil = perfil?.nome;
  useEffect(() => {
    if (nomeDoPerfil) setNome((atual) => atual || nomeDoPerfil);
  }, [nomeDoPerfil]);

  async function comecar(e: React.FormEvent) {
    e.preventDefault();
    setSalvando(true);
    try {
      const fuso = Intl.DateTimeFormat().resolvedOptions().timeZone || FUSO_PADRAO;
      await atualizarPerfil({
        nome: nome.trim() || null,
        data_inicio: inicio,
        hora_lembrete: hora,
        fuso,
      });
      registrar('inicio_dia_1');
      router.replace(voltar);
    } catch {
      setSalvando(false);
    }
  }

  return (
    <form onSubmit={comecar} className="mt-12 flex flex-1 flex-col gap-6">
      <div>
        <p className="rotulo-ouro">
          {emPassos ? t('acesso.passoPlano') : t('acesso.primeiroPasso')}
        </p>
        <h1 className="mt-3 frase text-[2rem] leading-tight text-ink">
          {t('acesso.boasVindasTitulo')}
        </h1>
        <p className="mt-2 text-ink-muted">{t('acesso.boasVindasTexto')}</p>
      </div>
      <label className="flex flex-col gap-2">
        <span className="font-semibold text-ink">{t('acesso.comoChamar')}</span>
        <input
          className={CAMPO}
          value={nome}
          onChange={(e) => setNome(e.target.value)}
          autoComplete="given-name"
          maxLength={80}
          placeholder={t('acesso.seuNome')}
        />
      </label>
      <label className="flex flex-col gap-2">
        <span className="font-semibold text-ink">{t('acesso.quandoComeca')}</span>
        <input
          className={CAMPO}
          type="date"
          required
          value={inicio}
          onChange={(e) => setInicio(e.target.value)}
        />
        <span className="text-[0.8125rem] text-ink-muted">
          {t('acesso.dia1Em', { data: dataExtenso(inicio || hoje, idioma) })}
        </span>
      </label>
      <label className="flex flex-col gap-2">
        <span className="font-semibold text-ink">{t('acesso.horarioLembrete')}</span>
        <input
          className={CAMPO}
          type="time"
          required
          value={hora}
          onChange={(e) => setHora(e.target.value)}
        />
        <span className="text-[0.8125rem] text-ink-muted">{t('acesso.lembreteDepois')}</span>
      </label>
      {local && <p className="text-[0.8125rem] text-ink-muted">{t('acesso.semLogin')}</p>}
      <button
        type="submit"
        disabled={salvando}
        className="botao-principal mt-auto disabled:opacity-60"
      >
        {salvando ? t('comum.salvando') : t('acesso.comecar')}
      </button>
    </form>
  );
}

/**
 * Primeiro acesso. Com o cadastro obrigatório são dois passos: "Seus dados" (nome completo, CPF,
 * aceite) e "Seu plano" (data de início). Sem ele (NEXT_PUBLIC_EXIGIR_CADASTRO=false) é só o plano.
 */
function BoasVindas() {
  const { pronto, perfil, sessao } = useLeitor();
  const router = useRouter();
  const voltar = retornoSeguro(useSearchParams().get('voltar'));

  const idConta = sessao?.user.id;
  // Logo depois de entrar, o perfil na memória ainda pode ser o do aparelho: espera o da conta.
  const carregandoConta = Boolean(idConta && perfil && perfil.id !== idConta);
  const semSessao = pronto && !idConta;
  const faltaCadastro = EXIGIR_CADASTRO && Boolean(idConta) && !perfil?.cadastro_concluido_em;
  const completo = pronto && !carregandoConta && !faltaCadastro && Boolean(perfil?.data_inicio);

  useEffect(() => {
    if (EXIGIR_CADASTRO && semSessao)
      router.replace(
        voltar === '/hoje' ? '/entrar' : `/entrar?voltar=${encodeURIComponent(voltar)}`,
      );
    else if (completo) router.replace(voltar);
  }, [semSessao, completo, router, voltar]);

  if (!pronto || carregandoConta || completo || (EXIGIR_CADASTRO && semSessao))
    return <Carregando />;

  const meta = sessao?.user.user_metadata as
    { full_name?: unknown; name?: unknown; tem_senha?: unknown } | undefined;
  const doProvedor = [meta?.full_name, meta?.name].find(
    (v): v is string => typeof v === 'string' && v.trim().length > 0,
  );
  // Senha no cadastro: só para quem entrou por e-mail e código e ainda não criou uma.
  const pedeSenha = Boolean(sessao) && !entraPorProvedor(sessao?.user) && meta?.tem_senha !== true;
  const sugestao = perfil?.nome_completo ?? doProvedor ?? perfil?.nome ?? '';

  return (
    <main className="mx-auto flex min-h-[100svh] max-w-md flex-col px-4 pb-10 pt-[max(env(safe-area-inset-top),24px)]">
      <div className="flex items-center justify-between gap-3">
        <Assinatura className="text-ink" />
        <SeletorIdioma />
      </div>
      {faltaCadastro ? (
        <SeusDados email={sessao?.user.email ?? ''} sugestao={sugestao} pedeSenha={pedeSenha} />
      ) : (
        <SeuPlano voltar={voltar} emPassos={EXIGIR_CADASTRO} />
      )}
    </main>
  );
}

export default function PaginaBoasVindas() {
  return (
    <Suspense>
      <BoasVindas />
    </Suspense>
  );
}
