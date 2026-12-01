'use client';

import {
  dataNoFuso,
  diasDeLeitura,
  MAX_DIAS_PLANO,
  MODELOS_PLANO,
  type ModeloPlano,
} from '@back-to-base/core';
import { FUSO_PADRAO } from '@back-to-base/data';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { useAviso } from '@/components/app/Avisos';
import { ErroComTentar, Esqueleto } from '@/components/app/Estados';
import { pilula, useLista } from '@/components/app/Pastores';
import { PortaEstudio } from '@/components/app/PortaEstudio';
import { CAMPO } from '@/components/app/VerificacaoPastor';
import { api, plural } from '@/lib/pastores';

const SEMANA = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
const CAPITULOS: Record<ModeloPlano, number> = {
  canonico: 1189,
  cronologico: 1189,
  'dois-trilhos': 1189,
  'novo-testamento': 260,
  'em-branco': 0,
};

/** Novo plano: modelo, total de dias, dias de descanso e data de início. */
function NovoPlano() {
  const router = useRouter();
  const [modelo, setModelo] = useState<ModeloPlano>('canonico');
  const [dias, setDias] = useState(365);
  const [descanso, setDescanso] = useState<number[]>([]);
  const [inicio, setInicio] = useState(() => dataNoFuso(new Date(), FUSO_PADRAO));
  const total = Math.min(MAX_DIAS_PLANO, Math.max(1, dias || 1));
  const uteis = diasDeLeitura({ totalDias: total, descanso, dataInicio: inicio }).filter(
    Boolean,
  ).length;
  const caps = CAPITULOS[modelo];
  return (
    <form
      className="cartao flex flex-col gap-5 p-5 sm:p-7"
      onSubmit={(e) => {
        e.preventDefault();
        const q = new URLSearchParams({
          modelo,
          dias: String(total),
          descanso: descanso.join(','),
          inicio,
        });
        router.push(`/estudio/planos/editar?${q.toString()}`);
      }}
    >
      <h2 className="rotulo-ouro m-0">Novo plano de leitura</h2>
      <fieldset className="m-0 flex flex-col gap-2 border-0 p-0">
        <legend className="mb-2 font-semibold text-ink">Partir de um modelo</legend>
        {MODELOS_PLANO.map((m) => (
          <label
            key={m.id}
            className={`flex min-h-11 cursor-pointer items-start gap-3 rounded-md border p-3 ${modelo === m.id ? 'border-[var(--btb-gold)]' : 'border-line'}`}
          >
            <input
              type="radio"
              name="modelo"
              checked={modelo === m.id}
              onChange={() => setModelo(m.id)}
              className="mt-1 h-5 w-5 shrink-0"
            />
            <span>
              <span className="font-semibold text-ink">{m.nome}</span>
              <span className="block text-[0.875rem] text-ink-suave">{m.texto}</span>
            </span>
          </label>
        ))}
      </fieldset>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="flex flex-col gap-2">
          <span className="font-semibold text-ink">Total de dias</span>
          <input
            type="number"
            inputMode="numeric"
            min={1}
            max={MAX_DIAS_PLANO}
            value={dias}
            onChange={(e) => setDias(Number(e.target.value))}
            className={CAMPO}
          />
          <span className="flex flex-wrap gap-2">
            {[7, 28, 90, 180, 365].map((n) => (
              <button
                key={n}
                type="button"
                aria-pressed={dias === n}
                onClick={() => setDias(n)}
                className={pilula(dias === n)}
              >
                {n}
              </button>
            ))}
          </span>
        </label>
        <label className="flex flex-col gap-2">
          <span className="font-semibold text-ink">Data de início</span>
          <input
            type="date"
            required
            value={inicio}
            onChange={(e) => setInicio(e.target.value)}
            className={CAMPO}
          />
          <span className="text-[0.8125rem] text-ink-muted">
            Serve para a grade por mês e para os dias de descanso. Cada leitor escolhe a própria
            data ao entrar.
          </span>
        </label>
      </div>
      <fieldset className="m-0 border-0 p-0">
        <legend className="mb-2 font-semibold text-ink">Dias de descanso (sem leitura)</legend>
        <div className="flex flex-wrap gap-2">
          {SEMANA.map((s, i) => (
            <button
              key={s}
              type="button"
              aria-pressed={descanso.includes(i)}
              onClick={() =>
                setDescanso(
                  descanso.includes(i) ? descanso.filter((x) => x !== i) : [...descanso, i],
                )
              }
              className={pilula(descanso.includes(i))}
            >
              {s}
            </button>
          ))}
        </div>
      </fieldset>
      <p role="status" className="m-0 text-ink-suave">
        {uteis === 0 ? (
          'Com esses dias de descanso não sobra dia de leitura.'
        ) : (
          <>
            <strong className="text-ink">
              {plural(total, 'dia', 'dias')}, {plural(uteis, 'com leitura', 'com leitura')}
            </strong>
            {caps > 0 &&
              `: média de ${(caps / uteis).toLocaleString('pt-BR', { maximumFractionDigits: 1 })} capítulos por dia, cerca de ${Math.max(1, Math.round((caps / uteis) * 3.4))} minutos.`}
          </>
        )}
      </p>
      <button type="submit" disabled={uteis === 0} className="botao-principal self-start">
        Gerar e abrir o editor
      </button>
    </form>
  );
}

