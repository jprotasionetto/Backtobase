'use client';

import { lerAnotacao, salvarAnotacao } from '@back-to-base/api';
import { useEffect, useRef, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { ErroComTentar, Esqueleto } from './Estados';

/** Texto livre por dia, salvo automaticamente. */
export function Anotacoes({ dia }: { dia: number }) {
  const [texto, setTexto] = useState<string | null>(null);
  const [status, setStatus] = useState<'salvo' | 'salvando' | 'pendente' | 'erro'>('salvo');
  const [erro, setErro] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const ultimo = useRef('');

  const carregar = () => {
    setErro(null);
    lerAnotacao(supabase(), dia)
      .then((t) => {
        setTexto(t);
        ultimo.current = t;
      })
      .catch((e: Error) => setErro(e.message));
  };
  useEffect(carregar, [dia]);

  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );

  function mudar(v: string) {
    setTexto(v);
    setStatus('pendente');
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(async () => {
      if (v === ultimo.current) return setStatus('salvo');
      setStatus('salvando');
      try {
        await salvarAnotacao(supabase(), dia, v);
        ultimo.current = v;
        setStatus('salvo');
      } catch {
        setStatus('erro');
      }
    }, 800);
  }

  if (erro) return <ErroComTentar mensagem={erro} aoTentar={carregar} />;
  if (texto === null) return <Esqueleto linhas={4} />;
  return (
    <div>
      <label htmlFor={`nota-${dia}`} className="sobrelinha text-ink-muted">
        Suas anotações do dia {dia}
      </label>
      <textarea
        id={`nota-${dia}`}
        value={texto}
        onChange={(e) => mudar(e.target.value)}
        rows={12}
        placeholder="O que Deus falou com você hoje?"
        className="mt-3 w-full resize-y rounded-md border border-line bg-surface p-4 font-read text-[1.0625rem] leading-[1.7] text-ink placeholder:text-ink-muted"
      />
      <p role="status" className="mt-2 text-[0.8125rem] text-ink-muted">
        {status === 'salvo'
          ? 'Salvo.'
          : status === 'salvando'
            ? 'Salvando…'
            : status === 'pendente'
              ? 'Escrevendo…'
              : 'Não deu para salvar. Vamos tentar de novo quando você continuar escrevendo.'}
      </p>
    </div>
  );
}
