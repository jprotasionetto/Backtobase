'use client';

import {
  dataPrevista,
  diaCompleto,
  diaDoPlano,
  formatarDataCurta,
  formatarNumero,
  livroPorAb,
  parseReferencia,
  rotuloReferencia,
  separarCapId,
} from '@back-to-base/core';
import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { Anel } from '@/components/app/Anel';
import { AudioDia } from '@/components/app/AudioDia';
import { useAviso } from '@/components/app/Avisos';
import { Celebracao } from '@/components/app/Celebracao';
import { Carregando } from '@/components/app/Estados';
import { IconeAvancar, IconeCheck, IconeTocar, IconeVoltar } from '@/components/app/Icones';
import { arte, ARTE, arteDoLivro, arteDoTopo, ehNovoTestamento, LIVROS, MARCOS } from '@/lib/arte';
import { useAudio } from '@/lib/audio';
import { buscarEstudo, partesDoEstudo } from '@/lib/estudos';
import { useFaixaDoDia } from '@/lib/faixa-dia';
import { compartilharImagem, gerarImagemVersiculo } from '@/lib/imagem-compartilhar';
import { useLeitor } from '@/lib/leitor';
import { DevocionalDoDia } from '@/components/app/DevocionalDoDia';
import { DosPastoresHoje } from '@/components/app/DosPastores';
import { JornadasAtivas } from '@/components/app/JornadasAtivas';
import { SalmoEProverbioDoDia } from '@/components/app/SalmoEProverbio';
import { useMarcarDia } from '@/lib/marcar-dia';
import { minutosDeFala, semanaAtual, useMinutosLeitura } from '@/lib/tempo';

const DATA = new Intl.DateTimeFormat('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' });
const MES_ANO = new Intl.DateTimeFormat('pt-BR', { month: 'long', year: 'numeric' });
const maiuscula = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** Trechos do dia agrupados por livro. */
function trechosDoDia(dia: number, lidos: ReadonlyMap<string, string>) {
  const grupos: { ab: string; caps: number[] }[] = [];
  for (const c of diaDoPlano(dia).chs.map(separarCapId)) {
    const g = grupos.at(-1);
    if (g && g.ab === c.ab) g.caps.push(c.capitulo);
    else grupos.push({ ab: c.ab, caps: [c.capitulo] });
  }
  return grupos.map((g) => {
    const n = g.caps.length;
    return {
      ab: g.ab,
      livro: livroPorAb(g.ab)?.nome ?? g.ab,
      caps:
        n === 1
          ? `Capítulo ${g.caps[0]}`
          : n === 2
            ? `Capítulos ${g.caps[0]} e ${g.caps[1]}`
            : `Capítulos ${g.caps[0]} a ${g.caps.at(-1)}`,
      ancora: `cap-${g.ab}-${g.caps[0]}`,
      primeiro: g.caps[0] ?? 1,
      lido: g.caps.every((c) => lidos.has(`${g.ab}.${c}`)),
    };
  });
}

/** Em que dia do plano um capítulo é lido. */
function diaDoCapitulo(id: string): number | null {
  for (let d = 1; d <= 365; d++)
    if ((diaDoPlano(d).chs as readonly string[]).includes(id)) return d;
  return null;
}

function IconeCadeado({ className = '' }: { className?: string }) {
  return (
    <svg
      aria-hidden
      width="12"
      height="12"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      className={className}
    >
      <rect x="5" y="11" width="14" height="10" rx="2" />
      <path d="M8 11V8a4 4 0 0 1 8 0v3" />
    </svg>
  );
}

