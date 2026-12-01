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
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useAviso } from '@/components/app/Avisos';
import { ErroComTentar } from '@/components/app/Estados';
import { EstudoPrevia } from '@/components/app/EstudoPrevia';
import { TextoComReferencias } from '@/components/app/TextoComReferencias';
import { arte, arteDoLivro } from '@/lib/arte';
import { carregarLivro } from '@/lib/biblia';
import { buscarEstudo } from '@/lib/estudos';
import { compartilharImagem, gerarImagemVersiculo } from '@/lib/imagem-compartilhar';
import { AvisoSoPortugues } from '@/components/app/AvisoSoPortugues';
import { leituraNoIdioma, numero, useIdioma, type Idioma } from '@/lib/i18n';
import { useLeitor } from '@/lib/leitor';
import { aoMudarPessoal, guardarOracao, lerRecentes, registrarRecente } from '@/lib/pessoal';
import { salvarVersiculo } from '@/lib/salvar';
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

/** O que pode ser sorteado: uma das 72 passagens (12 são temas) ou um versículo-chave dos 365 estudos. */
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
const TEMAS = PASSAGENS.filter((p) => p.set);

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

/** "todas" = Toda a Bíblia; senão, o id do tema. */
type Filtro = 'todas' | string;
const daToda = (chaves: Item[]) => [...chaves, ...PASSAGENS.filter((p) => !p.set)];

interface Versiculo {
  texto: string;
  referencia: string;
  ab: string;
  cap: number;
  v: number;
}

async function versiculoDe(p: Item, indiceRef: number, idioma: Idioma): Promise<Versiculo> {
  const ref = parseReferencia(p.refs[indiceRef] ?? p.refs[0] ?? '');
  if (!ref) throw new Error('Referência inválida');
  // O texto citado no estudo é em português; em inglês o versículo vem da KJV.
  if (p.texto && indiceRef === 0 && idioma === 'pt')
    return {
      texto: p.texto,
      referencia: rotuloReferencia(ref, true),
      ab: ref.livro.ab,
      cap: ref.capitulo,
      v: ref.versiculoInicio ?? 1,
    };
  const livro = await carregarLivro(ref.livro.ab, idioma);
  const cap = livro[ref.capitulo - 1] ?? [];
  const de = ref.versiculoInicio ?? 1;
  const ate = Math.min(ref.versiculoFim ?? cap.length, de + 2, cap.length);
  const texto = cap
    .slice(de - 1, ate)
    .map((v) => separarTituloSalmo(v).texto.replace(/\[([^\]]+)\]/g, '$1'))
    .join(' ');
  return {
    texto: ate < (ref.versiculoFim ?? cap.length) ? `${texto} …` : texto,
    referencia: rotuloReferencia({ ...ref, versiculoInicio: de, versiculoFim: ate }, true, idioma),
    ab: ref.livro.ab,
    cap: ref.capitulo,
    v: de,
  };
}

/** A análise em três blocos, tirada do estudo da passagem (ou do estudo do dia). */
interface Analise {
  contexto?: string | undefined;
  diz?: string | undefined;
  hoje?: string | undefined;
}
async function analiseDe(p: Item): Promise<Analise> {
  const estudo = p.dia ? await buscarEstudo('dia', p.dia) : await buscarEstudo('passagem', p.id);
  const secoes = estudo ? secoesEstudo(estudo) : [];
  const primeiro = (re: RegExp) =>
    secoes
      .find((s) => re.test(s.titulo))
      ?.corpo.trim()
      .split(/\n{2,}/)[0]
      ?.trim();
  const a: Analise = {
    contexto: primeiro(/contexto/i),
    diz: primeiro(/texto diz/i),
    hoje: primeiro(/aplica/i),
  };
  if (!a.diz && p.ens) a.diz = p.ens;
  if (!a.hoje && p.ap) a.hoje = p.ap;
  return a;
}

const BOTAO_CONTORNO =
  'inline-flex min-h-[52px] items-center justify-center rounded-full border border-[#3A3A3A] px-[22px] text-[0.875rem] font-semibold text-ink transition-colors hover:border-ink-muted';

