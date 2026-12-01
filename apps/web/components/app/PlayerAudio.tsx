'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { EscolhaDeVoz } from '@/components/app/EscolhaDeVoz';
import { formatarTempo, useAudio, type Faixa } from '@/lib/audio';
import { inicioDasSecoes } from '@/lib/voz';
import {
  IconeAvancar,
  IconeAvancar30,
  IconeFechar,
  IconePausar,
  IconeTocar,
  IconeVoltar,
  IconeVoltar15,
} from './Icones';

function Barra({ compacta = false }: { compacta?: boolean }) {
  const { tempo, duracao, irPara, modo, secao } = useAudio();
  const voz = modo === 'voz';
  const pct = duracao ? ((voz ? tempo + 1 : tempo) / duracao) * 100 : 0;
  if (compacta)
    return (
      <span className="absolute inset-x-0 top-0 h-[2px] bg-line" aria-hidden>
        <span className="block h-full bg-detalhe" style={{ width: `${pct}%` }} />
      </span>
    );
  return (
    <div>
      <div className="relative h-6 rounded-sm has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-4 has-[:focus-visible]:outline-[var(--focus)]">
        <div className="pointer-events-none absolute inset-x-0 top-1/2 h-[2px] -translate-y-1/2 bg-line">
          <div className="h-full bg-detalhe" style={{ width: `${pct}%` }} />
        </div>
        <span
          aria-hidden
          className="pointer-events-none absolute top-1/2 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full bg-ink"
          style={{ left: `${pct}%` }}
        />
        <input
          type="range"
          min={0}
          max={Math.max(1, voz ? duracao - 1 : Math.floor(duracao))}
          step={1}
          value={Math.floor(tempo)}
          onChange={(e) => irPara(Number(e.target.value))}
          aria-label="Posição do áudio"
          aria-valuetext={
            voz
              ? `Trecho ${tempo + 1} de ${duracao}: ${secao}`
              : `${formatarTempo(tempo)} de ${formatarTempo(duracao)}`
          }
          disabled={!duracao}
          className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
        />
      </div>
      <div className="mt-1 flex justify-between text-[0.8125rem] tabular-nums text-ink-muted">
        {voz ? (
          <>
            <span className="truncate pr-3">{secao}</span>
            <span className="shrink-0">
              {tempo + 1} de {duracao}
            </span>
          </>
        ) : (
          <>
            <span>{formatarTempo(tempo)}</span>
            <span>{duracao ? `-${formatarTempo(duracao - tempo)}` : '--:--'}</span>
          </>
        )}
      </div>
    </div>
  );
}

/** Player completo da tela Hoje: leitura dos capítulos e depois o estudo, numa faixa só. */
export function PlayerAudio({ faixa, pronta = true }: { faixa: Faixa; pronta?: boolean }) {
  const a = useAudio();
  const ativa = !!a.faixa && a.faixa.dia === faixa.dia && !!a.faixa.url === !!faixa.url;
  const voz = !faixa.url;
  const tocando = ativa && a.tocando;
  const botao =
    'grid h-12 w-12 place-items-center text-ink-muted hover:text-ink disabled:opacity-30';
  return (
    <div className="mt-4 border border-line p-4 sm:p-5">
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => (ativa ? a.alternar() : a.tocar(faixa))}
          disabled={!pronta}
          aria-label={tocando ? 'Pausar' : 'Ouvir'}
          className="grid h-14 w-14 shrink-0 place-items-center rounded-sm bg-accent text-accent-on transition-opacity hover:opacity-90 disabled:opacity-50"
        >
          {tocando ? <IconePausar /> : <IconeTocar />}
        </button>
        <div className="ml-2 min-w-0 flex-1">
          <p className="truncate font-ui font-medium text-ink">{faixa.titulo}</p>
          <p className="text-[0.8125rem] text-ink-muted" role="status">
            {!pronta
              ? 'Preparando a leitura…'
              : ativa && a.erro
                ? voz
                  ? 'A voz do aparelho parou. Toque para tentar de novo.'
                  : 'Não deu para tocar agora. Confira a internet.'
                : ativa && a.carregando
                  ? 'Carregando…'
                  : voz
                    ? 'Leitura e estudo na voz do aparelho'
                    : 'Leitura do dia e estudo'}
          </p>
        </div>
      </div>
      {ativa && (
        <div className="mt-4">
          <Barra />
          <div className="mt-2 flex items-center justify-center gap-4">
            <button
              type="button"
              onClick={() => a.pular(-15)}
              aria-label={voz ? 'Trecho anterior' : 'Voltar 15 segundos'}
              className={botao}
            >
              {voz ? <IconeVoltar /> : <IconeVoltar15 />}
            </button>
            <button
              type="button"
              onClick={a.trocarVelocidade}
              aria-label={`Velocidade ${a.velocidade}x. Tocar para mudar`}
              className="min-h-12 min-w-16 font-display text-[0.8125rem] font-semibold tracking-[0.1em] text-ink"
            >
              {String(a.velocidade).replace('.', ',')}x
            </button>
            <button
              type="button"
              onClick={() => a.pular(30)}
              aria-label={voz ? 'Próximo trecho' : 'Avançar 30 segundos'}
              className={botao}
            >
              {voz ? <IconeAvancar /> : <IconeAvancar30 />}
            </button>
          </div>
        </div>
      )}
      {voz && (
        <details className="mt-4 border-t border-line pt-3">
          <summary className="min-h-11 cursor-pointer content-center text-[0.9375rem] font-medium text-ink">
            Trocar a voz
          </summary>
          <div className="mt-3">
            <EscolhaDeVoz compacto />
            <Link
              href="/conta#t-voz"
              className="mt-3 inline-block min-h-11 content-center text-[0.875rem] text-ink-suave underline underline-offset-4"
            >
              Ver todas as vozes e como instalar outras
            </Link>
          </div>
        </details>
      )}
      {voz && pronta && faixa.trechos && (
        <Secoes faixa={faixa} atual={ativa ? (a.faixa?.trechos?.[a.tempo]?.ref ?? null) : null} />
      )}
    </div>
  );
}

