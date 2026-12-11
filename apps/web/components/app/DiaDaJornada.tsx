'use client';

import { acharLivro, parseReferencia, secoesEstudo } from '@back-to-base/core';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { IconeCheck, IconeVoltar } from '@/components/app/Icones';
import { carregarLivro } from '@/lib/biblia';
import { buscarEstudo } from '@/lib/estudos';
import { jornadaPorId } from '@/lib/jornadas';
import {
  alternarDia,
  aoMudarJornadas,
  lerProgresso,
  liberadoAte,
  type Progresso,
} from '@/lib/progresso-jornadas';

/** "Daniel 2-3" ou "Filipenses 4.6-7" -> livro, capítulo e versículos (se houver). */
function alvo(passagem: string) {
  const r = parseReferencia(passagem);
  if (r) return { ab: r.livro.ab, cap: r.capitulo, de: r.versiculoInicio, ate: r.versiculoFim };
  const m = /^(.+?)\s+(\d+)/u.exec(passagem);
  const livro = m ? acharLivro(m[1] ?? '') : undefined;
  return livro && m ? { ab: livro.ab, cap: Number(m[2]), de: undefined, ate: undefined } : null;
}
const linkBiblia = (passagem: string) => {
  const a = alvo(passagem);
  return a
    ? `/biblia?livro=${encodeURIComponent(a.ab)}&cap=${a.cap}${a.de ? `&v=${a.de}` : ''}`
    : '/biblia';
};

function TextoDaPassagem({ passagem }: { passagem: string }) {
  const [versos, setVersos] = useState<[number, string][]>([]);
  useEffect(() => {
    const a = alvo(passagem);
    const de = a?.de;
    if (!a || !de) return setVersos([]);
    let vivo = true;
    carregarLivro(a.ab)
      .then((l) => {
        if (!vivo) return;
        const cap = l[a.cap - 1] ?? [];
        const fim = Math.min(a.ate ?? de, de + 19, cap.length);
        const out: [number, string][] = [];
        for (let v = de; v <= fim; v++)
          out.push([v, (cap[v - 1] ?? '').replace(/^〔.*?〕\s*/u, '')]);
        setVersos(out);
      })
      .catch(() => setVersos([]));
    return () => {
      vivo = false;
    };
  }, [passagem]);
  if (!versos.length) return null;
  return (
    <p className="frase m-0 text-[1.375rem] leading-relaxed text-ink">
      {versos.map(([n, t]) => (
        <span key={n}>
          <sup className="mr-1 font-ui text-[0.6875rem] not-italic text-ouro">{n}</sup>
          {t}{' '}
        </span>
      ))}
    </p>
  );
}

function EstudoCompleto({ estudo }: { estudo: string }) {
  const [aberto, setAberto] = useState(false);
  const [texto, setTexto] = useState<string | null | undefined>(undefined);
  useEffect(() => {
    if (!aberto || texto !== undefined) return;
    const m = /^dia-(\d+)$/.exec(estudo);
    void (m ? buscarEstudo('dia', Number(m[1])) : buscarEstudo('passagem', estudo)).then(setTexto);
  }, [aberto, estudo, texto]);
  return (
    <div className="border-t border-line pt-6">
      <button
        type="button"
        aria-expanded={aberto}
        onClick={() => setAberto((a) => !a)}
        className="botao-secundario"
      >
        {aberto ? 'Fechar o estudo' : 'Ler o estudo completo'}
      </button>
      {aberto &&
        (texto === undefined ? (
          <p className="mt-4 text-ink-muted">Carregando…</p>
        ) : texto === null ? (
          <p className="mt-4 text-ink-muted">Não deu para abrir o estudo agora.</p>
        ) : (
          <div className="mt-6 flex flex-col gap-6">
            {secoesEstudo(texto).map((s, i) => (
              <section key={i}>
                {s.titulo && <h3 className="rotulo-ouro m-0">{s.titulo}</h3>}
                <p className="m-0 mt-2 whitespace-pre-line leading-relaxed text-ink-suave">
                  {s.corpo}
                </p>
              </section>
            ))}
          </div>
        ))}
    </div>
  );
}

