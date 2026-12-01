'use client';

import { separarCapId, textoDasLeituras } from '@back-to-base/core';
import Link from 'next/link';
import { Fragment, useEffect, useState } from 'react';
import type { DevocionalDia } from '@/lib/devocional';
import { api, type DevocionalNoAr, type DevocionalPastor } from '@/lib/pastores';
import { SecoesDevocional } from './DevocionalDoDia';
import { Esqueleto } from './Estados';
import { BotaoDenunciar } from './Pastores';

/** "Gn 1-3; Mt 1", com cada livro levando para a Bíblia no primeiro capítulo do dia. */
export function linksDasLeituras(caps: readonly string[]) {
  const grupos: string[][] = [];
  for (const c of caps) {
    const ultimo = grupos.at(-1);
    if (ultimo && separarCapId(ultimo[0] ?? '').ab === separarCapId(c).ab) ultimo.push(c);
    else grupos.push([c]);
  }
  return grupos.map((g, i) => {
    const { ab, capitulo } = separarCapId(g[0] ?? '');
    return (
      <Fragment key={`${ab}-${capitulo}`}>
        {i > 0 && '; '}
        <Link
          href={`/biblia?livro=${encodeURIComponent(ab)}&cap=${capitulo}`}
          className="underline decoration-[var(--btb-gold)] underline-offset-4 hover:text-ink"
        >
          {textoDasLeituras(g)}
        </Link>
      </Fragment>
    );
  });
}

/** Devocional do pastor no formato das seções do devocional diário (Etapa 2B). */
export const paraSecoes = (
  d: Pick<
    DevocionalPastor,
    | 'dia'
    | 'titulo'
    | 'leituras'
    | 'contexto'
    | 'o_que_o_texto_diz'
    | 'cristo_em_toda_a_biblia'
    | 'para_hoje'
    | 'oracao'
    | 'audio_url'
  >,
  autor: string,
): DevocionalDia => ({
  dia: d.dia,
  titulo: d.titulo,
  leituras: d.leituras,
  contexto: d.contexto,
  diz: d.o_que_o_texto_diz,
  cristo: d.cristo_em_toda_a_biblia,
  paraHoje: d.para_hoje,
  oracao: d.oracao,
  audio: d.audio_url,
  autor,
  origem: 'publicado',
});

export function CorpoDevocional({ d, denunciar }: { d: DevocionalNoAr; denunciar?: boolean }) {
  return (
    <div>
      <p className="frase m-0 text-[1.75rem] leading-tight text-ink">{d.titulo}</p>
      <p className="m-0 mt-1 text-[0.875rem] text-ink-muted">
        {d.leituras ? `${d.leituras} · ` : ''}
        {d.autor.nome}
      </p>
      {d.audio_url && (
        <audio controls preload="none" src={d.audio_url} className="mt-4 w-full">
          <track kind="captions" />
        </audio>
      )}
      <div className="mt-6">
        <SecoesDevocional d={paraSecoes(d, d.autor.nome)} />
      </div>
      {denunciar && (
        <p className="m-0 mt-4">
          <BotaoDenunciar tipo="devocional" id={`${d.plano_id}:${d.dia}`} />
        </p>
      )}
    </div>
  );
}

/** Busca e mostra o devocional de um dia do plano do pastor. */
export function DevocionalDoPastor({ plano, dia }: { plano: string; dia: number }) {
  const [d, setD] = useState<DevocionalNoAr | null | undefined>(undefined);
  useEffect(() => {
    let vivo = true;
    setD(undefined);
    api
      .devocionalDoPlano(plano, dia)
      .then((x) => vivo && setD(x))
      .catch(() => vivo && setD(null));
    return () => {
      vivo = false;
    };
  }, [plano, dia]);
  if (d === undefined) return <Esqueleto linhas={4} />;
  if (d === null)
    return <p className="m-0 text-ink-muted">O devocional deste dia não está no ar.</p>;
  return <CorpoDevocional d={d} denunciar />;
}
