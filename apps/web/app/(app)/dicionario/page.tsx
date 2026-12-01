'use client';

import { CabecalhoArte } from '@/components/app/HeroArte';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useMemo, useState } from 'react';
import { Carregando, ErroComTentar } from '@/components/app/Estados';
import {
  Abas,
  AvisoRevisao,
  AvisoTraducao,
  CampoBusca,
  ChipPassagem,
  CreditoFonte,
  Paragrafos,
  Selo,
  useDados,
} from '@/components/app/Ferramentas';
import {
  faixaDoStrong,
  semAcento,
  type EntradaLexico,
  type LinhaLexico,
  type TraducaoLexico,
  type Verbete,
} from '@/lib/dados';

const ABAS = [
  ['verbetes', 'Verbetes A a Z'],
  ['lexico', 'Hebraico e grego'],
] as const;
type Aba = (typeof ABAS)[number][0];

const EIXOS = [
  ['todos', 'Todos'],
  ['expressoes', 'Expressões'],
  ['teologia', 'Teologia e aliança'],
  ['culto', 'Culto e santuário'],
  ['grupos', 'Grupos e costumes'],
] as const;
type Eixo = (typeof EIXOS)[number][0];
const NOME_EIXO = Object.fromEntries(EIXOS) as Record<Eixo, string>;

const hrefStrong = (s: string) => `/dicionario?aba=lexico&s=${encodeURIComponent(s)}`;

// ---------- Verbetes A a Z ----------

function CartaoVerbete({ v, aberto }: { v: Verbete; aberto: boolean }) {
  return (
    <details id={`verbete-${v.id}`} open={aberto} className="cartao group scroll-mt-24 px-5">
      <summary className="flex min-h-[64px] cursor-pointer list-none items-center justify-between gap-4 py-3">
        <span className="min-w-0">
          <span className="frase block text-[1.625rem] leading-tight text-ink">{v.titulo}</span>
          <span className="mt-0.5 block text-[0.875rem] text-ink-muted">
            <span lang={v.lingua.startsWith('grego') ? 'el' : 'he'} dir="auto">
              {v.original}
            </span>{' '}
            · <i>{v.translit}</i> · {NOME_EIXO[v.eixo]}
          </span>
        </span>
        <span aria-hidden className="text-ink-muted transition-transform group-open:rotate-180">
          ▾
        </span>
      </summary>
      <div className="flex flex-col gap-4 border-t border-line py-4">
        <p className="text-[1rem] leading-[1.65] text-ink-suave">{v.texto}</p>
        <dl className="grid gap-x-6 gap-y-2 text-[0.875rem] sm:grid-cols-[auto_1fr]">
          <dt className="text-ink-muted">Língua</dt>
          <dd className="text-ink">{v.lingua}</dd>
          {v.strong.length > 0 && (
            <>
              <dt className="text-ink-muted">Strong</dt>
              <dd className="flex flex-wrap gap-x-4">
                {v.strong.map((s) => (
                  <Link
                    key={s}
                    href={hrefStrong(s)}
                    className="inline-flex min-h-11 items-center font-semibold text-ink underline decoration-[var(--border)] underline-offset-4 hover:decoration-current sm:min-h-0"
                  >
                    {s}
                  </Link>
                ))}
              </dd>
            </>
          )}
        </dl>
        <div>
          <p className="sobrelinha mb-2 text-ink-muted">Passagens</p>
          <ul className="flex flex-wrap gap-2">
            {v.passagens.map((p) => (
              <li key={p}>
                <ChipPassagem referencia={p} />
              </li>
            ))}
          </ul>
        </div>
        {!v.revisado && <Selo>Em revisão</Selo>}
      </div>
    </details>
  );
}

