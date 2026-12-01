'use client';

import { formatarReais, prazoDoRepasse } from '@back-to-base/core';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { PortaIgreja } from '@/components/app/PortaIgreja';
import { AvisosAssinatura, Selo, TabelaRolavel, TD, TH } from '@/components/app/RepasseUI';
import type { MinhaIgreja } from '@/lib/igreja';
import {
  dataCurta,
  NOME_EXTRATO,
  NOME_LISTAGEM,
  NOME_REPASSE,
  nomeDoMes,
  repasse,
  type PainelIgreja,
} from '@/lib/repasse';

function Numero({ rotulo, valor, nota }: { rotulo: string; valor: string; nota?: string }) {
  return (
    <div className="cartao flex flex-col gap-1 p-5">
      <span className="rotulo-ouro">{rotulo}</span>
      <span className="frase text-[2.25rem] leading-tight text-ink">{valor}</span>
      {nota && <span className="text-[0.8125rem] text-ink-muted">{nota}</span>}
    </div>
  );
}

function Painel({ p }: { p: PainelIgreja }) {
  const listagem = p.igreja.listagem;
  const pct = Number(p.pct_igreja);
  return (
    <>
      <AvisosAssinatura />
      <p className="mt-6 flex flex-wrap items-center gap-2">
        <Selo tom={listagem === 'listada' ? 'ok' : listagem === 'rascunho' ? 'neutro' : 'atencao'}>
          Lista: {NOME_LISTAGEM[listagem]}
        </Selo>
        <Selo tom={p.repasse === 'liberado' ? 'ok' : 'neutro'}>
          Repasse: {NOME_REPASSE[p.repasse]}
        </Selo>
      </p>
      {p.motivo && listagem !== 'listada' && <p className="mt-3 text-ink">{p.motivo}</p>}
      {p.motivo && listagem === 'listada' && p.repasse === 'bloqueado' && (
        <p className="mt-3 text-ink">{p.motivo}</p>
      )}
      {listagem !== 'listada' && (
        <div className="cartao mt-6 flex flex-col gap-4 p-6">
          <p className="m-0 text-ink">
            {listagem === 'rascunho'
              ? 'Para aparecer na lista e receber o repasse, faça o cadastro completo da igreja: CNPJ, documentos, conta corrente e chave PIX.'
              : listagem === 'pendencia'
                ? 'O cadastro voltou com pendências. Corrija os itens e envie de novo.'
                : 'A igreja está suspensa da lista. Fale com a administração para regularizar.'}
          </p>
          {listagem !== 'suspensa' && (
            <Link href="/igreja/cadastro" className="botao-principal self-start">
              {listagem === 'rascunho'
                ? 'Cadastrar minha igreja para repasse'
                : 'Corrigir o cadastro'}
            </Link>
          )}
        </div>
      )}

      <div className="mt-8 grid gap-4 sm:grid-cols-2">
        <Numero
          rotulo="Assinantes"
          valor={String(p.assinantes)}
          nota="Pessoas que escolheram a sua igreja. Os nomes não são mostrados."
        />
        <Numero
          rotulo="Saldo acumulado"
          valor={formatarReais(p.saldo_centavos)}
          nota={
            p.repasse === 'liberado'
              ? `Pago quando alcança o mínimo de ${formatarReais(p.minimo_repasse_centavos)}.`
              : 'Fica guardado e é pago no primeiro repasse liberado.'
          }
        />
      </div>

      <section aria-labelledby="t-aberto" className="mt-10">
        <h2 id="t-aberto" className="frase m-0 text-[2rem] text-ink">
          Mês em andamento
        </h2>
        {p.em_aberto.length === 0 ? (
          <p className="mt-3 text-ink-suave">Nenhum pagamento ainda por fechar.</p>
        ) : (
          <ul className="m-0 mt-4 flex list-none flex-col gap-2 p-0">
            {p.em_aberto.map((a) => (
              <li key={a.competencia} className="cartao flex flex-col gap-1 p-4 text-ink-suave">
                <span className="font-semibold text-ink">{nomeDoMes(a.competencia)}</span>
                <span>
                  {a.assinantes} {a.assinantes === 1 ? 'assinante' : 'assinantes'} · bruto{' '}
                  {formatarReais(a.bruto_centavos)} · líquido {formatarReais(a.liquido_centavos)} ·
                  previsão de repasse ({pct}%) {formatarReais(a.parte_centavos)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="t-extrato" className="mt-10">
        <h2 id="t-extrato" className="frase m-0 text-[2rem] text-ink">
          Extrato por mês
        </h2>
        <p className="mt-3 text-[0.9375rem] text-ink-suave">
          Líquido é o valor pago menos os impostos e as taxas de pagamento. O repasse é de {pct}% do
          líquido, pago até o 10º dia útil do mês seguinte.
        </p>
        {p.meses.length === 0 ? (
          <p className="mt-3 text-ink-suave">Ainda não há meses fechados.</p>
        ) : (
          <div className="mt-4">
            <TabelaRolavel rotulo="Extrato de repasse por mês">
              <thead>
                <tr>
                  {[
                    'Mês',
                    'Assinantes',
                    'Bruto',
                    'Taxas',
                    'Impostos',
                    'Líquido',
                    `Repasse (${pct}%)`,
                    'Estornos',
                    'Saldo anterior',
                    'Pago no mês',
                    'Saldo',
                    'Situação',
                    'Comprovante',
                  ].map((h) => (
                    <th key={h} scope="col" className={TH}>
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {p.meses.map((m) => (
                  <tr key={m.competencia}>
                    <th scope="row" className={TH}>
                      {nomeDoMes(m.competencia)}
                    </th>
                    <td className={TD}>{m.assinantes}</td>
                    <td className={TD}>{formatarReais(m.bruto_centavos)}</td>
                    <td className={TD}>{formatarReais(m.taxa_centavos)}</td>
                    <td className={TD}>{formatarReais(m.impostos_centavos)}</td>
                    <td className={TD}>{formatarReais(m.liquido_centavos)}</td>
                    <td className={`${TD} font-semibold text-ink`}>
                      {formatarReais(m.parte_centavos)}
                    </td>
                    <td className={TD}>{formatarReais(m.estornos_centavos)}</td>
                    <td className={TD}>{formatarReais(m.saldo_anterior_centavos)}</td>
                    <td className={TD}>{formatarReais(m.a_pagar_centavos)}</td>
                    <td className={TD}>{formatarReais(m.saldo_final_centavos)}</td>
                    <td className={TD}>
                      {NOME_EXTRATO[m.status]}
                      {m.status === 'a_pagar' &&
                        ` até ${dataCurta(prazoDoRepasse(m.competencia.slice(0, 7)))}`}
                    </td>
                    <td className={TD}>
                      {m.comprovante
                        ? `${m.comprovante}${m.pago_em ? ` (${dataCurta(m.pago_em)})` : ''}`
                        : ''}
                    </td>
                  </tr>
                ))}
              </tbody>
            </TabelaRolavel>
          </div>
        )}
      </section>

      <p className="mt-8 text-[0.8125rem] text-ink-muted">
        Fase de simulação: os pagamentos das assinaturas são de demonstração e nenhum repasse em
        dinheiro acontece ainda.{' '}
        <Link href="/igreja/cadastro" className="text-ink underline underline-offset-4">
          Ver o cadastro da igreja
        </Link>
      </p>
    </>
  );
}

function Repasse({ m }: { m: MinhaIgreja }) {
  const [p, setP] = useState<PainelIgreja | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  useEffect(() => {
    if (m.papel !== 'titular') return;
    repasse
      .painel()
      .then(setP)
      .catch((e: Error) => setErro(e.message));
  }, [m.papel]);
  if (m.papel !== 'titular')
    return <p className="mt-8 text-ink-muted">Só o pastor titular vê o painel de repasse.</p>;
  if (erro)
    return (
      <p role="alert" className="mt-8 text-ink">
        {erro}
      </p>
    );
  if (!p)
    return (
      <p role="status" className="mt-8 text-ink-muted">
        Carregando…
      </p>
    );
  return <Painel p={p} />;
}

export default function PainelDeRepasse() {
  return (
    <PortaIgreja
      titulo="Repasse à igreja"
      texto="Quantas pessoas escolheram a sua igreja e o extrato de cada mês. Só números, nunca nomes."
    >
      {(m) => <Repasse m={m} />}
    </PortaIgreja>
  );
}
