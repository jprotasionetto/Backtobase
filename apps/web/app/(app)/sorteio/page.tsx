'use client';

import {
  lerPassagensVistas,
  limparPassagensVistas,
  registrarPassagemVista,
} from '@back-to-base/api';
import {
  leituraDoDia,
  parseReferencia,
  rotuloReferencia,
  secoesEstudo,
  separarTituloSalmo,
} from '@back-to-base/core';
import { passagens } from '@back-to-base/data';
import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useAviso } from '@/components/app/Avisos';
import { ErroComTentar } from '@/components/app/Estados';
import { EstudoPrevia } from '@/components/app/EstudoPrevia';
import { Ilustracao } from '@/components/app/Ilustracao';
import { TextoComReferencias } from '@/components/app/TextoComReferencias';
import { IconeCompartilhar } from '@/components/app/Icones';
import { ARTE, arteDoLivro } from '@/lib/arte';
import { carregarLivro } from '@/lib/biblia';
import { buscarEstudo } from '@/lib/estudos';
import { compartilharImagem, gerarImagemVersiculo } from '@/lib/imagem-compartilhar';
import { useLeitor } from '@/lib/leitor';
import { supabase } from '@/lib/supabase';

const CHAVE_VISTAS = 'bb-vistas';
function vistasLocais(): Set<string> {
  try {
    return new Set(JSON.parse(localStorage.getItem(CHAVE_VISTAS) ?? '[]') as string[]);
  } catch {
    return new Set();
  }
}
function gravarVistas(v: Set<string>) {
  try {
    localStorage.setItem(CHAVE_VISTAS, JSON.stringify([...v]));
  } catch {
    /* sem armazenamento: o sorteio só pode repetir */
  }
}

type Categoria = 'todas' | 'uma' | 'tema';
const CATEGORIAS: { id: Categoria; rotulo: string; descricao: string }[] = [
  {
    id: 'todas',
    rotulo: 'Todas',
    descricao: 'Versículos de toda a Bíblia e passagens por tema, cada um com a sua análise.',
  },
  {
    id: 'uma',
    rotulo: 'Uma passagem',
    descricao: 'Um texto só, com a análise do estudo de onde ele vem.',
  },
  { id: 'tema', rotulo: 'Por tema', descricao: 'Vários textos que falam do mesmo assunto.' },
];

/** O que pode ser sorteado: uma das 72 passagens ou um versículo-chave de um dos 365 estudos. */
interface Item {
  id: string;
  t: string;
  refs: string[];
  set: boolean;
  ens?: string;
  ap?: string;
  /** Versículo-chave: o dia do estudo de onde vem e o texto já citado nele. */
  dia?: number;
  texto?: string;
}

const PASSAGENS: Item[] = passagens.map((p) => ({
  id: p.id,
  t: p.t,
  refs: p.refs.map((r) => r[0]),
  set: p.set,
  ens: p.ens,
  ap: p.ap,
}));

let cacheChaves: Promise<Item[]> | null = null;
/** Versículos-chave dos estudos (gerados na preparação dos dados: public/versiculos-chave.json). */
function carregarChaves(): Promise<Item[]> {
  cacheChaves ??= fetch('/versiculos-chave.json')
    .then((r) =>
      r.ok ? (r.json() as Promise<{ id: string; dia: number; ref: string; texto: string }[]>) : [],
    )
    .then((cs) =>
      cs.flatMap((c) => {
        const ref = parseReferencia(c.ref);
        return ref
          ? [
              {
                id: c.id,
                t: `${ref.livro.nome} ${ref.capitulo}`,
                refs: [c.ref],
                set: false,
                dia: c.dia,
                texto: c.texto,
              },
            ]
          : [];
      }),
    )
    .catch(() => {
      cacheChaves = null;
      return [];
    });
  return cacheChaves;
}

const daCategoria = (c: Categoria, chaves: Item[]) =>
  c === 'tema'
    ? PASSAGENS.filter((p) => p.set)
    : [...chaves, ...PASSAGENS.filter((p) => c === 'todas' || !p.set)];

/** "Fp 4.6-7" -> rótulo por extenso e destino no leitor. */
function trechoDaRef(rotulo: string) {
  const ref = parseReferencia(rotulo);
  if (!ref) return null;
  return {
    rotulo: rotuloReferencia(ref, true),
    href: `/biblia?livro=${encodeURIComponent(ref.livro.ab)}&cap=${ref.capitulo}`,
  };
}

