'use client';

import { leituraDoDia, parseReferencia, rotuloReferencia } from '@back-to-base/core';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { Carregando } from '@/components/app/Estados';
import { Ilustracao } from '@/components/app/Ilustracao';
import { TextoComReferencias } from '@/components/app/TextoComReferencias';
import {
  IconeAvancar,
  IconeFechar,
  IconeOuvir,
  IconePausar,
  IconeVoltar,
} from '@/components/app/Icones';
import { buscarDevocional } from '@/lib/devocional';
import { buscarEstudo, partesDoEstudo, type PartesEstudo } from '@/lib/estudos';
import { useLeitor } from '@/lib/leitor';
import { escolherVoz, tomDaVoz, vozSuportada } from '@/lib/voz';

interface Passo {
  nome: string;
  convite: string;
  texto?: string | undefined;
  rodape?: string | undefined;
  silencio?: boolean;
}

/** Os quatro passos, com o conteúdo do estudo do dia (nada novo é gerado). */
function montarPassos(p: PartesEstudo): Passo[] {
  const ref = p.versiculo ? parseReferencia(p.versiculo.ref) : null;
  return [
    {
      nome: 'Pausa',
      convite: 'Pare um instante. Respire devagar e lembre que Deus está aqui, agora.',
      texto: p.versiculo ? `“${p.versiculo.texto}”` : undefined,
      rodape: ref ? rotuloReferencia(ref, true) : p.versiculo?.ref,
      silencio: true,
    },
    {
      nome: 'Gratidão',
      convite:
        'Lembre de três coisas boas deste dia, grandes ou pequenas, e agradeça a Deus por cada uma delas.',
    },
    {
      nome: 'Pedido',
      convite:
        'Leve a Deus o que pesa em você e as pessoas que você carrega no coração. Comece por esta pergunta do estudo de hoje:',
      texto: p.pergunta,
    },
    {
      nome: 'Entrega',
      convite: 'Termine entregando o dia nas mãos de Deus. Ore em voz baixa:',
      texto: p.oracao,
    },
  ];
}

const SILENCIO = 60;

