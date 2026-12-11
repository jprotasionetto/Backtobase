'use client';

import { CabecalhoArte } from '@/components/app/HeroArte';
import { EscolhaDeVoz } from '@/components/app/EscolhaDeVoz';
import { exportarMeusDados, souAdmin } from '@back-to-base/api';
import { normalizarCidade, UFS, validarCidade } from '@back-to-base/core';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { useAviso } from '@/components/app/Avisos';
import { Carregando } from '@/components/app/Estados';
import { baixarBibliaInteira, bibliaJaBaixada } from '@/lib/biblia';
import { alterarNomeCompleto, lerCpfMascarado, pedirExclusao } from '@/lib/cadastro';
import { CONTATO } from '@/lib/config';
import { definirSalmos30, lerSalmos30 } from '@/lib/leituras-avulsas';
import { dataExtenso, useIdioma, type Chave } from '@/lib/i18n';
import { useLeitor } from '@/lib/leitor';
import { CHAVE_SENHA_SALVA, marcadoNaAba, marcarNaAba } from '@/lib/senha';
import { supabase } from '@/lib/supabase';

const TEMAS = [
  { id: 'claro', rotulo: 'conta.temaClaro' },
  { id: 'escuro', rotulo: 'conta.temaEscuro' },
  { id: 'auto', rotulo: 'conta.temaAuto' },
] as const satisfies readonly { id: string; rotulo: Chave }[];

