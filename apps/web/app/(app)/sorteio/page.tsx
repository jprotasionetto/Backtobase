'use client';

import {
  lerPassagensVistas,
  limparPassagensVistas,
  registrarPassagemVista,
} from '@back-to-base/api';
import { parseReferencia, rotuloReferencia, separarTituloSalmo } from '@back-to-base/core';
import { passagens, type Passagem } from '@back-to-base/data';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useAviso } from '@/components/app/Avisos';
import { ErroComTentar } from '@/components/app/Estados';
import { Estudo } from '@/components/app/Estudo';
import { IconeCompartilhar } from '@/components/app/Icones';
import { carregarLivro } from '@/lib/biblia';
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
const CATEGORIAS: { id: Categoria; rotulo: string }[] = [
  { id: 'todas', rotulo: 'Todas' },
  { id: 'uma', rotulo: 'Uma passagem' },
  { id: 'tema', rotulo: 'Conjunto por tema' },
];
const daCategoria = (c: Categoria) =>
  passagens.filter((p) => c === 'todas' || (c === 'tema' ? p.set : !p.set));

async function versiculoPrincipal(
  p: Passagem,
): Promise<{ texto: string; referencia: string; ab: string; cap: number; v: number }> {
  const ref = parseReferencia(p.refs[0]?.[0] ?? '');
  if (!ref) throw new Error('Referência inválida');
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
  const [atual, setAtual] = useState<{
    p: Passagem;
    v: Awaited<ReturnType<typeof versiculoPrincipal>>;
  } | null>(null);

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
    if (!vistas || girando) return;
    setGirando(true);
    const todas = daCategoria(categoria);
    let pool = todas.filter((p) => !vistas.has(p.id));
    let vistasNovas = new Set(vistas);
    if (!pool.length) {
      pool = todas;
      const ids = todas.map((p) => p.id);
      ids.forEach((id) => vistasNovas.delete(id));
      if (!local) void limparPassagensVistas(supabase(), ids).catch(() => undefined);
      avisar('Você já viu todas desta categoria. O ciclo recomeçou.');
    }
    const p = pool[Math.floor(Math.random() * pool.length)] as Passagem;
    vistasNovas = new Set(vistasNovas).add(p.id);
    setVistas(vistasNovas);
    if (local) gravarVistas(vistasNovas);
    try {
      const [v] = await Promise.all([
        versiculoPrincipal(p),
        new Promise((r) => setTimeout(r, 650)),
      ]);
      setAtual({ p, v });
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

  const restantes = vistas ? daCategoria(categoria).filter((p) => !vistas.has(p.id)).length : null;

  return (
    <main className="palco min-h-[100svh] px-4 pb-16 pt-[max(env(safe-area-inset-top),20px)] sm:px-8">
      <div className="mx-auto max-w-2xl">
        <p className="sobrelinha pt-4 text-ink-muted">Sorteio</p>
        <h1 className="mt-2 frase text-[2rem] leading-tight text-ink">Uma passagem para hoje.</h1>

        <div
          role="group"
          aria-label="Tipo de passagem"
          className="-mx-4 mt-6 flex gap-2 overflow-x-auto px-4 pb-2"
        >
          {CATEGORIAS.map((c) => (
            <button
              key={c.id}
              type="button"
              aria-pressed={categoria === c.id}
              onClick={() => setCategoria(c.id)}
              className={`min-h-11 shrink-0 rounded-sm px-4 text-[0.9375rem] font-semibold ${categoria === c.id ? 'bg-ink text-bg' : 'text-ink ring-1 ring-line'}`}
            >
              {c.rotulo}
            </button>
          ))}
        </div>

        {erro ? (
          <div className="mt-8">
            <ErroComTentar mensagem={erro} aoTentar={carregarVistas} />
          </div>
        ) : (
          <>
            <div className="mt-8 [perspective:1200px]">
              <div
                className={`relative min-h-[300px] rounded-lg border border-line bg-surface p-7 shadow-float transition-transform duration-[600ms] ease-[cubic-bezier(.2,.7,.2,1)] motion-reduce:transition-none sm:p-9 ${girando ? '[transform:rotateY(180deg)]' : ''}`}
                aria-live="polite"
              >
                {atual && !girando ? (
                  <figure>
                    <p className="sobrelinha text-ink-muted">{atual.p.t}</p>
                    <span
                      aria-hidden
                      className="mt-4 block font-accent text-[4.5rem] leading-[0.5] text-ink"
                    >
                      “
                    </span>
                    <blockquote className="font-read text-[1.375rem] italic leading-[1.55] text-ink">
                      {atual.v.texto}
                    </blockquote>
                    <figcaption className="mt-5 font-ui text-[1rem] font-semibold text-ink">
                      {atual.v.referencia}{' '}
                      <span className="ml-2 text-[0.75rem] tracking-[0.12em] text-ink-muted">
                        BLIVRE
                      </span>
                    </figcaption>
                    {atual.p.refs.length > 1 && (
                      <p className="mt-2 text-[0.8125rem] text-ink-muted">
                        Também:{' '}
                        {atual.p.refs
                          .slice(1)
                          .map((r) => r[0])
                          .join('; ')}
                      </p>
                    )}
                  </figure>
                ) : (
                  <div
                    className={`grid min-h-[240px] place-items-center text-center ${girando ? 'opacity-0' : ''}`}
                  >
                    <p className="max-w-[28ch] font-accent text-xl italic text-ink">
                      Toque em sortear e receba uma palavra para hoje.
                    </p>
                  </div>
                )}
              </div>
            </div>

            <div className="mt-6 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => void sortear()}
                disabled={!vistas || girando}
                className="botao-principal disabled:opacity-60"
              >
                {girando ? 'Sorteando…' : atual ? 'Sortear outra' : 'Sortear'}
              </button>
              {restantes !== null && (
                <p className="text-[0.8125rem] text-ink-muted">
                  {restantes} ainda não vistas nesta categoria
                </p>
              )}
            </div>

            {atual && !girando && (
              <div className="mt-10 space-y-8">
                <section>
                  <h2 className="sobrelinha text-ink-muted">Em resumo</h2>
                  <p className="texto-biblico mt-2 text-ink">{atual.p.ens}</p>
                </section>
                <section>
                  <h2 className="sobrelinha text-ink-muted">Para hoje</h2>
                  <p className="texto-biblico mt-2 text-ink">{atual.p.ap}</p>
                </section>
                <div className="flex flex-wrap gap-3">
                  <Link
                    href={`/biblia?livro=${encodeURIComponent(atual.v.ab)}&cap=${atual.v.cap}`}
                    className="botao-secundario text-ink"
                  >
                    Ler capítulo
                  </Link>
                  <button
                    type="button"
                    onClick={() => void compartilhar()}
                    className="botao-secundario text-ink"
                  >
                    <IconeCompartilhar /> Compartilhar
                  </button>
                </div>
                <section className="rounded-md">
                  <Estudo
                    key={atual.p.id}
                    tipo="passagem"
                    id={atual.p.id}
                    gerarAoAbrir
                    titulo="Estudo"
                  />
                </section>
              </div>
            )}
          </>
        )}
      </div>
    </main>
  );
}
