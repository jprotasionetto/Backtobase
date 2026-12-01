'use client';

import { souAdmin } from '@back-to-base/api';
import Link from 'next/link';
import { useEffect, useId, useState } from 'react';
import { useLeitor } from '@/lib/leitor';
import { repasse, type Aviso, type IgrejaListada } from '@/lib/repasse';
import { supabase } from '@/lib/supabase';

/** Peças comuns das telas de assinatura, cadastro da igreja e repasse. */

export const CAMPO = 'min-h-12 w-full rounded-sm border border-line bg-surface px-4 text-ink';
export const PILULA =
  'inline-block rounded-full border px-3 py-1 text-[0.75rem] font-semibold leading-tight';

/** Faixa fixa das telas de pagamento: deixa claro que nada é cobrado. */
export function AvisoSimulacao({ texto }: { texto?: string }) {
  return (
    <p
      role="note"
      className="rounded-sm border border-[var(--btb-gold)] bg-surface px-4 py-3 text-[0.9375rem] text-ink"
    >
      <strong className="text-ouro">Simulação: nenhuma cobrança é feita.</strong>{' '}
      {texto ??
        'O pagamento desta página é só uma demonstração. Não pedimos número de cartão e nada é debitado.'}
    </p>
  );
}

export function Selo({
  tom,
  children,
}: {
  tom: 'ok' | 'atencao' | 'neutro';
  children: React.ReactNode;
}) {
  const cor =
    tom === 'ok'
      ? 'border-[var(--btb-gold)] text-ouro'
      : tom === 'atencao'
        ? 'border-ink text-ink'
        : 'border-line text-ink-suave';
  return <span className={`${PILULA} ${cor}`}>{children}</span>;
}

/** null = conferindo; true = administrador. */
export function useAdmin() {
  const { pronto, local } = useLeitor();
  const [admin, setAdmin] = useState<boolean | null>(null);
  useEffect(() => {
    if (!pronto) return;
    if (local) return setAdmin(false);
    void souAdmin(supabase()).then(setAdmin);
  }, [pronto, local]);
  return { admin, local };
}

export function AreaRestrita({ local, voltar }: { local: boolean; voltar: string }) {
  return (
    <main className="mx-auto max-w-2xl px-4 pb-16 pt-[max(env(safe-area-inset-top),28px)] sm:px-8">
      <p className="sobrelinha text-ink-muted">Administração</p>
      <h1 className="frase mt-3 text-[2rem] leading-tight text-ink">Área restrita.</h1>
      <p className="mt-4 text-ink-muted">
        Só administradores veem esta página.{' '}
        {local && (
          <Link href={`/entrar?voltar=${voltar}`} className="text-ink underline underline-offset-4">
            Entrar com e-mail
          </Link>
        )}
      </p>
    </main>
  );
}

/** Avisos da assinatura e do repasse para quem está logado (igreja listada, suspensão, repasse pago). */
export function AvisosAssinatura() {
  const { pronto, local } = useLeitor();
  const [avisos, setAvisos] = useState<Aviso[]>([]);
  useEffect(() => {
    if (!pronto || local) return;
    void repasse
      .avisos()
      .then(setAvisos)
      .catch(() => setAvisos([]));
  }, [pronto, local]);
  const novos = avisos.filter((a) => !a.lido);
  if (novos.length === 0) return null;
  return (
    <section aria-label="Avisos" className="cartao mt-6 flex flex-col gap-3 p-5">
      <h2 className="rotulo-ouro m-0">Avisos</h2>
      <ul className="m-0 flex list-none flex-col gap-2 p-0">
        {novos.map((a) => (
          <li key={a.id} className="text-ink">
            {a.texto}
          </li>
        ))}
      </ul>
      <button
        type="button"
        onClick={() => {
          setAvisos((l) => l.map((a) => ({ ...a, lido: true })));
          void repasse.avisosLidos().catch(() => undefined);
        }}
        className="min-h-11 self-start text-[0.9375rem] text-ink-suave underline underline-offset-4"
      >
        Marcar como lidos
      </button>
    </section>
  );
}