export default function Conta() {
  const { perfil, sessao, local, atualizarPerfil, recarregar, sair } = useLeitor();
  const avisar = useAviso();
  const { idioma, t } = useIdioma();
  const router = useRouter();
  const [nome, setNome] = useState('');
  const [fonte, setFonte] = useState(19);
  const [download, setDownload] = useState<{ feitos: number; total: number } | null>(null);
  const [baixados, setBaixados] = useState(0);
  const [admin, setAdmin] = useState(false);
  const [salmos30, setSalmos30] = useState(false);
  const [nomeCompleto, setNomeCompleto] = useState('');
  const [cpfMascarado, setCpfMascarado] = useState<string | null>(null);
  const [cidade, setCidade] = useState('');
  // Voltando da tela da senha: confirma que ela foi salva.
  useEffect(() => {
    if (!marcadoNaAba(CHAVE_SENHA_SALVA)) return;
    marcarNaAba(CHAVE_SENHA_SALVA, false);
    avisar(t('conta.senhaSalva'), 'sucesso');
  }, [avisar, t]);
  useEffect(() => setSalmos30(lerSalmos30()), []);
  const cadastrado = !local && Boolean(perfil?.cadastro_concluido_em);
  useEffect(() => {
    if (cadastrado)
      void lerCpfMascarado()
        .then(setCpfMascarado)
        .catch(() => undefined);
  }, [cadastrado]);
  useEffect(() => {
    if (!local) void souAdmin(supabase()).then(setAdmin);
  }, [local]);

  useEffect(() => {
    if (perfil) {
      setNome(perfil.nome ?? '');
      setNomeCompleto(perfil.nome_completo ?? '');
      setCidade(perfil.cidade ?? '');
      setFonte(perfil.fonte_leitura);
    }
  }, [perfil]);
  useEffect(() => {
    void bibliaJaBaixada(idioma).then(setBaixados);
  }, [download, idioma]);

  if (!perfil) return <Carregando />;

  const salvar = (m: Parameters<typeof atualizarPerfil>[0], ok = t('leitura.salvo')) =>
    atualizarPerfil(m)
      .then(() => avisar(ok, 'sucesso'))
      .catch(() => undefined);

  async function baixar() {
    setDownload({ feitos: 0, total: 66 });
    try {
      await baixarBibliaInteira((feitos, total) => setDownload({ feitos, total }), idioma);
      avisar(t('conta.bibliaBaixada'), 'sucesso');
    } catch {
      avisar(t('conta.downloadParou'), 'erro');
    } finally {
      setDownload(null);
    }
  }

  async function salvarNomeCompleto() {
    if (!perfil || nomeCompleto.trim() === (perfil.nome_completo ?? '')) return;
    try {
      await alterarNomeCompleto(nomeCompleto);
      await recarregar();
      avisar(t('conta.nomeCompletoAtualizado'), 'sucesso');
    } catch (e) {
      setNomeCompleto(perfil.nome_completo ?? '');
      setCidade(perfil.cidade ?? '');
      avisar(e instanceof Error ? e.message : t('acesso.erroCadastro'), 'erro');
    }
  }

  function salvarCidade() {
    if (!perfil || normalizarCidade(cidade) === (perfil.cidade ?? '')) return;
    if (!validarCidade(cidade)) {
      setCidade(perfil.cidade ?? '');
      avisar(t('conta.erroCidade'), 'erro');
      return;
    }
    void salvar({ cidade: normalizarCidade(cidade) }, t('conta.localAtualizado'));
  }

  async function exclusao(pedir: boolean) {
    if (pedir && !window.confirm(t('conta.excluirConfirmar'))) return;
    try {
      await pedirExclusao(pedir);
      await recarregar();
      avisar(t(pedir ? 'conta.exclusaoRegistrada' : 'conta.exclusaoCancelada'), 'sucesso');
    } catch (e) {
      avisar(e instanceof Error ? e.message : t('acesso.erroCadastro'), 'erro');
    }
  }

  async function exportar() {
    try {
      const dados = await exportarMeusDados(supabase());
      // O e-mail fica na conta (não na tabela de perfis): entra junto na cópia.
      dados.conta = { email: sessao?.user.email ?? null };
      const blob = new Blob([JSON.stringify(dados, null, 2)], { type: 'application/json' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `back-to-base-meus-dados-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    } catch (e) {
      avisar(e instanceof Error ? e.message : t('conta.erroExportar'), 'erro');
    }
  }

  const campo = 'min-h-12 w-full rounded-sm border border-line bg-surface px-4 text-ink';
  const cartao = 'cartao p-6 space-y-4';

  return (
    <main>
      <CabecalhoArte
        arte="conta"
        rotulo={t('comum.conta')}
        titulo={perfil.nome || t('navegacao.suaConta')}
        {...(!local && sessao?.user.email ? { texto: sessao.user.email } : {})}
      />
      <div className="mx-auto max-w-2xl space-y-6 px-4 pb-12 pt-8 sm:px-8">
        {local && (
          <div className="border border-line p-5">
            <p className="text-ink">{t('conta.soNesteAparelho')}</p>
            <p className="mt-1 text-[0.9375rem] text-ink-muted">{t('conta.entreParaLevar')}</p>
            <Link href="/entrar?voltar=/conta" className="botao-principal mt-4">
              {t('conta.entrarComEmail')}
            </Link>
          </div>
        )}

        {cadastrado && (
          <section className={cartao} aria-labelledby="t-cadastro">
            <h2 id="t-cadastro" className="font-ui text-h3 font-semibold text-ink">
              {t('conta.seuCadastro')}
            </h2>
            <label className="block space-y-2">
              <span className="font-semibold text-ink">{t('conta.nomeCompleto')}</span>
              <input
                className={campo}
                value={nomeCompleto}
                maxLength={120}
                autoComplete="name"
                onChange={(e) => setNomeCompleto(e.target.value)}
                onBlur={() => void salvarNomeCompleto()}
              />
            </label>
            <label className="block space-y-2">
              <span className="font-semibold text-ink">{t('conta.estado')}</span>
              <select
                className={campo}
                value={perfil.uf ?? ''}
                autoComplete="address-level1"
                onChange={(e) =>
                  e.target.value && void salvar({ uf: e.target.value }, t('conta.localAtualizado'))
                }
              >
                {!perfil.uf && <option value="" />}
                {UFS.map((u) => (
                  <option key={u.sigla} value={u.sigla}>
                    {u.nome}
                  </option>
                ))}
              </select>
            </label>
            <label className="block space-y-2">
              <span className="font-semibold text-ink">{t('conta.cidade')}</span>
              <input
                className={campo}
                value={cidade}
                maxLength={80}
                autoComplete="address-level2"
                onChange={(e) => setCidade(e.target.value)}
                onBlur={salvarCidade}
              />
            </label>
            <label className="block space-y-2">
              <span className="font-semibold text-ink">{t('conta.email')}</span>
              <input
                className={`${campo} text-ink-suave`}
                type="email"
                value={sessao?.user.email ?? ''}
                readOnly
              />
            </label>
            <label className="block space-y-2">
              <span className="font-semibold text-ink">{t('conta.cpf')}</span>
              <input
                className={`${campo} text-ink-suave`}
                value={cpfMascarado ?? '***.***.***-**'}
                readOnly
                aria-describedby="ajuda-cpf"
              />
              <span id="ajuda-cpf" className="block text-[0.8125rem] text-ink-muted">
                {t('conta.cpfAjuda')}
                {CONTATO.email && (
                  <>
                    {' '}
                    {t('conta.cpfAjudaSuporte')}{' '}
                    <a href={`mailto:${CONTATO.email}`} className="text-ink underline">
                      {CONTATO.email}
                    </a>
                    .
                  </>
                )}
              </span>
            </label>
          </section>
        )}

        {!local && (
          <section className={cartao} aria-labelledby="t-senha">
            <h2 id="t-senha" className="font-ui text-h3 font-semibold text-ink">
              {t('conta.senhaTitulo')}
            </h2>
            <p className="text-ink-muted">
              {sessao?.user.user_metadata.tem_senha === true
                ? t('conta.senhaCom')
                : t('conta.senhaSem')}
            </p>
            <Link href="/conta/senha" className="botao-secundario text-ink">
              {sessao?.user.user_metadata.tem_senha === true
                ? t('conta.senhaTrocar')
                : t('conta.senhaCriar')}
            </Link>
          </section>
        )}

        <section className={cartao} aria-labelledby="t-plano">
          <h2 id="t-plano" className="font-ui text-h3 font-semibold text-ink">
            {t('conta.seuPlano')}
          </h2>
          <label className="block space-y-2">
            <span className="font-semibold text-ink">{t('conta.nome')}</span>
            <input
              className={campo}
              value={nome}
              maxLength={80}
              onChange={(e) => setNome(e.target.value)}
              onBlur={() =>
                nome !== (perfil.nome ?? '') && void salvar({ nome: nome.trim() || null })
              }
            />
          </label>
          <label className="block space-y-2">
            <span className="font-semibold text-ink">{t('conta.dataDeInicio')}</span>
            <input
              className={campo}
              type="date"
              value={perfil.data_inicio ?? ''}
              onChange={(e) =>
                e.target.value &&
                void salvar({ data_inicio: e.target.value }, t('conta.dataAtualizada'))
              }
            />
            <span className="block text-[0.8125rem] text-ink-muted">
              {t('conta.dia1Em', {
                data: perfil.data_inicio
                  ? dataExtenso(perfil.data_inicio, idioma)
                  : t('conta.aDefinir'),
              })}
            </span>
          </label>
          <label className="block space-y-2">
            <span className="font-semibold text-ink">{t('acesso.horarioLembrete')}</span>
            <input
              className={campo}
              type="time"
              value={perfil.hora_lembrete.slice(0, 5)}
              onChange={(e) => e.target.value && void salvar({ hora_lembrete: e.target.value })}
            />
            <span className="block text-[0.8125rem] text-ink-muted">
              {t('acesso.lembreteDepois')}
            </span>
          </label>
        </section>

        <section className={cartao} aria-labelledby="t-leitura">
          <h2 id="t-leitura" className="font-ui text-h3 font-semibold text-ink">
            {t('conta.leitura')}
          </h2>
          <fieldset>
            <legend className="mb-2 font-semibold text-ink">{t('conta.tema')}</legend>
            <div className="flex flex-wrap gap-2">
              {TEMAS.map((tema) => (
                <button
                  key={tema.id}
                  type="button"
                  aria-pressed={perfil.tema === tema.id}
                  onClick={() => void salvar({ tema: tema.id }, t('conta.temaAtualizado'))}
                  className={`min-h-11 rounded-sm px-4 font-semibold ${perfil.tema === tema.id ? 'bg-ink text-bg' : 'bg-surface-2 text-ink-muted'}`}
                >
                  {t(tema.rotulo)}
                </button>
              ))}
            </div>
          </fieldset>
          <label className="block space-y-2">
            <span className="font-semibold text-ink">{t('conta.tamanhoDaLetra', { fonte })}</span>
            <input
              type="range"
              min={16}
              max={24}
              step={1}
              value={fonte}
              onChange={(e) => {
                const v = Number(e.target.value);
                setFonte(v);
                document.documentElement.style.setProperty('--fs-read', `${v / 16}rem`);
              }}
              onPointerUp={() =>
                fonte !== perfil.fonte_leitura && void salvar({ fonte_leitura: fonte })
              }
              onKeyUp={() =>
                fonte !== perfil.fonte_leitura && void salvar({ fonte_leitura: fonte })
              }
              className="w-full accent-[var(--accent)]"
            />
          </label>
          <p className="texto-biblico rounded-sm bg-surface-2 p-4 text-ink">
            <sup className="mr-1 font-ui text-[0.75rem] font-semibold text-ink-muted">105</sup>
            {t('conta.versiculoExemplo')}
          </p>
        </section>

        <section className={cartao} aria-labelledby="t-salmos">
          <h2 id="t-salmos" className="scroll-mt-24 font-ui text-h3 font-semibold text-ink">
            {t('navegacao.salmoDoDia')}
          </h2>
          <label className="flex min-h-11 cursor-pointer items-start gap-3">
            <input
              type="checkbox"
              checked={salmos30}
              onChange={(e) => {
                setSalmos30(e.target.checked);
                definirSalmos30(e.target.checked);
                avisar(
                  e.target.checked ? t('conta.salmos30Ligado') : t('conta.salmos30Desligado'),
                  'sucesso',
                );
              }}
              className="mt-1 h-5 w-5 shrink-0 accent-[var(--accent)]"
            />
            <span>
              <span className="block font-semibold text-ink">{t('conta.salmos30')}</span>
              <span className="block text-[0.875rem] text-ink-muted">
                {t('conta.salmos30Texto')}
              </span>
            </span>
          </label>
        </section>

        <section className={cartao} aria-labelledby="t-voz">
          <h2 id="t-voz" className="scroll-mt-24 font-ui text-h3 font-semibold text-ink">
            {t('conta.vozDoAudio')}
          </h2>
          <p className="mb-4 mt-1 text-[0.9375rem] text-ink-muted">{t('conta.vozTexto')}</p>
          <EscolhaDeVoz />
        </section>

        <section className={cartao} aria-labelledby="t-offline">
          <h2 id="t-offline" className="font-ui text-h3 font-semibold text-ink">
            {t('conta.semInternet')}
          </h2>
          <p className="text-ink-muted">{t('conta.semInternetTexto')}</p>
          {download ? (
            <div role="status">
              <div className="h-2 overflow-hidden rounded-sm bg-surface-2">
                <div
                  className="h-full bg-accent transition-[width]"
                  style={{ width: `${(download.feitos / download.total) * 100}%` }}
                />
              </div>
              <p className="mt-2 text-[0.8125rem] text-ink-muted">
                {t('conta.livrosBaixados', { a: download.feitos, b: download.total })}
              </p>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => void baixar()}
              className="botao-secundario text-ink"
            >
              {baixados >= 66 ? t('conta.bibliaGuardada') : t('conta.baixarBiblia')}
            </button>
          )}
        </section>

        <section className={cartao} aria-labelledby="t-mais">
          <h2 id="t-mais" className="font-ui text-h3 font-semibold text-ink">
            Back to Base+
          </h2>
          <p className="text-ink-muted">{t('conta.maisTexto')}</p>
          <div className="flex flex-wrap gap-3">
            <Link href="/assinar" className="botao-secundario text-ink">
              {t('conta.conhecerMais')}
            </Link>
            {!local && (
              <Link href="/assinatura" className="botao-secundario text-ink">
                {t('conta.minhaAssinatura')}
              </Link>
            )}
          </div>
        </section>

        <section className={cartao} aria-labelledby="t-dados">
          <h2 id="t-dados" className="font-ui text-h3 font-semibold text-ink">
            {t('conta.seusDados')}
          </h2>
          <div className="flex flex-wrap gap-3">
            {!local && (
              <button
                type="button"
                onClick={() => void exportar()}
                className="botao-secundario text-ink"
              >
                {t('conta.exportar')}
              </button>
            )}
            <Link href="/sobre" className="botao-secundario text-ink">
              {t('institucional.sobre')}
            </Link>
            <Link href="/creditos" className="botao-secundario text-ink">
              {t('comum.creditosELicencas')}
            </Link>
            {admin && (
              <Link href="/admin" className="botao-secundario text-ink">
                {t('conta.editarEstudos')}
              </Link>
            )}
          </div>
          {!local &&
            (perfil.exclusao_pedida_em ? (
              <div role="status" className="border border-line p-4">
                <p className="text-[0.9375rem] text-ink">
                  {t('conta.exclusaoPedida', {
                    data: dataExtenso(perfil.exclusao_pedida_em.slice(0, 10), idioma),
                  })}
                </p>
                <button
                  type="button"
                  onClick={() => void exclusao(false)}
                  className="mt-1 min-h-11 font-semibold text-ink underline underline-offset-4"
                >
                  {t('conta.exclusaoDesistir')}
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => void exclusao(true)}
                className="block min-h-11 text-left text-[0.9375rem] font-semibold text-ink-suave underline underline-offset-4"
              >
                {t('conta.excluirConta')}
              </button>
            ))}
          {!local && (
            <button
              type="button"
              onClick={() => void sair().then(() => router.replace('/'))}
              className="min-h-11 font-semibold text-accent-text"
            >
              {t('conta.sair')}
            </button>
          )}
        </section>

        {CONTATO.email && (
          <section aria-labelledby="t-ajuda" className="space-y-2">
            <h2 id="t-ajuda" className="font-ui text-h3 font-semibold text-ink">
              {t('conta.suporteTitulo')}
            </h2>
            <p className="text-ink-suave">
              {t('conta.suporteTexto')}{' '}
              <a
                href={`mailto:${CONTATO.email}`}
                className="font-semibold text-ink underline underline-offset-4"
              >
                {CONTATO.email}
              </a>
              .
            </p>
          </section>
        )}
      </div>
    </main>
  );
}
