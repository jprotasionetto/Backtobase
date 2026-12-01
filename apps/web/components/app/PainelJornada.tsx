'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { IconeCheck } from '@/components/app/Icones';
import { emBreve, jornadaPorId, MAX_ATIVAS } from '@/lib/jornadas';
import {
  aoMudarJornadas,
  ativas,
  entrar,
  faltamDias,
  lerProgresso,
  liberadoAte,
  sair,
  type Progresso,
} from '@/lib/progresso-jornadas';

const DATA = new Intl.DateTimeFormat('pt-BR', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  timeZone: 'UTC',
});

/** Entrar, acompanhar e sair de uma jornada; lista dos dias com o que já foi concluído. */
export function PainelJornada({ id }: { id: string }) {
  const j = jornadaPorId(id);
  const router = useRouter();
  const [m, setM] = useState<Record<string, Progresso> | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  useEffect(() => {
    const ler = () => setM(lerProgresso());
    ler();
    return aoMudarJornadas(ler);
  }, []);
  if (!j) return null;

  if (emBreve(j))
    return (
      <div className="cartao mt-6 flex flex-col gap-3 p-7">
        <span className="self-start rounded-full border border-[var(--btb-gold)] px-3 py-1 text-[0.8125rem] font-semibold text-ouro">
          Em breve
        </span>
        <p className="m-0 text-ink-suave">
          Os {j.duracao} dias desta jornada estão sendo escritos e revisados. Cada dia terá uma
          passagem, uma reflexão, uma pergunta e uma oração.
        </p>
      </div>
    );
  if (!m) return null;

  const p = m[j.id];
  const faltam = faltamDias(j);
  const outras = ativas(m).filter((x) => x !== j.id);
  const inicio = j.inicio ? DATA.format(new Date(`${j.inicio}T12:00:00Z`)) : null;

  const jornada = j;
  function participar() {
    const r = entrar(jornada.id);
    if (r === 'limite')
      return setAviso(
        `Você já está em ${MAX_ATIVAS} jornadas. Conclua ou saia de uma delas para entrar nesta.`,
      );
    if (!faltamDias(jornada)) router.push(`/jornadas/${jornada.id}/dia/1`);
  }

  const ate = p ? liberadoAte(j, p) : 0;
  return (
    <div className="mt-6 flex flex-col gap-6">
      <div className="cartao flex flex-col gap-4 p-6 sm:p-7">
        {faltam > 0 && (
          <p className="m-0 flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <span className="frase text-[3rem] leading-none text-ouro">{faltam}</span>
            <span className="text-ink-suave">
              {faltam === 1 ? 'dia para começar' : 'dias para começar'} · início em {inicio}
            </span>
          </p>
        )}
        {!p || p.concluida ? (
          <>
            <p className="m-0 text-ink-suave">
              {p?.concluida
                ? 'Você já concluiu esta jornada. Pode fazer de novo quando quiser.'
                : faltam > 0
                  ? 'Inscreva-se agora. No dia do início, o primeiro dia aparece na sua tela Hoje, junto com toda a igreja.'
                  : j.tipo === 'campanha'
                    ? 'A jornada já começou. Entrando agora, você começa do dia 1, no seu ritmo.'
                    : `Um dia de cada vez: passagem, reflexão, pergunta e oração. O dia só avança quando você marca como concluído.`}
            </p>
            <div className="flex flex-wrap items-center gap-3">
              <button type="button" onClick={participar} className="botao-principal">
                {faltam > 0
                  ? 'Quero participar'
                  : p?.concluida
                    ? 'Fazer de novo'
                    : 'Entrar na jornada'}
              </button>
              {p?.concluida && (
                <Link href={`/jornadas/${j.id}/concluida`} className="botao-secundario">
                  Ver a retrospectiva
                </Link>
              )}
            </div>
            {aviso && (
              <div role="alert" className="flex flex-col gap-2 text-[0.9375rem] text-ink">
                <p className="m-0 font-semibold">{aviso}</p>
                <ul className="m-0 flex list-none flex-wrap gap-3 p-0">
                  {outras.map((o) => (
                    <li key={o}>
                      <Link href={`/jornadas/${o}`} className="underline underline-offset-4">
                        {jornadaPorId(o)?.nome}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </>
        ) : (
          <>
            <div>
              <p className="m-0 font-semibold text-ink">
                {faltam > 0
                  ? 'Você está inscrito.'
                  : `${p.concluidos.length} de ${j.duracao} dias concluídos`}
              </p>
              <div
                role="progressbar"
                aria-label="Progresso na jornada"
                aria-valuemin={0}
                aria-valuemax={j.duracao}
                aria-valuenow={p.concluidos.length}
                className="mt-3 h-1.5 overflow-hidden rounded-full bg-[var(--border)]"
              >
                <span
                  className="block h-full rounded-full bg-[var(--btb-gold)]"
                  style={{ width: `${(p.concluidos.length / j.duracao) * 100}%` }}
                />
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              {faltam === 0 && (
                <Link href={`/jornadas/${j.id}/dia/${ate}`} className="botao-principal">
                  {p.concluidos.includes(ate) ? `Rever o dia ${ate}` : `Abrir o dia ${ate}`}
                </Link>
              )}
              <button
                type="button"
                onClick={() => {
                  if (confirm('Sair desta jornada? O progresso nela será apagado.')) sair(j.id);
                }}
                className="min-h-11 text-[0.875rem] text-ink-muted underline underline-offset-4 hover:text-ink"
              >
                Sair da jornada
              </button>
            </div>
          </>
        )}
      </div>

      <ol className="m-0 flex list-none flex-col gap-2 p-0">
        {j.dias.map((d) => {
          const feito = !!p && !p.concluida && p.concluidos.includes(d.dia);
          const aberto = !!p && !p.concluida && (d.dia <= ate || feito);
          const conteudo = (
            <>
              <span
                className={`grid h-9 w-9 shrink-0 place-items-center rounded-full border text-[0.8125rem] font-semibold ${
                  feito
                    ? 'border-[var(--btb-gold)] bg-[var(--btb-gold)] text-[#0A0A0A]'
                    : aberto
                      ? 'border-[var(--btb-gold)] text-ink'
                      : 'border-line text-ink-muted'
                }`}
              >
                {feito ? <IconeCheck className="h-4 w-4" /> : d.dia}
              </span>
              <span className="flex min-w-0 flex-col">
                <span
                  className={`truncate font-semibold ${aberto ? 'text-ink' : 'text-ink-suave'}`}
                >
                  {d.titulo}
                </span>
                <span className="text-[0.8125rem] text-ink-muted">
                  {d.passagem}
                  {feito ? ' · concluído' : ''}
                </span>
              </span>
            </>
          );
          return (
            <li key={d.dia}>
              {aberto ? (
                <Link
                  href={`/jornadas/${j.id}/dia/${d.dia}`}
                  className="cartao flex items-center gap-4 p-4 transition-colors hover:border-ink-muted"
                >
                  {conteudo}
                </Link>
              ) : (
                <div className="flex items-center gap-4 rounded-md border border-line p-4">
                  {conteudo}
                </div>
              )}
            </li>
          );
        })}
      </ol>
    </div>
  );
}
