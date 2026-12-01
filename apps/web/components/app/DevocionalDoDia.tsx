'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { buscarDevocional, type DevocionalDia } from '@/lib/devocional';
import { Esqueleto } from './Estados';
import { TextoComReferencias } from './TextoComReferencias';

export function SecoesDevocional({ d }: { d: DevocionalDia }) {
  const secoes: [string, string][] = [
    ['Contexto', d.contexto],
    ['O que o texto diz', d.diz],
    ['Cristo em toda a Bíblia', d.cristo],
    ['Para hoje', d.paraHoje],
    ['Oração', d.oracao],
  ];
  return (
    <div className="space-y-8">
      {secoes
        .filter(([, t]) => t)
        .map(([titulo, t]) => (
          <section key={titulo}>
            <h3 className="sobrelinha mb-3 text-ink-muted">{titulo}</h3>
            {t.split(/\n{2,}/).map((p, i) => (
              <p key={i} className="texto-biblico mb-3 whitespace-pre-line text-ink last:mb-0">
                <TextoComReferencias texto={p} />
              </p>
            ))}
          </section>
        ))}
    </div>
  );
}

/** Card "Estudo do dia": título, autor e "Ler o estudo", com as seções da landing. */
export function DevocionalDoDia({ dia }: { dia: number }) {
  const [d, setD] = useState<DevocionalDia | null | undefined>(undefined);
  const [aberto, setAberto] = useState(false);
  useEffect(() => {
    let vivo = true;
    setD(undefined);
    setAberto(false);
    void buscarDevocional(dia).then((x) => vivo && setD(x));
    return () => {
      vivo = false;
    };
  }, [dia]);

  if (d === undefined) return <Esqueleto linhas={4} />;
  // Dia sem devocional: só a leitura, sem erro.
  if (d === null)
    return <p className="text-ink-muted">Hoje é só a leitura. Bom tempo na Palavra.</p>;
  return (
    <div>
      <p className="frase m-0 text-[1.875rem] leading-tight text-ink">{d.titulo}</p>
      <p className="mt-2 text-[0.875rem] text-ink-muted">
        {d.origem === 'publicado' ? `${d.leituras} · ` : ''}
        {d.autor}
      </p>
      {d.audio && (
        <audio controls preload="none" src={d.audio} className="mt-5 w-full">
          <track kind="captions" />
        </audio>
      )}
      {aberto && (
        <div className="mt-8">
          <SecoesDevocional d={d} />
        </div>
      )}
      <div className="mt-6 flex flex-wrap items-center gap-3">
        <button
          type="button"
          aria-expanded={aberto}
          onClick={() => setAberto((a) => !a)}
          className="botao-secundario text-ink"
        >
          {aberto ? 'Fechar' : 'Ler o estudo'}
        </button>
        <Link
          href={`/leitura?dia=${dia}&aba=estudo`}
          className="min-h-11 content-center text-[0.9375rem] text-ink-suave underline underline-offset-4 hover:text-ink"
        >
          Estudo completo
        </Link>
      </div>
    </div>
  );
}
