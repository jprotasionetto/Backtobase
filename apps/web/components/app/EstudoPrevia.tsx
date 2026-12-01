'use client';

import type { TipoEstudo } from '@back-to-base/api';
import { CREDITO_ESTUDO, secoesEstudo, type SecaoEstudo } from '@back-to-base/core';
import { useEffect, useState } from 'react';
import { buscarEstudo } from '@/lib/estudos';
import { useIdioma } from '@/lib/i18n';
import { AvisoSoPortugues } from './AvisoSoPortugues';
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
  const { t } = useIdioma();
  useEffect(() => {
    let vivo = true;
    setTexto(undefined);
    setAberto(false);
    void buscarEstudo(tipo, chave).then((x) => vivo && setTexto(x));
    return () => {
      vivo = false;
    };
  }, [tipo, chave]);

  if (texto === undefined) return <Esqueleto linhas={6} />;
  if (texto === null)
    return (
      <p className="text-ink-muted">
        {tipo === 'dia' ? t('leitura.estudoDiaEmBreve') : t('leitura.estudoTrechoEmBreve')}
      </p>
    );
  const secoes = secoesEstudo(texto);
  const visiveis = aberto ? secoes : secoes.slice(0, 2);
  return (
    <div>
      <AvisoSoPortugues className="mb-4" />
      <div className="space-y-8" lang="pt-BR">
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
          {t('leitura.continuarEstudo')}
        </button>
      ) : (
        <p className="mt-8 border-t border-line pt-4 text-[0.8125rem] text-ink-muted">
          {CREDITO_ESTUDO}
        </p>
      )}
    </div>
  );
}
