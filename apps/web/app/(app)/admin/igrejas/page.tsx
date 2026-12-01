'use client';

import {
  formatarReais,
  mascararCnpj,
  mascararPix,
  mascararTelefone,
  NOME_TIPO_PIX,
} from '@back-to-base/core';
import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { useAviso } from '@/components/app/Avisos';
import { Carregando } from '@/components/app/Estados';
import { AreaRestrita, AvisosAssinatura, CAMPO, Selo, useAdmin } from '@/components/app/RepasseUI';
import {
  abrirAnexo,
  dataHora,
  DOCUMENTOS,
  NOME_CHECAGEM,
  NOME_LISTAGEM,
  NOME_REPASSE,
  repasse,
  type Cadastro,
  type Historico,
  type IgrejaNaFila,
} from '@/lib/repasse';

type Detalhe = Omit<Cadastro, 'acesso'>;

const NOME_HISTORICO: Record<string, string> = {
  dados_alterados: 'Dados alterados',
  conta_alterada: 'Conta ou chave PIX alterada',
  documento_enviado: 'Documento enviado',
  termo_aceito: 'Termo de parceria aceito',
  listagem: 'Listagem',
  repasse: 'Repasse',
  repasse_pago: 'Repasse pago',
};
const ORIGEM = {
  representante: 'representante',
  administrador: 'administração',
  sistema: 'sistema',
};

function resumoHistorico(h: Historico): string {
  const d = h.detalhe;
  const s = (v: unknown) => (typeof v === 'string' || typeof v === 'number' ? String(v) : '');
  if (h.tipo === 'listagem' || h.tipo === 'repasse')
    return `${s(d.de)} para ${s(d.para)}${d.motivo ? `: ${s(d.motivo)}` : ''}${d.cnpj_simulado ? ' (CNPJ simulado)' : ''}`;
  if (h.tipo === 'conta_alterada' && Array.isArray(d.campos)) return d.campos.map(s).join(', ');
  if (h.tipo === 'dados_alterados') return Object.keys(d).join(', ');
  if (h.tipo === 'documento_enviado') return s(d.tipo);
  if (h.tipo === 'repasse_pago')
    return `${s(d.competencia)} · ${formatarReais(Number(d.centavos) || 0)}`;
  return '';
}

function Linha({ rotulo, children }: { rotulo: string; children: React.ReactNode }) {
  return (
    <div className="grid gap-1 border-b border-line py-2 sm:grid-cols-[200px_1fr]">
      <dt className="text-[0.875rem] text-ink-muted">{rotulo}</dt>
      <dd className="m-0 break-words text-ink">{children}</dd>
    </div>
  );
}