/** Versículo do dia: o primeiro versículo-chave do estudo, sobre a pintura de Tanner. */
function VersiculoDoDia({ dia }: { dia: number }) {
  const avisar = useAviso();
  const { local } = useLeitor();
  const [v, setV] = useState<{
    texto: string;
    referencia: string;
    ab: string;
    cap: number;
    n: number;
  } | null>(null);
  useEffect(() => {
    let vivo = true;
    setV(null);
    void buscarEstudo('dia', dia).then((t) => {
      const p = t ? partesDoEstudo(t).versiculo : undefined;
      const ref = p ? parseReferencia(p.ref) : null;
      if (vivo && p && ref)
        setV({
          texto: p.texto,
          referencia: rotuloReferencia(ref, true),
          ab: ref.livro.ab,
          cap: ref.capitulo,
          n: ref.versiculoInicio ?? 1,
        });
    });
    return () => {
      vivo = false;
    };
  }, [dia]);
  if (!v) return null;
  const fundo = ARTE.tumulo;

  async function compartilhar() {
    if (!v) return;
    try {
      const r = await compartilharImagem(
        await gerarImagemVersiculo(v),
        `back-to-base-dia-${dia}.png`,
        `${v.referencia} (BLIVRE)`,
      );
      if (r === 'baixado') avisar('Imagem salva no aparelho.', 'sucesso');
    } catch {
      avisar('Não deu para gerar a imagem agora.', 'erro');
    }
  }
  async function salvar() {
    if (!v) return;
    if (local) {
      try {
        const salvos = JSON.parse(localStorage.getItem('bb-salvos') ?? '[]') as string[];
        if (!salvos.includes(v.referencia))
          localStorage.setItem('bb-salvos', JSON.stringify([...salvos, v.referencia]));
      } catch {
        /* sem armazenamento */
      }
      return avisar('Versículo salvo neste aparelho. Entre para grifar na sua Bíblia.', 'sucesso');
    }
    try {
      const { grifar } = await import('@back-to-base/api');
      const { supabase } = await import('@/lib/supabase');
      await grifar(supabase(), v.ab, v.cap, [v.n], 'laranja');
      avisar('Versículo grifado em vinho na sua Bíblia.', 'sucesso');
    } catch {
      avisar('Não deu para salvar agora.', 'erro');
    }
  }

  return (
    <section
      aria-labelledby="t-versiculo"
      className="relative mt-14 flex min-h-[380px] items-center overflow-hidden rounded-xl md:mx-0"
    >
      <Image
        src={fundo.arquivo}
        alt={fundo.alt}
        fill
        sizes="(min-width: 1024px) 900px, 100vw"
        className="object-cover"
        style={{ objectPosition: fundo.foco }}
      />
      <div
        aria-hidden
        className="absolute inset-0 bg-[linear-gradient(0deg,rgb(10_10_10/0.95)_0%,rgb(10_10_10/0.85)_60%,rgb(10_10_10/0.4)_100%)] md:bg-[linear-gradient(270deg,rgb(10_10_10/0.94)_0%,rgb(10_10_10/0.8)_50%,rgb(10_10_10/0.25)_100%)]"
      />
      <div className="relative ml-auto flex max-w-[560px] flex-col gap-4 p-7 pb-14 sm:p-14 sm:pb-16">
        <h2 id="t-versiculo" className="rotulo-ouro">
          Versículo do dia
        </h2>
        <p className="frase text-[clamp(1.9rem,5vw,2.75rem)] leading-[1.15] text-[#F2EFE8]">
          “{v.texto}”
        </p>
        <p className="text-[0.9375rem] text-[#D9D4CA]">{v.referencia}</p>
        <div className="mt-2 flex flex-wrap gap-2.5">
          <button
            type="button"
            onClick={() => void compartilhar()}
            className="botao-secundario min-h-11 text-[#F2EFE8]"
          >
            Compartilhar
          </button>
          <button
            type="button"
            onClick={() => void salvar()}
            className="botao-secundario min-h-11 text-[#F2EFE8]"
          >
            Salvar
          </button>
        </div>
      </div>
    </section>
  );
}