function Verbetes({ abrir }: { abrir: string | null }) {
  const { dados, erro, tentar } = useDados<Verbete[]>('dicionario/verbetes.json');
  const [eixo, setEixo] = useState<Eixo>('todos');
  const [filtro, setFiltro] = useState('');

  useEffect(() => {
    if (!dados || !abrir) return;
    const t = setTimeout(
      () => document.getElementById(`verbete-${abrir}`)?.scrollIntoView({ block: 'start' }),
      100,
    );
    return () => clearTimeout(t);
  }, [dados, abrir]);

  const lista = useMemo(() => {
    const f = semAcento(filtro.trim());
    return (dados ?? []).filter(
      (v) =>
        (eixo === 'todos' || v.eixo === eixo) &&
        (!f || semAcento(`${v.titulo} ${v.translit} ${v.strong.join(' ')}`).includes(f)),
    );
  }, [dados, eixo, filtro]);

  if (erro) return <ErroComTentar mensagem={erro} aoTentar={tentar} />;
  if (!dados)
    return (
      <p role="status" className="text-ink-muted">
        Carregando os verbetes…
      </p>
    );

  const grupos = new Map<string, Verbete[]>();
  for (const v of lista) {
    const letra = semAcento(v.titulo).charAt(0).toUpperCase();
    grupos.set(letra, [...(grupos.get(letra) ?? []), v]);
  }

  return (
    <section aria-labelledby="t-verbetes" className="flex flex-col gap-5">
      <h2 id="t-verbetes" className="sr-only">
        Verbetes A a Z
      </h2>
      <CampoBusca
        valor={filtro}
        aoMudar={setFiltro}
        rotulo="Procurar verbete"
        exemplo="Procurar verbete (Selá, graça, fariseus)"
        id="busca-verbete"
      />
      <Abas rotulo="Filtrar por eixo" opcoes={EIXOS} atual={eixo} aoEscolher={setEixo} />
      <AvisoRevisao />
      <p aria-live="polite" className="text-[0.875rem] text-ink-muted">
        {lista.length} {lista.length === 1 ? 'verbete' : 'verbetes'}
      </p>
      {[...grupos].map(([letra, vs]) => (
        <div key={letra} className="flex flex-col gap-3">
          <h3 className="rotulo-ouro">{letra}</h3>
          {vs.map((v) => (
            <CartaoVerbete key={v.id} v={v} aberto={v.id === abrir} />
          ))}
        </div>
      ))}
      {lista.length === 0 && (
        <p className="text-ink-suave">Nenhum verbete com esse nome. Tente outra palavra.</p>
      )}
    </section>
  );
}

// ---------- Léxico original ----------

const EXEMPLOS: [string, string][] = [
  ['H7965', 'shalom'],
  ['H2617', 'hesed'],
  ['G0026', 'agapē'],
  ['G3056', 'logos'],
  ['G5485', 'charis'],
];

