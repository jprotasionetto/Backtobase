'use client';

import { souAdmin } from '@back-to-base/api';
import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { useAviso } from '@/components/app/Avisos';
import { Carregando } from '@/components/app/Estados';
import { FotoPastor, pilula } from '@/components/app/Pastores';
import { useLeitor } from '@/lib/leitor';
import {
  api,
  linkDoDocumento,
  NOME_DOCUMENTO,
  type DenunciaFila,
  type VerificacaoFila,
} from '@/lib/pastores';
import { supabase } from '@/lib/supabase';

const QUANDO = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeStyle: 'short' });
const CAMPO = 'w-full rounded-sm border border-line bg-surface px-4 py-3 text-ink';
const NOME_STATUS = {
  enviada: 'na fila',
  aprovada: 'aprovada',
  mais_informacao: 'pediu mais informação',
  recusada: 'recusada',
} as const;
const NOME_TIPO_DENUNCIA = {
  perfil: 'Perfil',
  plano: 'Plano',
  devocional: 'Devocional',
  publicacao: 'Publicação',
} as const;

function Anexo({ caminho, rotulo }: { caminho: string | null; rotulo: string }) {
  const avisar = useAviso();
  if (!caminho) return <span className="text-ink-muted">{rotulo}: não enviado</span>;
  return (
    <button
      type="button"
      onClick={() =>
        linkDoDocumento(caminho)
          .then((url) => window.open(url, '_blank', 'noopener,noreferrer'))
          .catch((e: Error) => avisar(e.message, 'erro'))
      }
      className="min-h-11 text-left font-semibold text-ink underline underline-offset-4"
    >
      Abrir: {rotulo}
    </button>
  );
}

function Pedido({ v, recarregar }: { v: VerificacaoFila; recarregar: () => Promise<void> }) {
  const avisar = useAviso();
  const [mensagem, setMensagem] = useState('');
  const [ocupado, setOcupado] = useState(false);
  const agir = (f: () => Promise<unknown>, ok: string) => {
    setOcupado(true);
    f()
      .then(recarregar)
      .then(() => avisar(ok, 'sucesso'))
      .catch((e: Error) => avisar(e.message, 'erro'))
      .finally(() => setOcupado(false));
  };
  const p = v.pastor;
  return (
    <li className="cartao flex flex-col gap-4 p-5 sm:p-6">
      <div className="grid gap-5 md:grid-cols-2">
        <div className="flex items-start gap-4">
          <FotoPastor autor={{ nome: p.nome_publico, foto_url: p.foto_url }} tamanho={72} />
          <dl className="m-0 min-w-0 text-[0.9375rem]">
            <dt className="sr-only">Nome completo</dt>
            <dd className="m-0 font-semibold text-ink">{p.nome_completo}</dd>
            <dt className="sr-only">Nome público</dt>
            <dd className="m-0 text-ink-suave">Aparece como: {p.nome_publico}</dd>
            <dd className="m-0 text-ink-suave">
              {p.cargo === 'titular' ? 'Pastor titular' : 'Pastor auxiliar'} · {p.igreja}
            </dd>
            <dd className="m-0 text-ink-suave">
              {p.cidade}, {p.estado}
              {p.denominacao ? ` · ${p.denominacao}` : ''}
            </dd>
            <dd className="m-0">
              <a
                href={p.link_oficial}
                target="_blank"
                rel="noopener noreferrer nofollow"
                className="inline-block min-h-11 content-center break-all text-ink underline underline-offset-4"
              >
                {p.link_oficial}
              </a>
            </dd>
          </dl>
        </div>
        <div className="flex flex-col gap-1 text-[0.9375rem]">
          <p className="m-0 text-ink-suave">
            {v.tipo_documento ? NOME_DOCUMENTO[v.tipo_documento] : 'Reanálise sem novos anexos'}
          </p>
          <Anexo caminho={v.comprovacao_path} rotulo="comprovação ministerial" />
          <Anexo caminho={v.documento_foto_path} rotulo="documento com foto" />
          <p className="m-0 text-[0.8125rem] text-ink-muted">
            Pedido de {QUANDO.format(new Date(v.criado_em))} · {NOME_STATUS[v.status]} · perfil{' '}
            {p.status}
          </p>
          {v.mensagem && <p className="m-0 text-[0.875rem] text-ink-suave">Nota: {v.mensagem}</p>}
        </div>
      </div>
      {v.status === 'enviada' ? (
        <>
          <label className="flex flex-col gap-2">
            <span className="font-semibold text-ink">
              Mensagem para o pastor (obrigatória para pedir informação ou recusar)
            </span>
            <textarea
              value={mensagem}
              onChange={(e) => setMensagem(e.target.value)}
              rows={2}
              maxLength={1000}
              className={CAMPO}
            />
          </label>
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              disabled={ocupado}
              onClick={() =>
                agir(
                  () => api.decidirVerificacao(v.id, 'aprovar', mensagem),
                  `${p.nome_publico} verificado.`,
                )
              }
              className="botao-principal min-h-11 disabled:opacity-60"
            >
              Aprovar (selo)
            </button>
            <button
              type="button"
              disabled={ocupado || !mensagem.trim()}
              onClick={() =>
                agir(
                  () => api.decidirVerificacao(v.id, 'mais_informacao', mensagem),
                  'Pedido de mais informação enviado.',
                )
              }
              className="botao-secundario min-h-11 disabled:opacity-50"
            >
              Pedir mais informação
            </button>
            <button
              type="button"
              disabled={ocupado || !mensagem.trim()}
              onClick={() =>
                agir(() => api.decidirVerificacao(v.id, 'recusar', mensagem), 'Pedido recusado.')
              }
              className="botao-secundario min-h-11 disabled:opacity-50"
            >
              Recusar
            </button>
          </div>
        </>
      ) : (
        <div className="flex flex-wrap items-center gap-3">
          <Link
            href={`/pr/${p.slug}`}
            className="min-h-11 content-center text-ink underline underline-offset-4"
          >
            Ver perfil
          </Link>
          <button
            type="button"
            disabled={ocupado}
            onClick={() => {
              if (p.status === 'suspenso')
                return agir(() => api.suspender(p.id, false, ''), 'Perfil reativado.');
              const motivo = prompt(`Motivo da suspensão de ${p.nome_publico}:`);
              if (motivo?.trim()) agir(() => api.suspender(p.id, true, motivo), 'Perfil suspenso.');
            }}
            className="min-h-11 text-ink-suave underline underline-offset-4 hover:text-ink"
          >
            {p.status === 'suspenso' ? 'Reativar perfil' : 'Suspender perfil'}
          </button>
        </div>
      )}
    </li>
  );
}

