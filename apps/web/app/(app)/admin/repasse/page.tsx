'use client';

import {
  formatarReais,
  mascararCnpj,
  montarCsv,
  prazoDoRepasse,
  reaisCsv,
} from '@back-to-base/core';
import Link from 'next/link';
import { useCallback, useEffect, useId, useState } from 'react';
import { useAviso } from '@/components/app/Avisos';
import { Carregando } from '@/components/app/Estados';
import {
  AreaRestrita,
  AvisoSimulacao,
  CAMPO,
  Selo,
  TabelaRolavel,
  TD,
  TH,
  useAdmin,
} from '@/components/app/RepasseUI';
import {
  dataCurta,
  NOME_EXTRATO,
  NOME_LISTAGEM,
  NOME_MEIO,
  NOME_REPASSE,
  nomeDoMes,
  repasse,
  type ConfigAdmin,
  type PagamentoAdmin,
  type PainelAdmin,
} from '@/lib/repasse';

/** "149,90" ou "149.90" -> 14990 centavos; null se não for um valor. */
function paraCentavos(texto: string): number | null {
  const t = texto.trim().replace(/\s|R\$/g, '');
  const n = Number(t.includes(',') ? t.replace(/\./g, '').replace(',', '.') : t);
  return t !== '' && Number.isFinite(n) && n >= 0 ? Math.round(n * 100) : null;
}
function paraPercentual(texto: string): number | null {
  const n = Number(texto.trim().replace(',', '.'));
  return texto.trim() !== '' && Number.isFinite(n) && n >= 0 && n <= 100 ? n : null;
}
const reais = (centavos: number) => reaisCsv(centavos);
const pct = (v: number) => String(Number(v)).replace('.', ',');

type CampoCfg = { chave: keyof ConfigAdmin; rotulo: string; tipo: 'reais' | 'pct'; ajuda?: string };
const CAMPOS: { titulo: string; campos: CampoCfg[] }[] = [
  {
    titulo: 'Preços do plano anual',
    campos: [
      {
        chave: 'parcela_centavos',
        rotulo: 'Parcela no cartão recorrente (12x), em R$',
        tipo: 'reais',
      },
      { chave: 'avista_centavos', rotulo: 'Valor à vista, em R$', tipo: 'reais' },
    ],
  },
  {
    titulo: 'Impostos e repasse',
    campos: [
      {
        chave: 'pct_impostos',
        rotulo: 'Impostos sobre o bruto, em %',
        tipo: 'pct',
        ajuda: 'Valor de exemplo. Defina com o contador.',
      },
      { chave: 'pct_igreja', rotulo: 'Parte da igreja sobre o líquido, em %', tipo: 'pct' },
      {
        chave: 'minimo_repasse_centavos',
        rotulo: 'Valor mínimo de repasse, em R$',
        tipo: 'reais',
        ajuda: 'Abaixo disso o valor acumula para o mês seguinte.',
      },
    ],
  },
  {
    titulo: 'Taxa do meio de pagamento',
    campos: [
      { chave: 'taxa_recorrente_pct', rotulo: 'Cartão recorrente, em %', tipo: 'pct' },
      {
        chave: 'taxa_recorrente_fixa',
        rotulo: 'Cartão recorrente, fixo por cobrança, em R$',
        tipo: 'reais',
      },
      { chave: 'taxa_cartao_pct', rotulo: 'Cartão à vista, em %', tipo: 'pct' },
      {
        chave: 'taxa_cartao_fixa',
        rotulo: 'Cartão à vista, fixo por cobrança, em R$',
        tipo: 'reais',
      },
      { chave: 'taxa_pix_pct', rotulo: 'PIX, em %', tipo: 'pct' },
      { chave: 'taxa_pix_fixa', rotulo: 'PIX, fixo por cobrança, em R$', tipo: 'reais' },
    ],
  },
];