function MeusPlanos() {
  const avisar = useAviso();
  const { lista, erro, recarregar } = useLista(() => api.meusPlanos(), []);
  if (erro) return <ErroComTentar mensagem={erro} aoTentar={recarregar} />;
  if (!lista) return <Esqueleto linhas={4} />;
  if (lista.length === 0)
    return <p className="text-ink-suave">Você ainda não tem plano. Comece por um modelo abaixo.</p>;
  return (
    <ul className="m-0 flex list-none flex-col gap-3 p-0">
      {lista.map((l) => (
        <li key={l.id} className="cartao flex flex-wrap items-center justify-between gap-4 p-5">
          <span className="min-w-0">
            <span className="rotulo-ouro block">
              {l.oculto ? 'Oculto por denúncias' : l.status === 'publicado' ? 'No ar' : 'Rascunho'}{' '}
              · {plural(l.total_dias, 'dia', 'dias')}
            </span>
            <span className="frase block text-[1.5rem] leading-tight text-ink">{l.titulo}</span>
            <span className="text-[0.8125rem] text-ink-muted">
              {l.cobertos.toLocaleString('pt-BR')} de 1.189 capítulos ·{' '}
              {plural(l.devocionais, 'devocional', 'devocionais')} ·{' '}
              {plural(l.inscritos, 'inscrito', 'inscritos')}
            </span>
          </span>
          <span className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[0.9375rem]">
            <Link
              href={`/estudio/planos/editar?id=${l.id}`}
              className="min-h-11 content-center font-semibold text-ink underline underline-offset-4"
            >
              Editar
            </Link>
            <Link
              href={`/estudio/devocionais?plano=${l.id}`}
              className="min-h-11 content-center text-ink-suave underline underline-offset-4"
            >
              Devocionais
            </Link>
            <button
              type="button"
              onClick={() => {
                if (
                  !confirm(
                    `Apagar o plano "${l.titulo}"? Os devocionais dele e o progresso dos inscritos também são apagados.`,
                  )
                )
                  return;
                api
                  .apagarPlano(l.id)
                  .then(recarregar)
                  .then(() => avisar('Plano apagado.', 'sucesso'))
                  .catch((e: Error) => avisar(e.message, 'erro'));
              }}
              className="min-h-11 text-ink-muted underline underline-offset-4 hover:text-ink"
            >
              Apagar
            </button>
          </span>
        </li>
      ))}
    </ul>
  );
}

/** Estúdio > Meus planos. */
export default function Planos() {
  return (
    <PortaEstudio
      titulo="Meus planos."
      texto="Parta de um modelo, ajuste as leituras de cada dia e publique. O painel de validação mostra na hora o que está coberto."
    >
      {() => (
        <>
          <MeusPlanos />
          <div className="mt-10">
            <NovoPlano />
          </div>
        </>
      )}
    </PortaEstudio>
  );
}
