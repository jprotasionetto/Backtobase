'use client';

import { AvisoSoPortugues } from './AvisoSoPortugues';
import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { imagemDa } from '@/components/app/CardJornada';
import { jornadaPorId, type Jornada } from '@/lib/jornadas';
import {
  aoMudarJornadas,
  ativas,
  diaDaVez,
  faltamDias,
  lerProgresso,
  type Progresso,
} from '@/lib/progresso-jornadas';

function useProgresso() {
  const [m, setM] = useState<Record<string, Progresso> | null>(null);
  useEffect(() => {
    const ler = () => setM(lerProgresso());
    ler();
    return aoMudarJornadas(ler);
  }, []);
  return m;
}

/** "Faltam N dias" de uma campanha (some depois da data de início). */
export function Contagem({ id }: { id: string }) {
  const j = jornadaPorId(id);
  const [faltam, setFaltam] = useState(0);
  useEffect(() => {
    if (j) setFaltam(faltamDias(j));
  }, [j]);
  if (!faltam) return null;
  return (
    <span className="rounded-full border border-[var(--btb-gold)] px-3 py-1 text-[0.8125rem] font-semibold text-[#D4A857]">
      {faltam === 1 ? 'Começa amanhã' : `Faltam ${faltam} dias`}
    </span>
  );
}

/** Card do dia de cada jornada em andamento (usado no Hoje e em Jornadas). */
export function JornadasAtivas({ titulo = 'Suas jornadas' }: { titulo?: string }) {
  const m = useProgresso();
  if (!m) return null;
  const lista = ativas(m)
    .map((id) => jornadaPorId(id))
    .filter((j): j is Jornada => !!j);
  if (!lista.length) return null;
  return (
    <section aria-labelledby="t-ativas" className="flex flex-col gap-4">
      <h2 id="t-ativas" className="rotulo-ouro">
        {titulo}
      </h2>
      <AvisoSoPortugues />
      <div className="grid gap-4 lg:grid-cols-2">
        {lista.map((j) => {
          const p = m[j.id] as Progresso;
          const faltam = faltamDias(j);
          const n = diaDaVez(j, p);
          const d = j.dias[n - 1];
          const feito = p.concluidos.includes(n);
          const img = imagemDa(j);
          return (
            <Link
              key={j.id}
              href={faltam ? `/jornadas/${j.id}` : `/jornadas/${j.id}/dia/${n}`}
              className="cartao group flex items-center gap-4 p-4 transition-colors hover:border-ink-muted"
            >
              <span className="relative block h-20 w-20 shrink-0 overflow-hidden rounded-sm">
                <Image src={img.src} alt="" fill sizes="80px" className="object-cover" />
              </span>
              <span className="flex min-w-0 flex-col gap-1">
                <span className="text-[0.8125rem] font-semibold text-ink-muted">
                  {j.nome} ·{' '}
                  {faltam
                    ? faltam === 1
                      ? 'começa amanhã'
                      : `começa em ${faltam} dias`
                    : `dia ${n} de ${j.duracao}`}
                </span>
                <span className="frase truncate text-[1.375rem] leading-tight text-ink">
                  {faltam ? 'Você está inscrito' : (d?.titulo ?? d?.passagem)}
                </span>
                <span className="text-[0.875rem] text-ink-suave">
                  {faltam
                    ? 'A jornada começa junto com a igreja.'
                    : feito
                      ? 'Concluído hoje. Toque para rever.'
                      : `${d?.passagem ?? ''} · toque para começar`}
                </span>
                <span
                  aria-hidden
                  className="mt-1 h-1 w-full overflow-hidden rounded-full bg-[var(--border)]"
                >
                  <span
                    className="block h-full rounded-full bg-[var(--btb-gold)]"
                    style={{ width: `${(p.concluidos.length / j.duracao) * 100}%` }}
                  />
                </span>
              </span>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