function EntradaStrong({ strong }: { strong: string }) {
  const faixa = faixaDoStrong(strong);
  const { dados, erro, tentar } = useDados<Record<string, EntradaLexico>>(`lexico/${faixa}.json`);
  const traduzidas = useDados<string[]>('lexico/pt/indice.json');
  const temPt = traduzidas.dados?.includes(faixa) ?? false;
  const pt = useDados<Record<string, TraducaoLexico>>(temPt ? `lexico/pt/${faixa}.json` : null);

  if (erro) return <ErroComTentar mensagem={erro} aoTentar={tentar} />;
  if (!dados)
    return (
      <p role="status" className="text-ink-muted">
        Abrindo {strong}…
      </p>
    );
  const base = strong.replace(/[A-Za-z]$/, '');
  const entradas = Object.entries(dados).filter(
    ([k]) => k === strong || k.replace(/[A-Za-z]$/, '') === base,
  );
  const principal = entradas.find(([k]) => k === strong) ?? entradas[0];
  if (!principal)
    return <p className="text-ink-suave">Não encontrei o número {strong} no léxico.</p>;
  const [id, e] = principal;
  const outras = entradas.filter(([k]) => k !== id);
  const grego = id.startsWith('G');
  const traducao = pt.dados?.[id];

  return (
    <article aria-labelledby="t-strong" className="cartao flex flex-col gap-5 p-6">
      <header>
        <p className="rotulo-ouro">
          {grego ? 'Grego' : 'Hebraico e aramaico'} · Strong {id}
        </p>
        <h2
          id="t-strong"
          lang={grego ? 'el' : 'he'}
          dir="auto"
          className="mt-3 text-[2.5rem] leading-tight text-ink"
        >
          {e.l}
        </h2>
        <p className="mt-1 text-[1.0625rem] text-ink-suave">
          <i>{e.t}</i>
          {e.m ? ` · ${e.m}` : ''}
        </p>
      </header>
      <dl className="grid gap-x-6 gap-y-2 text-[0.9375rem] sm:grid-cols-[auto_1fr]">
        <dt className="text-ink-muted">Glosa</dt>
        <dd className="font-semibold text-ink" lang={traducao ? undefined : 'en'}>
          {traducao?.g || e.g}
        </dd>
      </dl>
      <div className="flex flex-col gap-3">
        <h3 className="sobrelinha text-ink-muted">Definição</h3>
        {traducao ? (
          <>
            <Paragrafos texto={traducao.pt} />
            {!traducao.revisado && <AvisoRevisao traducao />}
            <details>
              <summary className="min-h-11 cursor-pointer content-center text-[0.875rem] font-semibold text-ink-suave">
                Ver o original em inglês
              </summary>
              <Paragrafos texto={e.en} lang="en" />
            </details>
          </>
        ) : (
          <>
            <AvisoTraducao oQue="Esta definição" />
            <Paragrafos texto={e.en} lang="en" />
          </>
        )}
      </div>
      {outras.length > 0 && (
        <div>
          <h3 className="sobrelinha mb-2 text-ink-muted">Outros sentidos do mesmo número</h3>
          <ul className="flex flex-wrap gap-2">
            {outras.map(([k, o]) => (
              <li key={k}>
                <Link
                  href={hrefStrong(k)}
                  className="inline-flex min-h-11 items-center rounded-full border border-line px-3.5 text-[0.875rem] text-ink hover:border-ink-muted"
                >
                  {k}
                  <span lang="en" className="ml-1.5 text-ink-suave">
                    {o.g}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}
      <CreditoFonte>
        Léxico: STEPBible.org, com base em trabalho da Tyndale House, Cambridge, CC BY 4.0.
      </CreditoFonte>
    </article>
  );
}

function Lexico({ strong }: { strong: string | null }) {
  const router = useRouter();
  const [lingua, setLingua] = useState<'h' | 'g'>(strong?.startsWith('G') ? 'g' : 'h');
  const [filtro, setFiltro] = useState('');
  const { dados, erro, tentar } = useDados<LinhaLexico[]>(`lexico/indice-${lingua}.json`);

  const achados = useMemo(() => {
    const f = semAcento(filtro.trim());
    if (!dados || f.length < 2) return [];
    const numero = /^[hg]?0*(\d+)[a-z]?$/.exec(f)?.[1];
    const out: LinhaLexico[] = [];
    for (const linha of dados) {
      const [id, lema, translit, glosa] = linha;
      const ok = numero
        ? Number(/\d+/.exec(id)?.[0]) === Number(numero)
        : lema.includes(filtro.trim()) ||
          semAcento(translit).replace(/\./g, '').includes(f.replace(/\./g, '')) ||
          semAcento(glosa).includes(f);
      if (ok) out.push(linha);
      if (out.length >= 60) break;
    }
    return out;
  }, [dados, filtro]);

  return (
    <section aria-labelledby="t-lexico" className="flex flex-col gap-5">
      <h2 id="t-lexico" className="sr-only">
        Léxico hebraico e grego
      </h2>
      <Abas
        rotulo="Língua"
        opcoes={
          [
            ['h', 'Hebraico e aramaico'],
            ['g', 'Grego'],
          ] as const
        }
        atual={lingua}
        aoEscolher={setLingua}
      />
      <CampoBusca
        valor={filtro}
        aoMudar={setFiltro}
        rotulo="Procurar no léxico"
        exemplo={
          lingua === 'h'
            ? 'Número de Strong, transliteração ou glosa (7965, shalom, peace)'
            : 'Número de Strong, transliteração ou glosa (26, agape, love)'
        }
        id="busca-lexico"
      />
      {erro && <ErroComTentar mensagem={erro} aoTentar={tentar} />}
      {filtro.trim().length < 2 && !strong && (
        <div className="flex flex-col gap-3">
          <p className="text-ink-suave">
            São{' '}
            {lingua === 'h' ? '11.682 entradas de hebraico e aramaico' : '11.035 entradas de grego'}
            . Procure pelo número de Strong, pela transliteração ou pela glosa em inglês.
          </p>
          <ul className="flex flex-wrap gap-2" aria-label="Exemplos">
            {EXEMPLOS.map(([s, t]) => (
              <li key={s}>
                <Link
                  href={hrefStrong(s)}
                  className="inline-flex min-h-11 items-center rounded-full border border-line bg-surface px-4 text-[0.875rem] font-semibold text-ink hover:border-ink-muted"
                >
                  {s} <i className="ml-1.5 font-normal text-ink-suave">{t}</i>
                </Link>
              </li>
            ))}
          </ul>
          <p className="text-[0.875rem] text-ink-muted">
            As palavras mais usadas da Bíblia já estão em português, com o selo “Tradução em
            revisão”. As demais definições aparecem no original em inglês.
          </p>
        </div>
      )}
      {filtro.trim().length >= 2 && dados && (
        <div>
          <p aria-live="polite" className="mb-2 text-[0.875rem] text-ink-muted">
            {achados.length === 0
              ? 'Nada encontrado nesta língua.'
              : `${achados.length}${achados.length >= 60 ? ' primeiras' : ''} ${achados.length === 1 ? 'entrada' : 'entradas'}`}
          </p>
          <ul className="divide-y divide-line">
            {achados.map(([id, lema, translit, glosa]) => (
              <li key={id}>
                <button
                  type="button"
                  onClick={() => {
                    setFiltro('');
                    router.push(hrefStrong(id));
                  }}
                  className="flex min-h-[56px] w-full flex-wrap items-baseline gap-x-3 gap-y-0.5 py-2.5 text-left"
                >
                  <span className="w-[5.5rem] shrink-0 text-[0.8125rem] font-semibold tabular-nums text-ouro">
                    {id}
                  </span>
                  <span
                    lang={lingua === 'g' ? 'el' : 'he'}
                    dir="auto"
                    className="text-[1.125rem] text-ink"
                  >
                    {lema}
                  </span>
                  <i className="text-ink-suave">{translit}</i>
                  <span lang="en" className="text-ink-suave">
                    {glosa}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
      {strong && filtro.trim().length < 2 && <EntradaStrong key={strong} strong={strong} />}
    </section>
  );
}

function Dicionario() {
  const params = useSearchParams();
  const router = useRouter();
  const strong = params.get('s');
  const verbete = params.get('v');
  const aba: Aba = params.get('aba') === 'lexico' || strong ? 'lexico' : 'verbetes';

  return (
    <main>
      <CabecalhoArte
        arte="dicionario"
        rotulo="Ferramentas"
        titulo="Dicionário"
        texto="Palavras da Bíblia explicadas em português e o léxico do hebraico, do aramaico e do grego, pelo número de Strong."
      />
      <div className="mx-auto flex max-w-4xl flex-col gap-8 px-5 pb-16 pt-8 sm:px-10">
        <Abas
          rotulo="Parte do dicionário"
          opcoes={ABAS}
          atual={aba}
          aoEscolher={(a) => router.push(a === 'lexico' ? '/dicionario?aba=lexico' : '/dicionario')}
        />
        {aba === 'verbetes' ? (
          <Verbetes abrir={verbete} />
        ) : (
          <Lexico key={strong?.charAt(0) ?? 'x'} strong={strong} />
        )}
      </div>
    </main>
  );
}

export default function PaginaDicionario() {
  return (
    <Suspense fallback={<Carregando />}>
      <Dicionario />
    </Suspense>
  );
}
