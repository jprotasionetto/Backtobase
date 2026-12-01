'use client';

import { dentroDaCaixa, REGIAO_BIBLICA } from '@back-to-base/core';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useMemo, useRef, useState } from 'react';
import { Carregando, ErroComTentar } from '@/components/app/Estados';
import {
  Abas,
  AvisoRevisao,
  AvisoTraducao,
  CampoBusca,
  ChipPassagem,
  CreditoFonte,
  ListaRefs,
  Paragrafos,
  Selo,
  useDados,
} from '@/components/app/Ferramentas';
import { CabecalhoArte } from '@/components/app/HeroArte';
import {
  LegendaConfianca,
  MapaBiblico,
  type ControleMapa,
  type PontoMapa,
} from '@/components/mapa/MapaBiblico';
import {
  hrefBiblia,
  letraDe,
  ROTULO_CONFIANCA,
  semAcento,
  type LinhaLugar,
  type LinhaPessoa,
  type LinhaVerbete,
  type Lugar,
  type NumerosLivros,
  type PaginaEspecial,
  type Pessoa,
  type VerbeteEaston,
} from '@/lib/dados';

const ABAS = [
  ['verbetes', 'Verbetes'],
  ['pessoas', 'Pessoas'],
  ['lugares', 'Lugares'],
] as const;
type Aba = (typeof ABAS)[number][0];

const TIPO_PESSOA = { homem: 'Homem', mulher: 'Mulher', grupo: 'Grupo ou povo' } as const;
const TIPO_VERBETE = { pessoa: 'Pessoa', lugar: 'Lugar', tema: 'Tema' } as const;
const CREDITO_STEP =
  'Pessoas e lugares: STEPBible.org, com base em trabalho da Tyndale House, Cambridge, CC BY 4.0.';
const CREDITO_GEO = 'Coordenadas: OpenBible.info (Bible Geocoding Data), CC BY 4.0.';
const CREDITO_MAPA = 'Mapa: Made with Natural Earth (domínio público).';

const href = (chave: string, valor: string) =>
  `/enciclopedia?${chave}=${encodeURIComponent(valor)}`;
const numero = (n: number) => n.toLocaleString('pt-BR');

function coordenada(lat: number, lon: number): string {
  const f = (v: number) => Math.abs(v).toLocaleString('pt-BR', { maximumFractionDigits: 4 });
  return `${f(lat)}° ${lat >= 0 ? 'N' : 'S'}, ${f(lon)}° ${lon >= 0 ? 'L' : 'O'}`;
}

function Voltar({
  para = '/enciclopedia',
  texto = 'Enciclopédia',
}: {
  para?: string;
  texto?: string;
}) {
  return (
    <Link
      href={para}
      className="inline-flex min-h-11 items-center self-start text-[0.875rem] font-semibold text-ink-suave hover:text-ink"
    >
      ← {texto}
    </Link>
  );
}

function Local({
  lat,
  lon,
  confianca,
  moderno,
  mapa,
}: {
  lat: number;
  lon: number;
  confianca: 'provavel' | 'incerto' | null | undefined;
  moderno?: string | undefined;
  /** Com isto, mostra o mapa centrado no ponto (só para lugares dentro da região desenhada). */
  mapa?: { id: string; nome: string } | undefined;
}) {
  const pontos = useMemo<PontoMapa[]>(
    () => (mapa ? [{ id: mapa.id, nome: mapa.nome, lat, lon, confianca }] : []),
    [mapa, lat, lon, confianca],
  );
  const centro = useMemo(() => ({ lat, lon }), [lat, lon]);
  const cabe = dentroDaCaixa(lon, lat, REGIAO_BIBLICA);
  return (
    <div className="flex flex-col gap-2 rounded-md border border-line p-4">
      {mapa && cabe && (
        <>
          <MapaBiblico
            rotulo={`Mapa com a localização de ${mapa.nome}`}
            pontos={pontos}
            centro={centro}
            escala={3.4}
            selecionado={mapa.id}
            className="h-[260px] sm:h-[320px]"
          />
          <LegendaConfianca />
        </>
      )}
      <div className="flex flex-wrap items-center gap-2">
        <Selo>{ROTULO_CONFIANCA[confianca ?? 'incerto']}</Selo>
        <span className="text-[0.9375rem] tabular-nums text-ink">{coordenada(lat, lon)}</span>
      </div>
      {mapa && !cabe && (
        <p className="text-[0.875rem] text-ink-suave">
          Este lugar fica fora da área do mapa do app (da Itália à Pérsia).
        </p>
      )}
      {moderno && (
        <p className="text-[0.875rem] text-ink-suave">
          Identificação mais aceita hoje: <span lang="en">{moderno}</span>
        </p>
      )}
      <div className="flex flex-wrap gap-x-6">
        {mapa && cabe && (
          <Link
            href={`/enciclopedia/mapa?l=${encodeURIComponent(mapa.id)}`}
            className="inline-flex min-h-11 items-center text-[0.875rem] font-semibold text-ink underline underline-offset-4"
          >
            Ver entre os outros lugares (Mapa da Bíblia)
          </Link>
        )}
        <a
          href={`https://www.openstreetmap.org/?mlat=${lat}&mlon=${lon}#map=10/${lat}/${lon}`}
          target="_blank"
          rel="noreferrer"
          className="inline-flex min-h-11 items-center text-[0.875rem] font-semibold text-ink underline underline-offset-4"
        >
          Ver no OpenStreetMap (precisa de internet)
        </a>
      </div>
    </div>
  );
}

