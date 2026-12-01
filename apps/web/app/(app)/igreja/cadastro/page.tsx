'use client';

import {
  errosDaConta,
  limparCnpj,
  mascararCep,
  mascararCnpj,
  mascararPix,
  mascararTelefone,
  normalizarPix,
  NOME_TIPO_PIX,
  validarCep,
  validarCnpj,
  validarEmail,
  validarTelefone,
  type TipoPix,
} from '@back-to-base/core';
import Link from 'next/link';
import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import { useAviso } from '@/components/app/Avisos';
import { PortaIgreja } from '@/components/app/PortaIgreja';
import { AvisosAssinatura, CAMPO, Selo } from '@/components/app/RepasseUI';
import { BANCOS_MAIS_USADOS, buscarBancos } from '@/lib/bancos';
import type { MinhaIgreja } from '@/lib/igreja';
import {
  abrirAnexo,
  buscarCep,
  dataHora,
  DOCUMENTOS,
  enviarAnexo,
  enviarCadastro,
  NOME_CHECAGEM,
  NOME_LISTAGEM,
  NOME_REPASSE,
  repasse,
  type BancoIgreja,
  type Cadastro,
  type CadastroOuRecusa,
  type DadosIgreja,
  type SaidaEnvio,
} from '@/lib/repasse';
import { TERMO_PARCERIA, VERSAO_TERMO } from '@/lib/termo-parceria';

const UFS =
  'AC AL AP AM BA CE DF ES GO MA MT MS MG PA PB PR PE PI RJ RN RS RO RR SC SP SE TO'.split(' ');
const ETAPAS = ['Dados', 'Documentos', 'Conta', 'Chave PIX', 'Termo', 'Enviar'] as const;
const INTERVALO_RECEITA_MS = 20 * 60 * 1000;

type Dados = Record<keyof DadosIgreja, string>;
interface Banco {
  banco_codigo: string;
  banco_nome: string;
  agencia: string;
  conta: string;
  digito: string;
  pix_tipo: TipoPix | '';
  pix_chave: string;
}

function dadosDe(c: Cadastro): Dados {
  const d = c.dados;
  return {
    razao_social: d.razao_social ?? '',
    nome_fantasia: d.nome_fantasia ?? '',
    cnpj: mascararCnpj(d.cnpj ?? ''),
    cep: mascararCep(d.cep ?? ''),
    logradouro: d.logradouro ?? '',
    numero: d.numero ?? '',
    complemento: d.complemento ?? '',
    bairro: d.bairro ?? '',
    cidade: d.cidade ?? '',
    uf: d.uf ?? '',
    telefone: mascararTelefone(d.telefone ?? ''),
    email: d.email ?? '',
    denominacao: d.denominacao ?? '',
  };
}
function bancoDe(c: Cadastro): Banco {
  const b = c.banco;
  const tipo = b?.pix_tipo ?? '';
  return {
    banco_codigo: b?.banco_codigo ?? '',
    banco_nome: b?.banco_nome ?? '',
    agencia: b?.agencia ?? '',
    conta: b?.conta ?? '',
    digito: b?.digito ?? '',
    pix_tipo: tipo,
    pix_chave: tipo ? mascararPix(tipo, b?.pix_chave ?? '') : '',
  };
}

function errosDosDados(d: Dados): Partial<Record<keyof Dados, string>> {
  const e: Partial<Record<keyof Dados, string>> = {};
  if (d.razao_social.trim().length < 3)
    e.razao_social = 'Escreva a razão social como está no cartão CNPJ.';
  if (d.nome_fantasia.trim().length < 2)
    e.nome_fantasia = 'Escreva o nome pelo qual a igreja é conhecida.';
  if (!validarCnpj(d.cnpj)) e.cnpj = 'CNPJ inválido. Confira os números.';
  if (!validarCep(d.cep)) e.cep = 'O CEP tem 8 dígitos.';
  if (!d.logradouro.trim()) e.logradouro = 'Informe a rua ou avenida.';
  if (!d.numero.trim()) e.numero = 'Informe o número (ou S/N).';
  if (!d.bairro.trim()) e.bairro = 'Informe o bairro.';
  if (d.cidade.trim().length < 2) e.cidade = 'Informe a cidade.';
  if (!UFS.includes(d.uf)) e.uf = 'Escolha a UF.';
  if (!validarTelefone(d.telefone)) e.telefone = 'Telefone com DDD, por exemplo (63) 99999-0000.';
  if (!validarEmail(d.email)) e.email = 'E-mail inválido.';
  if (d.denominacao.trim().length < 2) e.denominacao = 'Informe a denominação.';
  return e;
}