export function DiaDaJornada({ id, n }: { id: string; n: number }) {
  const j = jornadaPorId(id);
  const router = useRouter();
  const [p, setP] = useState<Progresso | null | undefined>(undefined);
  useEffect(() => {
    const ler = () => setP(lerProgresso()[id] ?? null);
    ler();
    return aoMudarJornadas(ler);
  }, [id]);
  const d = j?.dias[n - 1];
  if (!j || !d || p === undefined) return null;

  const voltar = (
    <Link
      href={`/jornadas/${j.id}`}
      className="flex min-h-11 items-center gap-1 self-start text-[0.875rem] text-ink-suave hover:text-ink"
    >
      <IconeVoltar className="h-4 w-4" /> {j.nome}
    </Link>
  );
  const ate = p && !p.concluida ? liberadoAte(j, p) : 0;
  const feito = !!p && p.concluidos.includes(n);
  if (!p || (!feito && n > ate))
    return (
      <main className="mx-auto flex max-w-2xl flex-col gap-4 px-4 pb-16 pt-[max(env(safe-area-inset-top),24px)] sm:px-10">
        {voltar}
        <div className="cartao p-7">
          <h1 className="frase m-0 text-[1.75rem] text-ink">
            {p ? 'Este dia ainda não abriu.' : 'Entre na jornada para abrir este dia.'}
          </h1>
          <p className="m-0 mt-2 text-ink-suave">
            {p
              ? 'Ele abre quando você concluir o dia anterior ou, na jornada da igreja, no dia dele.'
              : 'É grátis e você faz no seu ritmo.'}
          </p>
          <Link href={`/jornadas/${j.id}`} className="botao-principal mt-5 inline-flex">
            Ver a jornada
          </Link>
        </div>
      </main>
    );

  const jornada = j;
  const ultimo = !feito && p.concluidos.length + 1 >= jornada.duracao;
  function concluir() {
    alternarDia(jornada, n, true);
    if (ultimo) router.push(`/jornadas/${jornada.id}/concluida`);
  }
  const proximo =
    feito && n < j.duracao && (n + 1 <= ate || p.concluidos.includes(n + 1)) ? n + 1 : null;

  return (
    <main className="mx-auto flex max-w-2xl flex-col gap-8 px-4 pb-16 pt-[max(env(safe-area-inset-top),24px)] sm:px-10">
      {voltar}
      <header className="flex flex-col gap-3">
        <span className="rotulo-ouro">
          Dia {n} de {j.duracao}
        </span>
        <h1 className="frase m-0 text-[clamp(2.25rem,7vw,3.25rem)] leading-[1.05] text-ink">
          {d.titulo}
        </h1>
      </header>

      <section aria-labelledby="t-passagem" className="cartao flex flex-col gap-4 p-6 sm:p-7">
        <h2 id="t-passagem" className="rotulo-ouro m-0">
          Passagem
        </h2>
        <TextoDaPassagem passagem={d.passagem} />
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <Link href={linkBiblia(d.passagem)} className="botao-secundario">
            Ler {d.passagem}
          </Link>
          {d.outras.map((o) => (
            <Link
              key={o}
              href={linkBiblia(o)}
              className="min-h-11 content-center text-[0.9375rem] text-ink-suave underline underline-offset-4 hover:text-ink"
            >
              {o}
            </Link>
          ))}
        </div>
      </section>

      {d.audio && (
        <audio controls preload="none" src={d.audio} className="w-full">
          <track kind="captions" />
        </audio>
      )}

      <section aria-labelledby="t-reflexao">
        <h2 id="t-reflexao" className="rotulo-ouro m-0">
          Reflexão
        </h2>
        <p className="m-0 mt-3 whitespace-pre-line text-[1.0625rem] leading-relaxed text-ink">
          {d.reflexao}
        </p>
      </section>

      <section aria-labelledby="t-pergunta" className="border-l-2 border-[var(--btb-gold)] pl-5">
        <h2 id="t-pergunta" className="rotulo-ouro m-0">
          Pergunta
        </h2>
        <p className="frase m-0 mt-2 text-[1.5rem] leading-snug text-ink">{d.pergunta}</p>
      </section>

      <section aria-labelledby="t-oracao" className="cartao p-6 sm:p-7">
        <h2 id="t-oracao" className="rotulo-ouro m-0">
          Oração
        </h2>
        <p className="frase m-0 mt-3 whitespace-pre-line text-[1.3125rem] leading-relaxed text-ink">
          {d.oracao}
        </p>
      </section>

      <div className="flex flex-wrap items-center gap-3">
        {feito ? (
          <>
            <span className="inline-flex min-h-[52px] items-center gap-2 rounded-full border border-[var(--btb-gold)] px-5 font-semibold text-ink">
              <IconeCheck className="h-4 w-4" /> Dia concluído
            </span>
            {proximo ? (
              <Link href={`/jornadas/${j.id}/dia/${proximo}`} className="botao-principal">
                Ir para o dia {proximo}
              </Link>
            ) : (
              <Link href="/hoje" className="botao-secundario">
                Voltar para Hoje
              </Link>
            )}
          </>
        ) : (
          <button type="button" onClick={concluir} className="botao-principal">
            Marcar como concluído
          </button>
        )}
      </div>

      {d.estudo && <EstudoCompleto estudo={d.estudo} />}
    </main>
  );
}