// ---------- detalhes ----------

function DetalhePessoa({ id }: { id: string }) {
  const { dados, erro, tentar } = useDados<Record<string, Pessoa>>(
    `enciclopedia/pessoas/${letraDe(id)}.json`,
  );
  const indice = useDados<LinhaPessoa[]>('enciclopedia/pessoas/indice.json');
  const verbetes = useDados<LinhaVerbete[]>('enciclopedia/verbetes/indice.json');
  const nomes = useMemo(
    () => new Map((indice.dados ?? []).map((l) => [l[0], l[2] ?? l[1]])),
    [indice.dados],
  );
  if (erro) return <ErroComTentar mensagem={erro} aoTentar={tentar} />;
  if (!dados) return <p role="status">Abrindo…</p>;
  const p = dados[id];
  if (!p) return <p className="text-ink-suave">Não encontrei essa pessoa.</p>;
  const easton = verbetes.dados?.find((v) => v[4] === id);
  const familia: [string, string[]][] = [
    ['Pai', p.pai ? [p.pai] : []],
    ['Mãe', p.mae ? [p.mae] : []],
    ['Cônjuges', p.cj ?? []],
    ['Irmãos', p.ir ?? []],
    ['Filhos', p.fi ?? []],
  ];
  const temFamilia = familia.some(([, ids]) => ids.length > 0);

  return (
    <article aria-labelledby="t-detalhe" className="flex flex-col gap-6">
      <Voltar para="/enciclopedia?aba=pessoas" texto="Pessoas" />
      <header>
        <p className="rotulo-ouro">{TIPO_PESSOA[p.tp]}</p>
        <h1
          id="t-detalhe"
          className="frase mt-3 text-[clamp(2.5rem,8vw,3.25rem)] leading-none text-ink"
        >
          {p.pt ?? p.n}
        </h1>
        <p className="mt-2 text-[0.9375rem] text-ink-muted">
          <span lang="en">
            {p.n}
            {p.nomes?.length ? `, ${p.nomes.join(', ')}` : ''}
          </span>{' '}
          · Strong {p.s} · {numero(p.refs.length)}{' '}
          {p.refs.length === 1 ? 'versículo' : 'versículos'}
        </p>
      </header>
      {(p.en || p.d) && (
        <section className="flex flex-col gap-3">
          <AvisoTraducao oQue="Este resumo" />
          <div lang="en" className="space-y-2 text-[1rem] leading-[1.65] text-ink-suave">
            {p.en && <p>{p.en}</p>}
            {p.d && (
              <p className="text-[0.875rem]">
                {p.d}
                {p.tribo ? ` · ${p.tribo}` : ''}
              </p>
            )}
          </div>
        </section>
      )}
      {temFamilia && (
        <section aria-labelledby="t-familia" className="cartao p-5">
          <h2 id="t-familia" className="sobrelinha mb-3 text-ink-muted">
            Família
          </h2>
          <dl className="grid gap-x-6 gap-y-1 sm:grid-cols-[auto_1fr]">
            {familia
              .filter(([, ids]) => ids.length > 0)
              .map(([rotulo, ids]) => (
                <div key={rotulo} className="contents">
                  <dt className="pt-2.5 text-[0.875rem] text-ink-muted">{rotulo}</dt>
                  <dd className="flex flex-wrap gap-x-4">
                    {ids.map((x) => (
                      <Link
                        key={x}
                        href={href('p', x)}
                        className="inline-flex min-h-11 items-center font-semibold text-ink underline decoration-[var(--border)] underline-offset-4 hover:decoration-current"
                      >
                        {nomes.get(x) ?? x}
                      </Link>
                    ))}
                  </dd>
                </div>
              ))}
          </dl>
        </section>
      )}
      {easton && (
        <Link href={href('e', easton[0])} className="botao-secundario self-start text-ink">
          Ler o verbete {easton[1]}
        </Link>
      )}
      <section aria-labelledby="t-refs">
        <h2 id="t-refs" className="sobrelinha mb-2 text-ink-muted">
          Onde aparece
        </h2>
        <ListaRefs refs={p.refs} />
      </section>
      <CreditoFonte>
        {CREDITO_STEP} Os nomes em português foram tirados do texto da Bíblia Livre por um script e
        ainda estão em revisão.
      </CreditoFonte>
    </article>
  );
}