function Configuracao({ cfg, aoSalvar }: { cfg: ConfigAdmin; aoSalvar: () => void }) {
  const avisar = useAviso();
  const id = useId();
  const inicial = useCallback(
    () =>
      Object.fromEntries(
        CAMPOS.flatMap((g) => g.campos).map((c) => [
          c.chave,
          c.tipo === 'reais' ? reais(Number(cfg[c.chave])) : pct(Number(cfg[c.chave])),
        ]),
      ) as Record<string, string>,
    [cfg],
  );
  const [v, setV] = useState(inicial);
  const [simulado, setSimulado] = useState(cfg.cnpj_simulado);
  const [ocupado, setOcupado] = useState(false);
  useEffect(() => {
    setV(inicial());
    setSimulado(cfg.cnpj_simulado);
  }, [inicial, cfg.cnpj_simulado]);

  async function salvar(e: React.FormEvent) {
    e.preventDefault();
    const p: Record<string, number | boolean> = { cnpj_simulado: simulado };
    for (const c of CAMPOS.flatMap((g) => g.campos)) {
      const n =
        c.tipo === 'reais' ? paraCentavos(v[c.chave] ?? '') : paraPercentual(v[c.chave] ?? '');
      if (n === null) return avisar(`Confira o campo "${c.rotulo}".`, 'erro');
      p[c.chave] = n;
    }
    setOcupado(true);
    try {
      await repasse.adminConfig(p as Partial<ConfigAdmin>);
      avisar('Configuração salva. Vale para os próximos pagamentos.', 'sucesso');
      aoSalvar();
    } catch (erro) {
      avisar((erro as Error).message, 'erro');
    } finally {
      setOcupado(false);
    }
  }

  return (
    <form onSubmit={salvar} className="mt-4 flex flex-col gap-6">
      {CAMPOS.map((g) => (
        <fieldset key={g.titulo} className="m-0 grid gap-4 border-0 p-0 sm:grid-cols-2">
          <legend className="mb-3 p-0 font-semibold text-ink">{g.titulo}</legend>
          {g.campos.map((c) => (
            <div key={c.chave} className="flex flex-col gap-2">
              <label htmlFor={`${id}-${c.chave}`} className="text-[0.9375rem] text-ink">
                {c.rotulo}
              </label>
              <input
                id={`${id}-${c.chave}`}
                inputMode="decimal"
                value={v[c.chave] ?? ''}
                onChange={(e) => setV((x) => ({ ...x, [c.chave]: e.target.value }))}
                className={CAMPO}
              />
              {c.ajuda && <span className="text-[0.8125rem] text-ink-muted">{c.ajuda}</span>}
            </div>
          ))}
        </fieldset>
      ))}
      <label className="flex items-start gap-3 text-ink">
        <input
          type="checkbox"
          checked={simulado}
          onChange={(e) => setSimulado(e.target.checked)}
          className="mt-1 h-5 w-5 shrink-0"
        />
        <span>
          Conferência do CNPJ simulada
          <span className="block text-[0.8125rem] text-ink-muted">
            Só para apresentação: o cadastro da igreja entra na lista sem consulta à Receita
            Federal. Fica marcado como simulação na fila e no histórico.
          </span>
        </span>
      </label>
      <button
        type="submit"
        disabled={ocupado}
        className="botao-principal self-start disabled:opacity-60"
      >
        {ocupado ? 'Salvando…' : 'Salvar configuração'}
      </button>
    </form>
  );
}

