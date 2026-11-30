'use client';

import type { TipoEstudo } from '@back-to-base/api';
import { CREDITO_ESTUDO, secoesEstudo, type SecaoEstudo } from '@back-to-base/core';
import { useEffect, useState } from 'react';
import { buscarEstudo } from '@/lib/estudos';
import { Esqueleto } from './Estados';
import { TextoComReferencias } from './TextoComReferencias';

function Secao({ s }: { s: SecaoEstudo }) {
  return (
    <section>
      {s.sobrelinha && <h3 className="sobrelinha mb-3 text-ink-muted">{s.sobrelinha}</h3>}
      {s.corpo.split(/\n{2,}/).map((p, j) => (
        <p key={j} className="texto-biblico mb-3 whitespace-pre-line text-ink last:mb-0">
          <TextoComReferencias texto={p} />
        </p>
      ))}
    </section>
  );
}

/** Estudo (do dia ou da passagem): começa pelas primeiras seções e abre por inteiro. */
export function EstudoPrevia({
  dia,
  tipo = 'dia',
  id,
}: {
  dia?: number;
  tipo?: TipoEstudo;
  id?: string;
}) {
  const chave = tipo === 'dia' ? (dia ?? 1) : (id ?? '');
  const [texto, setTexto] = useState<string | null | undefined>(undefined);
  const [aberto, setAberto] = useState(false);
  useEffect(() => {
    let vivo = true;
    setTexto(undefined);
    setAberto(false);
    void buscarEstudo(tipo, chave).then((t) => vivo && setTexto(t));
    return () => {
      vivo = false;
    };
  }, [tipo, chave]);

  if (texto === undefined) return <Esqueleto linhas={6} />;
  if (texto === null)
    return (
      <p className="text-ink-muted">
        O estudo deste {tipo === 'dia' ? 'dia' : 'trecho'} chega em breve.
      </p>
    );
  const secoes = secoesEstudo(texto);
  const visiveis = aberto ? secoes : secoes.slice(0, 2);
  return (
    <div>
      <div className="space-y-8">
        {visiveis.map((s, i) => (
          <Secao key={i} s={s} />
        ))}
      </div>
      {!aberto && secoes.length > 2 ? (
        <button
          type="button"
          onClick={() => setAberto(true)}
          className="botao-secundario mt-8 text-ink"
        >
          Continuar o estudo
        </button>
      ) : (
        <p className="mt-8 border-t border-line pt-4 text-[0.8125rem] text-ink-muted">
          {CREDITO_ESTUDO}
        </p>
      )}
    </div>
  );
}