/** Busca na lista pública de igrejas (só as listadas) por nome, cidade e denominação. */
export function EscolhaIgreja({
  escolhida,
  aoEscolher,
}: {
  escolhida: IgrejaListada | null;
  aoEscolher: (i: IgrejaListada | null) => void;
}) {
  const id = useId();
  const [busca, setBusca] = useState('');
  const [cidade, setCidade] = useState('');
  const [denominacao, setDenominacao] = useState('');
  const [lista, setLista] = useState<IgrejaListada[] | null>(null);
  const [erro, setErro] = useState(false);
  useEffect(() => {
    let vivo = true;
    const t = setTimeout(() => {
      repasse
        .igrejas(busca, cidade, denominacao)
        .then((l) => {
          if (!vivo) return;
          setLista(l);
          setErro(false);
        })
        .catch(() => vivo && setErro(true));
    }, 300);
    return () => {
      vivo = false;
      clearTimeout(t);
    };
  }, [busca, cidade, denominacao]);
  const filtrando = Boolean(busca.trim() || cidade.trim() || denominacao.trim());
  return (
    <div className="flex flex-col gap-4">
      <div className="grid gap-3 sm:grid-cols-3">
        <label className="flex flex-col gap-2">
          <span className="font-semibold text-ink">Nome da igreja</span>
          <input
            type="search"
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            maxLength={80}
            className={CAMPO}
          />
        </label>
        <label className="flex flex-col gap-2">
          <span className="font-semibold text-ink">Cidade</span>
          <input
            type="search"
            value={cidade}
            onChange={(e) => setCidade(e.target.value)}
            maxLength={80}
            className={CAMPO}
          />
        </label>
        <label className="flex flex-col gap-2">
          <span className="font-semibold text-ink">Denominação</span>
          <input
            type="search"
            value={denominacao}
            onChange={(e) => setDenominacao(e.target.value)}
            maxLength={80}
            className={CAMPO}
          />
        </label>
      </div>
      <div role="status" className="text-[0.9375rem] text-ink-suave">
        {erro
          ? 'Não deu para carregar a lista agora. Tente de novo em instantes.'
          : lista === null
            ? 'Procurando igrejas…'
            : lista.length === 0
              ? filtrando
                ? 'Nenhuma igreja da lista corresponde à busca. Você pode seguir como Fiel individual e vincular uma igreja depois.'
                : 'Ainda não há igrejas na lista. Você pode seguir como Fiel individual e vincular uma igreja depois.'
              : `${lista.length} ${lista.length === 1 ? 'igreja encontrada' : 'igrejas encontradas'}${lista.length === 30 ? ' (mostrando as 30 primeiras; refine a busca)' : ''}.`}
      </div>
      {lista && lista.length > 0 && (
        <ul
          aria-label="Igrejas da lista"
          className="m-0 flex max-h-[360px] list-none flex-col gap-2 overflow-y-auto p-0"
        >
          {lista.map((i) => (
            <li key={i.id}>
              <label className="cartao flex min-h-14 cursor-pointer items-center gap-3 px-4 py-3 has-[:checked]:border-[var(--btb-gold)]">
                <input
                  type="radio"
                  name={`igreja-${id}`}
                  checked={escolhida?.id === i.id}
                  onChange={() => aoEscolher(i)}
                  className="h-5 w-5 shrink-0"
                />
                <span>
                  <span className="block font-semibold text-ink">{i.nome}</span>
                  <span className="block text-[0.875rem] text-ink-suave">
                    {[i.cidade && i.uf ? `${i.cidade}, ${i.uf}` : i.cidade, i.denominacao]
                      .filter(Boolean)
                      .join(' · ')}
                  </span>
                </span>
              </label>
            </li>
          ))}
        </ul>
      )}
      {escolhida && (
        <p className="m-0 text-ink">
          Escolhida: <strong>{escolhida.nome}</strong>{' '}
          <button
            type="button"
            onClick={() => aoEscolher(null)}
            className="min-h-11 px-2 text-ink-suave underline underline-offset-4"
          >
            limpar
          </button>
        </p>
      )}
    </div>
  );
}

/** Tabela larga que rola dentro do próprio quadro (não empurra a página no celular). */
export function TabelaRolavel({ rotulo, children }: { rotulo: string; children: React.ReactNode }) {
  return (
    <div
      role="region"
      aria-label={rotulo}
      tabIndex={0}
      className="overflow-x-auto rounded-sm border border-line"
    >
      <table className="w-full min-w-[720px] border-collapse text-left text-[0.875rem]">
        {children}
      </table>
    </div>
  );
}
export const TH = 'border-b border-line px-3 py-2 font-semibold text-ink whitespace-nowrap';
export const TD = 'border-b border-line px-3 py-2 text-ink-suave whitespace-nowrap';