function DetalheLugar({ id }: { id: string }) {
  const { dados, erro, tentar } = useDados<Record<string, Lugar>>(
    `enciclopedia/lugares/${letraDe(id)}.json`,
  );
  const verbetes = useDados<LinhaVerbete[]>('enciclopedia/verbetes/indice.json');
  if (erro) return <ErroComTentar mensagem={erro} aoTentar={tentar} />;
  if (!dados) return <p role="status">Abrindo…</p>;
  const l = dados[id];
  if (!l) return <p className="text-ink-suave">Não encontrei esse lugar.</p>;
  const easton = verbetes.dados?.find((v) => v[5] === id);

  return (
    <article aria-labelledby="t-detalhe" className="flex flex-col gap-6">
      <Voltar para="/enciclopedia?aba=lugares" texto="Lugares" />
      <header>
        <p className="rotulo-ouro">Lugar</p>
        <h1
          id="t-detalhe"
          className="frase mt-3 text-[clamp(2.5rem,8vw,3.25rem)] leading-none text-ink"
        >
          {l.pt ?? l.n}
        </h1>
        <p className="mt-2 text-[0.9375rem] text-ink-muted">
          <span lang="en">
            {l.n}
            {l.nomes?.length ? `, ${l.nomes.join(', ')}` : ''}
          </span>{' '}
          · Strong {l.s} · {numero(l.refs.length)}{' '}
          {l.refs.length === 1 ? 'versículo' : 'versículos'}
        </p>
      </header>
      {l.lat !== undefined && l.lon !== undefined ? (
        <Local
          lat={l.lat}
          lon={l.lon}
          confianca={l.conf}
          moderno={l.mod}
          mapa={{ id, nome: l.pt ?? l.n }}
        />
      ) : (
        <p className="text-[0.9375rem] text-ink-suave">
          Este lugar não tem localização conhecida nos dados.
        </p>
      )}
      {(l.en || l.area) && (
        <section className="flex flex-col gap-3">
          <AvisoTraducao oQue="Este resumo" />
          <div lang="en" className="space-y-2 text-[1rem] leading-[1.65] text-ink-suave">
            {l.en && <p>{l.en}</p>}
            {l.area && <p className="text-[0.875rem]">{l.area}</p>}
          </div>
        </section>
      )}
      {easton && (
        <Link href={href('e', easton[0])} className="botao-secundario self-start text-ink">
          Ler o verbete {easton[1]}
        </Link>
      )}
      <section aria-labelledby="t-refs">
        <h2 id="t-refs" className="sobrelinha mb-2 text-ink-muted">
          Onde aparece
        </h2>
        <ListaRefs refs={l.refs} />
      </section>
      <CreditoFonte>
        {CREDITO_STEP} {CREDITO_GEO} {CREDITO_MAPA}
      </CreditoFonte>
    </article>
  );
}

