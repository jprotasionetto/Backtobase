'use client';

import { useIdioma } from '@/lib/i18n';
import { lerAnotacao, salvarAnotacao } from '@back-to-base/api';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { useLeitor } from '@/lib/leitor';
import { supabase } from '@/lib/supabase';
import { ErroComTentar, Esqueleto } from './Estados';

/** Texto livre por dia, salvo automaticamente. */
export function Anotacoes({ dia }: { dia: number }) {
  const { local } = useLeitor();
  const { t } = useIdioma();
  if (local)
    return (
      <p className="text-ink-muted">
        {t('leitura.notasNaConta')}{' '}
        <Link href="/entrar?voltar=/hoje" className="text-ink underline underline-offset-4">
          {t('hoje.entreComEmail')}
        </Link>{' '}
        {t('leitura.paraEscrever')}
      </p>
    );
  return <AnotacoesConta dia={dia} />;
}

function AnotacoesConta({ dia }: { dia: number }) {
  const { t } = useIdioma();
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
        {t('leitura.suasAnotacoes', { dia })}
      </label>
      <textarea
        id={`nota-${dia}`}
        value={texto}
        onChange={(e) => mudar(e.target.value)}
        rows={12}
        placeholder={t('leitura.placeholderNota')}
        className="mt-3 w-full resize-y rounded-md border border-line bg-surface p-4 font-read text-[1.0625rem] leading-[1.7] text-ink placeholder:text-ink-muted"
      />
      <p role="status" className="mt-2 text-[0.8125rem] text-ink-muted">
        {status === 'salvo'
          ? t('leitura.salvo')
          : status === 'salvando'
            ? t('comum.salvando')
            : status === 'pendente'
              ? t('leitura.escrevendo')
              : t('leitura.erroSalvarNota')}
      </p>
    </div>
  );
}
