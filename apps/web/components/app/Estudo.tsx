'use client';

import { useIdioma } from '@/lib/i18n';
import { AvisoSoPortugues } from './AvisoSoPortugues';
import { ErroBB, gerarEstudo, type TipoEstudo } from '@back-to-base/api';
import { CREDITO_ESTUDO, secoesEstudo } from '@back-to-base/core';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ESTUDOS_IA } from '@/lib/config';
import { buscarEstudo } from '@/lib/estudos';
import { supabase, URL_SUPABASE } from '@/lib/supabase';
import { ErroComTentar, Esqueleto } from './Estados';
import { TextoComReferencias } from './TextoComReferencias';

type Estado =
  | { tipo: 'carregando' }
  | { tipo: 'ausente' }
  | { tipo: 'escrevendo'; parcial: string }
  | { tipo: 'pronto'; texto: string }
  | { tipo: 'erro'; mensagem: string };

/** Texto do estudo com sobrelinhas por seção (só apresentação: o salvo não muda). */
export function TextoEstudo({ texto }: { texto: string }) {
  const secoes = secoesEstudo(texto);
  return (
    <div className="space-y-7">
      {secoes.map((s, i) => (
        <section key={i}>
          {s.sobrelinha && <h3 className="sobrelinha mb-3 text-ink-muted">{s.sobrelinha}</h3>}
          {s.corpo.split(/\n{2,}/).map((p, j) => (
            <p key={j} className="texto-biblico mb-3 whitespace-pre-line text-ink last:mb-0">
              <TextoComReferencias texto={p} />
            </p>
          ))}
        </section>
      ))}
    </div>
  );
}

/**
 * Estudo imutável do dia ou da passagem.
 * Sem ESTUDOS_IA: mostra só o que já está guardado; se não houver, some (ou avisa, com mostrarAusente).
 */
export function Estudo({
  tipo,
  id,
  gerarAoAbrir = false,
  titulo,
  mostrarAusente = false,
}: {
  tipo: TipoEstudo;
  id: number | string;
  gerarAoAbrir?: boolean;
  titulo?: string;
  mostrarAusente?: boolean;
}) {
  const { t } = useIdioma();
  const [estado, setEstado] = useState<Estado>({ tipo: 'carregando' });
  const ativo = useRef(true);

  const preparar = useCallback(async () => {
    setEstado({ tipo: 'escrevendo', parcial: '' });
    try {
      const e = await gerarEstudo(supabase(), URL_SUPABASE, tipo, id, {
        aoEscrever: (parcial) => ativo.current && setEstado({ tipo: 'escrevendo', parcial }),
      });
      if (ativo.current) setEstado({ tipo: 'pronto', texto: e.texto });
    } catch (e) {
      if (ativo.current)
        setEstado({
          tipo: 'erro',
          mensagem: e instanceof ErroBB ? e.message : t('leitura.erroPrepararEstudo'),
        });
    }
  }, [tipo, id]);

  const carregar = useCallback(async () => {
    setEstado({ tipo: 'carregando' });
    const texto = await buscarEstudo(tipo, id);
    if (!ativo.current) return;
    if (texto) setEstado({ tipo: 'pronto', texto });
    else if (ESTUDOS_IA && gerarAoAbrir && navigator.onLine) void preparar();
    else setEstado({ tipo: 'ausente' });
  }, [tipo, id, gerarAoAbrir, preparar]);

  useEffect(() => {
    ativo.current = true;
    void carregar();
    return () => {
      ativo.current = false;
    };
  }, [carregar]);

  if (!ESTUDOS_IA && estado.tipo === 'ausente' && !mostrarAusente) return null;
  if (!ESTUDOS_IA && estado.tipo === 'ausente') {
    return (
      <p className="text-ink-muted">
        {tipo === 'dia' ? t('leitura.estudoDiaEmBreve') : t('leitura.estudoTrechoEmBreve')}
      </p>
    );
  }
  return (
    <>
      {titulo && <h2 className="sobrelinha mb-6 text-ink-muted">{titulo}</h2>}
      <article
        className="space-y-0"
        aria-busy={estado.tipo === 'carregando' || estado.tipo === 'escrevendo'}
      >
        {estado.tipo === 'carregando' && <Esqueleto linhas={8} />}
        {(estado.tipo === 'pronto' || estado.tipo === 'escrevendo') && (
          <AvisoSoPortugues className="mb-4" />
        )}
        {estado.tipo === 'ausente' && (
          <div className="flex flex-col items-start gap-4">
            <p className="text-ink">
              {tipo === 'dia'
                ? t('leitura.estudoDiaNaoEscrito')
                : t('leitura.estudoTrechoNaoEscrito')}
            </p>
            <button type="button" onClick={() => void preparar()} className="botao-principal">
              {tipo === 'dia'
                ? t('leitura.prepararEstudoDia')
                : t('leitura.prepararEstudoPassagem')}
            </button>
          </div>
        )}
        {estado.tipo === 'escrevendo' && (
          <div>
            <p className="sobrelinha mb-4 flex items-center gap-2 text-info" role="status">
              <span
                className="h-2 w-2 animate-pulse rounded-full bg-info motion-reduce:animate-none"
                aria-hidden
              />
              {t('leitura.escrevendoEstudo')}
            </p>
            {estado.parcial ? <TextoEstudo texto={estado.parcial} /> : <Esqueleto linhas={6} />}
          </div>
        )}
        {estado.tipo === 'pronto' && <TextoEstudo texto={estado.texto} />}
        {estado.tipo === 'erro' && (
          <ErroComTentar mensagem={estado.mensagem} aoTentar={() => void carregar()} />
        )}
        {(estado.tipo === 'pronto' || estado.tipo === 'escrevendo') && (
          <p className="mt-8 border-t border-line pt-4 text-[0.8125rem] text-ink-muted">
            {CREDITO_ESTUDO}
          </p>
        )}
      </article>
    </>
  );
}