function DetalheVerbete({ id }: { id: string }) {
  const { dados, erro, tentar } = useDados<Record<string, VerbeteEaston>>(
    `enciclopedia/verbetes/${letraDe(id)}.json`,
  );
  if (erro) return <ErroComTentar mensagem={erro} aoTentar={tentar} />;
  if (!dados) return <p role="status">Abrindo…</p>;
  const v = dados[id];
  if (!v) return <p className="text-ink-suave">Não encontrei esse verbete.</p>;
  return (
    <article aria-labelledby="t-detalhe" className="flex flex-col gap-6">
      <Voltar />
      <header>
        <p className="rotulo-ouro">Verbete · {TIPO_VERBETE[v.tipo]}</p>
        <h1
          id="t-detalhe"
          className="frase mt-3 text-[clamp(2.5rem,8vw,3.25rem)] leading-none text-ink"
        >
          {v.pt}
        </h1>
        <p lang="en" className="mt-2 text-[0.9375rem] text-ink-muted">
          {v.en}
        </p>
      </header>
      <div className="flex flex-wrap gap-3">
        {v.pessoa && (
          <Link href={href('p', v.pessoa)} className="botao-secundario text-ink">
            Família e referências
          </Link>
        )}
        {v.lugar && (
          <Link href={href('l', v.lugar)} className="botao-secundario text-ink">
            Localização e referências
          </Link>
        )}
      </div>
      {v.texto_pt ? (
        <>
          <Paragrafos texto={v.texto_pt} />
          {!v.revisado && <AvisoRevisao traducao />}
        </>
      ) : (
        <>
          <AvisoTraducao oQue="Este verbete" />
          <Paragrafos texto={v.texto_en} lang="en" />
        </>
      )}
      <CreditoFonte>
        Texto: Easton&apos;s Bible Dictionary, de M. G. Easton (1897), domínio público. É uma obra
        do século 19 e reflete o conhecimento da época.
      </CreditoFonte>
    </article>
  );
}