function Campo({
  rotulo,
  valor,
  aoMudar,
  erro,
  ajuda,
  className,
  ...resto
}: {
  rotulo: string;
  valor: string;
  aoMudar?: (v: string) => void;
  erro?: string | undefined;
  ajuda?: string;
  className?: string;
} & Omit<React.InputHTMLAttributes<HTMLInputElement>, 'value' | 'onChange' | 'className'>) {
  const id = useId();
  const descricao = [ajuda ? `${id}-a` : '', erro ? `${id}-e` : ''].filter(Boolean).join(' ');
  return (
    <div className={`flex flex-col gap-2 ${className ?? ''}`}>
      <label htmlFor={id} className="font-semibold text-ink">
        {rotulo}
      </label>
      <input
        id={id}
        value={valor}
        onChange={(e) => aoMudar?.(e.target.value)}
        aria-invalid={erro ? true : undefined}
        aria-describedby={descricao || undefined}
        className={`${CAMPO} ${resto.readOnly ? 'opacity-70' : ''}`}
        {...resto}
      />
      {ajuda && (
        <span id={`${id}-a`} className="text-[0.8125rem] text-ink-muted">
          {ajuda}
        </span>
      )}
      {erro && (
        <span id={`${id}-e`} className="text-[0.875rem] text-ink">
          {erro}
        </span>
      )}
    </div>
  );
}