function Denuncia({ d, recarregar }: { d: DenunciaFila; recarregar: () => Promise<void> }) {
  const avisar = useAviso();
  const [decisao, setDecisao] = useState('');
  const [ocupado, setOcupado] = useState(false);
  const decidir = (procedente: boolean) => {
    setOcupado(true);
    api
      .decidirDenuncia(d.tipo, d.conteudo_id, procedente, decisao)
      .then(recarregar)
      .then(() =>
        avisar(
          procedente ? 'Denúncia procedente: conteúdo fora do ar.' : 'Improcedente: voltou ao ar.',
          'sucesso',
        ),
      )
      .catch((e: Error) => avisar(e.message, 'erro'))
      .finally(() => setOcupado(false));
  };
  const link =
    d.pastor &&
    (d.tipo === 'publicacao'
      ? `/pr/${d.pastor.slug}/p/${d.conteudo_id}`
      : d.tipo === 'plano'
        ? `/pr/${d.pastor.slug}/plano/${d.conteudo_id}`
        : d.tipo === 'devocional'
          ? `/pr/${d.pastor.slug}/plano/${d.conteudo_id.split(':')[0]}`
          : `/pr/${d.pastor.slug}`);
  return (
    <li className="cartao flex flex-col gap-3 p-5 sm:p-6">
      <p className="rotulo-ouro m-0">
        {NOME_TIPO_DENUNCIA[d.tipo]} · {d.total} {d.total === 1 ? 'denúncia' : 'denúncias'}
        {d.oculto ? ' · oculto' : ''}
      </p>
      <p className="m-0 text-ink">
        <strong>{d.titulo ?? 'Conteúdo apagado'}</strong>
        {d.pastor && <span className="text-ink-suave"> · {d.pastor.nome}</span>}
      </p>
      <ul className="m-0 flex list-disc flex-col gap-1 pl-5 text-[0.9375rem] text-ink-suave">
        {d.motivos.map((m, i) => (
          <li key={i}>{m}</li>
        ))}
      </ul>
      {link && (
        <Link href={link} className="min-h-11 content-center text-ink underline underline-offset-4">
          Abrir o conteúdo
        </Link>
      )}
      <label className="flex flex-col gap-2">
        <span className="font-semibold text-ink">Decisão (fica registrada)</span>
        <textarea
          value={decisao}
          onChange={(e) => setDecisao(e.target.value)}
          rows={2}
          maxLength={500}
          className={CAMPO}
        />
      </label>
      <div className="flex flex-wrap gap-3">
        <button
          type="button"
          disabled={ocupado}
          onClick={() => decidir(true)}
          className="botao-principal min-h-11 disabled:opacity-60"
        >
          {d.tipo === 'perfil' ? 'Procedente: suspender o perfil' : 'Procedente: manter fora do ar'}
        </button>
        <button
          type="button"
          disabled={ocupado}
          onClick={() => decidir(false)}
          className="botao-secundario min-h-11 disabled:opacity-60"
        >
          Improcedente: {d.tipo === 'perfil' ? 'arquivar' : 'voltar ao ar'}
        </button>
      </div>
    </li>
  );
}