function Conferencia({
  id,
  aoMudar,
  fechar,
}: {
  id: string;
  aoMudar: () => void;
  fechar: () => void;
}) {
  const avisar = useAviso();
  const [d, setD] = useState<Detalhe | null>(null);
  const [docsOk, setDocsOk] = useState(false);
  const [contaOk, setContaOk] = useState(false);
  const [motivo, setMotivo] = useState('');
  const [ocupado, setOcupado] = useState(false);
  const carregar = useCallback(
    () =>
      repasse
        .adminDetalhe(id)
        .then(setD)
        .catch((e: Error) => avisar(e.message, 'erro')),
    [id, avisar],
  );
  useEffect(() => {
    setD(null);
    setDocsOk(false);
    setContaOk(false);
    setMotivo('');
    void carregar();
  }, [carregar]);

  async function agir(f: () => Promise<unknown>, ok: string) {
    setOcupado(true);
    try {
      await f();
      avisar(ok, 'sucesso');
      setMotivo('');
      await carregar();
      aoMudar();
    } catch (e) {
      avisar((e as Error).message, 'erro');
    } finally {
      setOcupado(false);
    }
  }

  if (!d)
    return (
      <p role="status" className="mt-6 text-ink-muted">
        Carregando a igreja…
      </p>
    );
  const dados = d.dados;
  const simulada = Boolean(d.receita?.simulada);
  const semMotivo = motivo.trim().length < 3;
  return (
    <section aria-labelledby="t-conf" className="cartao mt-6 flex flex-col gap-6 p-5 sm:p-7">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <h2 id="t-conf" className="frase m-0 text-[2rem] leading-tight text-ink">
          {dados.nome_fantasia ?? d.nome}
        </h2>
        <button type="button" onClick={fechar} className="min-h-11 px-2 text-ink-suave underline">
          Fechar
        </button>
      </div>
      <p className="m-0 flex flex-wrap gap-2">
        <Selo tom={d.listagem === 'listada' ? 'ok' : 'atencao'}>
          Lista: {NOME_LISTAGEM[d.listagem]}
        </Selo>
        <Selo tom={d.repasse === 'liberado' ? 'ok' : 'neutro'}>
          Repasse: {NOME_REPASSE[d.repasse]}
        </Selo>
        {simulada && <Selo tom="atencao">Conferência do CNPJ simulada</Selo>}
      </p>
      {d.motivo && <p className="m-0 text-ink">Motivo registrado: {d.motivo}</p>}

      <div>
        <h3 className="rotulo-ouro m-0">Razão social: informada e Receita</h3>
        <dl className="m-0 mt-2">
          <Linha rotulo="Informada pelo pastor">{dados.razao_social ?? 'não informada'}</Linha>
          <Linha rotulo="Na Receita Federal">
            {simulada
              ? 'Não consultada: conferência do CNPJ simulada'
              : (d.receita?.razao_social ?? 'sem consulta registrada')}
          </Linha>
          <Linha rotulo="Situação e natureza">
            {simulada
              ? 'Não consultadas'
              : `${d.receita?.situacao ?? '?'} · ${d.receita?.natureza_codigo ?? '?'} ${d.receita?.natureza_descricao ?? ''}`}
          </Linha>
          <Linha rotulo="CNPJ">{mascararCnpj(dados.cnpj ?? '')}</Linha>
        </dl>
      </div>

      <div>
        <h3 className="rotulo-ouro m-0">Dados</h3>
        <dl className="m-0 mt-2">
          <Linha rotulo="Endereço">
            {[dados.logradouro, dados.numero, dados.complemento, dados.bairro]
              .filter(Boolean)
              .join(', ')}{' '}
            · {dados.cidade}, {dados.uf} · CEP {dados.cep}
          </Linha>
          <Linha rotulo="Contato">
            {mascararTelefone(dados.telefone ?? '')} · {dados.email}
          </Linha>
          <Linha rotulo="Denominação">{dados.denominacao}</Linha>
          <Linha rotulo="Termo de parceria">
            {d.termo.aceito_em
              ? `Aceito por ${d.termo.nome ?? ''} em ${dataHora(d.termo.aceito_em)} · IP ${d.termo.ip ?? ''} · versão ${d.termo.versao ?? ''}`
              : 'Ainda não aceito'}
          </Linha>
        </dl>
      </div>

      <div>
        <h3 className="rotulo-ouro m-0">Documentos</h3>
        <ul className="m-0 mt-3 flex list-none flex-col gap-2 p-0">
          {DOCUMENTOS.map((doc) => {
            const a = d.documentos?.find((x) => x.tipo === doc.tipo);
            return (
              <li key={doc.tipo} className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-ink">
                  {doc.rotulo}
                  {a && (
                    <span className="block text-[0.8125rem] text-ink-muted">
                      {a.nome} · {dataHora(a.enviado_em)}
                    </span>
                  )}
                </span>
                {a ? (
                  <button
                    type="button"
                    onClick={() =>
                      void abrirAnexo(a.caminho).catch((e: Error) => avisar(e.message, 'erro'))
                    }
                    className="botao-secundario min-h-11 text-ink"
                  >
                    Abrir
                  </button>
                ) : (
                  <Selo tom="atencao">Não enviado</Selo>
                )}
              </li>
            );
          })}
        </ul>
      </div>

      <div>
        <h3 className="rotulo-ouro m-0">Conta para repasse</h3>
        <dl className="m-0 mt-2">
          <Linha rotulo="Banco">
            {d.banco?.banco_codigo} {d.banco?.banco_nome}
          </Linha>
          <Linha rotulo="Agência e conta corrente">
            {d.banco?.agencia} · {d.banco?.conta}-{d.banco?.digito}
          </Linha>
          <Linha rotulo="Titular">CNPJ {mascararCnpj(dados.cnpj ?? '')}</Linha>
          <Linha rotulo="Chave PIX">
            {d.banco?.pix_tipo
              ? `${NOME_TIPO_PIX[d.banco.pix_tipo]}: ${mascararPix(d.banco.pix_tipo, d.banco.pix_chave ?? '')}`
              : 'não informada'}
          </Linha>
        </dl>
      </div>

      {d.checagens.length > 0 && (
        <div>
          <h3 className="rotulo-ouro m-0">Checagens automáticas</h3>
          <ul className="m-0 mt-3 flex list-none flex-col gap-1 p-0 text-ink-suave">
            {d.checagens.map((x) => (
              <li key={x.item}>
                {x.ok ? (x.simulada ? 'Simulado' : 'Certo') : 'Falhou'}:{' '}
                {NOME_CHECAGEM[x.item] ?? x.item}
                {x.motivo ? ` (${x.motivo})` : ''}
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="flex flex-col gap-4 border-t border-line pt-5">
        <h3 className="rotulo-ouro m-0">Conferência humana e ações</h3>
        {d.listagem === 'listada' && d.repasse !== 'liberado' && (
          <>
            {simulada && (
              <p role="note" className="m-0 text-ink">
                O CNPJ desta igreja não foi consultado na Receita (simulação). Antes de qualquer
                repasse real, refaça a conferência com a consulta ligada.
              </p>
            )}
            <label className="flex items-start gap-3 text-ink">
              <input
                type="checkbox"
                checked={docsOk}
                onChange={(e) => setDocsOk(e.target.checked)}
                className="mt-1 h-5 w-5 shrink-0"
              />
              Conferi os documentos: a razão social é igual à do cartão CNPJ e o representante legal
              do estatuto ou da ata é o mesmo do documento com foto.
            </label>
            <label className="flex items-start gap-3 text-ink">
              <input
                type="checkbox"
                checked={contaOk}
                onChange={(e) => setContaOk(e.target.checked)}
                className="mt-1 h-5 w-5 shrink-0"
              />
              A titularidade da conta e da chave PIX foi confirmada em nome do CNPJ da igreja.
            </label>
            <button
              type="button"
              disabled={ocupado || !docsOk || !contaOk}
              onClick={() =>
                void agir(() => repasse.adminLiberar(id, docsOk, contaOk), 'Repasse liberado.')
              }
              className="botao-principal self-start disabled:opacity-60"
            >
              Liberar o repasse
            </button>
          </>
        )}
        {d.listagem === 'suspensa' ? (
          <button
            type="button"
            disabled={ocupado}
            onClick={() => void agir(() => repasse.adminReativar(id), 'Igreja de volta à lista.')}
            className="botao-secundario self-start text-ink disabled:opacity-60"
          >
            Reativar na lista
          </button>
        ) : (
          <>
            <label className="flex flex-col gap-2">
              <span className="font-semibold text-ink">
                Motivo (para bloquear, devolver ou suspender)
              </span>
              <textarea
                value={motivo}
                onChange={(e) => setMotivo(e.target.value)}
                maxLength={500}
                rows={3}
                className={`${CAMPO} py-3`}
              />
              <span className="text-[0.8125rem] text-ink-muted">
                O pastor titular recebe o motivo num aviso.
              </span>
            </label>
            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                disabled={ocupado || semMotivo}
                onClick={() =>
                  void agir(() => repasse.adminBloquear(id, motivo), 'Repasse bloqueado.')
                }
                className="botao-secundario text-ink disabled:opacity-60"
              >
                Bloquear o repasse
              </button>
              {d.listagem === 'listada' && (
                <button
                  type="button"
                  disabled={ocupado || semMotivo}
                  onClick={() =>
                    void agir(
                      () => repasse.adminDevolver(id, motivo),
                      'Cadastro devolvido ao pastor com a pendência.',
                    )
                  }
                  className="botao-secundario text-ink disabled:opacity-60"
                >
                  Devolver com pendência
                </button>
              )}
              <button
                type="button"
                disabled={ocupado || semMotivo}
                onClick={() => {
                  if (
                    confirm(
                      'Suspender esta igreja? Ela some da lista e os assinantes vinculados são avisados.',
                    )
                  )
                    void agir(
                      () => repasse.adminSuspender(id, motivo),
                      'Igreja suspensa. Os assinantes vinculados foram avisados.',
                    );
                }}
                className="botao-secundario text-ink disabled:opacity-60"
              >
                Suspender da lista
              </button>
            </div>
          </>
        )}
      </div>

      <div>
        <h3 className="rotulo-ouro m-0">Histórico</h3>
        <ul className="m-0 mt-3 flex list-none flex-col gap-1 p-0 text-[0.875rem] text-ink-suave">
          {d.historico.map((h, i) => (
            <li key={`${h.criado_em}-${i}`}>
              {dataHora(h.criado_em)} · {ORIGEM[h.origem]} · {NOME_HISTORICO[h.tipo] ?? h.tipo}
              {resumoHistorico(h) ? `: ${resumoHistorico(h)}` : ''}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

export default function AdminIgrejas() {
  const { admin, local } = useAdmin();
  const avisar = useAviso();
  const [fila, setFila] = useState<{ cnpj_simulado: boolean; igrejas: IgrejaNaFila[] } | null>(
    null,
  );
  const [aberta, setAberta] = useState<string | null>(null);
  const carregar = useCallback(
    () =>
      repasse
        .adminFila()
        .then(setFila)
        .catch((e: Error) => avisar(e.message, 'erro')),
    [avisar],
  );
  useEffect(() => {
    if (admin) void carregar();
  }, [admin, carregar]);

  if (admin === null) return <Carregando />;
  if (!admin) return <AreaRestrita local={local} voltar="/admin/igrejas" />;
  const visiveis = fila?.igrejas.filter((i) => i.listagem !== 'rascunho') ?? [];
  const rascunhos = (fila?.igrejas.length ?? 0) - visiveis.length;
  return (
    <main className="mx-auto max-w-4xl px-4 pb-16 pt-[max(env(safe-area-inset-top),28px)] sm:px-8">
      <p className="sobrelinha text-ink-muted">Administração</p>
      <h1 className="titulo-marca mt-3 text-[1.375rem] text-ink">Igrejas e conferência</h1>
      <p className="mt-3 flex flex-wrap gap-x-5 gap-y-1">
        <Link href="/admin/repasse" className="text-ink underline underline-offset-4">
          Repasse: fechamento, totais e configuração
        </Link>
        <Link href="/admin" className="text-ink underline underline-offset-4">
          Estudos do plano
        </Link>
      </p>
      {fila?.cnpj_simulado && (
        <p
          role="note"
          className="mt-5 rounded-sm border border-[var(--btb-gold)] px-4 py-3 text-ink"
        >
          <strong className="text-ouro">Conferência do CNPJ simulada está ligada.</strong> Novos
          cadastros entram na lista sem consulta à Receita Federal. Desligue em Repasse,
          Configuração, antes de usar com igrejas reais.
        </p>
      )}
      <AvisosAssinatura />

      <section aria-labelledby="t-fila" className="mt-8">
        <h2 id="t-fila" className="frase m-0 text-[2rem] text-ink">
          Fila de conferência
        </h2>
        <p className="mt-2 text-[0.9375rem] text-ink-suave">
          Primeiro as igrejas da lista com repasse ainda não liberado, começando pelas que têm mais
          assinantes.
          {rascunhos > 0 && ` ${rascunhos} cadastro(s) ainda em rascunho não aparecem aqui.`}
        </p>
        {fila === null ? (
          <p role="status" className="mt-4 text-ink-muted">
            Carregando…
          </p>
        ) : visiveis.length === 0 ? (
          <p className="mt-4 text-ink-suave">Nenhuma igreja enviou o cadastro ainda.</p>
        ) : (
          <ul className="m-0 mt-4 flex list-none flex-col gap-2 p-0">
            {visiveis.map((i) => (
              <li key={i.id}>
                <button
                  type="button"
                  aria-expanded={aberta === i.id}
                  onClick={() => setAberta(aberta === i.id ? null : i.id)}
                  className={`cartao flex w-full flex-col gap-2 p-4 text-left ${aberta === i.id ? 'border-[var(--btb-gold)]' : ''}`}
                >
                  <span className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-semibold text-ink">{i.nome}</span>
                    <span className="text-ink">
                      {i.assinantes} {i.assinantes === 1 ? 'assinante' : 'assinantes'}
                    </span>
                  </span>
                  <span className="text-[0.875rem] text-ink-suave">
                    {mascararCnpj(i.cnpj ?? '')} · {i.cidade}, {i.uf} · saldo acumulado{' '}
                    {formatarReais(i.saldo_centavos)}
                  </span>
                  <span className="flex flex-wrap gap-2">
                    <Selo tom={i.listagem === 'listada' ? 'ok' : 'atencao'}>
                      {NOME_LISTAGEM[i.listagem]}
                    </Selo>
                    <Selo tom={i.repasse === 'liberado' ? 'ok' : 'neutro'}>
                      Repasse: {NOME_REPASSE[i.repasse]}
                    </Selo>
                    {i.cnpj_simulado && <Selo tom="atencao">CNPJ simulado</Selo>}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
      {aberta && (
        <Conferencia id={aberta} aoMudar={() => void carregar()} fechar={() => setAberta(null)} />
      )}
    </main>
  );
}
