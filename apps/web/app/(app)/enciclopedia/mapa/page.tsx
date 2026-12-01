'use client';

import { dentroDaCaixa, REGIAO_BIBLICA } from '@back-to-base/core';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useMemo, useRef, useState } from 'react';
import { Carregando, ErroComTentar } from '@/components/app/Estados';
import { CampoBusca, CreditoFonte, useDados } from '@/components/app/Ferramentas';
import { CabecalhoArte } from '@/components/app/HeroArte';
import {
  LegendaConfianca,
  MapaBiblico,
  type ControleMapa,
  type PontoMapa,
} from '@/components/mapa/MapaBiblico';
import { ROTULO_CONFIANCA, semAcento, type LinhaLugar } from '@/lib/dados';

interface LugarNoMapa extends PontoMapa {
  /** Nome em inglês, quando o nome mostrado é o português. */
  outro: string | null;
  passagens: number;
  /** Fora da região desenhada (Espanha, Índia): aparece só na lista. */
  fora: boolean;
  busca: string;
}

const numero = (n: number) => n.toLocaleString('pt-BR');
const passagens = (n: number) => `${numero(n)} ${n === 1 ? 'passagem' : 'passagens'}`;
const PASSO_LISTA = 40;
/** Vista inicial: o Mediterrâneo oriental no centro. */
const CENTRO = { lat: 33, lon: 33.5 };

