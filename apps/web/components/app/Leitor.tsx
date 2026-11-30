'use client';

import { grifar, lerGrifos, type CorGrifo } from '@back-to-base/api';
import { livroPorAb, separarTituloSalmo, textoParaCopiar } from '@back-to-base/core';
import type { TextoLivro } from '@back-to-base/data';
import { useCallback, useEffect, useRef, useState } from 'react';
import { carregarLivro } from '@/lib/biblia';
import { useLeitor } from '@/lib/leitor';
import { supabase } from '@/lib/supabase';
import { useAviso } from './Avisos';
import { ErroComTentar, Esqueleto } from './Estados';
import { IconeCopiar, IconeFechar } from './Icones';

export interface CapituloRef {
  ab: string;
  capitulo: number;
}

/** Grifos na paleta da marca: vinho, claro (off-white suave) e sublinhado. Os nomes no banco não mudam. */
const COR: Record<CorGrifo, React.CSSProperties> = {
  laranja: { background: 'rgb(122 30 58 / 0.45)' },
  teal: { background: 'rgb(127 125 120 / 0.22)' },
  petroleo: {
    textDecoration: 'underline',
    textDecorationColor: 'var(--detalhe)',
    textDecorationThickness: '2px',
    textUnderlineOffset: '4px',
  },
};
const ROTULO_COR: Record<CorGrifo, string> = {
  laranja: 'Vinho',
  teal: 'Claro',
  petroleo: 'Sublinhado',
};

function rotuloVersos(ab: string, cap: number, vs: number[]): string {
  const ord = [...vs].sort((a, b) => a - b);
  const faixas: string[] = [];
  for (let i = 0; i < ord.length;) {
    let j = i;
    while (j + 1 < ord.length && ord[j + 1] === (ord[j] ?? 0) + 1) j++;
    faixas.push(i === j ? `${ord[i]}` : `${ord[i]}-${ord[j]}`);
    i = j + 1;
  }
  return `${ab} ${cap}.${faixas.join(', ')}`;
}

/** Um capítulo: versículos com número em Outfit 12px, títulos de salmo em itálico, grifos. */
function Capitulo({
  ab,
  capitulo,
  texto,
  grifos,
  selecionados,
  aoTocar,
  aoSegurar,
}: {
  ab: string;
  capitulo: number;
  texto: string[];
  grifos: Map<number, CorGrifo>;
  selecionados: Set<number>;
  aoTocar: (v: number) => void;
  aoSegurar: (v: number) => void;
}) {
  const livro = livroPorAb(ab);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const origem = useRef<{ x: number; y: number } | null>(null);
  const segurou = useRef(false);
  const cancelar = () => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
  };
  return (
    <section
      id={`cap-${ab}-${capitulo}`}
      data-capitulo={`${livro?.nome ?? ab} ${capitulo}`}
      className="scroll-mt-32"
    >
      <h2 className="mb-8 flex items-end gap-4 text-ink">
        <span className="sr-only">
          {livro?.nome} {capitulo}
        </span>
        <span aria-hidden className="frase text-[4.5rem] leading-[0.8]">
          {capitulo}
        </span>
        <span aria-hidden className="pb-1.5">
          <span className="sobrelinha block text-ink-muted">{livro?.nome}</span>
          <span className="soleira mt-2.5 block w-8" />
        </span>
      </h2>
      <div className="texto-biblico text-ink">
        {texto.map((bruto, i) => {
          const v = i + 1;
          const { titulo, texto: corpo } = separarTituloSalmo(bruto);
          const cor = grifos.get(v);
          const sel = selecionados.has(v);
          return (
            <span key={v}>
              {titulo && <span className="mb-2 block italic text-ink-muted">{titulo}</span>}
              <span
                role="button"
                tabIndex={0}
                aria-pressed={sel}
                aria-label={`Versículo ${v}${cor ? `, grifado em ${ROTULO_COR[cor]}` : ''}`}
                onKeyDown={(e) =>
                  (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), aoSegurar(v))
                }
                onPointerDown={(e) => {
                  segurou.current = false;
                  origem.current = { x: e.clientX, y: e.clientY };
                  timer.current = setTimeout(() => {
                    segurou.current = true;
                    aoSegurar(v);
                    navigator.vibrate?.(10);
                  }, 450);
                }}
                onPointerMove={(e) => {
                  const o = origem.current;
                  if (o && Math.hypot(e.clientX - o.x, e.clientY - o.y) > 8) cancelar();
                }}
                onPointerUp={() => {
                  cancelar();
                  if (!segurou.current) aoTocar(v);
                }}
                onPointerCancel={cancelar}
                onContextMenu={(e) => e.preventDefault()}
                className={`cursor-text rounded-[3px] outline-offset-2 transition-[box-shadow] ${sel ? 'shadow-[0_0_0_2px_var(--focus)]' : ''}`}
                style={cor ? COR[cor] : undefined}
              >
                <sup className="mr-1 select-none font-ui text-[0.75rem] font-semibold not-italic text-ink-muted">
                  {v}
                </sup>
                {corpo.split(/(\[[^\]]+\])/g).map((p, k) =>
                  p.startsWith('[') ? (
                    <span key={k} className="colchete">
                      {p}
                    </span>
                  ) : (
                    p
                  ),
                )}{' '}
              </span>
            </span>
          );
        })}
      </div>
    </section>
  );
}

