'use client';

import { CabecalhoArte } from '@/components/app/HeroArte';
import { listarGrifos } from '@back-to-base/api';
import { livroPorAb } from '@back-to-base/core';
import { livros as todosLivros } from '@back-to-base/data';
import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { carregarLivro } from '@/lib/biblia';
import { useLeitor } from '@/lib/leitor';
import {
  alternarDestaquesLocais,
  alternarMemorizar,
  anotar,
  aoMudarPessoal,
  lerDestaquesLocais,
  lerMemorizar,
  lerNotas,
  lerSalvos,
  memorizarParaRevisar,
  type Memorizar,
} from '@/lib/pessoal';
import { supabase } from '@/lib/supabase';

type Aba = 'destaques' | 'anotacoes' | 'memorizar';
const ABAS: { id: Aba; rotulo: string }[] = [
  { id: 'destaques', rotulo: 'Destaques' },
  { id: 'anotacoes', rotulo: 'Anotações' },
  { id: 'memorizar', rotulo: 'Memorizar' },
];

interface Item {
  chave: string;
  ab: string;
  cap: number;
  v: number;
  em?: string;
  texto?: string | undefined;
  nota?: string;
}

const separar = (chave: string) => {
  const [ab = '', cap = '1', v = '1'] = chave.split('.');
  return { ab, cap: Number(cap), v: Number(v) };
};
/** "Gn.4.4" -> link da Bíblia no versículo. */
const link = (i: { ab: string; cap: number; v: number }) =>
  `/biblia?livro=${encodeURIComponent(i.ab)}&cap=${i.cap}&v=${i.v}`;
const nomeRef = (i: { ab: string; cap: number; v: number }) =>
  `${livroPorAb(i.ab)?.nome ?? i.ab} ${i.cap}.${i.v}`;
const DATA = new Intl.DateTimeFormat('pt-BR', { day: 'numeric', month: 'short', year: 'numeric' });
const sem = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

/** Texto de cada versículo (carrega só os livros que aparecem). */
async function comTexto(itens: Item[]): Promise<Item[]> {
  const livros = new Map<string, string[][]>();
  await Promise.all(
    [...new Set(itens.map((i) => i.ab))].map(async (ab) => {
      try {
        livros.set(ab, await carregarLivro(ab));
      } catch {
        /* sem internet e livro não baixado: mostra só a referência */
      }
    }),
  );
  return itens.map((i) => ({
    ...i,
    texto: i.texto ?? livros.get(i.ab)?.[i.cap - 1]?.[i.v - 1]?.replace(/^〔.*?〕\s*/u, ''),
  }));
}