/** Administração: fila de verificação de pastores, fila de denúncias e suspensão de perfil. */
export default function AdminPastores() {
  const { local, pronto } = useLeitor();
  const avisar = useAviso();
  const [admin, setAdmin] = useState<boolean | null>(null);
  const [todas, setTodas] = useState(false);
  const [fila, setFila] = useState<VerificacaoFila[] | null>(null);
  const [denuncias, setDenuncias] = useState<DenunciaFila[] | null>(null);

  const carregar = useCallback(async () => {
    try {
      const [f, d] = await Promise.all([api.filaVerificacao(todas), api.filaDenuncias()]);
      setFila(f);
      setDenuncias(d);
    } catch (e) {
      avisar((e as Error).message, 'erro');
    }
  }, [todas, avisar]);
  useEffect(() => {
    if (!pronto) return;
    if (local) return setAdmin(false);
    void souAdmin(supabase()).then(setAdmin);
  }, [pronto, local]);
  useEffect(() => {
    if (admin) void carregar();
  }, [admin, carregar]);

  if (admin === null) return <Carregando />;
  if (!admin)
    return (
      <main className="mx-auto max-w-2xl px-4 pb-16 pt-[max(env(safe-area-inset-top),28px)] sm:px-8">
        <p className="sobrelinha text-ink-muted">Administração</p>
        <h1 className="frase mt-3 text-[2rem] leading-tight text-ink">Área restrita.</h1>
        <p className="mt-4 text-ink-muted">
          Só administradores verificam pastores e analisam denúncias.{' '}
          {local && (
            <Link
              href="/entrar?voltar=/admin/pastores"
              className="text-ink underline underline-offset-4"
            >
              Entrar com e-mail
            </Link>
          )}
        </p>
      </main>
    );

  return (
    <main className="mx-auto max-w-5xl px-4 pb-16 pt-[max(env(safe-area-inset-top),28px)] sm:px-8">
      <p className="sobrelinha text-ink-muted">
        <Link href="/admin" className="underline underline-offset-4">
          Administração
        </Link>
      </p>
      <h1 className="frase mt-3 text-[2.25rem] leading-tight text-ink">Pastores</h1>
      <p className="mt-2 max-w-prose text-ink-suave">
        Confira os dados ao lado dos anexos antes de liberar o selo. Os anexos ficam em
        armazenamento privado: cada link aberto aqui vale por 5 minutos.
      </p>

      <section aria-labelledby="t-fila" className="mt-10">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 id="t-fila" className="rotulo-ouro m-0">
            Verificação ({fila?.filter((v) => v.status === 'enviada').length ?? 0} na fila)
          </h2>
          <div role="group" aria-label="Quais pedidos" className="flex gap-2">
            <button
              type="button"
              aria-pressed={!todas}
              onClick={() => setTodas(false)}
              className={pilula(!todas)}
            >
              Na fila
            </button>
            <button
              type="button"
              aria-pressed={todas}
              onClick={() => setTodas(true)}
              className={pilula(todas)}
            >
              Todas (e suspender)
            </button>
          </div>
        </div>
        {!fila ? (
          <p className="mt-4 text-ink-muted">Carregando…</p>
        ) : fila.length === 0 ? (
          <p className="mt-4 text-ink-suave">Nenhum pedido na fila.</p>
        ) : (
          <ul className="m-0 mt-4 flex list-none flex-col gap-4 p-0">
            {fila.map((v) => (
              <Pedido key={v.id} v={v} recarregar={carregar} />
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="t-denuncias" className="mt-12">
        <h2 id="t-denuncias" className="rotulo-ouro m-0">
          Denúncias abertas ({denuncias?.length ?? 0})
        </h2>
        <p className="mt-2 text-[0.875rem] text-ink-muted">
          Com três denúncias o conteúdo sai do ar sozinho até a decisão aqui. Quem denunciou não
          aparece.
        </p>
        {!denuncias ? (
          <p className="mt-4 text-ink-muted">Carregando…</p>
        ) : denuncias.length === 0 ? (
          <p className="mt-4 text-ink-suave">Nenhuma denúncia aberta.</p>
        ) : (
          <ul className="m-0 mt-4 flex list-none flex-col gap-4 p-0">
            {denuncias.map((d) => (
              <Denuncia key={`${d.tipo}-${d.conteudo_id}`} d={d} recarregar={carregar} />
            ))}
          </ul>
        )}
      </section>
    </main>
  );
}