function Oracao() {
  const params = useSearchParams();
  const router = useRouter();
  const { estado } = useLeitor();
  const dia = Math.min(365, Math.max(1, Number(params.get('dia')) || estado?.D || 1));
  const [partes, setPartes] = useState<PartesEstudo | null>(null);
  const [i, setI] = useState(0);
  const [falando, setFalando] = useState(false);
  const [restante, setRestante] = useState<number | null>(null);
  const titulo = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    let vivo = true;
    void Promise.all([buscarEstudo('dia', dia), buscarDevocional(dia)]).then(([t, d]) => {
      if (!vivo) return;
      const p = t ? partesDoEstudo(t) : {};
      // A oração do devocional publicado tem prioridade sobre a do estudo.
      setPartes(d?.origem === 'publicado' && d.oracao ? { ...p, oracao: d.oracao } : p);
    });
    return () => {
      vivo = false;
    };
  }, [dia]);

  const calar = useCallback(() => {
    if (vozSuportada()) speechSynthesis.cancel();
    setFalando(false);
  }, []);

  // Ao trocar de passo: para a voz e o silêncio, e leva o foco ao título do passo.
  useEffect(() => {
    calar();
    setRestante(null);
    titulo.current?.focus();
  }, [i, calar]);
  useEffect(() => calar, [calar]);

  useEffect(() => {
    if (restante === null || restante <= 0) return;
    const t = setTimeout(() => setRestante((r) => (r === null ? null : r - 1)), 1000);
    return () => clearTimeout(t);
  }, [restante]);

  if (!partes) return <Carregando />;
  const passos = montarPassos(partes);
  const passo = passos[i];
  const fim = i >= passos.length;

  function ouvir() {
    if (!passo || !vozSuportada()) return;
    if (falando) return calar();
    const u = new SpeechSynthesisUtterance(
      [passo.nome, passo.convite, passo.texto?.replace(/[“”"]/g, ''), passo.rodape]
        .filter(Boolean)
        .join('. ')
        .replace(/SENHOR/g, 'Senhor'),
    );
    u.lang = 'pt-BR';
    u.voice = escolherVoz();
    u.pitch = tomDaVoz();
    u.onend = () => setFalando(false);
    u.onerror = () => setFalando(false);
    speechSynthesis.cancel();
    speechSynthesis.speak(u);
    setFalando(true);
  }

  return (
    <main className="palco min-h-[100svh] px-4 pb-16 pt-[max(env(safe-area-inset-top),24px)] sm:px-8">
      <div className="mx-auto flex min-h-[calc(100svh-140px)] max-w-xl flex-col">
        <header className="flex items-center justify-between gap-4 pr-24 md:pr-0">
          <div>
            <p className="rotulo-ouro">Oração da noite</p>
            <p className="mt-1 text-[0.8125rem] text-ink-muted">
              Dia {dia} · {leituraDoDia(dia)}
            </p>
          </div>
          <Link
            href="/hoje"
            aria-label="Sair da oração"
            className="grid h-11 w-11 shrink-0 place-items-center text-ink-muted hover:text-ink"
          >
            <IconeFechar />
          </Link>
        </header>

        {(i === 0 || fim) && (
          <Ilustracao cena="noite" className="mt-6 max-w-sm text-ink" legenda={false} />
        )}
        <ol className="mt-6 grid grid-cols-4 gap-2" aria-label="Passos da oração">
          {passos.map((p, k) => (
            <li key={p.nome} aria-current={k === i ? 'step' : undefined}>
              <span className={`block h-[2px] ${k <= i ? 'bg-ink' : 'bg-line'}`} />
              <span
                className={`mt-2 block text-[0.6875rem] ${k === i ? 'text-ink' : 'text-ink-muted'}`}
              >
                {p.nome}
              </span>
            </li>
          ))}
        </ol>

        {fim ? (
          <section className="flex flex-1 flex-col justify-center py-12">
            <h1
              ref={titulo}
              tabIndex={-1}
              className="frase text-[3.5rem] leading-none text-ink outline-none"
            >
              Amém.
            </h1>
            <span className="soleira mt-6 block w-12" aria-hidden />
            <p className="frase mt-8 text-[1.5rem] leading-snug text-ink">
              Boa noite. Amanhã a porta continua aberta.
            </p>
            <button
              type="button"
              onClick={() => router.push('/hoje')}
              className="botao-principal mt-10 self-start"
            >
              Voltar para Hoje
            </button>
          </section>
        ) : passo ? (
          <section className="flex flex-1 flex-col py-10" aria-live="polite">
            <p className="sobrelinha text-ink-muted">
              Passo {i + 1} de {passos.length}
            </p>
            <h1
              ref={titulo}
              tabIndex={-1}
              className="frase mt-3 text-[clamp(3.5rem,16vw,5rem)] leading-none text-ink outline-none"
            >
              {passo.nome}
            </h1>
            <p className="mt-8 text-[1.125rem] leading-relaxed text-ink">{passo.convite}</p>
            {passo.texto && (
              <div className="cartao mt-8 px-6 py-8 sm:px-8">
                <p className="frase whitespace-pre-line text-[1.5rem] leading-[1.45] text-ink">
                  <TextoComReferencias texto={passo.texto} />
                </p>
                {passo.rodape && (
                  <p className="mt-5 flex items-center gap-3 text-ink">
                    <span className="soleira w-8" aria-hidden />
                    {passo.rodape}
                  </p>
                )}
              </div>
            )}
            {passo.silencio && (
              <div className="mt-8">
                {restante === null ? (
                  <button
                    type="button"
                    onClick={() => setRestante(SILENCIO)}
                    className="botao-secundario text-ink"
                  >
                    Um minuto de silêncio
                  </button>
                ) : (
                  <div role="timer" aria-live="off">
                    <div className="h-[2px] bg-line">
                      <div
                        className="h-full bg-ink transition-[width] duration-1000 ease-linear"
                        style={{ width: `${((SILENCIO - restante) / SILENCIO) * 100}%` }}
                      />
                    </div>
                    <p className="mt-3 text-[0.875rem] text-ink-muted">
                      {restante > 0
                        ? `Silêncio · ${restante} s`
                        : 'Quando quiser, siga para o próximo passo.'}
                    </p>
                  </div>
                )}
              </div>
            )}
            {vozSuportada() && (
              <button
                type="button"
                onClick={ouvir}
                aria-pressed={falando}
                className="mt-8 flex min-h-11 items-center gap-2 self-start text-[0.9375rem] text-ink-muted hover:text-ink"
              >
                {falando ? <IconePausar className="h-5 w-5" /> : <IconeOuvir className="h-5 w-5" />}
                {falando ? 'Parar a voz' : 'Ouvir este passo'}
              </button>
            )}
          </section>
        ) : null}

        {!fim && (
          <nav
            aria-label="Navegar entre os passos"
            className="flex items-center justify-between gap-4 border-t border-line pt-5"
          >
            <button
              type="button"
              onClick={() => setI((k) => Math.max(0, k - 1))}
              disabled={i === 0}
              className="flex min-h-11 items-center gap-1 text-ink-muted hover:text-ink disabled:opacity-30"
            >
              <IconeVoltar /> Voltar
            </button>
            <button type="button" onClick={() => setI((k) => k + 1)} className="botao-principal">
              {i === passos.length - 1 ? 'Amém' : 'Próximo'} <IconeAvancar className="h-5 w-5" />
            </button>
          </nav>
        )}
      </div>
    </main>
  );
}

export default function PaginaOracao() {
  return (
    <Suspense fallback={<Carregando />}>
      <Oracao />
    </Suspense>
  );
}