export default function PassagemDoDia() {
  const avisar = useAviso();
  const { idioma, t } = useIdioma();
  const { local, pronto } = useLeitor();
  const [filtro, setFiltro] = useState<Filtro>('todas');
  const [vistas, setVistas] = useState<Set<string> | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [girando, setGirando] = useState(false);
  const [chaves, setChaves] = useState<Item[] | null>(null);
  const [atual, setAtual] = useState<{
    p: Item;
    v: Versiculo;
    indiceRef: number;
    analise: Analise;
  } | null>(null);
  const [estudoAberto, setEstudoAberto] = useState(false);
  const [oracao, setOracao] = useState('');
  const [recentes, setRecentes] = useState<string[]>([]);

  useEffect(() => {
    void carregarChaves().then(setChaves);
    const ler = () => setRecentes(lerRecentes());
    ler();
    return aoMudarPessoal(ler);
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

  const todos = useMemo(() => (chaves ? [...chaves, ...PASSAGENS] : []), [chaves]);
  const porId = useMemo(() => new Map(todos.map((i) => [i.id, i])), [todos]);

  const marcarVista = useCallback(
    (id: string) => {
      setVistas((vs) => {
        const n = new Set(vs ?? []).add(id);
        if (local) gravarVistas(n);
        return n;
      });
      registrarRecente(id);
      if (!local)
        registrarPassagemVista(supabase(), id).catch(() =>
          avisar(t('passagem.erroGuardar'), 'erro'),
        );
    },
    [local, avisar, t],
  );

  async function abrir(p: Item, indiceRef = 0, esperar = 0) {
    setGirando(true);
    setEstudoAberto(false);
    try {
      const [v, analise] = await Promise.all([
        versiculoDe(p, indiceRef, idioma),
        analiseDe(p),
        new Promise((r) => setTimeout(r, esperar)),
      ]);
      setAtual({ p, v, indiceRef, analise });
      marcarVista(p.id);
    } catch {
      avisar(t('passagem.erroAbrir'), 'erro');
    } finally {
      setGirando(false);
    }
  }

  function sortear(f: Filtro = filtro) {
    if (!vistas || !chaves || girando) return;
    if (f !== 'todas') {
      // Tema: sorteia entre as referências do tema, sem repetir a que está na tela.
      const tema = TEMAS.find((x) => x.id === f);
      if (!tema) return;
      const opcoes = tema.refs
        .map((_, i) => i)
        .filter((i) => !(atual?.p.id === tema.id && atual.indiceRef === i));
      return void abrir(tema, opcoes[Math.floor(Math.random() * opcoes.length)] ?? 0, 500);
    }
    const pool0 = daToda(chaves);
    let pool = pool0.filter((p) => !vistas.has(p.id));
    if (!pool.length) {
      pool = pool0;
      const ids = pool0.map((p) => p.id);
      const n = new Set(vistas);
      ids.forEach((id) => n.delete(id));
      setVistas(n);
      if (local) gravarVistas(n);
      else void limparPassagensVistas(supabase(), ids).catch(() => undefined);
      avisar(t('passagem.cicloRecomecou'));
    }
    void abrir(pool[Math.floor(Math.random() * pool.length)] as Item, 0, 650);
  }

  function escolherFiltro(f: Filtro) {
    setFiltro(f);
    if (f !== 'todas') sortear(f);
  }

  async function story() {
    if (!atual) return;
    try {
      const blob = await gerarImagemVersiculo({
        texto: atual.v.texto,
        referencia: atual.v.referencia,
      });
      const r = await compartilharImagem(
        blob,
        `back-to-base-${atual.p.id}.png`,
        `${atual.v.referencia} (${t('comum.siglaVersao')})`,
      );
      if (r === 'baixado') avisar(t('hoje.imagemSalva'), 'sucesso');
    } catch {
      avisar(t('hoje.erroImagem'), 'erro');
    }
  }

  const naoVistas = vistas && chaves ? todos.filter((p) => !vistas.has(p.id)).length : null;
  const img = atual ? arte(arteDoLivro(atual.v.ab, atual.v.cap)) : arte(arteDoLivro('Sl', 23));
  const rotulo = atual
    ? atual.p.set
      ? t('passagem.tema', { tema: atual.p.t })
      : atual.p.dia
        ? t('passagem.doEstudoDoDia', {
            dia: atual.p.dia,
            leitura: leituraNoIdioma(leituraDoDia(atual.p.dia), idioma),
          })
        : t('passagem.umaPassagem')
    : t('navegacao.passagemDoDia');
  const blocos = atual
    ? ([
        ['Contexto', atual.analise.contexto],
        ['O que o texto diz', atual.analise.diz],
        ['Para hoje', atual.analise.hoje],
      ].filter(([, x]) => x) as [string, string][])
    : [];
  const ctx = atual ? { ab: atual.v.ab, capitulo: atual.v.cap } : undefined;

  return (
    <main className="flex flex-col gap-7 px-5 pb-16 pt-[max(env(safe-area-inset-top),24px)] sm:px-10 md:px-14 md:pt-10">
      <header className="flex flex-wrap items-end justify-between gap-5 pr-28 md:pr-0">
        <div className="flex flex-col gap-2.5">
          <span className="rotulo-ouro text-[0.6875rem]">{t('navegacao.passagemDoDia')}</span>
          <h1 className="frase m-0 text-[clamp(2.75rem,7vw,3.5rem)] leading-[1.05] text-ink">
            {t('passagem.titulo')}
          </h1>
        </div>
        {naoVistas !== null && (
          <span className="text-[0.875rem] text-ink-muted">
            {t('passagem.aindaNaoVistas', {
              a: numero(naoVistas, idioma),
              b: numero(todos.length, idioma),
            })}
          </span>
        )}
      </header>

      <div
        role="group"
        aria-label={t('passagem.escolhaDeOnde')}
        className="-mx-5 flex gap-2.5 overflow-x-auto px-5 pb-1 sm:mx-0 sm:flex-wrap sm:px-0"
      >
        {[{ id: 'todas', t: t('passagem.todaABiblia') }, ...TEMAS].map((c) => (
          <button
            key={c.id}
            type="button"
            aria-pressed={filtro === c.id}
            onClick={() => escolherFiltro(c.id)}
            className={`min-h-11 shrink-0 rounded-full border px-[18px] text-[0.875rem] font-medium transition-colors ${filtro === c.id ? 'border-[#F2EFE8] bg-[#F2EFE8] text-[#0A0A0A]' : 'border-[#333] text-ink-suave hover:border-ink-muted'}`}
          >
            {c.t}
          </button>
        ))}
      </div>

      {erro ? (
        <ErroComTentar mensagem={erro} aoTentar={carregarVistas} />
      ) : (
        <div className="flex flex-wrap items-start gap-7">
          <article
            className="min-w-0 flex-[2_1_560px] overflow-hidden rounded-lg border border-line bg-surface"
            aria-live="polite"
            aria-busy={girando}
          >
            <div className="relative flex min-h-[420px] items-end">
              <Image
                key={img.arquivo}
                src={img.arquivo}
                alt={img.alt}
                fill
                priority
                sizes="(min-width: 1024px) 60vw, 100vw"
                className="object-cover"
                style={{ objectPosition: img.foco }}
              />
              <div
                aria-hidden
                className="absolute inset-0 bg-[linear-gradient(0deg,#141414_4%,rgb(20_20_20/0.7)_45%,rgb(20_20_20/0.1)_80%)]"
              />
              <div
                className={`relative flex flex-col gap-3.5 p-6 pt-28 transition-opacity duration-300 motion-reduce:transition-none sm:p-9 ${girando ? 'opacity-0' : 'opacity-100'}`}
              >
                {atual ? (
                  <>
                    <span className="sobrelinha self-start rounded-full bg-vinho px-3 py-1.5 text-[0.625rem] text-[#F2EFE8]">
                      {rotulo}
                    </span>
                    <p className="frase m-0 max-w-[720px] text-[clamp(2rem,5vw,2.875rem)] leading-[1.15] text-[#F2EFE8]">
                      “{atual.v.texto}”
                    </p>
                    <span className="text-[0.9375rem] text-[#D9D4CA]">{atual.v.referencia}</span>
                  </>
                ) : (
                  <p className="frase m-0 max-w-[24ch] text-[clamp(2rem,5vw,2.5rem)] leading-[1.15] text-[#F2EFE8]">
                    {t('passagem.toqueEmSortear')}
                  </p>
                )}
              </div>
            </div>

            {atual && !girando && blocos.length > 0 && (
              <div lang="pt-BR" className="grid gap-6 px-6 pb-2 pt-3 sm:px-9 lg:grid-cols-3">
                <AvisoSoPortugues className="lg:col-span-3" />
                {blocos.map(([titulo, texto]) => (
                  <section key={titulo}>
                    <h2 className="rotulo-ouro mb-2 text-[0.6875rem]">{titulo}</h2>
                    <p className="m-0 line-clamp-[8] text-[0.9375rem] leading-[1.6] text-ink-suave">
                      <TextoComReferencias texto={texto} {...(ctx ? { contexto: ctx } : {})} />
                    </p>
                  </section>
                ))}
              </div>
            )}

            <div className="flex flex-wrap gap-2.5 px-6 pb-8 pt-6 sm:px-9">
              <button
                type="button"
                onClick={() => sortear()}
                disabled={!vistas || !chaves || girando}
                className="botao-principal min-h-[52px] disabled:opacity-60"
              >
                {girando
                  ? t('passagem.sorteando')
                  : atual
                    ? t('passagem.sortearOutra')
                    : t('passagem.sortear')}
              </button>
              {atual && (
                <>
                  <Link
                    href={`/biblia?livro=${encodeURIComponent(atual.v.ab)}&cap=${atual.v.cap}&v=${atual.v.v}`}
                    className={BOTAO_CONTORNO}
                  >
                    {t('passagem.lerInteiro', { ref: atual.v.referencia.replace(/[.:]\d.*$/, '') })}
                  </Link>
                  <button
                    type="button"
                    onClick={() =>
                      void salvarVersiculo(atual.v, local).then((r) =>
                        avisar(r.mensagem, r.ok ? 'sucesso' : 'erro'),
                      )
                    }
                    className={BOTAO_CONTORNO}
                  >
                    {t('comum.salvar')}
                  </button>
                  <button type="button" onClick={() => void story()} className={BOTAO_CONTORNO}>
                    {t('passagem.criarImagemStory')}
                  </button>
                  <button
                    type="button"
                    onClick={() => setEstudoAberto((a) => !a)}
                    aria-expanded={estudoAberto}
                    className={BOTAO_CONTORNO}
                  >
                    {estudoAberto ? t('passagem.fecharEstudo') : t('passagem.lerEstudoCompleto')}
                  </button>
                </>
              )}
            </div>
            {atual && estudoAberto && (
              <div className="border-t border-line px-6 pb-9 pt-8 sm:px-9">
                {atual.p.dia ? (
                  <EstudoPrevia key={atual.p.id} dia={atual.p.dia} />
                ) : (
                  <EstudoPrevia key={atual.p.id} tipo="passagem" id={atual.p.id} />
                )}
              </div>
            )}
          </article>

          <aside className="flex min-w-0 flex-[1_1_280px] flex-col gap-5">
            <form
              className="cartao flex flex-col gap-3.5 rounded-[20px] p-6"
              onSubmit={(e) => {
                e.preventDefault();
                if (!oracao.trim()) return;
                guardarOracao(oracao, atual?.v.referencia);
                setOracao('');
                avisar(t('passagem.oracaoGuardada'), 'sucesso');
              }}
            >
              <h2 className="sobrelinha m-0 text-ink-muted">{t('passagem.suaOracao')}</h2>
              <label htmlFor="oracao" className="text-[0.875rem] text-ink-suave">
                {t('passagem.umaFrase')}
              </label>
              <textarea
                id="oracao"
                rows={4}
                value={oracao}
                onChange={(e) => setOracao(e.target.value)}
                placeholder={t('passagem.oracaoExemplo')}
                className="resize-none rounded-sm border border-[#333] bg-bg p-3.5 text-[0.9375rem] text-ink placeholder:text-ink-muted"
              />
              <button
                type="submit"
                className="min-h-11 rounded-full bg-[#F2EFE8] px-5 font-semibold text-[#0A0A0A]"
              >
                {t('passagem.guardarNoDiario')}
              </button>
              <Link
                href="/eu/diario"
                className="text-center text-[0.8125rem] text-ink-muted underline-offset-4 hover:text-ink hover:underline"
              >
                {t('passagem.verDiario')}
              </Link>
            </form>

            <div className="cartao flex flex-col gap-3.5 rounded-[20px] p-6">
              <h2 className="sobrelinha m-0 text-ink-muted">{t('passagem.vistasRecentemente')}</h2>
              {recentes.filter((id) => porId.has(id)).length === 0 ? (
                <p className="m-0 text-[0.875rem] text-ink-muted">{t('passagem.aparecemAqui')}</p>
              ) : (
                <ul className="m-0 flex list-none flex-col gap-3 p-0">
                  {recentes
                    .map((id) => porId.get(id))
                    .filter((i): i is Item => !!i)
                    .slice(0, 5)
                    .map((i) => {
                      const ref = parseReferencia(i.refs[0] ?? '');
                      const a = arte(arteDoLivro(ref?.livro.ab ?? 'Sl', ref?.capitulo ?? 1));
                      return (
                        <li key={i.id}>
                          <button
                            type="button"
                            onClick={() => void abrir(i)}
                            className="flex w-full items-center gap-3 text-left"
                          >
                            <span className="relative h-14 w-14 shrink-0 overflow-hidden rounded-sm">
                              <Image
                                src={a.arquivo}
                                alt=""
                                fill
                                sizes="56px"
                                className="object-cover"
                              />
                            </span>
                            <span className="flex min-w-0 flex-col">
                              <span className="truncate text-[0.875rem] font-semibold text-ink">
                                {ref ? rotuloReferencia(ref, true, idioma) : i.refs[0]}
                              </span>
                              <span className="truncate text-[0.8125rem] text-ink-muted">
                                {i.set
                                  ? i.t
                                  : i.dia
                                    ? t('passagem.estudoDoDiaN', { dia: i.dia })
                                    : i.t}
                              </span>
                            </span>
                          </button>
                        </li>
                      );
                    })}
                </ul>
              )}
            </div>
          </aside>
        </div>
      )}
    </main>
  );
}
