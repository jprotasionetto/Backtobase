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
import { EstudoPrevia } from '@/components/app/EstudoPrevia';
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
const CATEGORIAS: { id: Categoria; rotulo: string; descricao: string }[] = [
  { id: 'todas', rotulo: 'Todas', descricao: 'Qualquer passagem da lista, uma de cada vez.' },
  { id: 'uma', rotulo: 'Uma passagem', descricao: 'Um texto só, para levar no dia.' },
  { id: 'tema', rotulo: 'Por tema', descricao: 'Vários textos que falam do mesmo assunto.' },
];
const daCategoria = (c: Categoria) =>
  passagens.filter((p) => c === 'todas' || (c === 'tema' ? p.set : !p.set));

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
  const descricao = CATEGORIAS.find((c) => c.id === categoria)?.descricao;
  const trechos = atual ? atual.p.refs.map(([r]) => trechoDaRef(r)).filter((t) => t !== null) : [];

  return (
    <main className="mx-auto max-w-2xl px-4 pb-16 pt-[max(env(safe-area-inset-top),28px)] sm:px-8">
      <header className="pr-28 md:pr-0">
        <p className="sobrelinha text-ink-muted">Passagem aleatória</p>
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
            <span className="mt-0.5 text-[0.75rem] tabular-nums opacity-80">
              {daCategoria(c.id).length}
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
                className={`papel -mx-4 px-6 pb-10 pt-9 transition-opacity duration-300 motion-reduce:transition-none sm:mx-0 sm:px-10 sm:pb-12 sm:pt-11 ${girando ? 'opacity-0' : 'opacity-100'}`}
              >
                <p className="sobrelinha text-ink-muted">
                  {atual.p.set ? `Por tema · ${atual.p.refs.length} textos` : 'Uma passagem'}
                </p>
                <h2 className="titulo-marca mt-3 text-[1.0625rem] leading-relaxed text-ink">
                  {atual.p.t}
                </h2>
                <blockquote className="frase mt-7 text-[1.75rem] leading-[1.4] text-ink">
                  “{atual.v.texto}”
                </blockquote>
                <figcaption className="mt-5 flex items-center gap-3">
                  <span className="soleira w-8" aria-hidden />
                  <span className="font-ui font-medium text-ink">{atual.v.referencia}</span>
                </figcaption>
              </figure>
            ) : (
              <p
                className={`frase max-w-[26ch] border-l-2 border-detalhe py-1 pl-5 text-[1.5rem] leading-snug text-ink-muted transition-opacity duration-300 ${girando ? 'opacity-0' : ''}`}
              >
                Toque em sortear e receba uma passagem para meditar hoje.
              </p>
            )}
          </div>

          <div className="mt-10 flex flex-wrap items-center gap-4">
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
              <section>
                <h2 className="sobrelinha text-ink-muted">Em resumo</h2>
                <p className="texto-biblico mt-3 text-ink">{atual.p.ens}</p>
              </section>
              <section>
                <h2 className="sobrelinha text-ink-muted">Para hoje</h2>
                <p className="frase mt-3 text-[1.375rem] leading-snug text-ink">{atual.p.ap}</p>
              </section>
              <button
                type="button"
                onClick={() => void compartilhar()}
                className="botao-secundario text-ink"
              >
                <IconeCompartilhar /> Compartilhar versículo
              </button>
              <section className="border-t border-line pt-10">
                <h2 className="sobrelinha mb-6 text-ink-muted">Estudo</h2>
                <EstudoPrevia tipo="passagem" id={atual.p.id} />
              </section>
            </div>
          )}
        </>
      )}
    </main>
  );
}
