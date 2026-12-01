'use client';

import { useIdioma } from '@/lib/i18n';
import { useCallback, useEffect, useState } from 'react';
import { useAviso } from '@/components/app/Avisos';
import { PortaIgreja } from '@/components/app/PortaIgreja';
import { api, type MinhaIgreja, type Pedido } from '@/lib/igreja';

const DATA = new Intl.DateTimeFormat('pt-BR', { day: 'numeric', month: 'long' });

function Pedidos({ m }: { m: MinhaIgreja }) {
  const avisar = useAviso();
  const [lista, setLista] = useState<Pedido[] | null>(null);
  const [texto, setTexto] = useState('');
  const [destino, setDestino] = useState<'celula' | 'pastor'>(m.celula ? 'celula' : 'pastor');
  const carregar = useCallback(
    () =>
      api
        .pedidos()
        .then(setLista)
        .catch((e: Error) => avisar(e.message, 'erro')),
    [avisar],
  );
  useEffect(() => void carregar(), [carregar]);
  const agir = (f: () => Promise<unknown>, ok?: string) =>
    f()
      .then(carregar)
      .then(() => ok && avisar(ok, 'sucesso'))
      .catch((e: Error) => avisar(e.message, 'erro'));

  const grupos: [string, Pedido[]][] = [
    ['Confidenciais para o pastor', (lista ?? []).filter((p) => p.destino === 'pastor' && !p.meu)],
    ['Da célula', (lista ?? []).filter((p) => p.destino === 'celula' && !p.meu)],
    ['Meus pedidos', (lista ?? []).filter((p) => p.meu)],
  ];
  return (
    <>
      <form
        className="cartao mt-8 flex flex-col gap-4 p-5 sm:p-6"
        onSubmit={(e) => {
          e.preventDefault();
          if (texto.trim().length < 3) return;
          void agir(
            () => api.pedir(texto, destino),
            destino === 'pastor'
              ? 'Pedido enviado só para o pastor.'
              : 'Pedido compartilhado com a célula.',
          ).then(() => setTexto(''));
        }}
      >
        <label htmlFor="pedido" className="sobrelinha text-ink-muted">
          Novo pedido de oração
        </label>
        <textarea
          id="pedido"
          rows={3}
          maxLength={1000}
          value={texto}
          onChange={(e) => setTexto(e.target.value)}
          placeholder="Pelo que podemos orar?"
          className="resize-none rounded-sm border border-line bg-bg p-3.5 text-ink placeholder:text-ink-muted"
        />
        <fieldset className="flex flex-col gap-2">
          <legend className="mb-2 font-semibold text-ink">Quem vai ver</legend>
          {(
            [
              [
                'celula',
                'Minha célula',
                'A célula vê por 30 dias e pode orar por você.',
                !m.celula,
              ],
              [
                'pastor',
                'Só o pastor (confidencial)',
                'Só o pastor titular lê. Ninguém mais.',
                false,
              ],
            ] as const
          ).map(([v, r, d, bloqueado]) => (
            <label
              key={v}
              className={`flex items-start gap-3 rounded-sm border p-3 ${destino === v ? 'border-[var(--btb-gold)]' : 'border-line'} ${bloqueado ? 'opacity-60' : ''}`}
            >
              <input
                type="radio"
                name="destino"
                value={v}
                checked={destino === v}
                disabled={bloqueado}
                onChange={() => setDestino(v)}
                className="mt-1 h-5 w-5"
              />
              <span className="text-ink">
                {r}
                <span className="block text-[0.8125rem] text-ink-muted">
                  {bloqueado ? 'Entre numa célula para usar esta opção.' : d}
                </span>
              </span>
            </label>
          ))}
        </fieldset>
        <button type="submit" className="botao-principal self-start">
          Pedir oração
        </button>
      </form>

      {lista === null ? (
        <p className="mt-8 text-ink-muted">Carregando…</p>
      ) : lista.length === 0 ? (
        <p className="mt-8 text-ink-muted">Nenhum pedido por aqui ainda.</p>
      ) : (
        grupos
          .filter(([, l]) => l.length)
          .map(([titulo, l]) => (
            <section key={titulo} className="mt-10">
              <h2 className="rotulo-ouro m-0">{titulo}</h2>
              <ul className="m-0 mt-4 flex list-none flex-col gap-4 p-0">
                {l.map((p) => (
                  <li
                    key={p.id}
                    className={`rounded-[20px] border p-5 sm:p-6 ${p.respondido_em ? 'border-[var(--btb-gold)] bg-[rgba(212,168,87,0.08)]' : 'border-line bg-surface'} ${p.oculto ? 'opacity-70' : ''}`}
                  >
                    <p className="m-0 text-[0.75rem] font-semibold uppercase tracking-[0.12em] text-ink-muted">
                      {p.meu ? 'Você' : (p.autor ?? 'Alguém da igreja')} ·{' '}
                      {DATA.format(new Date(p.criado_em))}
                      {p.meu
                        ? ` · ${p.destino === 'pastor' ? 'só o pastor vê' : 'a célula vê'}`
                        : ''}
                      {p.oculto ? ' · oculto pelo líder' : ''}
                    </p>
                    <p className="frase m-0 mt-2 whitespace-pre-line text-[1.3125rem] leading-snug text-ink">
                      {p.texto}
                    </p>
                    {p.respondido_em && (
                      <p className="m-0 mt-3 font-semibold text-ouro">
                        Deus respondeu em {DATA.format(new Date(p.respondido_em))}.
                      </p>
                    )}
                    <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-1 text-[0.875rem]">
                      {!p.meu && (
                        <button
                          type="button"
                          aria-pressed={p.eu_orei}
                          onClick={() => void agir(() => api.orei(p.id, !p.eu_orei))}
                          className={`min-h-11 rounded-full border px-4 font-semibold ${p.eu_orei ? 'border-[var(--btb-gold)] text-ink' : 'border-line text-ink-suave'}`}
                        >
                          {p.eu_orei ? 'Orei por você' : 'Orar por este pedido'}
                        </button>
                      )}
                      <span className="text-ink-muted">
                        {p.oraram === 0
                          ? 'Ninguém marcou ainda'
                          : p.oraram === 1
                            ? '1 pessoa orou'
                            : `${p.oraram} pessoas oraram`}
                      </span>
                      {p.meu && (
                        <>
                          <button
                            type="button"
                            onClick={() => void agir(() => api.respondido(p.id, !p.respondido_em))}
                            className="min-h-11 font-semibold text-ink-suave hover:text-ink"
                          >
                            {p.respondido_em ? 'Desfazer resposta' : 'Deus respondeu'}
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              if (confirm('Apagar este pedido?'))
                                void agir(() => api.apagarPedido(p.id));
                            }}
                            className="min-h-11 text-ink-muted hover:text-ink"
                          >
                            Apagar
                          </button>
                        </>
                      )}
                      {p.posso_ocultar && !p.meu && (
                        <button
                          type="button"
                          onClick={() => void agir(() => api.ocultar(p.id, !p.oculto))}
                          className="min-h-11 text-ink-muted hover:text-ink"
                        >
                          {p.oculto ? 'Mostrar de novo' : 'Ocultar da célula'}
                        </button>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          ))
      )}
      <p className="mt-10 text-[0.8125rem] text-ink-muted">
        Pedidos da célula somem depois de 30 dias. Pedidos confidenciais só o pastor titular lê.
      </p>
    </>
  );
}

export default function PedidosDeOracao() {
  const { t } = useIdioma();
  return (
    <PortaIgreja
      arte="pedidos"
      rotulo="Pedidos de oração"
      titulo={t('artes.pedidosTitulo')}
      texto="Ore pelos irmãos e compartilhe os seus, com quem você escolher."
    >
      {(m) => <Pedidos m={m} />}
    </PortaIgreja>
  );
}