export default function Hoje() {
  const { estado, perfil, lidos, local } = useLeitor();
  const { marcar, desmarcar, festa, fecharFesta } = useMarcarDia();
  const audio = useAudio();
  const [deslocamento, setDeslocamento] = useState(0);
  const D = estado?.D ?? null;
  const dia = Math.min(365, Math.max(1, (D ?? 1) + deslocamento));
  const chs = useMemo(() => diaDoPlano(dia).chs, [dia]);
  const minutos = useMinutosLeitura(chs);
  const { faixa, pronta } = useFaixaDoDia(dia);
  if (!estado || !perfil?.data_inicio) return <Carregando />;

  const p = estado.progresso;
  const feito = diaCompleto(dia, new Set(lidos.keys()));
  const trechos = trechosDoDia(dia, lidos);
  const atual = deslocamento === 0;
  const livrosDia = trechos.map((t) => t.ab);
  const idArte = arteDoTopo(livrosDia, chs);
  const arteTopo = arte(idArte);
  const titulo = LIVROS[livrosDia[0] ?? '']?.titulo ?? 'Volte à base.';
  const frase = `${maiuscula(trechos.map((t) => `${LIVROS[t.ab]?.tema ?? 'a leitura'} em ${t.livro}`).join(' e '))}. ${dia === 1 ? 'O começo de tudo, no primeiro dia do seu ano na Palavra.' : `Dia ${dia} do seu ano na Palavra.`}`;
  const caracteresFala = faixa?.trechos?.reduce((s, t) => s + t.texto.length, 0) ?? 0;
  const ativa = !!audio.faixa && audio.faixa.dia === dia;
  const semana = semanaAtual(lidos);
  const lidasSemana = semana.filter((s) => s.lido).length;
  const fim = dataPrevista(perfil.data_inicio, 365);

  if (D === null)
    return (
      <main className="px-4 pb-16 pt-[max(env(safe-area-inset-top),28px)] sm:px-10">
        <p className="rotulo-ouro">Bíblia completa</p>
        <h1 className="frase mt-4 text-[clamp(3rem,10vw,5.5rem)] leading-[0.95] text-ink">
          Você leu a Bíblia inteira.
        </h1>
        <p className="mt-6 max-w-[48ch] text-ink-suave">
          Um ano voltando à base, um dia de cada vez. Para a próxima volta, que tal um plano
          cronológico ou o M’Cheyne?
        </p>
      </main>
    );

  return (
    <main className="pb-16">
      {/* ===== Topo: a pintura do dia */}
      <section
        aria-labelledby="t-dia"
        className="relative flex min-h-[560px] items-end overflow-hidden md:min-h-[640px]"
      >
        <Image
          key={idArte}
          src={arteTopo.arquivo}
          alt={arteTopo.alt}
          fill
          priority
          sizes="(min-width: 768px) calc(100vw - 260px), 100vw"
          className="object-cover"
          style={{ objectPosition: arteTopo.foco }}
        />
        <div
          aria-hidden
          className="absolute inset-0 hidden bg-[linear-gradient(90deg,rgb(10_10_10/0.96)_0%,rgb(10_10_10/0.82)_40%,rgb(10_10_10/0.2)_75%,rgb(10_10_10/0.05)_100%)] md:block"
        />
        <div
          aria-hidden
          className="absolute inset-0 bg-[linear-gradient(0deg,#0a0a0a_0%,rgb(10_10_10/0.9)_45%,rgb(10_10_10/0.35)_70%,rgb(10_10_10/0.1)_100%)] md:bg-[linear-gradient(0deg,#0a0a0a_0%,rgb(10_10_10/0.55)_35%,rgb(10_10_10/0)_60%)]"
        />
        <div aria-hidden className="grao absolute inset-0" />

        <div className="relative flex w-full flex-wrap items-end justify-between gap-8 px-5 pb-12 pt-56 sm:px-10 md:px-16 md:pb-16 md:pt-24">
          <div className="entra flex max-w-[600px] flex-col gap-5">
            <p className="rotulo-ouro">
              {atual ? `Hoje · ${DATA.format(new Date())}` : `Dia ${dia} do plano`}
            </p>
            <h1
              id="t-dia"
              className="frase m-0 text-[clamp(3.25rem,11vw,5.5rem)] leading-[0.95] text-[#F2EFE8]"
            >
              {titulo}
            </h1>
            <p className="m-0 text-[1.0625rem] leading-relaxed text-[#D9D4CA] md:text-[1.125rem]">
              {frase}
            </p>
            <div className="mt-2 flex flex-wrap gap-3">
              <Link href={`/leitura?dia=${dia}`} className="botao-principal">
                {feito ? 'Ler de novo' : 'Começar leitura'} <IconeAvancar className="h-4 w-4" />
              </Link>
              {faixa && (
                <button
                  type="button"
                  disabled={!pronta}
                  onClick={() => (ativa ? audio.alternar() : audio.tocar(faixa))}
                  className="botao-secundario text-[#F2EFE8] disabled:opacity-60"
                >
                  <IconeTocar className="h-4 w-4" />
                  {ativa && audio.tocando
                    ? 'Pausar'
                    : caracteresFala
                      ? `Ouvir · ${minutosDeFala(caracteresFala)} min`
                      : 'Ouvir'}
                </button>
              )}
            </div>
          </div>

          <div className="flex items-center gap-5 rounded-md border border-[rgb(242_239_232/0.14)] bg-[rgb(10_10_10/0.6)] px-6 py-5 backdrop-blur-sm">
            <Anel fracao={p.total / 1189} numero={dia} />
            <div className="flex flex-col gap-1">
              <span className="sobrelinha text-[#B9B4AA]">Dia</span>
              <span className="frase text-[1.875rem] leading-none text-[#F2EFE8]">
                {dia} de 365
              </span>
              <span className="text-[0.8125rem] text-[#B9B4AA]">
                {chs.length} capítulos · {p.percentualTexto} da Bíblia lida
              </span>
            </div>
          </div>
        </div>
      </section>

      <div className="px-5 sm:px-10 md:px-16">
        {/* ===== Outros dias */}
        <nav
          aria-label="Outros dias do plano"
          className="flex items-center justify-between gap-2 border-b border-line py-2"
        >
          <button
            type="button"
            aria-label="Dia anterior"
            disabled={dia <= 1}
            onClick={() => setDeslocamento((d) => d - 1)}
            className="grid h-11 w-11 place-items-center rounded-full text-ink-muted hover:text-ink disabled:opacity-30"
          >
            <IconeVoltar />
          </button>
          <p className="text-center text-[0.8125rem] text-ink-muted">
            Previsto para {formatarDataCurta(dataPrevista(perfil.data_inicio, dia))}
            {!atual && (
              <>
                {' · '}
                <button
                  type="button"
                  onClick={() => setDeslocamento(0)}
                  className="min-h-11 text-ink underline underline-offset-4"
                >
                  voltar ao dia {D}
                </button>
              </>
            )}
          </p>
          <button
            type="button"
            aria-label="Próximo dia"
            disabled={dia >= 365}
            onClick={() => setDeslocamento((d) => d + 1)}
            className="grid h-11 w-11 place-items-center rounded-full text-ink-muted hover:text-ink disabled:opacity-30"
          >
            <IconeAvancar />
          </button>
        </nav>

        {/* ===== Sua leitura de hoje */}
        <section aria-labelledby="t-ler" className="mt-8 flex flex-col gap-6">
          <div className="flex flex-wrap items-baseline justify-between gap-3">
            <h2 id="t-ler" className="sobrelinha text-ink">
              Sua leitura de hoje
            </h2>
            <span className="text-[0.875rem] text-ink-muted">
              Toque em um card para abrir o capítulo
            </span>
          </div>
          <div className="grid gap-6 lg:grid-cols-2">
            {trechos.map((t) => {
              const a = arte(arteDoLivro(t.ab, t.primeiro));
              const nt = ehNovoTestamento(t.ab);
              return (
                <Link
                  key={t.ancora}
                  href={`/leitura?dia=${dia}#${t.ancora}`}
                  className="group relative flex min-h-[300px] flex-col justify-end overflow-hidden rounded-lg p-7 sm:p-8"
                >
                  <Image
                    src={a.arquivo}
                    style={{ objectPosition: a.foco }}
                    alt={a.alt}
                    fill
                    sizes="(min-width: 1024px) 45vw, 100vw"
                    className="object-cover transition-transform duration-700 group-hover:scale-[1.03] motion-reduce:transition-none"
                  />
                  <div
                    aria-hidden
                    className="absolute inset-0 bg-[linear-gradient(180deg,rgb(10_10_10/0.15)_0%,rgb(10_10_10/0.92)_80%)]"
                  />
                  <span
                    className={`relative mb-auto self-start rounded-full px-3 py-1.5 font-display text-[0.625rem] font-semibold uppercase tracking-[0.2em] ${nt ? 'bg-[#F2EFE8] text-[#0A0A0A]' : 'bg-vinho text-[#F2EFE8]'}`}
                  >
                    {nt ? 'Novo Testamento' : 'Antigo Testamento'}
                  </span>
                  <span className="relative rotulo-ouro mt-10">{t.livro}</span>
                  <span className="frase relative mt-1 text-[clamp(2.25rem,7vw,2.875rem)] leading-[1.1] text-[#F2EFE8]">
                    {t.caps}
                  </span>
                  <span className="relative mt-1.5 flex items-center gap-2 text-[0.9375rem] text-[#D9D4CA]">
                    {t.lido && <IconeCheck className="h-4 w-4" />}
                    {maiuscula(LIVROS[t.ab]?.tema ?? '')}
                    {minutos[t.ab] ? ` · ${minutos[t.ab]} min` : ''}
                  </span>
                </Link>
              );
            })}
          </div>
          {feito ? (
            <div className="cartao flex flex-wrap items-center justify-between gap-4 px-6 py-5">
              <p className="flex items-center gap-3 text-ink">
                <IconeCheck className="h-5 w-5 text-ouro" /> Dia {dia} marcado como lido.
              </p>
              <button
                type="button"
                onClick={() => void desmarcar(dia)}
                className="min-h-11 text-[0.875rem] text-ink-muted underline-offset-4 hover:text-ink hover:underline"
              >
                Desmarcar
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => void marcar(dia).then((ok) => ok && setDeslocamento(0))}
              className="botao-principal w-full"
            >
              Marcar como lido
            </button>
          )}
        </section>

        {/* ===== Salmo do dia e Provérbio do dia (iguais para todos na mesma data) */}
        <SalmoEProverbioDoDia />

        {/* ===== Jornadas em andamento: o dia de cada uma, sem substituir o plano */}
        <div className="mt-14 empty:hidden">
          <JornadasAtivas titulo="Sua jornada de hoje" />
        </div>

        {/* ===== Etapa 5: plano do pastor escolhido e publicações de quem a pessoa segue */}
        <div className="mt-14 empty:hidden">
          <DosPastoresHoje />
        </div>

        {/* ===== Ouvir */}
        <section aria-labelledby="t-ouvir" className="mt-14">
          <h2 id="t-ouvir" className="sobrelinha text-ink">
            Ouvir
          </h2>
          <AudioDia dia={dia} />
        </section>

        {/* ===== Versículo do dia */}
        <VersiculoDoDia dia={dia} />

        {/* ===== Estudo do dia */}
        <section aria-labelledby="t-estudo" className="cartao mt-14 px-6 py-9 sm:px-10">
          <div className="flex items-baseline justify-between gap-4 border-b border-line pb-5">
            <h2 id="t-estudo" className="sobrelinha text-ink">
              Estudo do dia
            </h2>
            <span className="rotulo-ouro">Dia {dia}</span>
          </div>
          <div className="mt-8">
            <DevocionalDoDia dia={dia} />
          </div>
        </section>

        {/* ===== Esta semana e meta do ano */}
        <section className="mt-14 grid gap-6 lg:grid-cols-3">
          <div className="cartao flex flex-col gap-6 p-7 sm:p-8 lg:col-span-2">
            <div className="flex items-baseline justify-between gap-3">
              <h2 className="sobrelinha text-ink">Esta semana</h2>
              <span className="text-[0.875rem] text-ink-muted">{lidasSemana} de 7 leituras</span>
            </div>
            <ol className="grid grid-cols-7 gap-2 sm:gap-3">
              {semana.map((s) => (
                <li key={s.nome} className="flex flex-col items-center gap-2.5">
                  <span className="text-[0.75rem] font-semibold uppercase text-ink-muted">
                    {s.nome}
                  </span>
                  <span
                    aria-label={`${s.nome}, dia ${s.dia}${s.lido ? ', leitura marcada' : ''}${s.hoje ? ', hoje' : ''}`}
                    className={`grid h-10 w-10 place-items-center rounded-full text-[0.9375rem] font-semibold sm:h-11 sm:w-11 ${s.lido ? 'bg-[#D4A857] text-[#0A0A0A]' : s.hoje ? 'border border-ink-muted text-ink' : 'border border-line text-ink-muted'}`}
                  >
                    {s.dia}
                  </span>
                </li>
              ))}
            </ol>
          </div>
          <div className="flex flex-col justify-center gap-3 rounded-lg bg-vinho p-7 text-[#F2EFE8] sm:p-8">
            <span className="font-display text-[0.6875rem] font-semibold uppercase tracking-[0.25em] text-[#F2D9A0]">
              Meta do ano
            </span>
            <span className="frase text-[2.25rem] leading-[1.05]">
              1.189 capítulos até {MES_ANO.format(new Date(`${fim}T12:00:00`))}
            </span>
            <span className="text-[0.875rem] text-[#F2E4E8]">
              {p.total >= 1189
                ? 'Meta cumprida. Glória a Deus.'
                : `Faltam ${formatarNumero(1189 - p.total)}. Um dia de cada vez.`}
            </span>
          </div>
        </section>

        {/* ===== Marcos da jornada */}
        <section aria-labelledby="t-marcos" className="mt-14 flex flex-col gap-6">
          <h2 id="t-marcos" className="sobrelinha text-ink">
            Marcos da sua jornada
          </h2>
          <ul className="grid grid-cols-2 gap-4 sm:gap-5 lg:grid-cols-4">
            {MARCOS.map((m) => {
              const a = arte(m.arte);
              const liberado = lidos.has(m.id);
              const nome = `${livroPorAb(m.ab)?.nome ?? m.ab} ${m.cap}`;
              const diaM = diaDoCapitulo(m.id);
              const conteudo = (
                <>
                  <Image
                    src={a.arquivo}
                    style={{ objectPosition: a.foco }}
                    alt={a.alt}
                    fill
                    sizes="(min-width: 1024px) 22vw, 50vw"
                    className={`object-cover ${liberado ? '' : 'grayscale-[0.6]'}`}
                  />
                  <div
                    aria-hidden
                    className="absolute inset-0 bg-[linear-gradient(180deg,rgb(10_10_10/0.05)_30%,rgb(10_10_10/0.92)_90%)]"
                  />
                  <span className="relative font-display text-[0.625rem] font-semibold uppercase tracking-[0.22em] text-[#D4A857]">
                    {nome}
                  </span>
                  <span className="frase relative mt-1 text-[1.75rem] leading-[1.1] text-[#F2EFE8]">
                    {m.titulo}
                  </span>
                  <span className="relative mt-2 flex items-center gap-1.5 text-[0.75rem] text-[#B9B4AA]">
                    {liberado ? (
                      <>
                        <IconeCheck className="h-3.5 w-3.5" /> Liberado · abrir
                      </>
                    ) : (
                      <>
                        <IconeCadeado /> {diaM ? `Libera no dia ${diaM}` : `Libera ao ler ${nome}`}
                      </>
                    )}
                  </span>
                </>
              );
              const cls =
                'relative flex h-[260px] flex-col justify-end overflow-hidden rounded-md p-5 sm:h-[320px]';
              return (
                <li key={m.id}>
                  {liberado ? (
                    <Link
                      href={`/biblia?livro=${encodeURIComponent(m.ab)}&cap=${m.cap}`}
                      className={cls}
                    >
                      {conteudo}
                    </Link>
                  ) : (
                    <div className={cls}>{conteudo}</div>
                  )}
                </li>
              );
            })}
          </ul>
        </section>

        {/* ===== À noite */}
        <Link
          href={`/oracao?dia=${dia}`}
          className="cartao group mt-14 flex items-center justify-between gap-6 px-7 py-7 transition-colors hover:border-ink-muted"
        >
          <span>
            <span className="rotulo-ouro block">À noite</span>
            <span className="frase mt-2 block text-[2rem] leading-tight text-ink">
              Oração guiada
            </span>
            <span className="mt-2 block text-[0.9375rem] text-ink-muted">
              Pausa, gratidão, pedido e entrega. Uns cinco minutos.
            </span>
          </span>
          <IconeAvancar className="h-6 w-6 shrink-0 text-ink transition-transform group-hover:translate-x-1" />
        </Link>

        {local && (
          <p className="mt-12 text-[0.875rem] text-ink-muted">
            Seu progresso está guardado neste aparelho.{' '}
            <Link href="/entrar?voltar=/hoje" className="text-ink underline underline-offset-4">
              Entre com seu e-mail
            </Link>{' '}
            para levar para a sua conta e ler em outros aparelhos.
          </p>
        )}
      </div>

      {festa && (
        <Celebracao
          titulo={festa.titulo}
          {...(festa.texto ? { texto: festa.texto } : {})}
          duracao={festa.duracao}
          aoFim={fecharFesta}
        />
      )}
    </main>
  );
}
