'use client';

import { grifar, lerGrifos } from '@back-to-base/api';
import {
  livroPorAb,
  nomeLivro,
  separarTituloSalmo,
  textoParaCopiar,
  type IdiomaBiblia,
} from '@back-to-base/core';
import type { TextoLivro } from '@back-to-base/data';
import { useCallback, useEffect, useRef, useState } from 'react';
import { carregarLivro } from '@/lib/biblia';
import { useIdioma } from '@/lib/i18n';
import { useLeitor } from '@/lib/leitor';
import {
  alternarDestaquesLocais,
  alternarMemorizar,
  anotar,
  aoMudarPessoal,
  lerDestaquesLocais,
  lerMemorizar,
  lerNotas,
} from '@/lib/pessoal';
import { supabase } from '@/lib/supabase';
import { useAviso } from './Avisos';
import { JanelaImagem, type TrechoImagem } from './CriarImagem';
import { DosPastoresVersiculo } from './DosPastores';
import { ErroComTentar, Esqueleto } from './Estados';
import { IconeCopiar, IconeFechar } from './Icones';
import { Relacionadas } from './Relacionadas';

export interface CapituloRef {
  ab: string;
  capitulo: number;
  /** Só um trecho do capítulo (ex.: uma parte do Salmo 119). */
  de?: number;
  ate?: number;
}

/** Destaque da marca: fundo dourado translúcido com sublinhado dourado. */
const ESTILO_DESTAQUE: React.CSSProperties = {
  background: 'rgb(212 168 87 / 0.18)',
  borderBottom: '2px solid var(--btb-gold)',
  paddingInline: '2px',
};

const chaveVerso = (ab: string, cap: number, v: number) => `${ab}.${cap}.${v}`;

function rotuloVersos(ab: string, cap: number, vs: number[], idioma: IdiomaBiblia): string {
  const ord = [...vs].sort((a, b) => a - b);
  const faixas: string[] = [];
  for (let i = 0; i < ord.length;) {
    let j = i;
    while (j + 1 < ord.length && ord[j + 1] === (ord[j] ?? 0) + 1) j++;
    faixas.push(i === j ? `${ord[i]}` : `${ord[i]}-${ord[j]}`);
    i = j + 1;
  }
  const livro = livroPorAb(ab);
  const nome = livro ? nomeLivro(livro, idioma) : ab;
  return `${nome} ${cap}${idioma === 'en' ? ':' : '.'}${faixas.join(', ')}`;
}

function IconeNota({ className = '' }: { className?: string }) {
  return (
    <svg
      aria-hidden
      width="14"
      height="14"
      viewBox="0 0 24 24"
      fill="none"
      stroke="var(--ouro)"
      strokeWidth="2"
      className={className}
    >
      <path d="M4 20h4L18 10l-4-4L4 16z" />
    </svg>
  );
}