function Formulario({ inicial }: { inicial: Cadastro }) {
  const avisar = useAviso();
  const [c, setC] = useState(inicial);
  const [etapa, setEtapa] = useState(Math.min(6, Math.max(1, inicial.etapa)));
  const [dados, setDados] = useState<Dados>(() => dadosDe(inicial));
  const [banco, setBanco] = useState<Banco>(() => bancoDe(inicial));
  const [mostrarErros, setMostrarErros] = useState(false);
  const [ocupado, setOcupado] = useState(false);
  const [cepStatus, setCepStatus] = useState('');
  const [buscaBanco, setBuscaBanco] = useState('');
  const [nomeTermo, setNomeTermo] = useState(inicial.termo.nome ?? '');
  const [liTermo, setLiTermo] = useState(false);
  const [espera, setEspera] = useState<Extract<SaidaEnvio, { tipo: 'aguardando' }> | null>(null);
  const titulo = useRef<HTMLHeadingElement>(null);

  const listada = c.listagem === 'listada';
  const errosDados = useMemo(() => errosDosDados(dados), [dados]);
  const errosConta = useMemo(() => errosDaConta(banco), [banco]);
  const cnpjLimpo = limparCnpj(dados.cnpj);
  const pixValido =
    banco.pix_tipo !== '' && normalizarPix(banco.pix_tipo, banco.pix_chave, cnpjLimpo) !== null;
  const docs = c.documentos ?? [];
  const bancosFiltrados = useMemo(() => buscarBancos(buscaBanco), [buscaBanco]);

  const mudar = (campo: keyof Dados) => (v: string) => setDados((d) => ({ ...d, [campo]: v }));

  function irPara(n: number) {
    setEtapa(n);
    setMostrarErros(false);
    requestAnimationFrame(() => titulo.current?.focus());
  }

  async function salvar(parte: 'dados' | 'banco' | null, destino: number) {
    setOcupado(true);
    try {
      const p: { dados?: DadosIgreja; banco?: BancoIgreja; etapa: number } = { etapa: destino };
      if (parte === 'dados') p.dados = dados;
      if (parte === 'banco')
        p.banco = { ...banco, pix_tipo: banco.pix_tipo === '' ? null : banco.pix_tipo };
      const novo = await repasse.salvar(p);
      setC(novo);
      setBanco(bancoDe(novo));
      return true;
    } catch (e) {
      avisar((e as Error).message, 'erro');
      return false;
    } finally {
      setOcupado(false);
    }
  }

  /** Salva o rascunho; só avança se a etapa estiver sem erros. */
  async function continuar(parte: 'dados' | 'banco' | null, temErro: boolean) {
    if (temErro) setMostrarErros(true);
    const ok = await salvar(parte, temErro ? etapa : etapa + 1);
    if (!ok) return;
    if (temErro) avisar('Rascunho salvo. Confira os campos marcados para continuar.', 'info');
    else irPara(etapa + 1);
  }

  async function aoDigitarCep(v: string) {
    const cep = mascararCep(v);
    setDados((d) => ({ ...d, cep }));
    if (!validarCep(cep)) return setCepStatus('');
    setCepStatus('Procurando o endereço…');
    const e = await buscarCep(cep);
    if (!e) return setCepStatus('Não achamos este CEP agora. Preencha o endereço manualmente.');
    setDados((d) =>
      d.cep === cep
        ? {
            ...d,
            logradouro: e.logradouro || d.logradouro,
            bairro: e.bairro || d.bairro,
            cidade: e.cidade || d.cidade,
            uf: e.uf || d.uf,
          }
        : d,
    );
    setCepStatus('Endereço preenchido pelo CEP. Confira e complete o número.');
  }

  async function anexar(tipo: (typeof DOCUMENTOS)[number]['tipo'], arquivo: File | undefined) {
    if (!arquivo) return;
    setOcupado(true);
    try {
      await enviarAnexo(c.igreja_id, tipo, arquivo);
      const novo = await repasse.cadastro();
      if (novo.acesso) setC(novo);
      avisar('Documento anexado.', 'sucesso');
    } catch (e) {
      avisar((e as Error).message, 'erro');
    } finally {
      setOcupado(false);
    }
  }

  async function aceitarTermo() {
    setOcupado(true);
    try {
      setC(await repasse.aceitarTermo(nomeTermo, VERSAO_TERMO));
      avisar('Aceite registrado.', 'sucesso');
    } catch (e) {
      avisar((e as Error).message, 'erro');
    } finally {
      setOcupado(false);
    }
  }

  const enviar = useCallback(async () => {
    setOcupado(true);
    try {
      const s = await enviarCadastro(c.cnpj_simulado);
      if (s.tipo === 'aguardando') {
        setEspera(s);
      } else {
        setEspera(null);
        avisar(
          s.resultado.listada
            ? 'Sua igreja já está na lista.'
            : 'O cadastro voltou com pendências. Veja o motivo de cada item.',
          s.resultado.listada ? 'sucesso' : 'info',
        );
      }
      const novo = await repasse.cadastro();
      if (novo.acesso) setC(novo);
    } catch (e) {
      avisar((e as Error).message, 'erro');
    } finally {
      setOcupado(false);
    }
  }, [c.cnpj_simulado, avisar]);

  // Receita instável: com a página aberta, a nova tentativa sai sozinha no horário marcado.
  const proximaTentativa =
    espera?.proxima_em ??
    (!listada &&
    c.receita?.estado === 'instavel' &&
    c.receita_tentativas > 0 &&
    c.receita_ultima_tentativa
      ? new Date(
          new Date(c.receita_ultima_tentativa).getTime() + INTERVALO_RECEITA_MS,
        ).toISOString()
      : null);
  useEffect(() => {
    if (!proximaTentativa) return;
    const falta = Math.max(1000, new Date(proximaTentativa).getTime() - Date.now() + 1000);
    const t = setTimeout(() => void enviar(), falta);
    return () => clearTimeout(t);
  }, [proximaTentativa, enviar]);

  return (
    <>
      <AvisosAssinatura />
      <p className="mt-6 flex flex-wrap items-center gap-2 text-ink-suave">
        <Selo tom={listada ? 'ok' : c.listagem === 'rascunho' ? 'neutro' : 'atencao'}>
          Lista: {NOME_LISTAGEM[c.listagem]}
        </Selo>
        <Selo tom={c.repasse === 'liberado' ? 'ok' : 'neutro'}>
          Repasse: {NOME_REPASSE[c.repasse]}
        </Selo>
        {listada && (
          <Link href="/igreja/repasse" className="underline underline-offset-4">
            Abrir o painel de repasse
          </Link>
        )}
      </p>
      {c.cnpj_simulado && (
        <p
          role="note"
          className="mt-4 rounded-sm border border-[var(--btb-gold)] px-4 py-3 text-ink"
        >
          <strong className="text-ouro">Conferência do CNPJ simulada.</strong> Neste modo de
          apresentação o cadastro não é consultado na Receita Federal.
        </p>
      )}
      {c.listagem === 'suspensa' && (
        <p role="alert" className="cartao mt-4 p-5 text-ink">
          A igreja está suspensa da lista{c.motivo ? `: ${c.motivo}` : '.'} Fale com a administração
          para regularizar.
        </p>
      )}

      <nav aria-label="Etapas do cadastro" className="mt-8">
        <ol className="m-0 flex list-none flex-wrap gap-2 p-0">
          {ETAPAS.map((nome, i) => (
            <li key={nome}>
              <button
                type="button"
                aria-current={etapa === i + 1 ? 'step' : undefined}
                onClick={() => irPara(i + 1)}
                className={`min-h-11 rounded-full border px-4 text-[0.875rem] font-semibold ${
                  etapa === i + 1 ? 'border-ink bg-ink text-bg' : 'border-line text-ink-suave'
                }`}
              >
                {i + 1}. {nome}
              </button>
            </li>
          ))}
        </ol>
      </nav>

      <h2 ref={titulo} tabIndex={-1} className="frase mt-8 text-[2rem] text-ink outline-none">
        {etapa}. {ETAPAS[etapa - 1]}
      </h2>

      {etapa === 1 && (
        <form
          noValidate
          onSubmit={(e) => {
            e.preventDefault();
            void continuar('dados', Object.keys(errosDados).length > 0);
          }}
          className="mt-5 flex flex-col gap-5"
        >
          {listada && (
            <p className="m-0 text-[0.9375rem] text-ink-suave">
              Com a igreja na lista, o CNPJ e a razão social só mudam pela administração.
            </p>
          )}
          <Campo
            rotulo="Razão social"
            valor={dados.razao_social}
            aoMudar={mudar('razao_social')}
            erro={mostrarErros ? errosDados.razao_social : undefined}
            ajuda="Igual ao cartão CNPJ. Será comparada com a Receita Federal."
            maxLength={200}
            readOnly={listada}
            autoComplete="organization"
          />
          <Campo
            rotulo="Nome fantasia"
            valor={dados.nome_fantasia}
            aoMudar={mudar('nome_fantasia')}
            erro={mostrarErros ? errosDados.nome_fantasia : undefined}
            ajuda="É o nome que aparece na lista de igrejas."
            maxLength={120}
          />
          <Campo
            rotulo="CNPJ"
            valor={dados.cnpj}
            aoMudar={(v) => setDados((d) => ({ ...d, cnpj: mascararCnpj(v) }))}
            erro={mostrarErros || dados.cnpj.length === 18 ? errosDados.cnpj : undefined}
            placeholder="00.000.000/0000-00"
            maxLength={18}
            readOnly={listada}
            className="max-w-[260px]"
          />
          <div className="flex flex-col gap-2">
            <Campo
              rotulo="CEP"
              valor={dados.cep}
              aoMudar={(v) => void aoDigitarCep(v)}
              erro={mostrarErros ? errosDados.cep : undefined}
              placeholder="00000-000"
              inputMode="numeric"
              maxLength={9}
              autoComplete="postal-code"
              className="max-w-[200px]"
            />
            <span role="status" className="text-[0.8125rem] text-ink-muted">
              {cepStatus}
            </span>
          </div>
          <div className="grid gap-5 sm:grid-cols-[1fr_140px]">
            <Campo
              rotulo="Rua ou avenida"
              valor={dados.logradouro}
              aoMudar={mudar('logradouro')}
              erro={mostrarErros ? errosDados.logradouro : undefined}
              maxLength={160}
              autoComplete="address-line1"
            />
            <Campo
              rotulo="Número"
              valor={dados.numero}
              aoMudar={mudar('numero')}
              erro={mostrarErros ? errosDados.numero : undefined}
              maxLength={20}
            />
          </div>
          <div className="grid gap-5 sm:grid-cols-2">
            <Campo
              rotulo="Complemento (opcional)"
              valor={dados.complemento}
              aoMudar={mudar('complemento')}
              maxLength={80}
            />
            <Campo
              rotulo="Bairro"
              valor={dados.bairro}
              aoMudar={mudar('bairro')}
              erro={mostrarErros ? errosDados.bairro : undefined}
              maxLength={100}
            />
          </div>
          <div className="grid grid-cols-[1fr_110px] gap-5">
            <Campo
              rotulo="Cidade"
              valor={dados.cidade}
              aoMudar={mudar('cidade')}
              erro={mostrarErros ? errosDados.cidade : undefined}
              maxLength={120}
            />
            <label className="flex flex-col gap-2">
              <span className="font-semibold text-ink">UF</span>
              <select
                value={dados.uf}
                onChange={(e) => mudar('uf')(e.target.value)}
                aria-invalid={mostrarErros && errosDados.uf ? true : undefined}
                className={CAMPO}
              >
                <option value="">UF</option>
                {UFS.map((u) => (
                  <option key={u}>{u}</option>
                ))}
              </select>
            </label>
          </div>
          <div className="grid gap-5 sm:grid-cols-2">
            <Campo
              rotulo="Telefone"
              valor={dados.telefone}
              aoMudar={(v) => setDados((d) => ({ ...d, telefone: mascararTelefone(v) }))}
              erro={mostrarErros ? errosDados.telefone : undefined}
              type="tel"
              inputMode="tel"
              placeholder="(00) 00000-0000"
              maxLength={16}
              autoComplete="tel-national"
            />
            <Campo
              rotulo="E-mail da igreja"
              valor={dados.email}
              aoMudar={mudar('email')}
              erro={mostrarErros ? errosDados.email : undefined}
              type="email"
              maxLength={160}
              autoComplete="email"
            />
          </div>
          <Campo
            rotulo="Denominação"
            valor={dados.denominacao}
            aoMudar={mudar('denominacao')}
            erro={mostrarErros ? errosDados.denominacao : undefined}
            ajuda="Por exemplo: Batista, Assembleia de Deus, Presbiteriana, independente."
            maxLength={120}
          />
          <button
            type="submit"
            disabled={ocupado}
            className="botao-principal self-start disabled:opacity-60"
          >
            {ocupado ? 'Salvando…' : 'Salvar e continuar'}
          </button>
        </form>
      )}

      {etapa === 2 && (
        <div className="mt-5 flex flex-col gap-5">
          <p className="m-0 text-ink-suave">
            Três anexos obrigatórios, em PDF, JPG ou PNG, com até 10 MB cada. Ficam guardados em
            área privada: só você e a administração conseguem abrir.
          </p>
          <ul className="m-0 flex list-none flex-col gap-4 p-0">
            {DOCUMENTOS.map((d) => {
              const atual = docs.find((x) => x.tipo === d.tipo);
              return (
                <li key={d.tipo} className="cartao flex flex-col gap-3 p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-semibold text-ink">{d.rotulo}</span>
                    <Selo tom={atual ? 'ok' : 'neutro'}>{atual ? 'Anexado' : 'Falta anexar'}</Selo>
                  </div>
                  <span className="text-[0.875rem] text-ink-suave">{d.ajuda}</span>
                  {atual && (
                    <span className="text-[0.875rem] text-ink-suave">
                      {atual.nome} · enviado em {dataHora(atual.enviado_em)}{' '}
                      <button
                        type="button"
                        onClick={() =>
                          void abrirAnexo(atual.caminho).catch((e: Error) =>
                            avisar(e.message, 'erro'),
                          )
                        }
                        className="min-h-11 px-2 text-ink underline underline-offset-4"
                      >
                        Abrir
                      </button>
                    </span>
                  )}
                  <label className="flex flex-col gap-2 text-[0.9375rem] text-ink">
                    <span>{atual ? 'Trocar o arquivo' : 'Escolher o arquivo'}</span>
                    <input
                      type="file"
                      accept="application/pdf,image/jpeg,image/png"
                      disabled={ocupado}
                      onChange={(e) => {
                        void anexar(d.tipo, e.target.files?.[0]);
                        e.target.value = '';
                      }}
                      className="min-h-11 text-ink-suave file:mr-3 file:min-h-11 file:rounded-full file:border file:border-line file:bg-surface file:px-4 file:text-ink"
                    />
                  </label>
                </li>
              );
            })}
          </ul>
          {listada && (
            <p className="m-0 text-[0.9375rem] text-ink-suave">
              Trocar um documento com o repasse liberado bloqueia o repasse até nova conferência.
            </p>
          )}
          {mostrarErros && docs.length < 3 && (
            <p role="alert" className="m-0 text-ink">
              Anexe os três documentos para continuar.
            </p>
          )}
          <button
            type="button"
            disabled={ocupado}
            onClick={() => void continuar(null, docs.length < 3)}
            className="botao-principal self-start disabled:opacity-60"
          >
            Continuar
          </button>
        </div>
      )}

      {etapa === 3 && (
        <form
          noValidate
          onSubmit={(e) => {
            e.preventDefault();
            void continuar('banco', errosConta.length > 0 || !banco.banco_nome);
          }}
          className="mt-5 flex flex-col gap-5"
        >
          <Campo rotulo="Tipo de conta" valor="Conta corrente" readOnly />
          <Campo
            rotulo="Titular da conta"
            valor={dados.cnpj ? `CNPJ ${dados.cnpj}` : 'Preencha o CNPJ na etapa 1'}
            ajuda="O repasse só é feito para conta em nome do CNPJ da igreja."
            readOnly
          />
          <fieldset className="m-0 flex flex-col gap-3 border-0 p-0">
            <legend className="mb-2 p-0 font-semibold text-ink">Banco</legend>
            <label className="flex flex-col gap-2">
              <span className="text-[0.875rem] text-ink-suave">
                Procure pelo código ou pelo nome
              </span>
              <input
                type="search"
                value={buscaBanco}
                onChange={(e) => setBuscaBanco(e.target.value)}
                placeholder="Ex.: 001 ou Banco do Brasil"
                className={CAMPO}
              />
            </label>
            <span role="status" className="text-[0.8125rem] text-ink-muted">
              {buscaBanco.trim()
                ? `${bancosFiltrados.length} resultado(s)`
                : `Mais usados no topo. ${bancosFiltrados.length} instituições na lista.`}
            </span>
            <ul className="m-0 flex max-h-[300px] list-none flex-col gap-1 overflow-y-auto rounded-sm border border-line p-2">
              {bancosFiltrados.map((b, i) => (
                <li
                  key={b.codigo}
                  className={
                    !buscaBanco.trim() && i === BANCOS_MAIS_USADOS.length
                      ? 'mt-2 border-t border-line pt-2'
                      : ''
                  }
                >
                  <label className="flex min-h-11 cursor-pointer items-center gap-3 rounded-sm px-2 text-ink has-[:checked]:bg-surface-2">
                    <input
                      type="radio"
                      name="banco"
                      checked={banco.banco_codigo === b.codigo}
                      onChange={() =>
                        setBanco((x) => ({ ...x, banco_codigo: b.codigo, banco_nome: b.nome }))
                      }
                      className="h-5 w-5 shrink-0"
                    />
                    <span>
                      <span className="font-semibold">{b.codigo}</span> {b.nome}
                    </span>
                  </label>
                </li>
              ))}
            </ul>
            {banco.banco_codigo && (
              <span className="text-ink">
                Escolhido: {banco.banco_codigo} {banco.banco_nome}
              </span>
            )}
          </fieldset>
          <div className="grid gap-5 sm:grid-cols-[140px_1fr_110px]">
            <Campo
              rotulo="Agência"
              valor={banco.agencia}
              aoMudar={(v) =>
                setBanco((x) => ({ ...x, agencia: v.replace(/\D/g, '').slice(0, 4) }))
              }
              ajuda="4 dígitos, sem o dígito."
              inputMode="numeric"
              maxLength={4}
            />
            <Campo
              rotulo="Conta"
              valor={banco.conta}
              aoMudar={(v) => setBanco((x) => ({ ...x, conta: v.replace(/\D/g, '').slice(0, 12) }))}
              ajuda="Só números, sem o dígito."
              inputMode="numeric"
              maxLength={12}
            />
            <Campo
              rotulo="Dígito"
              valor={banco.digito}
              aoMudar={(v) =>
                setBanco((x) => ({
                  ...x,
                  digito: v
                    .toUpperCase()
                    .replace(/[^0-9X]/g, '')
                    .slice(0, 1),
                }))
              }
              maxLength={1}
            />
          </div>
          {mostrarErros && errosConta.length > 0 && (
            <ul role="alert" className="m-0 flex list-disc flex-col gap-1 pl-5 text-ink">
              {errosConta.map((e) => (
                <li key={e}>{e}</li>
              ))}
            </ul>
          )}
          {listada && c.repasse === 'liberado' && (
            <p className="m-0 text-[0.9375rem] text-ink">
              Atenção: mudar a conta ou a chave PIX bloqueia o repasse até nova conferência. A
              igreja continua na lista.
            </p>
          )}
          <button
            type="submit"
            disabled={ocupado}
            className="botao-principal self-start disabled:opacity-60"
          >
            {ocupado ? 'Salvando…' : 'Salvar e continuar'}
          </button>
        </form>
      )}

      {etapa === 4 && (
        <form
          noValidate
          onSubmit={(e) => {
            e.preventDefault();
            void continuar('banco', !pixValido);
          }}
          className="mt-5 flex flex-col gap-5"
        >
          <fieldset className="m-0 flex flex-col gap-2 border-0 p-0">
            <legend className="mb-2 p-0 font-semibold text-ink">Tipo de chave</legend>
            {(Object.keys(NOME_TIPO_PIX) as TipoPix[]).map((t) => (
              <label key={t} className="flex min-h-11 items-center gap-3 text-ink">
                <input
                  type="radio"
                  name="pix_tipo"
                  checked={banco.pix_tipo === t}
                  onChange={() =>
                    setBanco((x) => ({
                      ...x,
                      pix_tipo: t,
                      pix_chave: t === 'cnpj' ? mascararCnpj(cnpjLimpo) : '',
                    }))
                  }
                  className="h-5 w-5"
                />
                {NOME_TIPO_PIX[t]}
              </label>
            ))}
          </fieldset>
          {banco.pix_tipo !== '' && (
            <Campo
              rotulo="Chave PIX"
              valor={banco.pix_chave}
              aoMudar={(v) => {
                const t = banco.pix_tipo;
                if (t !== '') setBanco((x) => ({ ...x, pix_chave: mascararPix(t, v) }));
              }}
              readOnly={banco.pix_tipo === 'cnpj'}
              erro={
                mostrarErros && !pixValido
                  ? banco.pix_tipo === 'cnpj'
                    ? 'A chave CNPJ precisa ser o CNPJ válido da igreja (etapa 1).'
                    : banco.pix_tipo === 'telefone'
                      ? 'Celular com DDD, por exemplo (63) 99999-0000.'
                      : 'A chave aleatória tem 32 letras e números, no formato 00000000-0000-0000-0000-000000000000.'
                  : undefined
              }
              ajuda={
                banco.pix_tipo === 'cnpj'
                  ? 'Preenchida com o CNPJ da igreja.'
                  : banco.pix_tipo === 'telefone'
                    ? 'Celular cadastrado como chave na conta da igreja.'
                    : 'Copie a chave aleatória do aplicativo do banco.'
              }
              inputMode={banco.pix_tipo === 'telefone' ? 'tel' : 'text'}
              maxLength={banco.pix_tipo === 'aleatoria' ? 36 : 18}
              autoCapitalize="none"
              spellCheck={false}
            />
          )}
          {mostrarErros && banco.pix_tipo === '' && (
            <p role="alert" className="m-0 text-ink">
              Escolha o tipo de chave.
            </p>
          )}
          <p className="m-0 text-[0.8125rem] text-ink-muted">
            A chave precisa ser de titularidade do CNPJ da igreja. A titularidade da conta e da
            chave é conferida antes do primeiro repasse.
          </p>
          <button
            type="submit"
            disabled={ocupado}
            className="botao-principal self-start disabled:opacity-60"
          >
            {ocupado ? 'Salvando…' : 'Salvar e continuar'}
          </button>
        </form>
      )}

      {etapa === 5 && (
        <div className="mt-5 flex flex-col gap-5">
          <p className="m-0 text-[0.875rem] text-ink-suave">
            Minuta do termo (versão {VERSAO_TERMO}). O texto definitivo depende da revisão do
            advogado antes de qualquer repasse real.
          </p>
          <div
            role="region"
            aria-label="Termo de parceria"
            tabIndex={0}
            className="cartao flex max-h-[420px] flex-col gap-4 overflow-y-auto p-5"
          >
            {TERMO_PARCERIA.map((t) => (
              <div key={t.titulo}>
                <h3 className="m-0 font-semibold text-ink">{t.titulo}</h3>
                <p className="m-0 mt-1 text-ink-suave">{t.texto}</p>
              </div>
            ))}
          </div>
          {c.termo.aceito_em && (
            <p className="m-0 text-ink">
              <Selo tom="ok">Aceito</Selo> por {c.termo.nome} em {dataHora(c.termo.aceito_em)} · IP{' '}
              {c.termo.ip} · versão {c.termo.versao}
            </p>
          )}
          <Campo
            rotulo="Nome completo do representante legal"
            valor={nomeTermo}
            aoMudar={setNomeTermo}
            maxLength={120}
            autoComplete="name"
          />
          <label className="flex items-start gap-3 text-ink">
            <input
              type="checkbox"
              checked={liTermo}
              onChange={(e) => setLiTermo(e.target.checked)}
              className="mt-1 h-5 w-5 shrink-0"
            />
            <span>
              Li o termo de parceria e aceito em nome da igreja, como representante legal.
              <span className="block text-[0.8125rem] text-ink-muted">
                Registramos o seu nome, a data, a hora e o endereço IP do aceite.
              </span>
            </span>
          </label>
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              disabled={ocupado || !liTermo || nomeTermo.trim().length < 5}
              onClick={() => void aceitarTermo()}
              className="botao-principal disabled:opacity-60"
            >
              {c.termo.aceito_em ? 'Aceitar de novo' : 'Aceitar o termo'}
            </button>
            <button
              type="button"
              disabled={ocupado}
              onClick={() => void continuar(null, !c.termo.aceito_em)}
              className="botao-secundario text-ink disabled:opacity-60"
            >
              Continuar
            </button>
          </div>
          {mostrarErros && !c.termo.aceito_em && (
            <p role="alert" className="m-0 text-ink">
              Aceite o termo para continuar.
            </p>
          )}
        </div>
      )}

      {etapa === 6 && (
        <div className="mt-5 flex flex-col gap-5">
          <p className="m-0 text-ink-suave">
            Ao enviar, conferimos na hora: CNPJ, situação na Receita Federal, razão social, anexos,
            conta, chave PIX e termo. Se tudo passar, a igreja entra na lista imediatamente. O
            repasse começa retido e é liberado depois da conferência dos documentos e da conta, com
            o valor acumulado desde o primeiro mês.
          </p>
          {c.checagens.length > 0 && (
            <ul
              aria-label="Resultado das checagens"
              className="m-0 flex list-none flex-col gap-2 p-0"
            >
              {c.checagens.map((x) => (
                <li key={x.item} className="cartao flex flex-col gap-1 p-4">
                  <span className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-semibold text-ink">
                      {NOME_CHECAGEM[x.item] ?? x.item}
                    </span>
                    <Selo tom={x.ok ? 'ok' : 'atencao'}>
                      {x.ok ? (x.simulada ? 'Simulado' : 'Certo') : 'Corrigir'}
                    </Selo>
                  </span>
                  {x.motivo && <span className="text-ink">{x.motivo}</span>}
                </li>
              ))}
            </ul>
          )}
          {proximaTentativa && (
            <p role="status" className="cartao m-0 p-5 text-ink">
              {espera?.mensagem ??
                'A Receita Federal estava instável na última tentativa. O cadastro está guardado.'}{' '}
              Próxima tentativa automática às {dataHora(proximaTentativa)}, com esta página aberta.
            </p>
          )}
          {listada ? (
            <p role="status" className="cartao m-0 p-5 text-ink">
              Sua igreja já está na lista{c.listada_em ? ` desde ${dataHora(c.listada_em)}` : ''}.
              Quem assina o Back to Base+ já pode escolhê-la.{' '}
              <Link href="/igreja/repasse" className="underline underline-offset-4">
                Abrir o painel de repasse
              </Link>
            </p>
          ) : (
            <button
              type="button"
              disabled={ocupado || c.listagem === 'suspensa'}
              onClick={() => void enviar()}
              className="botao-principal self-start disabled:opacity-60"
            >
              {ocupado
                ? 'Conferindo…'
                : c.listagem === 'pendencia'
                  ? 'Enviar de novo'
                  : 'Enviar cadastro'}
            </button>
          )}
        </div>
      )}
    </>
  );
}

