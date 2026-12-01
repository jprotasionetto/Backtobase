'use client';

import { parseReferencia } from '@back-to-base/core';
import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { carregarDados, hrefBiblia, lerRef, mensagemDeErro } from '@/lib/dados';
import { IconeBusca } from './Icones';

/** Carrega um arquivo de /dados sob demanda. `caminho` nulo = nada a carregar. */
export function useDados<T>(caminho: string | null): {
  dados: T | null;
  erro: string | null;
  tentar: () => void;
} {
  const [estado, setEstado] = useState<{
    caminho: string | null;
    dados: T | null;
    erro: string | null;
  }>({
    caminho: null,
    dados: null,
    erro: null,
  });
  const [vez, setVez] = useState(0);
  useEffect(() => {
    if (!caminho) return;
    let vivo = true;
    carregarDados<T>(caminho)
      .then((dados) => vivo && setEstado({ caminho, dados, erro: null }))
      .catch(() => vivo && setEstado({ caminho, dados: null, erro: mensagemDeErro() }));
    return () => {
      vivo = false;
    };
  }, [caminho, vez]);
  const tentar = useCallback(() => setVez((v) => v + 1), []);
  const atual = estado.caminho === caminho;
  return { dados: atual ? estado.dados : null, erro: atual ? estado.erro : null, tentar };
}

/** Selo dourado pequeno: "Em revisão", "Tradução em revisão". */
export function Selo({ children }: { children: React.ReactNode }) {
  return (
    <span className="inline-flex items-center rounded-full border border-[var(--ouro)] px-2.5 py-0.5 text-[0.75rem] font-semibold text-ouro">
      {children}
    </span>
  );
}

/** Aviso para texto que ainda está no original em inglês. */
export function AvisoTraducao({ oQue = 'Este texto' }: { oQue?: string }) {
  return (
    <p className="flex flex-wrap items-center gap-2 text-[0.875rem] text-ink-muted">
      <Selo>Tradução em revisão</Selo>
      <span>{oQue} aparece no original em inglês até a tradução ser revisada.</span>
    </p>
  );
}

/** Aviso para conteúdo escrito para o app que ainda não foi revisado. */
export function AvisoRevisao({ traducao = false }: { traducao?: boolean }) {
  return (
    <p className="flex flex-wrap items-center gap-2 text-[0.875rem] text-ink-muted">
      <Selo>{traducao ? 'Tradução em revisão' : 'Em revisão'}</Selo>
      <span>
        {traducao
          ? 'Tradução feita para o app a partir do original em inglês, ainda em revisão.'
          : 'Conteúdo preparado para o app, ainda em revisão.'}
      </span>
    </p>
  );
}

export function CampoBusca({
  valor,
  aoMudar,
  rotulo,
  exemplo,
  id = 'campo-busca',
  aoEnviar,
}: {
  valor: string;
  aoMudar: (v: string) => void;
  rotulo: string;
  exemplo: string;
  id?: string;
  aoEnviar?: () => void;
}) {
  return (
    <form
      role="search"
      aria-label={rotulo}
      onSubmit={(e) => {
        e.preventDefault();
        aoEnviar?.();
      }}
    >
      <label
        htmlFor={id}
        className="flex min-h-[54px] items-center gap-3 rounded-full border border-line bg-surface px-5 text-ink-muted focus-within:border-ink-muted"
      >
        <IconeBusca className="h-4 w-4 shrink-0" />
        <span className="sr-only">{rotulo}</span>
        <input
          id={id}
          type="search"
          autoComplete="off"
          value={valor}
          onChange={(e) => aoMudar(e.target.value)}
          placeholder={exemplo}
          className="min-w-0 flex-1 border-0 bg-transparent text-[1rem] text-ink outline-none placeholder:text-ink-muted"
        />
      </label>
    </form>
  );
}

/** Abas simples (botões com aria-pressed; o conteúdo troca na mesma página). */
export function Abas<T extends string>({
  rotulo,
  opcoes,
  atual,
  aoEscolher,
}: {
  rotulo: string;
  opcoes: readonly (readonly [T, string])[];
  atual: T;
  aoEscolher: (v: T) => void;
}) {
  return (
    <div role="group" aria-label={rotulo} className="flex flex-wrap gap-2">
      {opcoes.map(([valor, texto]) => (
        <button
          key={valor}
          type="button"
          aria-pressed={valor === atual}
          onClick={() => aoEscolher(valor)}
          className={`min-h-11 rounded-full border px-4 text-[0.875rem] font-semibold transition-colors ${
            valor === atual
              ? 'border-ink bg-ink text-bg'
              : 'border-line bg-surface text-ink-suave hover:border-ink-muted'
          }`}
        >
          {texto}
        </button>
      ))}
    </div>
  );
}

const classeChip =
  'inline-flex min-h-11 items-center rounded-full border border-line bg-surface px-3.5 text-[0.875rem] font-semibold text-ink hover:border-ink-muted';

/** Passagem escrita como no app ("Jo 3.16", "Mt 13.3-9"): abre na Bíblia. */
export function ChipPassagem({ referencia }: { referencia: string }) {
  const r = parseReferencia(referencia);
  if (!r) return <span className={classeChip}>{referencia}</span>;
  return (
    <Link href={hrefBiblia(r.livro.ab, r.capitulo, r.versiculoInicio)} className={classeChip}>
      {referencia}
    </Link>
  );
}

/** Lista de referências compactas ("livro.cap.v"), com "mostrar todas". */
export function ListaRefs({ refs, inicial = 40 }: { refs: string[]; inicial?: number }) {
  const [todas, setTodas] = useState(false);
  const visiveis = todas ? refs : refs.slice(0, inicial);
  return (
    <div>
      <ul className="flex flex-wrap gap-x-4 gap-y-1">
        {visiveis.map((codigo) => {
          const r = lerRef(codigo);
          if (!r) return null;
          return (
            <li key={codigo}>
              <Link
                href={r.href}
                className="inline-flex min-h-11 items-center text-[0.9375rem] text-ink underline decoration-[var(--border)] underline-offset-4 hover:decoration-current"
              >
                {r.ab} {r.capitulo}.{r.versiculo}
              </Link>
            </li>
          );
        })}
      </ul>
      {refs.length > inicial && (
        <button
          type="button"
          onClick={() => setTodas((t) => !t)}
          className="mt-2 min-h-11 text-[0.875rem] font-semibold text-ink-suave hover:text-ink"
        >
          {todas ? 'Mostrar menos' : `Mostrar todas as ${refs.length} referências`}
        </button>
      )}
    </div>
  );
}

/** Linha de crédito de uma fonte, com link para a página Créditos e licenças. */
export function CreditoFonte({ children }: { children: React.ReactNode }) {
  return (
    <p className="text-[0.75rem] leading-relaxed text-ink-muted">
      {children}{' '}
      <Link href="/creditos" className="underline underline-offset-4 hover:text-ink">
        Créditos e licenças
      </Link>
    </p>
  );
}

/** Texto longo em parágrafos (quebras de linha do arquivo). */
export function Paragrafos({ texto, lang }: { texto: string; lang?: string }) {
  return (
    <div lang={lang} className="space-y-3 text-[0.9375rem] leading-[1.65] text-ink-suave">
      {texto.split(/\n{2,}/).map((p, i) => (
        <p key={i} className="whitespace-pre-line">
          {p}
        </p>
      ))}
    </div>
  );
}