/** Um capítulo: número do versículo dourado e pequeno, destaques, ícone de nota. */
function Capitulo({
  ab,
  capitulo,
  texto,
  de = 1,
  ate = Infinity,
  destaques,
  notas,
  selecionados,
  aoTocar,
  aoAbrirNota,
}: {
  ab: string;
  capitulo: number;
  texto: string[];
  de?: number;
  ate?: number;
  destaques: Set<number>;
  notas: Set<number>;
  selecionados: Set<number>;
  aoTocar: (v: number) => void;
  aoAbrirNota: (v: number) => void;
}) {
  const { idioma, t } = useIdioma();
  const livro = livroPorAb(ab);
  const nome = livro ? nomeLivro(livro, idioma) : ab;
  return (
    <section
      id={`cap-${ab}-${capitulo}`}
      data-capitulo={`${nome} ${capitulo}`}
      className="scroll-mt-32"
    >
      <h2 className="mb-6 flex items-end gap-[18px] border-b border-line pb-[18px] text-ink">
        <span className="sr-only">
          {nome} {capitulo}
        </span>
        <span aria-hidden className="frase text-[5.5rem] leading-[0.8]">
          {capitulo}
        </span>
        <span aria-hidden className="flex flex-col gap-1.5 pb-1">
          <span className="sobrelinha text-ink-muted">{nome}</span>
          <span className="soleira block w-8" />
        </span>
      </h2>
      <div className="texto-biblico max-w-[720px] text-ink">
        {texto.map((bruto, i) => {
          const v = i + 1;
          if (v < de || v > ate) return null;
          // Versículo sem texto próprio: a tradução juntou o conteúdo ao versículo anterior (na
          // Bíblia Livre, Marcos 5.19 está dentro do 5.18). O anterior aparece como "18-19" e
          // este fica só como âncora, para os links que apontam para ele.
          if (!bruto.trim()) return <span key={v} data-verso={v} />;
          let fim = v;
          while (fim < texto.length && !(texto[fim] ?? '').trim()) fim++;
          const numero = fim > v ? `${v}-${fim}` : String(v);
          const { titulo, texto: corpo } = separarTituloSalmo(bruto);
          const destacado = destaques.has(v);
          const sel = selecionados.has(v);
          const temNota = notas.has(v);
          return (
            <span key={v}>
              {titulo && <span className="mb-2 block italic text-ink-muted">{titulo}</span>}
              <span
                role="button"
                tabIndex={0}
                data-verso={v}
                aria-pressed={sel}
                aria-label={`${t('biblia.versiculo', { v: numero })}${destacado ? t('biblia.sufixoDestacado') : ''}${temNota ? t('biblia.sufixoComNota') : ''}`}
                onClick={() => aoTocar(v)}
                onKeyDown={(e) =>
                  (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), aoTocar(v))
                }
                className={`cursor-pointer rounded-[3px] outline-offset-2 transition-[box-shadow] ${sel ? 'shadow-[0_0_0_2px_var(--focus)]' : ''}`}
                style={destacado ? ESTILO_DESTAQUE : undefined}
              >
                <sup className="mr-1 select-none font-ui text-[0.6875rem] font-semibold not-italic text-ouro">
                  {numero}
                </sup>
                {corpo.split(/(\[[^\]]+\])/g).map((p, k) =>
                  p.startsWith('[') ? (
                    <span key={k} className="colchete">
                      {p}
                    </span>
                  ) : (
                    p
                  ),
                )}
              </span>
              {temNota && (
                <button
                  type="button"
                  onClick={() => aoAbrirNota(v)}
                  aria-label={t('biblia.abrirNota', { v })}
                  className="mx-1 inline-grid h-7 w-7 place-items-center rounded-full align-middle hover:bg-surface"
                >
                  <IconeNota />
                </button>
              )}{' '}
            </span>
          );
        })}
      </div>
    </section>
  );
}

/** Janela da anotação de um versículo (privada, fica no aparelho). */
function JanelaNota({
  rotulo,
  inicial,
  aoSalvar,
  aoFechar,
}: {
  rotulo: string;
  inicial: string;
  aoSalvar: (t: string) => void;
  aoFechar: () => void;
}) {
  const { t } = useIdioma();
  const ref = useRef<HTMLDialogElement>(null);
  const [texto, setTexto] = useState(inicial);
  useEffect(() => ref.current?.showModal(), []);
  return (
    <dialog
      ref={ref}
      onClose={aoFechar}
      aria-labelledby="titulo-nota"
      className="m-0 mt-auto w-full max-w-none rounded-t-lg border border-line bg-surface p-0 text-ink backdrop:bg-black/60 md:m-auto md:max-w-lg md:rounded-lg"
    >
      <form
        className="flex flex-col gap-4 p-6 pb-[calc(24px+env(safe-area-inset-bottom))]"
        onSubmit={(e) => {
          e.preventDefault();
          aoSalvar(texto);
          ref.current?.close();
        }}
      >
        <div className="flex items-start justify-between gap-4">
          <h2 id="titulo-nota" className="rotulo-ouro">
            {t('biblia.anotacaoDe', { rotulo })}
          </h2>
          <button
            type="button"
            onClick={() => ref.current?.close()}
            aria-label={t('comum.fechar')}
            className="-mr-2 -mt-2 grid h-11 w-11 place-items-center text-ink-muted"
          >
            <IconeFechar />
          </button>
        </div>
        <label htmlFor="texto-nota" className="text-[0.875rem] text-ink-suave">
          {t('biblia.soVoceVe')}
        </label>
        <textarea
          id="texto-nota"
          rows={4}
          autoFocus
          value={texto}
          onChange={(e) => setTexto(e.target.value)}
          className="resize-none rounded-sm border border-[#333] bg-bg p-3.5 text-ink"
        />
        <div className="flex flex-wrap gap-3">
          <button
            type="submit"
            className="min-h-11 rounded-full bg-[#F2EFE8] px-6 font-semibold text-[#0A0A0A]"
          >
            {t('biblia.salvarAnotacao')}
          </button>
          {inicial && (
            <button
              type="button"
              onClick={() => {
                aoSalvar('');
                ref.current?.close();
              }}
              className="min-h-11 px-3 text-ink-muted hover:text-ink"
            >
              {t('biblia.apagar')}
            </button>
          )}
        </div>
      </form>
    </dialog>
  );
}

