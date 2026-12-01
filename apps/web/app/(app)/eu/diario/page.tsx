'use client';

import { useEffect, useState } from 'react';
import { CabecalhoPagina } from '@/components/app/Hub';
import { aoMudarPessoal, apagarOracao, guardarOracao, lerDiario, type Oracao } from '@/lib/pessoal';

const DATA = new Intl.DateTimeFormat('pt-BR', { day: 'numeric', month: 'long', year: 'numeric' });

export default function Diario() {
  const [lista, setLista] = useState<Oracao[]>([]);
  const [texto, setTexto] = useState('');
  useEffect(() => {
    const ler = () => setLista(lerDiario());
    ler();
    return aoMudarPessoal(ler);
  }, []);
  return (
    <main className="mx-auto max-w-3xl px-5 pb-16 pt-[max(env(safe-area-inset-top),32px)] sm:px-10">
      <CabecalhoPagina
        rotulo="Eu"
        titulo="Diário de oração"
        texto="As orações ficam guardadas neste aparelho."
      />
      <form
        className="cartao mt-8 flex flex-col gap-3 p-6"
        onSubmit={(e) => {
          e.preventDefault();
          if (!texto.trim()) return;
          guardarOracao(texto);
          setTexto('');
        }}
      >
        <label htmlFor="nova-oracao" className="sobrelinha text-ink-muted">
          Nova oração
        </label>
        <textarea
          id="nova-oracao"
          rows={3}
          value={texto}
          onChange={(e) => setTexto(e.target.value)}
          placeholder="Senhor, hoje eu entrego..."
          className="resize-none rounded-sm border border-line bg-bg p-3.5 text-ink placeholder:text-ink-muted"
        />
        <button
          type="submit"
          className="self-start rounded-full bg-[#F2EFE8] px-6 py-3 font-semibold text-[#0A0A0A]"
        >
          Guardar no diário
        </button>
      </form>
      {lista.length === 0 ? (
        <p className="mt-10 text-ink-muted">Nenhuma oração guardada ainda.</p>
      ) : (
        <ul className="mt-10 flex flex-col gap-4">
          {lista.map((o) => (
            <li key={o.id} className="cartao p-6">
              <p className="frase whitespace-pre-line text-[1.375rem] leading-snug text-ink">
                {o.texto}
              </p>
              <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-[0.8125rem] text-ink-muted">
                <span>
                  {DATA.format(new Date(o.em))}
                  {o.ref ? ` · ${o.ref}` : ''}
                </span>
                <button
                  type="button"
                  onClick={() => apagarOracao(o.id)}
                  className="min-h-11 underline-offset-4 hover:text-ink hover:underline"
                >
                  Apagar
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
