'use client';

import { useIdioma } from '@/lib/i18n';
import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { useAviso } from '@/components/app/Avisos';
import { IconeCheck } from '@/components/app/Icones';
import { PortaIgreja } from '@/components/app/PortaIgreja';
import { api, type MinhaIgreja } from '@/lib/igreja';
import { emBreve, JORNADAS, jornadaPorId } from '@/lib/jornadas';

const CAMPO =
  'min-h-12 rounded-sm border border-line bg-surface px-4 text-ink placeholder:text-ink-muted';
const nomeDoPlano = (p: string | null) =>
  !p || p === 'plano'
    ? 'Plano anual (a Bíblia em 1 ano)'
    : (jornadaPorId(p.replace(/^jornada:/, ''))?.nome ?? 'Plano anual (a Bíblia em 1 ano)');

function Celula({ m, recarregar }: { m: MinhaIgreja; recarregar: () => Promise<void> }) {
  const avisar = useAviso();
  const [membros, setMembros] = useState<Awaited<ReturnType<typeof api.membrosCelula>> | null>(
    null,
  );
  const [codigo, setCodigo] = useState('');
  const [nome, setNome] = useState('');
  const c = m.celula;
  const carregar = useCallback(() => {
    if (c)
      void api
        .membrosCelula()
        .then(setMembros)
        .catch(() => setMembros(null));
  }, [c]);
  useEffect(carregar, [carregar]);
  const agir = (f: () => Promise<unknown>, ok?: string) =>
    f()
      .then(recarregar)
      .then(() => {
        carregar();
        if (ok) avisar(ok, 'sucesso');
      })
      .catch((e: Error) => avisar(e.message, 'erro'));

  if (!c)
    return (
      <div className="mt-8 flex flex-col gap-8">
        <form
          className="cartao flex flex-col gap-4 p-6"
          onSubmit={(e) => {
            e.preventDefault();
            void agir(() => api.entrarCelula(codigo), 'Você entrou na célula.');
          }}
        >
          <label className="flex flex-col gap-2">
            <span className="font-semibold text-ink">Código da célula</span>
            <input
              value={codigo}
              onChange={(e) => setCodigo(e.target.value.toUpperCase())}
              required
              minLength={6}
              maxLength={8}
              placeholder="ABC234"
              className={`${CAMPO} max-w-[220px] text-center text-[1.25rem] tracking-[0.3em]`}
            />
            <span className="text-[0.8125rem] text-ink-muted">
              O líder passa o código ou o link.
            </span>
          </label>
          <button type="submit" className="botao-principal self-start">
            Entrar na célula
          </button>
        </form>
        {(m.papel === 'titular' || m.papel === 'lider') && (
          <form
            className="cartao flex flex-col gap-4 p-6"
            onSubmit={(e) => {
              e.preventDefault();
              void agir(() => api.criarCelula(nome), 'Célula criada. Passe o código para o grupo.');
            }}
          >
            <label className="flex flex-col gap-2">
              <span className="font-semibold text-ink">Criar uma célula</span>
              <input
                value={nome}
                onChange={(e) => setNome(e.target.value)}
                required
                minLength={2}
                maxLength={80}
                placeholder="Nome da célula"
                className={CAMPO}
              />
            </label>
            <button type="submit" className="botao-secundario self-start">
              Criar célula
            </button>
          </form>
        )}
      </div>
    );

  const link =
    c.codigo && typeof location !== 'undefined'
      ? `${location.origin}/igreja?codigo=${c.codigo}`
      : '';
  const leram = membros?.visiveis.filter((x) => x.leu_hoje).length ?? 0;
  return (
    <div className="mt-8 flex flex-col gap-8">
      <div>
        <h2 className="frase m-0 text-[2rem] text-ink">{c.nome}</h2>
        <p className="m-0 mt-1 text-ink-muted">Lendo: {nomeDoPlano(c.plano)}</p>
      </div>

      <section aria-labelledby="t-hoje" className="cartao p-5 sm:p-6">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h3 id="t-hoje" className="rotulo-ouro m-0">
            Hoje na célula
          </h3>
          {membros && membros.visiveis.length > 0 && (
            <span className="text-[0.875rem] text-ink-muted">
              {leram} de {membros.visiveis.length} já leram
            </span>
          )}
        </div>
        {!membros ? (
          <p className="m-0 mt-4 text-ink-muted">Carregando…</p>
        ) : membros.visiveis.length === 0 ? (
          <p className="m-0 mt-4 text-ink-muted">Ninguém escolheu aparecer ainda.</p>
        ) : (
          <ul className="m-0 mt-4 flex list-none flex-col p-0">
            {membros.visiveis.map((x, i) => (
              <li
                key={i}
                className="flex min-h-12 items-center justify-between gap-3 border-b border-line py-2 last:border-0"
              >
                <span className="text-ink">
                  {x.nome}
                  {x.eu ? ' (você)' : ''}
                </span>
                {x.leu_hoje ? (
                  <span className="flex items-center gap-1.5 text-[0.875rem] font-semibold text-ouro">
                    <IconeCheck className="h-4 w-4" /> leu hoje
                  </span>
                ) : (
                  <span className="text-[0.875rem] text-ink-muted">ainda não</span>
                )}
              </li>
            ))}
          </ul>
        )}
        <p className="m-0 mt-4 text-[0.8125rem] text-ink-muted">
          Aparece só quem aceitou ({membros?.visiveis.length ?? 0} de {membros?.total ?? 0}). A
          célula nunca vê dias perdidos, atraso ou o que cada um leu.
          {!m.compartilha_leitura && (
            <>
              {' '}
              Você não está aparecendo.{' '}
              <Link href="/igreja#t-priv" className="underline underline-offset-4">
                Mudar
              </Link>
            </>
          )}
        </p>
      </section>

      {c.sou_lider && (
        <section aria-labelledby="t-lider" className="cartao flex flex-col gap-5 p-5 sm:p-6">
          <h3 id="t-lider" className="rotulo-ouro m-0">
            Para o líder
          </h3>
          {c.codigo && (
            <p className="m-0 text-ink-suave">
              Código da célula: <strong className="tracking-[0.2em] text-ink">{c.codigo}</strong>
              <button
                type="button"
                onClick={() =>
                  void navigator.clipboard
                    .writeText(link)
                    .then(() => avisar('Link copiado.', 'sucesso'))
                }
                className="ml-3 min-h-11 underline underline-offset-4"
              >
                Copiar o link de convite
              </button>
            </p>
          )}
          <label className="flex flex-col gap-2">
            <span className="font-semibold text-ink">O que a célula está lendo</span>
            <select
              value={c.plano ?? 'plano'}
              onChange={(e) =>
                void agir(() => api.planoCelula(e.target.value), 'Plano da célula atualizado.')
              }
              className={CAMPO}
            >
              <option value="plano">Plano anual (a Bíblia em 1 ano)</option>
              {JORNADAS.filter((j) => !emBreve(j)).map((j) => (
                <option key={j.id} value={`jornada:${j.id}`}>
                  {j.nome}
                </option>
              ))}
            </select>
          </label>
          <div>
            <button
              type="button"
              disabled={!!c.lembrete_hoje}
              onClick={() =>
                void api
                  .lembrar()
                  .then((ok) => {
                    avisar(
                      ok ? 'Lembrete enviado para a célula.' : 'O lembrete de hoje já foi enviado.',
                      'sucesso',
                    );
                    return recarregar();
                  })
                  .catch((e: Error) => avisar(e.message, 'erro'))
              }
              className="botao-secundario disabled:opacity-60"
            >
              {c.lembrete_hoje ? 'Lembrete de hoje enviado' : 'Lembrar a célula da leitura'}
            </button>
            <p className="m-0 mt-2 text-[0.8125rem] text-ink-muted">
              No máximo um por dia. Aparece para cada membro ao abrir a área da igreja.
            </p>
          </div>
        </section>
      )}

      {c.plano?.startsWith('jornada:') && (
        <Link href={`/jornadas/${c.plano.slice(8)}`} className="botao-principal self-start">
          Abrir a jornada da célula
        </Link>
      )}
      {!c.sou_lider && (
        <button
          type="button"
          onClick={() => {
            if (confirm('Sair desta célula?')) void agir(api.sairCelula, 'Você saiu da célula.');
          }}
          className="min-h-11 self-start text-[0.9375rem] text-ink-muted underline underline-offset-4"
        >
          Sair da célula
        </button>
      )}
    </div>
  );
}

export default function MinhaCelula() {
  const { t } = useIdioma();
  return (
    <PortaIgreja
      arte="celula"
      rotulo="Minha célula"
      titulo={t('artes.celulaTitulo')}
      texto="Quem já leu hoje, sem cobrança. Só aparece quem aceitou."
    >
      {(m, recarregar) => <Celula m={m} recarregar={recarregar} />}
    </PortaIgreja>
  );
}