/** Lista de capítulos em sequência, com âncoras e as ações do versículo. */
export function Leitor({
  capitulos,
  aoMudarCapitulo,
}: {
  capitulos: CapituloRef[];
  aoMudarCapitulo?: (rotulo: string) => void;
}) {
  const avisar = useAviso();
  const { idioma, t } = useIdioma();
  const { local } = useLeitor();
  const [livros, setLivros] = useState<Record<string, TextoLivro>>({});
  const [erro, setErro] = useState<string | null>(null);
  /** "Gn.4" -> versículos destacados. */
  const [destaques, setDestaques] = useState<Record<string, Set<number>>>({});
  const [notas, setNotas] = useState<Record<string, { texto: string }>>({});
  const [sel, setSel] = useState<{ chave: string; versos: Set<number> } | null>(null);
  const [nota, setNota] = useState<{ ab: string; cap: number; v: number } | null>(null);
  const [imagem, setImagem] = useState<TrechoImagem | null>(null);
  /** Versículo com a janela de passagens relacionadas aberta. */
  const [relacionadas, setRelacionadas] = useState<{ ab: string; cap: number; v: number } | null>(
    null,
  );
  // Etapa 5: publicações de pastores ligadas ao versículo tocado.
  const [dosPastores, setDosPastores] = useState<{
    ab: string;
    cap: number;
    v: number;
    rotulo: string;
  } | null>(null);
  const chaveCaps = capitulos
    .map((c) => `${c.ab}.${c.capitulo}${c.de ? `.${c.de}-${c.ate ?? ''}` : ''}`)
    .join('|');

  const lerDestaques = useCallback(async () => {
    if (local) {
      const m: Record<string, Set<number>> = {};
      for (const k of lerDestaquesLocais()) {
        const [ab = '', cap = '', v = ''] = k.split('.');
        (m[`${ab}.${cap}`] ??= new Set()).add(Number(v));
      }
      return setDestaques(m);
    }
    try {
      const gs = await Promise.all(capitulos.map((c) => lerGrifos(supabase(), c.ab, c.capitulo)));
      setDestaques(
        Object.fromEntries(
          capitulos.map((c, i) => [`${c.ab}.${c.capitulo}`, new Set((gs[i] ?? new Map()).keys())]),
        ),
      );
    } catch {
      /* destaques são opcionais offline */
    }
    // chaveCaps resume capitulos
  }, [chaveCaps, local]);

  const carregar = useCallback(async () => {
    setErro(null);
    try {
      const abs = [...new Set(capitulos.map((c) => c.ab))];
      const textos = await Promise.all(abs.map((ab) => carregarLivro(ab, idioma)));
      setLivros(Object.fromEntries(abs.map((ab, i) => [ab, textos[i] as TextoLivro])));
    } catch {
      setErro(navigator.onLine ? t('biblia.erroAbrirTexto') : t('biblia.erroSemInternetLivro'));
    }
    void lerDestaques();
  }, [chaveCaps, lerDestaques, idioma]);

  useEffect(() => {
    void carregar();
  }, [carregar]);

  useEffect(() => {
    const ler = () => {
      setNotas(lerNotas());
      if (local) void lerDestaques();
    };
    ler();
    return aoMudarPessoal(ler);
  }, [local, lerDestaques]);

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

  const tocar = (chave: string, v: number) =>
    setSel((s) => {
      if (!s || s.chave !== chave) return { chave, versos: new Set([v]) };
      const n = new Set(s.versos);
      if (n.has(v)) n.delete(v);
      else n.add(v);
      return n.size ? { chave, versos: n } : null;
    });

  const selInfo = () => {
    if (!sel) return null;
    const [ab = '', capStr = '0'] = sel.chave.split('.');
    const cap = Number(capStr);
    const vs = [...sel.versos].sort((a, b) => a - b);
    const texto = livros[ab]?.[cap - 1] ?? [];
    const conteudo = vs
      .map((v) => separarTituloSalmo(texto[v - 1] ?? '').texto.replace(/\[([^\]]+)\]/g, '$1'))
      .join(' ');
    return { ab, cap, vs, conteudo, rotulo: rotuloVersos(ab, cap, vs, idioma) };
  };

  const todosDestacados = !!sel && [...sel.versos].every((v) => destaques[sel.chave]?.has(v));

  async function destacar() {
    const i = selInfo();
    if (!i || !sel) return;
    const ligar = !todosDestacados;
    const antes = destaques[sel.chave] ?? new Set<number>();
    const depois = new Set(antes);
    i.vs.forEach((v) => (ligar ? depois.add(v) : depois.delete(v)));
    setDestaques((d) => ({ ...d, [sel.chave]: depois }));
    setSel(null);
    if (local)
      return alternarDestaquesLocais(
        i.vs.map((v) => chaveVerso(i.ab, i.cap, v)),
        ligar,
      );
    try {
      await grifar(supabase(), i.ab, i.cap, i.vs, ligar ? 'laranja' : null);
    } catch (e) {
      setDestaques((d) => ({ ...d, [`${i.ab}.${i.cap}`]: antes }));
      avisar(e instanceof Error ? e.message : t('biblia.erroDestacar'), 'erro');
    }
  }

  function memorizar() {
    const i = selInfo();
    if (!i) return;
    const chave =
      chaveVerso(i.ab, i.cap, i.vs[0] ?? 1) + (i.vs.length > 1 ? `-${i.vs.at(-1)}` : '');
    const ligado = alternarMemorizar({ chave, referencia: i.rotulo, texto: i.conteudo });
    avisar(ligado ? t('biblia.naListaMemorizar') : t('biblia.foraListaMemorizar'), 'sucesso');
    setSel(null);
  }

  function criarImagem() {
    const i = selInfo();
    if (!i) return;
    setSel(null);
    setImagem({ texto: i.conteudo, referencia: i.rotulo, ab: i.ab, capitulo: i.cap });
  }

  async function copiar() {
    const i = selInfo();
    if (!i) return;
    try {
      await navigator.clipboard.writeText(
        textoParaCopiar(
          i.vs.map((v) => livros[i.ab]?.[i.cap - 1]?.[v - 1] ?? ''),
          i.rotulo,
        ),
      );
      avisar(t('biblia.copiado'), 'sucesso');
    } catch {
      avisar(t('biblia.erroCopiar'), 'erro');
    }
    setSel(null);
  }

  if (erro) return <ErroComTentar mensagem={erro} aoTentar={() => void carregar()} />;
  if (!Object.keys(livros).length) return <Esqueleto linhas={12} />;

  const memorizados = new Set(lerMemorizar().map((m) => m.chave));
  const iSel = selInfo();
  const selMemorizado = iSel
    ? memorizados.has(
        chaveVerso(iSel.ab, iSel.cap, iSel.vs[0] ?? 1) +
          (iSel.vs.length > 1 ? `-${iSel.vs.at(-1)}` : ''),
      )
    : false;
  const acao = 'min-h-11 rounded-full px-3.5 text-[0.875rem] font-semibold hover:bg-surface';

  return (
    <>
      <div className="space-y-20">
        {capitulos.map(({ ab, capitulo, de, ate }) => {
          const chave = `${ab}.${capitulo}`;
          const texto = livros[ab]?.[capitulo - 1];
          if (!texto) return null;
          const comNota = new Set(
            Object.keys(notas)
              .filter((k) => k.startsWith(`${chave}.`))
              .map((k) => Number(k.split('.')[2])),
          );
          return (
            <Capitulo
              key={chave}
              ab={ab}
              capitulo={capitulo}
              texto={texto}
              {...(de ? { de } : {})}
              {...(ate ? { ate } : {})}
              destaques={destaques[chave] ?? new Set()}
              notas={comNota}
              selecionados={sel?.chave === chave ? sel.versos : new Set()}
              aoTocar={(v) => tocar(chave, v)}
              aoAbrirNota={(v) => setNota({ ab, cap: capitulo, v })}
            />
          );
        })}
      </div>

      {sel && iSel && (
        <div
          role="toolbar"
          aria-label={t('biblia.acoesPara', { rotulo: iSel.rotulo })}
          className="entra fixed inset-x-3 bottom-[calc(72px+env(safe-area-inset-bottom))] z-40 mx-auto flex max-w-fit flex-wrap items-center justify-center gap-1 rounded-[20px] border border-line bg-surface-2 p-1.5 text-ink shadow-[0_20px_40px_rgba(0,0,0,0.5)] md:bottom-6"
        >
          <span className="px-2.5 text-[0.75rem] text-ink-muted">{iSel.rotulo}</span>
          <button
            type="button"
            onClick={() => void destacar()}
            className={`${acao} ${todosDestacados ? '' : 'text-ouro'}`}
          >
            {todosDestacados ? t('biblia.tirarDestaque') : t('biblia.destacar')}
          </button>
          <button
            type="button"
            onClick={() => {
              setNota({ ab: iSel.ab, cap: iSel.cap, v: iSel.vs[0] ?? 1 });
              setSel(null);
            }}
            className={acao}
          >
            {t('biblia.anotar')}
          </button>
          <button type="button" onClick={criarImagem} className={acao}>
            {t('biblia.criarImagem')}
          </button>
          <button type="button" onClick={memorizar} className={acao}>
            {selMemorizado ? t('biblia.naoMemorizar') : t('biblia.memorizar')}
          </button>
          <button
            type="button"
            onClick={() => {
              setRelacionadas({ ab: iSel.ab, cap: iSel.cap, v: iSel.vs[0] ?? 1 });
              setSel(null);
            }}
            className={acao}
          >
            {t('biblia.relacionadas')}
          </button>
          <button
            type="button"
            onClick={() => {
              setDosPastores({
                ab: iSel.ab,
                cap: iSel.cap,
                v: iSel.vs[0] ?? 1,
                rotulo: iSel.rotulo,
              });
              setSel(null);
            }}
            className={acao}
          >
            {t('biblia.dosPastores')}
          </button>
          <button
            type="button"
            onClick={() => void copiar()}
            aria-label={t('biblia.copiarComReferencia')}
            className="grid h-11 w-11 place-items-center rounded-full hover:bg-surface"
          >
            <IconeCopiar />
          </button>
          <button
            type="button"
            onClick={() => setSel(null)}
            aria-label={t('comum.fechar')}
            className="grid h-11 w-11 place-items-center rounded-full hover:bg-surface"
          >
            <IconeFechar />
          </button>
        </div>
      )}

      {imagem && <JanelaImagem trecho={imagem} aoFechar={() => setImagem(null)} />}
      {dosPastores && (
        <DosPastoresVersiculo
          ab={dosPastores.ab}
          capitulo={dosPastores.cap}
          versiculo={dosPastores.v}
          rotulo={dosPastores.rotulo}
          aoFechar={() => setDosPastores(null)}
        />
      )}

      {nota && (
        <JanelaNota
          rotulo={rotuloVersos(nota.ab, nota.cap, [nota.v], idioma)}
          inicial={notas[chaveVerso(nota.ab, nota.cap, nota.v)]?.texto ?? ''}
          aoSalvar={(escrito) => {
            anotar(chaveVerso(nota.ab, nota.cap, nota.v), escrito);
            avisar(escrito.trim() ? t('biblia.notaSalva') : t('biblia.notaApagada'), 'sucesso');
          }}
          aoFechar={() => setNota(null)}
        />
      )}

      {relacionadas && (
        <Relacionadas
          ab={relacionadas.ab}
          capitulo={relacionadas.cap}
          versiculo={relacionadas.v}
          aoFechar={() => setRelacionadas(null)}
        />
      )}
    </>
  );
}

/** Nota e crédito do texto no idioma atual (em inglês a nota dos colchetes some: a WEB não marca acréscimos dos tradutores). */
export function NotaColchetes({ className = '' }: { className?: string }) {
  const { idioma, t } = useIdioma();
  if (idioma !== 'pt') return null;
  return <p className={className}>{t('biblia.notaColchetes')}</p>;
}
export function CreditoTexto({ className = '' }: { className?: string }) {
  const { t } = useIdioma();
  return <p className={className}>{t('biblia.creditoTexto')}</p>;
}

export const NOTA_COLCHETES =
  'Palavras entre colchetes foram acrescentadas pelos tradutores para dar sentido ao texto.';
export const CREDITO_BLIVRE =
  'Bíblia Livre (BLIVRE), Copyright Diego Santos, Mario Sérgio e Marco Teles, licença Creative Commons Atribuição 3.0 Brasil. Palavras entre colchetes foram acrescentadas pelos tradutores.';