function Mapa() {
  const router = useRouter();
  const aberto = useSearchParams().get('l');
  const { dados, erro, tentar } = useDados<LinhaLugar[]>('enciclopedia/lugares/indice.json');
  const [filtro, setFiltro] = useState('');
  const [quantos, setQuantos] = useState(PASSO_LISTA);
  const controle = useRef<ControleMapa>(null);
  const moldura = useRef<HTMLDivElement>(null);

  const lugares = useMemo<LugarNoMapa[]>(
    () =>
      (dados ?? [])
        .flatMap(([id, n, pt, , refs, lat, lon, conf]) =>
          lat === null || lon === null
            ? []
            : [
                {
                  id,
                  nome: pt ?? n,
                  outro: pt ? n : null,
                  lat,
                  lon,
                  confianca: conf,
                  passagens: refs,
                  fora: !dentroDaCaixa(lon, lat, REGIAO_BIBLICA),
                  busca: semAcento(`${pt ?? ''} ${n}`),
                },
              ],
        )
        .sort((a, b) => b.passagens - a.passagens),
    [dados],
  );
  const escolhido = aberto ? lugares.find((l) => l.id === aberto) : undefined;
  // Aberto por um link com ?l=: o mapa já começa no lugar pedido.
  const [pedido] = useState(aberto);
  const comeco = useMemo(() => {
    const l = pedido ? lugares.find((x) => x.id === pedido && !x.fora) : undefined;
    return l ? { centro: { lat: l.lat, lon: l.lon }, escala: 3.4 } : { centro: CENTRO, zoom: 1.35 };
  }, [pedido, lugares]);
  const f = semAcento(filtro.trim());
  const filtrados = useMemo(
    () => (f.length >= 2 ? lugares.filter((l) => l.busca.includes(f)) : lugares),
    [lugares, f],
  );
  const semLocal = (dados?.length ?? 0) - lugares.length;
  const fora = lugares.filter((l) => l.fora).length;

  const escolher = (id: string | null) =>
    router.replace(id ? `/enciclopedia/mapa?l=${encodeURIComponent(id)}` : '/enciclopedia/mapa', {
      scroll: false,
    });
  const mostrar = (l: LugarNoMapa) => {
    escolher(l.id);
    controle.current?.irPara(l.lat, l.lon, 8);
    moldura.current?.scrollIntoView({
      block: 'center',
      behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
    });
  };

  if (erro) return <ErroComTentar mensagem={erro} aoTentar={tentar} />;

  return (
    <>
      <section aria-labelledby="t-mapa" className="flex flex-col gap-3">
        <h2 id="t-mapa" className="sr-only">
          Mapa
        </h2>
        <div className="relative">
          <CampoBusca
            valor={filtro}
            aoMudar={(v) => {
              setFiltro(v);
              setQuantos(PASSO_LISTA);
            }}
            rotulo="Procurar lugar no mapa"
            exemplo="Procurar lugar (Belém, Jericó, Roma)"
            aoEnviar={() => {
              const primeiro = filtrados.find((l) => !l.fora);
              if (f.length >= 2 && primeiro) mostrar(primeiro);
            }}
          />
          {f.length >= 2 && (
            <div className="mt-2">
              <p aria-live="polite" className="px-1 text-[0.8125rem] text-ink-muted">
                {filtrados.length === 0
                  ? 'Nenhum lugar com esse nome tem localização.'
                  : `${numero(filtrados.length)} ${filtrados.length === 1 ? 'lugar encontrado' : 'lugares encontrados'}. Toque para ver no mapa.`}
              </p>
              <ul className="mt-1 flex flex-wrap gap-2">
                {filtrados
                  .filter((l) => !l.fora)
                  .slice(0, 6)
                  .map((l) => (
                    <li key={l.id}>
                      <button
                        type="button"
                        onClick={() => mostrar(l)}
                        aria-pressed={l.id === aberto}
                        className={`min-h-11 rounded-full border px-4 text-[0.875rem] font-semibold ${
                          l.id === aberto
                            ? 'border-ink bg-ink text-bg'
                            : 'border-line bg-surface text-ink hover:border-ink-muted'
                        }`}
                      >
                        {l.nome}
                      </button>
                    </li>
                  ))}
              </ul>
            </div>
          )}
        </div>
        <div ref={moldura} className="scroll-mt-4">
          <MapaBiblico
            rotulo="Mapa da Bíblia, da Itália à Pérsia"
            pontos={lugares}
            {...comeco}
            selecionado={escolhido && !escolhido.fora ? escolhido.id : null}
            aoSelecionar={escolher}
            controle={controle}
          >
            {escolhido && (
              <div
                role="region"
                aria-label="Lugar escolhido"
                className="absolute inset-x-2 bottom-2 flex items-start gap-3 rounded-md border border-line bg-surface p-4 shadow-[0_4px_18px_rgb(0_0_0/0.35)] sm:left-auto sm:w-[340px]"
              >
                <div className="min-w-0 flex-1">
                  <p className="frase text-[1.625rem] leading-tight text-ink">{escolhido.nome}</p>
                  <p className="mt-1 text-[0.8125rem] text-ink-suave">
                    {escolhido.outro && <span lang="en">{escolhido.outro} · </span>}
                    {passagens(escolhido.passagens)} ·{' '}
                    {ROTULO_CONFIANCA[escolhido.confianca ?? 'incerto']}
                    {escolhido.fora ? ' · fora da área do mapa' : ''}
                  </p>
                  <Link
                    href={`/enciclopedia?l=${encodeURIComponent(escolhido.id)}`}
                    className="mt-1 inline-flex min-h-11 items-center text-[0.9375rem] font-semibold text-ink underline underline-offset-4"
                  >
                    Abrir o verbete
                  </Link>
                </div>
                <button
                  type="button"
                  aria-label="Fechar o cartão do lugar"
                  onClick={() => escolher(null)}
                  className="-mr-2 -mt-2 grid h-11 w-11 shrink-0 place-items-center rounded-full text-[1.25rem] text-ink-suave hover:text-ink"
                >
                  ×
                </button>
              </div>
            )}
          </MapaBiblico>
        </div>
        <LegendaConfianca />
      </section>

      <section aria-labelledby="t-lista" className="flex flex-col gap-3">
        <h2 id="t-lista" className="sobrelinha text-ink-muted">
          Os mesmos lugares em lista
        </h2>
        {!dados ? (
          <p role="status">Carregando os lugares…</p>
        ) : (
          <>
            <p aria-live="polite" className="text-[0.875rem] text-ink-muted">
              {f.length >= 2
                ? `${numero(filtrados.length)} de ${numero(lugares.length)} lugares com localização, dos mais citados para os menos.`
                : `${numero(lugares.length)} lugares com localização, dos mais citados para os menos. ${numero(semLocal)} lugares da Enciclopédia não têm localização conhecida e ${fora} ficam fora da área do mapa.`}
            </p>
            <ul className="grid gap-x-6 sm:grid-cols-2">
              {filtrados.slice(0, quantos).map((l) => (
                <li
                  key={l.id}
                  className="flex min-h-[60px] items-center gap-2 border-b border-line py-1"
                >
                  <Link
                    href={`/enciclopedia?l=${encodeURIComponent(l.id)}`}
                    className="flex min-h-11 min-w-0 flex-1 flex-col justify-center rounded-sm hover:bg-surface"
                  >
                    <span className="truncate text-[1.0625rem] font-semibold text-ink">
                      {l.nome}
                    </span>
                    <span className="text-[0.8125rem] text-ink-muted">
                      {passagens(l.passagens)} · {ROTULO_CONFIANCA[l.confianca ?? 'incerto']}
                      {l.fora ? ' · fora da área do mapa' : ''}
                    </span>
                  </Link>
                  {!l.fora && (
                    <button
                      type="button"
                      onClick={() => mostrar(l)}
                      aria-label={`Ver ${l.nome} no mapa`}
                      className="min-h-11 shrink-0 rounded-full border border-line bg-surface px-3.5 text-[0.8125rem] font-semibold text-ink hover:border-ink-muted"
                    >
                      No mapa
                    </button>
                  )}
                </li>
              ))}
            </ul>
            {filtrados.length > quantos && (
              <button
                type="button"
                onClick={() => setQuantos((q) => q + PASSO_LISTA)}
                className="botao-secundario self-start text-ink"
              >
                Mostrar mais {Math.min(PASSO_LISTA, filtrados.length - quantos)}
              </button>
            )}
          </>
        )}
      </section>
      <CreditoFonte>
        Mapa: Made with Natural Earth (domínio público). Coordenadas: OpenBible.info (Bible
        Geocoding Data), CC BY 4.0. Lugares: STEPBible.org, com base em trabalho da Tyndale House,
        Cambridge, CC BY 4.0.
      </CreditoFonte>
    </>
  );
}

export default function PaginaMapa() {
  return (
    <main>
      <CabecalhoArte
        arte="mapa"
        rotulo="Enciclopédia"
        titulo="Mapa da Bíblia"
        texto="Os lugares da Bíblia que têm localização conhecida. De longe aparecem os mais citados; aproxime para ver os outros."
      >
        <Link
          href="/enciclopedia"
          className="mb-3 inline-flex min-h-11 items-center text-[0.875rem] font-semibold text-[#D9D4CA] hover:text-[#F2EFE8]"
        >
          ← Enciclopédia
        </Link>
      </CabecalhoArte>
      <div className="mx-auto flex max-w-5xl flex-col gap-6 px-5 pb-16 pt-8 sm:px-10">
        <Suspense fallback={<Carregando />}>
          <Mapa />
        </Suspense>
      </div>
    </main>
  );
}