function CadastroDaIgreja({ m }: { m: MinhaIgreja }) {
  const [c, setC] = useState<CadastroOuRecusa | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  useEffect(() => {
    if (m.papel !== 'titular') return;
    repasse
      .cadastro()
      .then(setC)
      .catch((e: Error) => setErro(e.message));
  }, [m.papel]);
  if (m.papel !== 'titular')
    return (
      <p className="mt-8 text-ink-muted">
        Só o pastor titular, como representante legal, faz o cadastro da igreja para repasse.
      </p>
    );
  if (erro)
    return (
      <p role="alert" className="mt-8 text-ink">
        {erro}
      </p>
    );
  if (c === null)
    return (
      <p role="status" className="mt-8 text-ink-muted">
        Carregando…
      </p>
    );
  if (!c.acesso)
    return (
      <div className="cartao mt-8 flex flex-col gap-3 p-6">
        <p className="m-0 text-ink">{c.motivo}</p>
        <p className="m-0 text-[0.9375rem] text-ink-suave">
          O cadastro para repasse é feito pelo pastor titular com perfil de pastor verificado.
        </p>
      </div>
    );
  return <Formulario inicial={c} />;
}

export default function CadastroParaRepasse() {
  return (
    <PortaIgreja
      titulo="Cadastrar minha igreja para repasse"
      texto="Dados, documentos, conta e chave PIX da igreja. O rascunho fica salvo a cada etapa."
    >
      {(m) => <CadastroDaIgreja m={m} />}
    </PortaIgreja>
  );
}