function PaginaNumeros() {
  const { dados, erro, tentar } = useDados<NumerosLivros>('enciclopedia/numeros-livros.json');
  if (erro) return <ErroComTentar mensagem={erro} aoTentar={tentar} />;
  if (!dados) return <p role="status">Abrindo…</p>;
  const t = dados.totais;
  const blocos: [string, typeof t.biblia][] = [
    ['Bíblia inteira', t.biblia],
    ['Antigo Testamento', t.at],
    ['Novo Testamento', t.nt],
  ];
  const c = dados.curiosidades;
  return (
    <article aria-labelledby="t-detalhe" className="flex flex-col gap-6">
      <Voltar />
      <header>
        <p className="rotulo-ouro">Página especial</p>
        <h1
          id="t-detalhe"
          className="frase mt-3 text-[clamp(2.5rem,8vw,3.25rem)] leading-none text-ink"
        >
          Números dos 66 livros
        </h1>
        <p className="mt-4 max-w-[60ch] text-ink-suave">
          Capítulos, versículos e palavras contados por um script no próprio texto da Bíblia Livre
          (BLIVRE). Em outra tradução, a contagem de palavras é diferente.
        </p>
      </header>
      <ul className="grid gap-3 sm:grid-cols-3">
        {blocos.map(([nome, b]) => (
          <li key={nome} className="cartao p-5">
            <p className="sobrelinha text-ink-muted">{nome}</p>
            <p className="frase mt-2 text-[2.25rem] leading-none text-ink">{numero(b.palavras)}</p>
            <p className="text-[0.8125rem] text-ink-muted">palavras</p>
            <p className="mt-3 text-[0.875rem] text-ink-suave">
              {b.livros} livros · {numero(b.capitulos)} capítulos · {numero(b.versiculos)}{' '}
              versículos
            </p>
          </li>
        ))}
      </ul>
      <p className="text-[0.9375rem] text-ink-suave">
        O maior livro em palavras é {c.maiorLivro}; o menor, {c.menorLivro}. O capítulo com mais
        versículos é {c.maiorCapitulo.nome} {c.maiorCapitulo.maiorCapitulo.capitulo}, com{' '}
        {c.maiorCapitulo.maiorCapitulo.versiculos}.
      </p>
      <div className="overflow-x-auto rounded-md border border-line">
        <table className="w-full min-w-[320px] border-collapse text-[0.9375rem]">
          <caption className="sr-only">Capítulos, versículos e palavras de cada livro</caption>
          <thead>
            <tr className="border-b border-line text-left text-[0.75rem] uppercase tracking-wider text-ink-muted">
              <th scope="col" className="px-3 py-3 font-semibold">
                Livro
              </th>
              <th scope="col" className="px-3 py-3 text-right font-semibold">
                Cap.
              </th>
              <th scope="col" className="px-3 py-3 text-right font-semibold">
                Vers.
              </th>
              <th scope="col" className="px-3 py-3 text-right font-semibold">
                Palavras
              </th>
            </tr>
          </thead>
          <tbody>
            {dados.livros.map((l) => (
              <tr key={l.ab} className="border-b border-line last:border-0">
                <th scope="row" className="px-3 py-1 text-left font-normal">
                  <Link
                    href={hrefBiblia(l.ab, 1)}
                    className="inline-flex min-h-11 items-center text-ink hover:underline"
                  >
                    {l.nome}
                  </Link>
                </th>
                <td className="px-3 text-right tabular-nums text-ink-suave">{l.capitulos}</td>
                <td className="px-3 text-right tabular-nums text-ink-suave">
                  {numero(l.versiculos)}
                </td>
                <td className="px-3 text-right tabular-nums text-ink">{numero(l.palavras)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <CreditoFonte>Texto bíblico: Bíblia Livre (BLIVRE).</CreditoFonte>
    </article>
  );
}

const idDoItem = (titulo: string) => `item-${semAcento(titulo).replace(/[^a-z0-9]+/g, '-')}`;

interface ItemNoMapa extends PontoMapa {
  lugar?: string | undefined;
}

/** Os itens de uma página especial (os montes) no mapa; o toque abre o cartão do item. */
function MapaDosItens({ titulo, itens }: { titulo: string; itens: ItemNoMapa[] }) {
  const [aberto, setAberto] = useState<string | null>(null);
  const pontos = useMemo(() => itens.map((i) => ({ ...i, forma: 'monte' as const })), [itens]);
  const escolhido = itens.find((i) => i.id === aberto);
  const controle = useRef<ControleMapa>(null);
  return (
    <section aria-labelledby="t-mapa-itens" className="flex flex-col gap-3">
      <h2 id="t-mapa-itens" className="sobrelinha text-ink-muted">
        No mapa
      </h2>
      <MapaBiblico
        rotulo={`Mapa: ${titulo}`}
        pontos={pontos}
        enquadrado
        distancia={14}
        controle={controle}
        selecionado={aberto}
        aoSelecionar={setAberto}
        className="h-[340px] sm:h-[420px]"
      >
        {escolhido && (
          <div
            role="region"
            aria-label="Monte escolhido"
            className="absolute inset-x-2 bottom-2 flex items-start gap-3 rounded-md border border-line bg-surface p-4 shadow-[0_4px_18px_rgb(0_0_0/0.35)] sm:left-auto sm:w-[320px]"
          >
            <div className="min-w-0 flex-1">
              <p className="frase text-[1.5rem] leading-tight text-ink">{escolhido.nome}</p>
              <p className="mt-1 text-[0.8125rem] text-ink-suave">
                {ROTULO_CONFIANCA[escolhido.confianca ?? 'incerto']}
              </p>
              <a
                href={`#${idDoItem(escolhido.nome)}`}
                className="mt-1 inline-flex min-h-11 items-center text-[0.9375rem] font-semibold text-ink underline underline-offset-4"
              >
                Ler sobre este monte
              </a>
            </div>
            <button
              type="button"
              aria-label="Fechar o cartão do monte"
              onClick={() => setAberto(null)}
              className="-mr-2 -mt-2 grid h-11 w-11 shrink-0 place-items-center rounded-full text-[1.25rem] text-ink-suave hover:text-ink"
            >
              ×
            </button>
          </div>
        )}
      </MapaBiblico>
      <LegendaConfianca forma="monte" />
      <p className="text-[0.8125rem] text-ink-muted">
        Montes muito próximos (Moriá, Sião e Oliveiras, em Jerusalém) dividem o mesmo marcador até
        você aproximar. Toque num nome abaixo para ir até ele.
      </p>
      <ul aria-label="Montes no mapa" className="flex flex-wrap gap-2">
        {itens.map((i) => (
          <li key={i.id}>
            <button
              type="button"
              aria-pressed={i.id === aberto}
              onClick={() => {
                setAberto(i.id === aberto ? null : i.id);
                // Leva o mapa até o monte (o Ararate fica fora da vista inicial).
                if (i.id !== aberto) controle.current?.irPara(i.lat, i.lon, 1);
              }}
              className={`min-h-11 rounded-full border px-3.5 text-[0.8125rem] font-semibold ${
                i.id === aberto
                  ? 'border-ink bg-ink text-bg'
                  : 'border-line bg-surface text-ink hover:border-ink-muted'
              }`}
            >
              {i.nome}
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}

function PaginaEscrita({ id }: { id: string }) {
  const { dados, erro, tentar } = useDados<PaginaEspecial[]>('enciclopedia/paginas.json');
  if (erro) return <ErroComTentar mensagem={erro} aoTentar={tentar} />;
  if (!dados) return <p role="status">Abrindo…</p>;
  const p = dados.find((x) => x.id === id);
  if (!p) return <p className="text-ink-suave">Não encontrei essa página.</p>;
  const linhaDoTempo = p.itens.some((i) => i.quando);
  const comLocal = p.itens.flatMap((i) =>
    typeof i.lat === 'number' && typeof i.lon === 'number'
      ? [
          {
            id: i.titulo,
            nome: i.titulo,
            lat: i.lat,
            lon: i.lon,
            confianca: i.confianca,
            lugar: i.lugar,
          },
        ]
      : [],
  );
  return (
    <article aria-labelledby="t-detalhe" className="flex flex-col gap-6">
      <Voltar />
      <header>
        <p className="rotulo-ouro">Página especial</p>
        <h1
          id="t-detalhe"
          className="frase mt-3 text-[clamp(2.5rem,8vw,3.25rem)] leading-none text-ink"
        >
          {p.titulo}
        </h1>
        <p className="mt-4 max-w-[60ch] text-ink-suave">{p.introducao}</p>
      </header>
      {!p.revisado && <AvisoRevisao />}
      {comLocal.length > 1 && <MapaDosItens titulo={p.titulo} itens={comLocal} />}
      <ol className={linhaDoTempo ? 'flex flex-col gap-0 border-l border-line pl-5' : 'grid gap-4'}>
        {p.itens.map((i) => (
          <li
            key={i.titulo}
            id={idDoItem(i.titulo)}
            className={`scroll-mt-4 ${linhaDoTempo ? 'relative pb-8 last:pb-0' : 'cartao flex flex-col gap-3 p-5'}`}
          >
            {linhaDoTempo && (
              <span
                aria-hidden
                className="absolute -left-[26px] top-2 h-3 w-3 rounded-full bg-[var(--ouro)]"
              />
            )}
            <div className={linhaDoTempo ? 'flex flex-col gap-3' : 'contents'}>
              <div>
                {i.quando && <p className="sobrelinha text-ouro">{i.quando}</p>}
                <h2 className="frase mt-1 text-[1.75rem] leading-tight text-ink">{i.titulo}</h2>
              </div>
              <p className="text-[1rem] leading-[1.65] text-ink-suave">{i.texto}</p>
              {typeof i.lat === 'number' && typeof i.lon === 'number' && (
                <Local lat={i.lat} lon={i.lon} confianca={i.confianca} />
              )}
              <ul className="flex flex-wrap gap-2">
                {i.passagens.map((r) => (
                  <li key={r}>
                    <ChipPassagem referencia={r} />
                  </li>
                ))}
                {i.lugar && (
                  <li>
                    <Link
                      href={href('l', i.lugar)}
                      className="inline-flex min-h-11 items-center px-2 text-[0.875rem] font-semibold text-ink-suave hover:text-ink"
                    >
                      Ver o lugar →
                    </Link>
                  </li>
                )}
              </ul>
            </div>
          </li>
        ))}
      </ol>
      {comLocal.length > 0 && (
        <CreditoFonte>
          {CREDITO_GEO}
          {comLocal.length > 1 ? ` ${CREDITO_MAPA}` : ''}
        </CreditoFonte>
      )}
    </article>
  );
}

// ---------- listas ----------

const classeLinha =
  'flex min-h-[60px] flex-col justify-center gap-0.5 py-2.5 hover:bg-surface sm:flex-row sm:items-baseline sm:justify-start sm:gap-3';

function ListaVerbetes({ filtro }: { filtro: string }) {
  const { dados, erro, tentar } = useDados<LinhaVerbete[]>('enciclopedia/verbetes/indice.json');
  const [tipo, setTipo] = useState<'todos' | 'pessoa' | 'lugar' | 'tema'>('todos');
  if (erro) return <ErroComTentar mensagem={erro} aoTentar={tentar} />;
  if (!dados) return <p role="status">Carregando os verbetes…</p>;
  const f = semAcento(filtro.trim());
  const lista = dados.filter(
    (v) => (tipo === 'todos' || v[3] === tipo) && (!f || semAcento(`${v[1]} ${v[2]}`).includes(f)),
  );
  return (
    <div className="flex flex-col gap-4">
      <Abas
        rotulo="Tipo de verbete"
        opcoes={
          [
            ['todos', 'Todos'],
            ['pessoa', 'Pessoas'],
            ['lugar', 'Lugares'],
            ['tema', 'Temas'],
          ] as const
        }
        atual={tipo}
        aoEscolher={setTipo}
      />
      <AvisoTraducao oQue="O texto dos verbetes" />
      <p aria-live="polite" className="text-[0.875rem] text-ink-muted">
        {lista.length} {lista.length === 1 ? 'verbete' : 'verbetes'}
      </p>
      <ul className="grid gap-x-6 sm:grid-cols-2">
        {lista.map(([id, pt, en, t]) => (
          <li key={id} className="border-b border-line">
            <Link href={href('e', id)} className={classeLinha}>
              <span className="text-[1.0625rem] font-semibold text-ink">{pt}</span>
              <span className="text-[0.8125rem] text-ink-muted">
                {TIPO_VERBETE[t]} · <span lang="en">{en}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

function ListaPessoas({ filtro }: { filtro: string }) {
  const { dados, erro, tentar } = useDados<LinhaPessoa[]>('enciclopedia/pessoas/indice.json');
  const f = semAcento(filtro.trim());
  const lista = useMemo(() => {
    if (!dados) return [];
    const base =
      f.length >= 2 ? dados.filter((p) => semAcento(`${p[2] ?? ''} ${p[1]}`).includes(f)) : dados;
    return [...base].sort((a, b) => b[4] - a[4]).slice(0, 60);
  }, [dados, f]);
  if (erro) return <ErroComTentar mensagem={erro} aoTentar={tentar} />;
  if (!dados) return <p role="status">Carregando as pessoas…</p>;
  return (
    <div className="flex flex-col gap-3">
      <p aria-live="polite" className="text-[0.875rem] text-ink-muted">
        {f.length >= 2
          ? lista.length === 0
            ? 'Ninguém com esse nome.'
            : `${lista.length}${lista.length >= 60 ? ' primeiros' : ''} resultados, dos mais citados para os menos`
          : `${numero(dados.length)} pessoas e grupos. Abaixo, os mais citados; use a busca para achar os outros.`}
      </p>
      <ul className="grid gap-x-6 sm:grid-cols-2">
        {lista.map(([id, n, pt, , refs, tp]) => (
          <li key={id} className="border-b border-line">
            <Link href={href('p', id)} className={classeLinha}>
              <span className="text-[1.0625rem] font-semibold text-ink">{pt ?? n}</span>
              <span className="text-[0.8125rem] text-ink-muted">
                {pt && <span lang="en">{n} · </span>}
                {TIPO_PESSOA[tp]} · {numero(refs)} {refs === 1 ? 'versículo' : 'versículos'}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

function ListaLugares({ filtro }: { filtro: string }) {
  const { dados, erro, tentar } = useDados<LinhaLugar[]>('enciclopedia/lugares/indice.json');
  const f = semAcento(filtro.trim());
  const lista = useMemo(() => {
    if (!dados) return [];
    const base =
      f.length >= 2 ? dados.filter((p) => semAcento(`${p[2] ?? ''} ${p[1]}`).includes(f)) : dados;
    return [...base].sort((a, b) => b[4] - a[4]).slice(0, 60);
  }, [dados, f]);
  if (erro) return <ErroComTentar mensagem={erro} aoTentar={tentar} />;
  if (!dados) return <p role="status">Carregando os lugares…</p>;
  return (
    <div className="flex flex-col gap-3">
      <p aria-live="polite" className="text-[0.875rem] text-ink-muted">
        {f.length >= 2
          ? lista.length === 0
            ? 'Nenhum lugar com esse nome.'
            : `${lista.length}${lista.length >= 60 ? ' primeiros' : ''} resultados, dos mais citados para os menos`
          : `${numero(dados.length)} lugares. Abaixo, os mais citados; use a busca para achar os outros.`}
      </p>
      <ul className="grid gap-x-6 sm:grid-cols-2">
        {lista.map(([id, n, pt, , refs, , , conf]) => (
          <li key={id} className="border-b border-line">
            <Link href={href('l', id)} className={classeLinha}>
              <span className="text-[1.0625rem] font-semibold text-ink">{pt ?? n}</span>
              <span className="text-[0.8125rem] text-ink-muted">
                {pt && <span lang="en">{n} · </span>}
                {conf ? ROTULO_CONFIANCA[conf] : 'Sem localização'} · {numero(refs)}{' '}
                {refs === 1 ? 'versículo' : 'versículos'}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

const ESPECIAIS = [
  {
    id: 'mapa',
    titulo: 'Mapa da Bíblia',
    texto: 'Os lugares com localização conhecida, num mapa que funciona sem internet.',
    revisao: false,
  },
  {
    id: 'templos',
    titulo: 'Templos de Jerusalém',
    texto: 'Do Tabernáculo ao templo de Herodes, em linha do tempo.',
    revisao: true,
  },
  {
    id: 'montes',
    titulo: 'Montes da Bíblia',
    texto: 'Sinai, Carmelo, Sião, Moriá, Oliveiras e outros, com a localização.',
    revisao: true,
  },
  {
    id: 'numeros',
    titulo: 'Números dos 66 livros',
    texto: 'Capítulos, versículos e palavras, contados no texto da Bíblia Livre.',
    revisao: false,
  },
];

function Inicio({ aba }: { aba: Aba }) {
  const router = useRouter();
  const [filtro, setFiltro] = useState('');
  return (
    <>
      <section aria-labelledby="t-especiais" className="flex flex-col gap-3">
        <h2 id="t-especiais" className="sobrelinha text-ink-muted">
          Páginas especiais
        </h2>
        <ul className="grid gap-3 sm:grid-cols-2">
          {ESPECIAIS.map((e) => (
            <li key={e.id}>
              <Link
                href={e.id === 'mapa' ? '/enciclopedia/mapa' : href('pg', e.id)}
                className="cartao flex h-full min-h-[120px] flex-col gap-1.5 p-5 hover:border-ink-muted"
              >
                <span className="frase text-[1.5rem] leading-tight text-ink">{e.titulo}</span>
                <span className="text-[0.875rem] text-ink-muted">{e.texto}</span>
                {e.revisao && (
                  <span className="mt-auto pt-1">
                    <Selo>Em revisão</Selo>
                  </span>
                )}
              </Link>
            </li>
          ))}
        </ul>
      </section>
      <section aria-labelledby="t-lista" className="flex flex-col gap-4">
        <h2 id="t-lista" className="sr-only">
          Verbetes, pessoas e lugares
        </h2>
        <Abas
          rotulo="O que procurar"
          opcoes={ABAS}
          atual={aba}
          aoEscolher={(a) => {
            setFiltro('');
            router.push(a === 'verbetes' ? '/enciclopedia' : `/enciclopedia?aba=${a}`);
          }}
        />
        <CampoBusca
          valor={filtro}
          aoMudar={setFiltro}
          rotulo={`Procurar em ${aba}`}
          exemplo={
            aba === 'verbetes'
              ? 'Procurar verbete (Jerusalém, Moisés, Páscoa)'
              : aba === 'pessoas'
                ? 'Procurar pessoa (Abraão, Maria, Paulo)'
                : 'Procurar lugar (Belém, Jordão, Nazaré)'
          }
        />
        {aba === 'verbetes' && <ListaVerbetes filtro={filtro} />}
        {aba === 'pessoas' && <ListaPessoas filtro={filtro} />}
        {aba === 'lugares' && <ListaLugares filtro={filtro} />}
      </section>
      <CreditoFonte>
        {CREDITO_STEP} {CREDITO_GEO} Verbetes: Easton&apos;s Bible Dictionary (1897), domínio
        público.
      </CreditoFonte>
    </>
  );
}

function Enciclopedia() {
  const params = useSearchParams();
  const pessoa = params.get('p');
  const lugar = params.get('l');
  const verbete = params.get('e');
  const pagina = params.get('pg');
  const abaParam = params.get('aba');
  const aba: Aba = abaParam === 'pessoas' || abaParam === 'lugares' ? abaParam : 'verbetes';

  const CORPO = 'mx-auto flex max-w-4xl flex-col gap-8 px-5 pb-16 sm:px-10';
  // Só a página inicial tem a foto no topo; os detalhes abrem direto no conteúdo.
  if (!pessoa && !lugar && !verbete && !pagina)
    return (
      <main>
        <CabecalhoArte
          arte="enciclopedia"
          rotulo="Ferramentas"
          titulo="Enciclopédia"
          texto="Pessoas, lugares e temas da Bíblia, com as passagens em que aparecem."
        />
        <div className={`${CORPO} pt-8`}>
          <Inicio key={aba} aba={aba} />
        </div>
      </main>
    );

  return (
    <main className={`${CORPO} pt-[max(env(safe-area-inset-top),32px)]`}>
      {pessoa ? (
        <DetalhePessoa key={pessoa} id={pessoa} />
      ) : lugar ? (
        <DetalheLugar key={lugar} id={lugar} />
      ) : verbete ? (
        <DetalheVerbete key={verbete} id={verbete} />
      ) : pagina === 'numeros' ? (
        <PaginaNumeros />
      ) : (
        <PaginaEscrita key={pagina ?? ''} id={pagina ?? ''} />
      )}
    </main>
  );
}

export default function PaginaEnciclopedia() {
  return (
    <Suspense fallback={<Carregando />}>
      <Enciclopedia />
    </Suspense>
  );
}