export default function DestaquesEAnotacoes() {
  const { pronto, local } = useLeitor();
  const [aba, setAba] = useState<Aba>('destaques');
  const [busca, setBusca] = useState('');
  const [livro, setLivro] = useState('');
  const [destaques, setDestaques] = useState<Item[]>([]);
  const [notas, setNotas] = useState<Item[]>([]);
  const [memo, setMemo] = useState<Memorizar[]>([]);
  const [salvos, setSalvos] = useState<string[]>([]);
  const [aRevisar, setARevisar] = useState(0);
  const [versao, setVersao] = useState(0);

  useEffect(() => {
    const h = window.location.hash.slice(1);
    if (h === 'anotacoes' || h === 'memorizar') setAba(h);
    return aoMudarPessoal(() => setVersao((n) => n + 1));
  }, []);

  useEffect(() => {
    if (!pronto) return;
    let vivo = true;
    void (async () => {
      const brutos: Item[] = local
        ? lerDestaquesLocais().map((c) => ({ chave: c, ...separar(c) }))
        : await listarGrifos(supabase())
            .then((g) =>
              g.map((x) => ({
                chave: `${x.livro}.${x.capitulo}.${x.versiculo}`,
                ab: x.livro,
                cap: x.capitulo,
                v: x.versiculo,
                em: x.criado_em,
              })),
            )
            .catch(() => []);
      const n = Object.entries(lerNotas())
        .sort((a, b) => b[1].em.localeCompare(a[1].em))
        .map(([c, x]) => ({ chave: c, ...separar(c), em: x.em, nota: x.texto }));
      const [d, nt] = await Promise.all([comTexto(brutos), comTexto(n)]);
      if (!vivo) return;
      setDestaques(d);
      setNotas(nt);
      setMemo(lerMemorizar());
      setSalvos(lerSalvos());
      setARevisar(memorizarParaRevisar().length);
    })();
    return () => {
      vivo = false;
    };
  }, [pronto, local, versao]);

  const itensDaAba: Item[] =
    aba === 'destaques'
      ? destaques
      : aba === 'anotacoes'
        ? notas
        : memo.map((m) => ({ chave: m.chave, ...separar(m.chave), em: m.em, texto: m.texto }));

  // Livros presentes na aba, na ordem da Bíblia.
  const livrosDaAba = useMemo(() => {
    const tem = new Set(itensDaAba.map((i) => i.ab));
    return todosLivros.filter((l) => tem.has(l.ab));
  }, [itensDaAba]);

  const filtrados = itensDaAba.filter((i) => {
    if (livro && i.ab !== livro) return false;
    if (!busca.trim()) return true;
    const alvo = sem(`${nomeRef(i)} ${i.texto ?? ''} ${i.nota ?? ''}`);
    return sem(busca)
      .split(/\s+/)
      .every((p) => alvo.includes(p));
  });

  function trocar(a: Aba) {
    setAba(a);
    setLivro('');
    history.replaceState(null, '', `#${a}`);
  }

  const vazioTexto: Record<Aba, string> = {
    destaques:
      'Na Bíblia, toque num versículo e escolha Destacar. Ele aparece aqui com fundo dourado.',
    anotacoes: 'Na Bíblia, toque num versículo e escolha Anotar para guardar o que Deus falou.',
    memorizar: 'Na Bíblia, toque num versículo e escolha Memorizar. Ele vira um cartão de revisão.',
  };

  return (
    <main>
      <CabecalhoArte
        arte="destaques"
        rotulo="Eu"
        titulo="Destaques e anotações"
        texto={
          local
            ? 'Tudo fica neste aparelho e é só seu. Quando entrar com seu e-mail, vai junto para a sua conta.'
            : 'Tudo aqui é privado: só você vê. Fica guardado na sua conta.'
        }
      />
      <div className="mx-auto max-w-3xl px-4 pb-16 sm:px-10">
        <div
          role="tablist"
          aria-label="O que mostrar"
          className="mt-8 flex gap-1 border-b border-line"
        >
          {ABAS.map((a) => {
            const qtd =
              a.id === 'destaques'
                ? destaques.length
                : a.id === 'anotacoes'
                  ? notas.length
                  : memo.length;
            return (
              <button
                key={a.id}
                type="button"
                role="tab"
                id={`aba-${a.id}`}
                aria-selected={aba === a.id}
                aria-controls="painel"
                onClick={() => trocar(a.id)}
                className={`-mb-px min-h-12 border-b-2 px-3 text-[0.9375rem] font-semibold sm:px-4 ${
                  aba === a.id
                    ? 'border-[var(--btb-gold)] text-ink'
                    : 'border-transparent text-ink-muted hover:text-ink'
                }`}
              >
                {a.rotulo}
                {qtd > 0 && <span className="ml-1.5 font-normal text-ink-muted">{qtd}</span>}
              </button>
            );
          })}
        </div>

        <div id="painel" role="tabpanel" aria-labelledby={`aba-${aba}`} className="mt-6">
          {aba === 'memorizar' && memo.length > 0 && (
            <div className="cartao mb-6 flex flex-wrap items-center justify-between gap-4 p-5">
              <p className="text-ink">
                {aRevisar
                  ? `${aRevisar} ${aRevisar === 1 ? 'cartão para revisar' : 'cartões para revisar'} hoje.`
                  : 'Nenhum cartão para hoje. Volte amanhã.'}
                <span className="block text-[0.8125rem] text-ink-muted">
                  Cada acerto empurra a próxima revisão: 1, 3, 7 e 14 dias.
                </span>
              </p>
              {aRevisar > 0 && (
                <Link href="/eu/memorizar" className="botao-principal">
                  Revisar agora
                </Link>
              )}
            </div>
          )}

          {itensDaAba.length > 0 && (
            <div className="flex flex-col gap-3 sm:flex-row">
              <label className="relative flex-1">
                <span className="sr-only">Buscar</span>
                <input
                  type="search"
                  value={busca}
                  onChange={(e) => setBusca(e.target.value)}
                  placeholder="Buscar por palavra ou referência"
                  className="min-h-12 w-full rounded-sm border border-line bg-surface px-4 text-ink placeholder:text-ink-muted"
                />
              </label>
              <label>
                <span className="sr-only">Filtrar por livro</span>
                <select
                  value={livro}
                  onChange={(e) => setLivro(e.target.value)}
                  className="min-h-12 w-full rounded-sm border border-line bg-surface px-4 text-ink sm:w-56"
                >
                  <option value="">Todos os livros</option>
                  {livrosDaAba.map((l) => (
                    <option key={l.ab} value={l.ab}>
                      {l.nome}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          )}

          {!pronto ? (
            <p className="mt-8 text-ink-muted">Carregando…</p>
          ) : itensDaAba.length === 0 ? (
            <p className="mt-8 max-w-prose text-ink-muted">{vazioTexto[aba]}</p>
          ) : filtrados.length === 0 ? (
            <p className="mt-8 text-ink-muted">Nada encontrado com esse filtro.</p>
          ) : (
            <ul className="mt-6 flex flex-col gap-4">
              {filtrados.map((i) => (
                <li key={i.chave} className="cartao p-5 sm:p-6">
                  <Link href={link(i)} className="group block">
                    <span className="sobrelinha text-[var(--btb-gold)] group-hover:underline">
                      {nomeRef(i)}
                    </span>
                    {i.texto && (
                      <span
                        className={`mt-2 block leading-relaxed text-ink ${
                          aba === 'destaques'
                            ? 'decoration-[var(--btb-gold)] decoration-1 underline-offset-4'
                            : ''
                        }`}
                      >
                        {aba === 'destaques' ? (
                          <mark className="rounded-[3px] bg-[rgba(212,168,87,0.22)] px-0.5 text-inherit underline decoration-[var(--btb-gold)] underline-offset-4">
                            {i.texto}
                          </mark>
                        ) : (
                          i.texto
                        )}
                      </span>
                    )}
                    {i.nota && (
                      <span className="mt-3 block whitespace-pre-line border-l-2 border-[var(--btb-gold)] pl-3 text-ink-suave">
                        {i.nota}
                      </span>
                    )}
                  </Link>
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-3 text-[0.8125rem] text-ink-muted">
                    <span>{i.em ? DATA.format(new Date(i.em)) : ''}</span>
                    {aba === 'memorizar' && (
                      <button
                        type="button"
                        onClick={() => {
                          const m = memo.find((x) => x.chave === i.chave);
                          if (m) alternarMemorizar(m);
                        }}
                        className="min-h-11 hover:text-ink"
                      >
                        Tirar da lista
                      </button>
                    )}
                    {aba === 'anotacoes' && (
                      <button
                        type="button"
                        onClick={() => {
                          if (confirm('Apagar esta anotação?')) anotar(i.chave, '');
                        }}
                        className="min-h-11 hover:text-ink"
                      >
                        Apagar
                      </button>
                    )}
                    {aba === 'destaques' && local && (
                      <button
                        type="button"
                        onClick={() => alternarDestaquesLocais([i.chave], false)}
                        className="min-h-11 hover:text-ink"
                      >
                        Tirar destaque
                      </button>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          )}

          {aba === 'destaques' && salvos.length > 0 && (
            <section className="mt-12">
              <h2 className="rotulo-ouro">Salvos da Passagem do dia</h2>
              <ul className="mt-4 flex flex-wrap gap-2">
                {salvos.map((s) => (
                  <li
                    key={s}
                    className="rounded-full border border-line px-4 py-2 text-[0.9375rem] text-ink-suave"
                  >
                    {s}
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      </div>
    </main>
  );
}