async function versiculoPrincipal(
  p: Item,
): Promise<{ texto: string; referencia: string; ab: string; cap: number; v: number }> {
  const ref = parseReferencia(p.refs[0] ?? '');
  if (!ref) throw new Error('Referência inválida');
  if (p.texto)
    return {
      texto: p.texto,
      referencia: rotuloReferencia(ref, true),
      ab: ref.livro.ab,
      cap: ref.capitulo,
      v: ref.versiculoInicio ?? 1,
    };
  const livro = await carregarLivro(ref.livro.ab);
  const cap = livro[ref.capitulo - 1] ?? [];
  const de = ref.versiculoInicio ?? 1;
  const ate = Math.min(ref.versiculoFim ?? cap.length, de + 2, cap.length);
  const texto = cap
    .slice(de - 1, ate)
    .map((v) => separarTituloSalmo(v).texto)
    .join(' ');
  const referencia = rotuloReferencia({ ...ref, versiculoInicio: de, versiculoFim: ate }, true);
  return {
    texto: ate < (ref.versiculoFim ?? cap.length) ? `${texto} …` : texto,
    referencia,
    ab: ref.livro.ab,
    cap: ref.capitulo,
    v: de,
  };
}

export default function Sorteio() {
  const avisar = useAviso();
  const { local, pronto } = useLeitor();
  const [categoria, setCategoria] = useState<Categoria>('todas');
  const [vistas, setVistas] = useState<Set<string> | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [girando, setGirando] = useState(false);
  const [chaves, setChaves] = useState<Item[] | null>(null);
  const [atual, setAtual] = useState<{
    p: Item;
    v: Awaited<ReturnType<typeof versiculoPrincipal>>;
    /** Versículo-chave: trechos do estudo do dia. */
    paraHoje?: string | undefined;
    pergunta?: string | undefined;
  } | null>(null);
  useEffect(() => {
    void carregarChaves().then(setChaves);
  }, []);

  const carregarVistas = () => {
    setErro(null);
    if (!pronto) return;
    if (local) return setVistas(vistasLocais());
    lerPassagensVistas(supabase())
      .then(setVistas)
      .catch((e: Error) => setErro(e.message));
  };
  useEffect(carregarVistas, [local, pronto]);

  async function sortear() {
    if (!vistas || !chaves || girando) return;
    setGirando(true);
    const todas = daCategoria(categoria, chaves);
    let pool = todas.filter((p) => !vistas.has(p.id));
    let vistasNovas = new Set(vistas);
    if (!pool.length) {
      pool = todas;
      const ids = todas.map((p) => p.id);
      ids.forEach((id) => vistasNovas.delete(id));
      if (!local) void limparPassagensVistas(supabase(), ids).catch(() => undefined);
      avisar('Você já viu todas desta categoria. O ciclo recomeçou.');
    }
    const p = pool[Math.floor(Math.random() * pool.length)] as Item;
    vistasNovas = new Set(vistasNovas).add(p.id);
    setVistas(vistasNovas);
    if (local) gravarVistas(vistasNovas);
    try {
      const [v, estudo] = await Promise.all([
        versiculoPrincipal(p),
        p.dia ? buscarEstudo('dia', p.dia) : Promise.resolve(null),
        new Promise((r) => setTimeout(r, 650)),
      ]);
      const secoes = estudo ? secoesEstudo(estudo) : [];
      const corpo = (re: RegExp) => secoes.find((s) => re.test(s.titulo))?.corpo.trim();
      setAtual({ p, v, paraHoje: corpo(/aplica/i), pergunta: corpo(/pergunta|reflex/i) });
      if (!local)
        registrarPassagemVista(supabase(), p.id).catch(() =>
          avisar('Não deu para guardar este sorteio. Ele pode aparecer de novo.', 'erro'),
        );
    } catch {
      avisar('Não deu para abrir o texto agora. Tente de novo.', 'erro');
    } finally {
      setGirando(false);
    }
  }

  async function compartilhar() {
    if (!atual) return;
    try {
      const blob = await gerarImagemVersiculo({
        texto: atual.v.texto,
        referencia: atual.v.referencia,
      });
      const r = await compartilharImagem(
        blob,
        `back-to-base-${atual.p.id}.png`,
        `${atual.v.referencia} (BLIVRE)`,
      );
      if (r === 'baixado') avisar('Imagem salva no aparelho.', 'sucesso');
    } catch {
      avisar('Não deu para gerar a imagem agora.', 'erro');
    }
  }

  const restantes =
    vistas && chaves
      ? daCategoria(categoria, chaves).filter((p) => !vistas.has(p.id)).length
      : null;
  const descricao = CATEGORIAS.find((c) => c.id === categoria)?.descricao;
  const trechos = atual ? atual.p.refs.map((r) => trechoDaRef(r)).filter((t) => t !== null) : [];

  return (
    <main className="mx-auto max-w-2xl px-4 pb-16 pt-[max(env(safe-area-inset-top),28px)] sm:px-8">
      <header className="pr-28 md:pr-0">
        <p className="rotulo-ouro">Passagem aleatória</p>
        <h1 className="frase mt-3 text-[2rem] leading-tight text-ink">Uma palavra para hoje.</h1>
      </header>

      <div
        role="group"
        aria-label="Tipo de passagem"
        className="mt-8 grid grid-cols-3 border border-line"
      >
        {CATEGORIAS.map((c) => (
          <button
            key={c.id}
            type="button"
            aria-pressed={categoria === c.id}
            onClick={() => setCategoria(c.id)}
            className={`flex min-h-14 flex-col items-center justify-center px-1 py-2 text-[0.875rem] font-medium leading-tight transition-colors [&+&]:border-l [&+&]:border-line ${categoria === c.id ? 'bg-ink text-bg' : 'text-ink-muted hover:text-ink'}`}
          >
            <span className="whitespace-nowrap">{c.rotulo}</span>
            <span className="mt-0.5 text-[0.75rem] tabular-nums">
              {chaves ? daCategoria(c.id, chaves).length : '…'}
            </span>
          </button>
        ))}
      </div>
      <p className="mt-3 text-[0.875rem] text-ink-muted">{descricao}</p>

      {erro ? (
        <div className="mt-8">
          <ErroComTentar mensagem={erro} aoTentar={carregarVistas} />
        </div>
      ) : (
        <>
          <div className="mt-10" aria-live="polite" aria-busy={girando}>
            {atual ? (
              <figure
                className={`relative -mx-4 flex min-h-[420px] flex-col justify-end overflow-hidden px-6 pb-10 pt-32 transition-opacity duration-300 motion-reduce:transition-none sm:mx-0 sm:rounded-xl sm:px-12 sm:pb-12 ${girando ? 'opacity-0' : 'opacity-100'}`}
              >
                <Image
                  src={ARTE[arteDoLivro(atual.v.ab, atual.v.cap)].arquivo}
                  alt={ARTE[arteDoLivro(atual.v.ab, atual.v.cap)].alt}
                  fill
                  sizes="(min-width: 768px) 700px, 100vw"
                  className="object-cover"
                  style={{ objectPosition: ARTE[arteDoLivro(atual.v.ab, atual.v.cap)].foco }}
                />
                <div
                  aria-hidden
                  className="absolute inset-0 bg-[linear-gradient(0deg,#0a0a0a_0%,rgb(10_10_10/0.88)_50%,rgb(10_10_10/0.35)_100%)]"
                />
                <p className="rotulo-ouro relative">
                  {atual.p.dia
                    ? `Do estudo do dia ${atual.p.dia} · ${leituraDoDia(atual.p.dia)}`
                    : atual.p.set
                      ? `Por tema · ${atual.p.refs.length} textos`
                      : 'Uma passagem'}
                </p>
                <h2 className="titulo-marca relative mt-3 text-[1.0625rem] leading-relaxed text-[#F2EFE8]">
                  {atual.p.t}
                </h2>
                <blockquote className="frase relative mt-6 text-[clamp(1.75rem,5vw,2.5rem)] leading-[1.25] text-[#F2EFE8]">
                  “{atual.v.texto}”
                </blockquote>
                <figcaption className="relative mt-5 flex items-center gap-3">
                  <span className="soleira w-8" aria-hidden />
                  <span className="font-ui font-medium text-[#D9D4CA]">{atual.v.referencia}</span>
                </figcaption>
              </figure>
            ) : (
              <div>
                <Ilustracao cena="porta" className="mb-8 max-w-sm text-ink" legenda={false} />
                <p
                  className={`frase max-w-[26ch] border-l-2 border-detalhe py-1 pl-5 text-[1.5rem] leading-snug text-ink-muted transition-opacity duration-300 ${girando ? 'opacity-0' : ''}`}
                >
                  Toque em sortear e receba uma passagem para meditar hoje.
                </p>
              </div>
            )}
          </div>

          <div className="mt-10 flex flex-wrap items-center gap-4">
            <button
              type="button"
              onClick={() => void sortear()}
              disabled={!vistas || !chaves || girando}
              className="botao-principal disabled:opacity-60"
            >
              {girando ? 'Sorteando…' : atual ? 'Sortear outra' : 'Sortear'}
            </button>
            {restantes !== null && (
              <p className="text-[0.8125rem] text-ink-muted">
                {restantes} {restantes === 1 ? 'ainda não vista' : 'ainda não vistas'} nesta escolha
              </p>
            )}
          </div>

          {atual && !girando && (
            <div className="mt-14 space-y-12">
              <section aria-labelledby="t-textos">
                <h2 id="t-textos" className="sobrelinha text-ink-muted">
                  {trechos.length > 1 ? 'Os textos' : 'O texto'}
                </h2>
                <ul className="mt-3 border-t border-line">
                  {trechos.map((t) => (
                    <li
                      key={t.rotulo}
                      className="flex items-center justify-between gap-4 border-b border-line py-4"
                    >
                      <span className="font-ui text-[1.0625rem] font-medium text-ink">
                        {t.rotulo}
                      </span>
                      <Link href={t.href} className="botao-secundario min-h-11 px-4 text-ink">
                        Ler
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
              {atual.p.ens && (
                <section>
                  <h2 className="sobrelinha text-ink-muted">Em resumo</h2>
                  <p className="texto-biblico mt-3 text-ink">
                    <TextoComReferencias
                      texto={atual.p.ens}
                      contexto={{ ab: atual.v.ab, capitulo: atual.v.cap }}
                    />
                  </p>
                </section>
              )}
              {(atual.p.ap ?? atual.paraHoje) && (
                <section>
                  <h2 className="sobrelinha text-ink-muted">Para hoje</h2>
                  {atual.p.ap ? (
                    <p className="frase mt-3 text-[1.375rem] leading-snug text-ink">
                      <TextoComReferencias
                        texto={atual.p.ap}
                        contexto={{ ab: atual.v.ab, capitulo: atual.v.cap }}
                      />
                    </p>
                  ) : (
                    (atual.paraHoje ?? '').split(/\n{2,}/).map((par, i) => (
                      <p key={i} className="texto-biblico mt-3 text-ink">
                        <TextoComReferencias
                          texto={par}
                          contexto={{ ab: atual.v.ab, capitulo: atual.v.cap }}
                        />
                      </p>
                    ))
                  )}
                </section>
              )}
              {atual.pergunta && (
                <section>
                  <h2 className="sobrelinha text-ink-muted">Para pensar</h2>
                  <p className="frase mt-3 border-l-2 border-detalhe pl-5 text-[1.375rem] leading-snug text-ink">
                    <TextoComReferencias
                      texto={atual.pergunta}
                      contexto={{ ab: atual.v.ab, capitulo: atual.v.cap }}
                    />
                  </p>
                </section>
              )}
              <button
                type="button"
                onClick={() => void compartilhar()}
                className="botao-secundario text-ink"
              >
                <IconeCompartilhar /> Compartilhar versículo
              </button>
              <section className="cartao px-6 pb-10 pt-9 sm:px-10 sm:pb-12 sm:pt-11">
                <div className="flex items-baseline justify-between gap-4 border-b border-line pb-5">
                  <h2 className="rotulo-ouro">
                    {atual.p.dia ? `Estudo do dia ${atual.p.dia}` : 'Estudo'}
                  </h2>
                  {atual.p.dia && (
                    <Link
                      href={`/leitura?dia=${atual.p.dia}`}
                      className="frase min-h-11 content-center text-[1.0625rem] text-ink underline-offset-4 hover:underline"
                    >
                      Abrir a leitura do dia
                    </Link>
                  )}
                </div>
                <div className="mt-8">
                  {atual.p.dia ? (
                    <EstudoPrevia key={atual.p.id} dia={atual.p.dia} />
                  ) : (
                    <EstudoPrevia key={atual.p.id} tipo="passagem" id={atual.p.id} />
                  )}
                </div>
              </section>
            </div>
          )}
        </>
      )}
    </main>
  );
}
