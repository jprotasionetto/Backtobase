'use client';

import { CabecalhoArte } from '@/components/app/HeroArte';
import { useEffect, useState } from 'react';
import { useLeitor } from '@/lib/leitor';
import {
  aoMudarPessoal,
  apagarOracao,
  diarioEmTexto,
  guardarOracao,
  lerDiario,
  marcarRespondida,
  type Oracao,
} from '@/lib/pessoal';

const DATA = new Intl.DateTimeFormat('pt-BR', { day: 'numeric', month: 'long', year: 'numeric' });
const MES = new Intl.DateTimeFormat('pt-BR', { month: 'long', year: 'numeric' });

type Filtro = 'todos' | 'pedido' | 'agradecimento' | 'respondidos';
const FILTROS: { id: Filtro; rotulo: string }[] = [
  { id: 'todos', rotulo: 'Tudo' },
  { id: 'pedido', rotulo: 'Pedidos' },
  { id: 'agradecimento', rotulo: 'Agradecimentos' },
  { id: 'respondidos', rotulo: 'Deus respondeu' },
];

function exportar() {
  const blob = new Blob([diarioEmTexto()], { type: 'text/plain;charset=utf-8' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `diario-de-oracao-${new Date().toISOString().slice(0, 10)}.txt`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

export default function Diario() {
  const { local } = useLeitor();
  const [lista, setLista] = useState<Oracao[]>([]);
  const [texto, setTexto] = useState('');
  const [tipo, setTipo] = useState<Oracao['tipo']>('pedido');
  const [filtro, setFiltro] = useState<Filtro>('todos');
  useEffect(() => {
    const ler = () => setLista(lerDiario());
    ler();
    return aoMudarPessoal(ler);
  }, []);

  const visiveis = lista.filter((o) =>
    filtro === 'todos' ? true : filtro === 'respondidos' ? !!o.respondidoEm : o.tipo === filtro,
  );
  // Linha do tempo agrupada por mês.
  const porMes: [string, Oracao[]][] = [];
  for (const o of visiveis) {
    const m = MES.format(new Date(o.em));
    const ultimo = porMes.at(-1);
    if (ultimo && ultimo[0] === m) ultimo[1].push(o);
    else porMes.push([m, [o]]);
  }
  const respondidas = lista.filter((o) => o.respondidoEm).length;

  return (
    <main>
      <CabecalhoArte
        arte="diario"
        rotulo="Eu"
        titulo="Diário de oração"
        texto={
          local
            ? 'Só você vê. Fica neste aparelho; ao entrar com seu e-mail, vai para a sua conta.'
            : 'Só você vê. Fica guardado na sua conta, em todos os seus aparelhos.'
        }
      />
      <div className="mx-auto max-w-3xl px-4 pb-16 sm:px-10">
        <form
          className="cartao mt-8 flex flex-col gap-4 p-5 sm:p-6"
          onSubmit={(e) => {
            e.preventDefault();
            if (!texto.trim()) return;
            guardarOracao(texto, undefined, tipo);
            setTexto('');
          }}
        >
          <fieldset className="flex flex-wrap gap-2">
            <legend className="sobrelinha mb-3 text-ink-muted">Nova oração</legend>
            {(['pedido', 'agradecimento'] as const).map((t) => (
              <label
                key={t}
                className={`flex min-h-11 cursor-pointer items-center rounded-full border px-4 text-[0.9375rem] has-[:focus-visible]:outline has-[:focus-visible]:outline-2 ${
                  tipo === t
                    ? 'border-[#F2EFE8] bg-[#F2EFE8] font-semibold text-[#0A0A0A]'
                    : 'border-line text-ink-suave'
                }`}
              >
                <input
                  type="radio"
                  name="tipo"
                  value={t}
                  checked={tipo === t}
                  onChange={() => setTipo(t)}
                  className="sr-only"
                />
                {t === 'pedido' ? 'Pedido' : 'Agradecimento'}
              </label>
            ))}
          </fieldset>
          <label htmlFor="nova-oracao" className="sr-only">
            Texto da oração
          </label>
          <textarea
            id="nova-oracao"
            rows={3}
            value={texto}
            onChange={(e) => setTexto(e.target.value)}
            placeholder={
              tipo === 'pedido' ? 'Senhor, hoje eu entrego...' : 'Obrigado, Senhor, por...'
            }
            className="resize-none rounded-sm border border-line bg-bg p-3.5 text-ink placeholder:text-ink-muted"
          />
          <button
            type="submit"
            className="self-start rounded-full bg-[#F2EFE8] px-6 py-3 font-semibold text-[#0A0A0A]"
          >
            Guardar no diário
          </button>
        </form>

        {lista.length > 0 && (
          <div className="mt-10 flex flex-wrap items-center justify-between gap-4">
            <div role="group" aria-label="Mostrar" className="flex flex-wrap gap-2">
              {FILTROS.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  aria-pressed={filtro === f.id}
                  onClick={() => setFiltro(f.id)}
                  className={`min-h-11 rounded-full border px-4 text-[0.875rem] ${
                    filtro === f.id
                      ? 'border-[var(--btb-gold)] text-ink'
                      : 'border-line text-ink-muted hover:text-ink'
                  }`}
                >
                  {f.rotulo}
                  {f.id === 'respondidos' && respondidas > 0 ? ` · ${respondidas}` : ''}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={exportar}
              className="min-h-11 text-[0.875rem] text-ink-suave underline underline-offset-4 hover:text-ink"
            >
              Exportar em texto
            </button>
          </div>
        )}

        {lista.length === 0 ? (
          <p className="mt-10 text-ink-muted">
            Nada guardado ainda. Escreva um pedido ou um agradecimento; quando Deus responder,
            marque aqui e veja a fidelidade dele ao longo do tempo.
          </p>
        ) : visiveis.length === 0 ? (
          <p className="mt-10 text-ink-muted">Nada neste filtro.</p>
        ) : (
          <ol className="mt-8 flex flex-col gap-10">
            {porMes.map(([mes, itens]) => (
              <li key={mes}>
                <h2 className="rotulo-ouro first-letter:uppercase">{mes}</h2>
                <ol className="mt-4 flex flex-col gap-4 border-l border-line pl-5">
                  {itens.map((o) => {
                    const resp = !!o.respondidoEm;
                    return (
                      <li
                        key={o.id}
                        className={`relative rounded-[20px] border p-5 sm:p-6 ${
                          resp
                            ? 'border-[var(--btb-gold)] bg-[rgba(212,168,87,0.08)]'
                            : 'border-line bg-surface'
                        }`}
                      >
                        <span
                          aria-hidden="true"
                          className={`absolute -left-[27px] top-7 h-3 w-3 rounded-full border-2 border-bg ${
                            resp ? 'bg-[var(--btb-gold)]' : 'bg-line'
                          }`}
                        />
                        <p className="text-[0.75rem] font-semibold uppercase tracking-[0.12em] text-ink-muted">
                          {o.tipo === 'agradecimento' ? 'Agradecimento' : 'Pedido'} ·{' '}
                          {DATA.format(new Date(o.em))}
                          {o.ref ? ` · ${o.ref}` : ''}
                        </p>
                        <p className="frase mt-2 whitespace-pre-line text-[1.3125rem] leading-snug text-ink">
                          {o.texto}
                        </p>
                        {resp && (
                          <p className="mt-3 font-semibold text-[var(--btb-gold)]">
                            Deus respondeu em {DATA.format(new Date(o.respondidoEm as string))}.
                          </p>
                        )}
                        <div className="mt-3 flex flex-wrap items-center gap-x-5 text-[0.8125rem] text-ink-muted">
                          {o.tipo === 'pedido' && (
                            <button
                              type="button"
                              onClick={() => marcarRespondida(o.id, !resp)}
                              className="min-h-11 font-semibold text-ink-suave hover:text-ink"
                            >
                              {resp ? 'Desfazer resposta' : 'Deus respondeu'}
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => {
                              if (confirm('Apagar esta oração do diário?')) apagarOracao(o.id);
                            }}
                            className="min-h-11 hover:text-ink"
                          >
                            Apagar
                          </button>
                        </div>
                      </li>
                    );
                  })}
                </ol>
              </li>
            ))}
          </ol>
        )}
      </div>
    </main>
  );
}