function baixarCsv(p: PainelAdmin) {
  const csv = montarCsv(
    [
      'Competência',
      'Igreja',
      'Razão social',
      'CNPJ',
      'Assinantes',
      'Bruto',
      'Taxas de pagamento',
      'Impostos',
      'Líquido',
      'Parte da igreja',
      'Estornos',
      'Saldo anterior',
      'Devido',
      'Pago no mês',
      'Saldo final',
      'Situação',
      'Comprovante',
      'Pago em',
    ],
    p.repasses.map((r) => [
      r.competencia.slice(0, 7),
      r.igreja,
      r.razao_social,
      mascararCnpj(r.cnpj ?? ''),
      r.assinantes,
      reais(r.bruto_centavos),
      reais(r.taxa_centavos),
      reais(r.impostos_centavos),
      reais(r.liquido_centavos),
      reais(r.parte_centavos),
      reais(r.estornos_centavos),
      reais(r.saldo_anterior_centavos),
      reais(r.devido_centavos),
      reais(r.a_pagar_centavos),
      reais(r.saldo_final_centavos),
      NOME_EXTRATO[r.status],
      r.comprovante,
      r.pago_em ? dataCurta(r.pago_em) : '',
    ]),
  );
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob(['﻿', csv], { type: 'text/csv;charset=utf-8' }));
  a.download = `back-to-base-repasses-${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}

export default function AdminRepasse() {
  const { admin, local } = useAdmin();
  const avisar = useAviso();
  const [p, setP] = useState<PainelAdmin | null>(null);
  const [mes, setMes] = useState('');
  const [pagamentos, setPagamentos] = useState<PagamentoAdmin[] | null>(null);
  const [ocupado, setOcupado] = useState(false);

  const carregar = useCallback(
    () =>
      repasse
        .adminPainel()
        .then((r) => {
          setP(r);
          setMes((m) => m || r.mes_atual.slice(0, 7));
        })
        .catch((e: Error) => avisar(e.message, 'erro')),
    [avisar],
  );
  useEffect(() => {
    if (admin) void carregar();
  }, [admin, carregar]);
  const carregarPagamentos = useCallback(() => {
    if (!mes) return;
    repasse
      .adminPagamentos(`${mes}-01`)
      .then(setPagamentos)
      .catch(() => setPagamentos([]));
  }, [mes]);
  useEffect(() => {
    if (admin) carregarPagamentos();
  }, [admin, carregarPagamentos]);

  async function agir(f: () => Promise<unknown>, ok: string) {
    setOcupado(true);
    try {
      await f();
      avisar(ok, 'sucesso');
      await carregar();
      carregarPagamentos();
    } catch (e) {
      avisar((e as Error).message, 'erro');
    } finally {
      setOcupado(false);
    }
  }

  if (admin === null) return <Carregando />;
  if (!admin) return <AreaRestrita local={local} voltar="/admin/repasse" />;
  if (!p) return <Carregando />;

  const emAndamento = mes === p.mes_atual.slice(0, 7);
  const refazendo = p.ultimo_fechado?.slice(0, 7) === mes;
  const pendentes = p.repasses.filter((r) => r.status === 'a_pagar');
  const bloqueados = p.por_igreja.filter((i) => i.repasse !== 'liberado' && i.saldo_centavos !== 0);
  const totalPago = p.por_igreja.reduce((s, i) => s + i.pago_centavos, 0);
  const totalPendente = p.por_igreja.reduce((s, i) => s + i.pendente_centavos, 0);
  const totalRetido = bloqueados.reduce((s, i) => s + i.saldo_centavos, 0);

  return (
    <main className="mx-auto max-w-5xl px-4 pb-16 pt-[max(env(safe-area-inset-top),28px)] sm:px-8">
      <p className="sobrelinha text-ink-muted">Administração</p>
      <h1 className="titulo-marca mt-3 text-[1.375rem] text-ink">Repasse às igrejas</h1>
      <p className="mt-3 flex flex-wrap gap-x-5 gap-y-1">
        <Link href="/admin/igrejas" className="text-ink underline underline-offset-4">
          Igrejas e conferência
        </Link>
        <Link href="/admin" className="text-ink underline underline-offset-4">
          Estudos do plano
        </Link>
      </p>
      <div className="mt-5">
        <AvisoSimulacao texto="Todas as assinaturas e pagamentos são simulados. Nenhum dinheiro entra ou sai; os valores servem para demonstrar o cálculo." />
      </div>

      <section aria-labelledby="t-totais" className="mt-8">
        <h2 id="t-totais" className="frase m-0 text-[2rem] text-ink">
          Visão geral
        </h2>
        <dl className="m-0 mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {(
            [
              [
                'Assinaturas ativas',
                `${p.assinaturas.ativas} (${p.assinaturas.com_igreja} com igreja, ${p.assinaturas.fiel_individual} individuais)`,
              ],
              ['Repasses pagos', formatarReais(totalPago)],
              [
                'Repasses pendentes',
                `${formatarReais(totalPendente)} em ${pendentes.length} extrato(s)`,
              ],
              [
                'Retido ou bloqueado',
                `${formatarReais(totalRetido)} em ${bloqueados.length} igreja(s)`,
              ],
              [
                'Pagamentos ainda não fechados',
                `${p.em_aberto.pagamentos} · bruto ${formatarReais(p.em_aberto.bruto_centavos)}`,
              ],
              [
                'Previsão das igrejas no que está aberto',
                formatarReais(p.em_aberto.igrejas_centavos),
              ],
            ] as const
          ).map(([rotulo, valor]) => (
            <div key={rotulo} className="cartao flex flex-col gap-1 p-4">
              <dt className="text-[0.8125rem] text-ink-muted">{rotulo}</dt>
              <dd className="m-0 font-semibold text-ink">{valor}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section aria-labelledby="t-fechar" className="mt-10">
        <h2 id="t-fechar" className="frase m-0 text-[2rem] text-ink">
          Fechamento mensal
        </h2>
        <p className="mt-2 text-[0.9375rem] text-ink-suave">
          O fechamento calcula a parte de cada igreja, desconta estornos de meses já fechados e
          acumula o que está retido ou abaixo do mínimo. Último mês fechado:{' '}
          {p.ultimo_fechado ? nomeDoMes(p.ultimo_fechado) : 'nenhum'}.
        </p>
        <div className="mt-4 flex flex-wrap items-end gap-3">
          <label className="flex flex-col gap-2">
            <span className="font-semibold text-ink">Mês de competência</span>
            <input
              type="month"
              value={mes}
              max={p.mes_atual.slice(0, 7)}
              onChange={(e) => setMes(e.target.value)}
              className={`${CAMPO} w-[200px]`}
            />
          </label>
          <button
            type="button"
            disabled={ocupado || !mes}
            onClick={() =>
              void agir(
                () => repasse.adminFechar(`${mes}-01`),
                `Fechamento de ${nomeDoMes(`${mes}-01`)} calculado.`,
              )
            }
            className="botao-principal disabled:opacity-60"
          >
            {refazendo ? 'Refazer o fechamento' : 'Fechar o mês'}
          </button>
        </div>
        {mes && (
          <p className="mt-3 text-[0.875rem] text-ink-suave">
            {emAndamento &&
              'Este mês ainda está em andamento: o fechamento pode ser refeito enquanto nenhum repasse dele for pago. '}
            Prazo do repasse: até {dataCurta(prazoDoRepasse(mes))} (10º dia útil do mês seguinte,
            sem contar feriados).
          </p>
        )}
        {p.fechamentos.length > 0 && (
          <div className="mt-4">
            <TabelaRolavel rotulo="Fechamentos">
              <thead>
                <tr>
                  {[
                    'Mês',
                    'Pagamentos',
                    'Bruto',
                    'Taxas',
                    'Impostos',
                    'Líquido',
                    'Para igrejas',
                    'Fiel individual (plataforma)',
                    'Parcelas simuladas geradas',
                  ].map((h) => (
                    <th key={h} scope="col" className={TH}>
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {p.fechamentos.map((f) => (
                  <tr key={f.competencia}>
                    <th scope="row" className={TH}>
                      {nomeDoMes(f.competencia)}
                    </th>
                    <td className={TD}>{f.pagamentos}</td>
                    <td className={TD}>{formatarReais(f.bruto_centavos)}</td>
                    <td className={TD}>{formatarReais(f.taxa_centavos)}</td>
                    <td className={TD}>{formatarReais(f.impostos_centavos)}</td>
                    <td className={TD}>{formatarReais(f.liquido_centavos)}</td>
                    <td className={TD}>{formatarReais(f.igrejas_centavos)}</td>
                    <td className={TD}>{formatarReais(f.sem_igreja_centavos)}</td>
                    <td className={TD}>{f.parcelas_simuladas}</td>
                  </tr>
                ))}
              </tbody>
            </TabelaRolavel>
          </div>
        )}
      </section>

      <section aria-labelledby="t-igrejas" className="mt-10">
        <h2 id="t-igrejas" className="frase m-0 text-[2rem] text-ink">
          Total por igreja
        </h2>
        {p.por_igreja.length === 0 ? (
          <p className="mt-3 text-ink-suave">Nenhuma igreja enviou o cadastro ainda.</p>
        ) : (
          <div className="mt-4">
            <TabelaRolavel rotulo="Total por igreja">
              <thead>
                <tr>
                  {[
                    'Igreja',
                    'CNPJ',
                    'Lista',
                    'Repasse',
                    'Assinantes',
                    'Parte acumulada',
                    'Estornos',
                    'Pago',
                    'A pagar',
                    'Saldo',
                    'Em aberto',
                  ].map((h) => (
                    <th key={h} scope="col" className={TH}>
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {p.por_igreja.map((i) => (
                  <tr key={i.igreja_id}>
                    <th scope="row" className={TH}>
                      {i.igreja}
                    </th>
                    <td className={TD}>{mascararCnpj(i.cnpj ?? '')}</td>
                    <td className={TD}>{NOME_LISTAGEM[i.listagem]}</td>
                    <td className={TD}>{NOME_REPASSE[i.repasse]}</td>
                    <td className={TD}>{i.assinantes}</td>
                    <td className={TD}>{formatarReais(i.parte_centavos)}</td>
                    <td className={TD}>{formatarReais(i.estornos_centavos)}</td>
                    <td className={TD}>{formatarReais(i.pago_centavos)}</td>
                    <td className={TD}>{formatarReais(i.pendente_centavos)}</td>
                    <td className={TD}>{formatarReais(i.saldo_centavos)}</td>
                    <td className={TD}>{formatarReais(i.aberto_centavos)}</td>
                  </tr>
                ))}
              </tbody>
            </TabelaRolavel>
          </div>
        )}
      </section>

      <section aria-labelledby="t-extratos" className="mt-10">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 id="t-extratos" className="frase m-0 text-[2rem] text-ink">
            Extratos mensais
          </h2>
          <button
            type="button"
            disabled={p.repasses.length === 0}
            onClick={() => baixarCsv(p)}
            className="botao-secundario text-ink disabled:opacity-60"
          >
            Exportar CSV para o contador
          </button>
        </div>
        {p.repasses.length === 0 ? (
          <p className="mt-3 text-ink-suave">Nenhum mês fechado ainda.</p>
        ) : (
          <ul className="m-0 mt-4 flex list-none flex-col gap-2 p-0">
            {p.repasses.map((r) => (
              <li key={r.id} className="cartao flex flex-col gap-2 p-4">
                <span className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-semibold text-ink">
                    {nomeDoMes(r.competencia)} · {r.igreja}
                  </span>
                  <Selo
                    tom={r.status === 'pago' ? 'ok' : r.status === 'a_pagar' ? 'atencao' : 'neutro'}
                  >
                    {NOME_EXTRATO[r.status]}
                  </Selo>
                </span>
                <span className="text-[0.875rem] text-ink-suave">
                  {r.assinantes} assinante(s) · bruto {formatarReais(r.bruto_centavos)} · taxas{' '}
                  {formatarReais(r.taxa_centavos)} · impostos {formatarReais(r.impostos_centavos)} ·
                  líquido {formatarReais(r.liquido_centavos)} · parte da igreja{' '}
                  {formatarReais(r.parte_centavos)} · estornos {formatarReais(r.estornos_centavos)}{' '}
                  · saldo anterior {formatarReais(r.saldo_anterior_centavos)} · a pagar{' '}
                  {formatarReais(r.a_pagar_centavos)} · saldo{' '}
                  {formatarReais(r.saldo_final_centavos)}
                </span>
                {r.status === 'pago' && (
                  <span className="text-[0.875rem] text-ink-suave">
                    Comprovante: {r.comprovante}
                    {r.pago_em ? ` · ${dataCurta(r.pago_em)}` : ''}
                  </span>
                )}
                {r.status === 'a_pagar' && (
                  <button
                    type="button"
                    disabled={ocupado}
                    onClick={() => {
                      const c = prompt(
                        `Referência do comprovante da transferência de ${formatarReais(r.a_pagar_centavos)} para ${r.igreja}:`,
                      );
                      if (c)
                        void agir(
                          () => repasse.adminMarcarPago(r.id, c),
                          'Repasse registrado como pago.',
                        );
                    }}
                    className="botao-secundario min-h-11 self-start text-ink disabled:opacity-60"
                  >
                    Registrar como pago
                  </button>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="t-pag" className="mt-10">
        <h2 id="t-pag" className="frase m-0 text-[2rem] text-ink">
          Pagamentos de {mes ? nomeDoMes(`${mes}-01`) : 'um mês'}
        </h2>
        <p className="mt-2 text-[0.9375rem] text-ink-suave">
          Sem nome de quem pagou. O estorno de um pagamento de mês já fechado é descontado no
          fechamento seguinte.
        </p>
        {pagamentos === null ? (
          <p role="status" className="mt-3 text-ink-muted">
            Carregando…
          </p>
        ) : pagamentos.length === 0 ? (
          <p className="mt-3 text-ink-suave">Nenhum pagamento neste mês.</p>
        ) : (
          <div className="mt-4">
            <TabelaRolavel rotulo="Pagamentos do mês">
              <thead>
                <tr>
                  {[
                    'Data',
                    'Igreja',
                    'Meio',
                    'Parcela',
                    'Bruto',
                    'Taxa',
                    'Impostos',
                    'Líquido',
                    'Parte da igreja',
                    'Situação',
                    'Ação',
                  ].map((h) => (
                    <th key={h} scope="col" className={TH}>
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {pagamentos.map((x) => (
                  <tr key={x.id}>
                    <td className={TD}>{dataCurta(x.pago_em)}</td>
                    <td className={TD}>{x.igreja ?? 'Fiel individual'}</td>
                    <td className={TD}>{NOME_MEIO[x.meio]}</td>
                    <td className={TD}>{x.parcela}</td>
                    <td className={TD}>{formatarReais(x.bruto_centavos)}</td>
                    <td className={TD}>{formatarReais(x.taxa_centavos)}</td>
                    <td className={TD}>{formatarReais(x.impostos_centavos)}</td>
                    <td className={TD}>{formatarReais(x.liquido_centavos)}</td>
                    <td className={TD}>{formatarReais(x.igreja_centavos)}</td>
                    <td className={TD}>
                      {x.status === 'estornado'
                        ? 'Estornado'
                        : x.fechado_na
                          ? 'Fechado'
                          : 'Em aberto'}
                      {x.simulado ? ' (simulado)' : ''}
                    </td>
                    <td className={TD}>
                      {x.status === 'confirmado' && (
                        <button
                          type="button"
                          disabled={ocupado}
                          onClick={() => {
                            if (confirm('Estornar este pagamento simulado?'))
                              void agir(() => repasse.adminEstornar(x.id), 'Pagamento estornado.');
                          }}
                          className="min-h-11 px-2 text-ink underline underline-offset-4"
                        >
                          Estornar
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </TabelaRolavel>
          </div>
        )}
      </section>

      <section aria-labelledby="t-cfg" className="mt-10">
        <h2 id="t-cfg" className="frase m-0 text-[2rem] text-ink">
          Configuração
        </h2>
        <p className="mt-2 text-[0.9375rem] text-ink-suave">
          Cada pagamento guarda os valores calculados no dia: mudar aqui não altera o que já foi
          registrado.
        </p>
        <Configuracao cfg={p.config} aoSalvar={() => void carregar()} />
      </section>
    </main>
  );
}