/** Lista de capítulos em sequência, com âncoras, grifos e cópia. */
export function Leitor({
  capitulos,
  aoMudarCapitulo,
}: {
  capitulos: CapituloRef[];
  aoMudarCapitulo?: (rotulo: string) => void;
}) {
  const avisar = useAviso();
  const { local } = useLeitor();
  const [livros, setLivros] = useState<Record<string, TextoLivro>>({});
  const [erro, setErro] = useState<string | null>(null);
  const [grifos, setGrifos] = useState<Record<string, Map<number, CorGrifo>>>({});
  const [sel, setSel] = useState<{ chave: string; versos: Set<number> } | null>(null);
  const chaveCaps = capitulos.map((c) => `${c.ab}.${c.capitulo}`).join('|');

  const carregar = useCallback(async () => {
    setErro(null);
    try {
      const abs = [...new Set(capitulos.map((c) => c.ab))];
      const textos = await Promise.all(abs.map(carregarLivro));
      setLivros(Object.fromEntries(abs.map((ab, i) => [ab, textos[i] as TextoLivro])));
    } catch {
      setErro(
        navigator.onLine
          ? 'Não deu para abrir o texto agora.'
          : 'Sem internet e este livro ainda não foi guardado no aparelho.',
      );
    }
    if (local) return;
    try {
      const gs = await Promise.all(capitulos.map((c) => lerGrifos(supabase(), c.ab, c.capitulo)));
      setGrifos(
        Object.fromEntries(capitulos.map((c, i) => [`${c.ab}.${c.capitulo}`, gs[i] ?? new Map()])),
      );
    } catch {
      /* grifos são opcionais offline */
    }
  }, [chaveCaps, local]);

  useEffect(() => {
    void carregar();
  }, [carregar]);

  // Cabeçalho fixo: capítulo visível no topo.
  useEffect(() => {
    if (!aoMudarCapitulo) return;
    const obs = new IntersectionObserver(
      (es) => {
        const topo = es
          .filter((e) => e.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];
        const r = (topo?.target as HTMLElement | undefined)?.dataset.capitulo;
        if (r) aoMudarCapitulo(r);
      },
      { rootMargin: '-100px 0px -70% 0px' },
    );
    document.querySelectorAll('[data-capitulo]').forEach((el) => obs.observe(el));
    return () => obs.disconnect();
  }, [livros, aoMudarCapitulo]);

  const segurar = (chave: string, v: number) =>
    setSel((s) => {
      if (!s || s.chave !== chave) return { chave, versos: new Set([v]) };
      const n = new Set(s.versos);
      if (n.has(v)) n.delete(v);
      else n.add(v);
      return n.size ? { chave, versos: n } : null;
    });
  const tocar = (chave: string, v: number) => {
    if (sel) segurar(chave, v);
  };

  async function aplicarCor(cor: CorGrifo | null) {
    if (!sel) return;
    if (local) {
      setSel(null);
      avisar('Entre com seu e-mail para guardar grifos na sua conta.');
      return;
    }
    const [ab = '', capStr = '0'] = sel.chave.split('.');
    const cap = Number(capStr);
    const versos = [...sel.versos];
    const antes = grifos[sel.chave] ?? new Map<number, CorGrifo>();
    const depois = new Map(antes);
    for (const v of versos)
      if (cor) depois.set(v, cor);
      else depois.delete(v);
    setGrifos((g) => ({ ...g, [sel.chave]: depois }));
    setSel(null);
    try {
      await grifar(supabase(), ab, cap, versos, cor);
    } catch (e) {
      setGrifos((g) => ({ ...g, [sel.chave]: antes }));
      avisar(e instanceof Error ? e.message : 'Não deu para grifar.', 'erro');
    }
  }

  async function copiar() {
    if (!sel) return;
    const [ab = '', capStr = '0'] = sel.chave.split('.');
    const cap = Number(capStr);
    const texto = livros[ab]?.[cap - 1] ?? [];
    const vs = [...sel.versos].sort((a, b) => a - b);
    const conteudo = textoParaCopiar(
      vs.map((v) => texto[v - 1] ?? ''),
      rotuloVersos(ab, cap, vs),
    );
    try {
      await navigator.clipboard.writeText(conteudo);
      avisar('Copiado com a referência.', 'sucesso');
    } catch {
      avisar('Não deu para copiar neste navegador.', 'erro');
    }
    setSel(null);
  }

  if (erro) return <ErroComTentar mensagem={erro} aoTentar={() => void carregar()} />;
  if (!Object.keys(livros).length) return <Esqueleto linhas={12} />;

  return (
    <>
      <div className="space-y-20">
        {capitulos.map(({ ab, capitulo }) => {
          const chave = `${ab}.${capitulo}`;
          const texto = livros[ab]?.[capitulo - 1];
          if (!texto) return null;
          return (
            <Capitulo
              key={chave}
              ab={ab}
              capitulo={capitulo}
              texto={texto}
              grifos={grifos[chave] ?? new Map()}
              selecionados={sel?.chave === chave ? sel.versos : new Set()}
              aoTocar={(v) => tocar(chave, v)}
              aoSegurar={(v) => segurar(chave, v)}
            />
          );
        })}
      </div>

      {sel && (
        <div
          role="toolbar"
          aria-label="Grifar ou copiar versículos"
          className="entra fixed inset-x-0 bottom-[calc(76px+env(safe-area-inset-bottom))] z-40 mx-auto flex w-fit items-center gap-2 rounded-pill bg-surface-2 p-2 text-ink shadow-float md:bottom-6"
        >
          {(Object.keys(COR) as CorGrifo[]).map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => void aplicarCor(c)}
              aria-label={`Grifar em ${ROTULO_COR[c]}`}
              className="grid h-11 w-11 place-items-center rounded-full"
            >
              <span
                className="grid h-7 w-7 place-items-center rounded-full ring-1 ring-line font-read text-[0.95rem] text-ink"
                style={COR[c]}
              >
                a
              </span>
            </button>
          ))}
          <button
            type="button"
            onClick={() => void aplicarCor(null)}
            className="min-h-11 px-3 text-[0.8125rem] font-semibold"
          >
            Tirar grifo
          </button>
          <button
            type="button"
            onClick={() => void copiar()}
            aria-label="Copiar com referência"
            className="grid h-11 w-11 place-items-center rounded-full"
          >
            <IconeCopiar />
          </button>
          <button
            type="button"
            onClick={() => setSel(null)}
            aria-label="Fechar"
            className="grid h-11 w-11 place-items-center rounded-full"
          >
            <IconeFechar />
          </button>
        </div>
      )}
    </>
  );
}

export const NOTA_COLCHETES =
  'Palavras entre colchetes foram acrescentadas pelos tradutores para dar sentido ao texto.';
export const CREDITO_BLIVRE =
  'Bíblia Livre (BLIVRE), Copyright Diego Santos, Mario Sérgio e Marco Teles, licença Creative Commons Atribuição 3.0 Brasil. Palavras entre colchetes foram acrescentadas pelos tradutores.';