/** Atalhos: começar (ou pular) direto para um capítulo ou para o estudo. */
function Secoes({ faixa, atual }: { faixa: Faixa; atual: string | null }) {
  const a = useAudio();
  const secoes = inicioDasSecoes(faixa.trechos ?? []);
  return (
    <div className="mt-4 border-t border-line pt-4">
      <p className="sobrelinha text-ink-muted">Ouvir a partir de</p>
      <div className="mt-3 flex flex-wrap gap-2">
        {secoes.map((s) => (
          <button
            key={s.ref}
            type="button"
            aria-pressed={atual === s.ref}
            onClick={() => a.tocar(faixa, s.indice)}
            className={`min-h-11 rounded-sm px-3 text-[0.875rem] font-medium transition-colors ${atual === s.ref ? 'bg-ink text-bg' : 'border border-line text-ink-muted hover:text-ink'}`}
          >
            {s.ref}
          </button>
        ))}
      </div>
    </div>
  );
}

/** Mini player: aparece nas outras telas enquanto há um áudio em andamento. */
export function MiniPlayer() {
  const a = useAudio();
  const caminho = usePathname();
  if (!a.faixa || caminho === '/hoje') return null;
  return (
    <>
      <div className="h-16" aria-hidden />
      <div
        role="region"
        aria-label="Áudio em andamento"
        className="fixed inset-x-0 bottom-[calc(61px+env(safe-area-inset-bottom))] z-30 border-t border-line bg-surface/95 backdrop-blur md:bottom-0 md:left-[264px]"
      >
        <div className="relative mx-auto flex max-w-3xl items-center gap-2 px-3 py-2">
          <Barra compacta />
          <button
            type="button"
            onClick={a.alternar}
            aria-label={a.tocando ? 'Pausar' : 'Continuar'}
            className="grid h-11 w-11 shrink-0 place-items-center text-ink"
          >
            {a.tocando ? <IconePausar /> : <IconeTocar />}
          </button>
          <Link href="/hoje" className="min-w-0 flex-1">
            <p className="truncate text-[0.9375rem] font-medium text-ink">{a.faixa.titulo}</p>
            <p className="text-[0.75rem] tabular-nums text-ink-muted">
              {a.modo === 'voz'
                ? a.secao
                : `${formatarTempo(a.tempo)} / ${a.duracao ? formatarTempo(a.duracao) : '--:--'}`}
            </p>
          </Link>
          <button
            type="button"
            onClick={() => a.pular(-15)}
            aria-label={a.modo === 'voz' ? 'Trecho anterior' : 'Voltar 15 segundos'}
            className="grid h-11 w-10 shrink-0 place-items-center text-ink-muted hover:text-ink"
          >
            {a.modo === 'voz' ? <IconeVoltar /> : <IconeVoltar15 />}
          </button>
          <button
            type="button"
            onClick={() => a.pular(30)}
            aria-label={a.modo === 'voz' ? 'Próximo trecho' : 'Avançar 30 segundos'}
            className="grid h-11 w-10 shrink-0 place-items-center text-ink-muted hover:text-ink"
          >
            {a.modo === 'voz' ? <IconeAvancar /> : <IconeAvancar30 />}
          </button>
          <button
            type="button"
            onClick={a.fechar}
            aria-label="Fechar o áudio"
            className="grid h-11 w-10 shrink-0 place-items-center text-ink-muted hover:text-ink"
          >
            <IconeFechar />
          </button>
        </div>
      </div>
    </>
  );
}
