'use client';

import {
  diaCompleto,
  diaDoPlano,
  leituraDoDia,
  marcoDoDia,
  resumoProgresso,
  separarCapId,
} from '@back-to-base/core';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useCallback, useEffect, useMemo, useState } from 'react';
import { Anotacoes } from '@/components/app/Anotacoes';
import { BotaoOuvir } from '@/components/app/BotaoOuvir';
import { ControleFonte } from '@/components/app/ControleFonte';
import { Celebracao } from '@/components/app/Celebracao';
import { Carregando } from '@/components/app/Estados';
import { Estudo } from '@/components/app/Estudo';
import { CreditoTexto, Leitor, NotaColchetes } from '@/components/app/Leitor';
import { ESTUDOS_IA } from '@/lib/config';
import { abDoLivro, leituraNoIdioma, nomeDoLivro, useIdioma, type Chave } from '@/lib/i18n';
import { buscarEstudo } from '@/lib/estudos';
import { useLeitor } from '@/lib/leitor';

type Aba = 'leitura' | 'estudo' | 'anotacoes';

function LeituraDoDia() {
  const { estado, lidos, alternar, local } = useLeitor();
  const { idioma, t } = useIdioma();
  const params = useSearchParams();
  const router = useRouter();
  const [aba, setAba] = useState<Aba>((params.get('aba') as Aba) || 'leitura');
  const [capAtual, setCapAtual] = useState('');
  const [festa, setFesta] = useState<{ titulo: string; texto?: string; duracao: number } | null>(
    null,
  );
  const aoMudarCapitulo = useCallback((r: string) => setCapAtual(r), []);
  const [temEstudo, setTemEstudo] = useState(ESTUDOS_IA);

  const D = estado?.D ?? 365;
  const dia = Math.min(365, Math.max(1, Number(params.get('dia')) || D));
  const capitulos = useMemo(
    () =>
      diaDoPlano(dia).chs.map((c) => {
        const { ab, capitulo } = separarCapId(c);
        return { ab, capitulo };
      }),
    [dia],
  );
  useEffect(() => {
    if (ESTUDOS_IA) return;
    let vivo = true;
    buscarEstudo('dia', dia)
      .then((x) => vivo && setTemEstudo(!!x))
      .catch(() => vivo && setTemEstudo(false));
    return () => {
      vivo = false;
    };
  }, [dia]);
  if (!estado) return <Carregando />;

  const lidosSet = new Set(lidos.keys());
  const feito = diaCompleto(dia, lidosSet);
  const ehAtual = dia === estado.D;

  async function marcar() {
    const antes = resumoProgresso(lidosSet);
    const ids = diaDoPlano(dia).chs;
    const ok = await alternar(ids, true);
    if (!ok) return;
    const depois = resumoProgresso(new Set([...lidosSet, ...ids]));
    const marco = marcoDoDia(dia);
    const novoLivro = Object.values(depois.porLivro).find(
      (l) => l.status === 'concluido' && antes.porLivro[l.ab]?.status !== 'concluido',
    );
    if (dia === 365 || depois.total === 1189)
      setFesta({
        titulo: t('hoje.festaBibliaCompleta'),
        texto: t('leitura.festaAno'),
        duracao: 2500,
      });
    else if (marco)
      setFesta({
        titulo: t('hoje.festaMarco', { marco: t(`hoje.marco${marco.dia}` as Chave) }),
        texto: t('leitura.fraseDiaConcluido'),
        duracao: 2200,
      });
    else if (novoLivro)
      setFesta({
        titulo: t('hoje.festaLivro', { livro: nomeDoLivro(novoLivro.ab, idioma) }),
        texto: t('leitura.fraseDiaConcluido'),
        duracao: 2000,
      });
    else
      setFesta({
        titulo: t('hoje.festaDia'),
        texto: t('hoje.festaDiaTexto'),
        duracao: 1500,
      });
  }

  const titulo =
    capAtual || `${nomeDoLivro(capitulos[0]?.ab ?? '', idioma)} ${capitulos[0]?.capitulo ?? ''}`;
  const leitura = leituraNoIdioma(leituraDoDia(dia), idioma);

  return (
    <main>
      <header className="sticky top-0 z-20 border-b border-line bg-bg/95 pt-[env(safe-area-inset-top)] backdrop-blur">
        <div className="mx-auto max-w-3xl px-4 sm:px-8">
          {/* À direita fica o avatar (44 px, fixo): reserva só o espaço dele, para o título caber em 360 px. */}
          <div
            className={`flex items-center justify-between gap-3 py-3 md:pr-0 ${local ? 'pr-28' : 'pr-[4.25rem]'}`}
          >
            <div className="min-w-0">
              <h1 className="truncate font-ui text-[1.0625rem] font-semibold text-ink">
                {aba === 'leitura' ? titulo : leitura}
              </h1>
              <p className="text-[0.8125rem] text-ink-muted">
                {t('comum.diaN', { n: dia })} · {leitura}
                {!ehAtual && estado.D !== null && (
                  <>
                    {' · '}
                    <Link
                      href={`/leitura?dia=${estado.D}`}
                      className="text-ink underline underline-offset-2 hover:underline"
                    >
                      {t('leitura.irParaDiaAtual')}
                    </Link>
                  </>
                )}
              </p>
            </div>
            <div className="flex shrink-0 items-center">
              <BotaoOuvir dia={dia} capitulo={titulo} />
              <ControleFonte />
            </div>
          </div>
          <div role="tablist" aria-label={t('leitura.conteudoDoDia')} className="-mb-px flex gap-1">
            {(['leitura', 'estudo', 'anotacoes'] as const)
              .filter((a) => a !== 'estudo' || temEstudo)
              .map((a) => (
                <button
                  key={a}
                  role="tab"
                  type="button"
                  aria-selected={aba === a}
                  aria-controls={`painel-${a}`}
                  tabIndex={aba === a ? 0 : -1}
                  onClick={() => setAba(a)}
                  onKeyDown={(e) => {
                    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
                    const abas = [
                      ...(e.currentTarget.parentElement?.querySelectorAll<HTMLButtonElement>(
                        '[role="tab"]',
                      ) ?? []),
                    ];
                    const i = abas.indexOf(e.currentTarget) + (e.key === 'ArrowRight' ? 1 : -1);
                    const alvo = abas[(i + abas.length) % abas.length];
                    alvo?.focus();
                    alvo?.click();
                  }}
                  className={`min-h-11 border-b-2 px-4 text-[0.9375rem] font-semibold ${aba === a ? 'border-detalhe text-ink' : 'border-transparent text-ink-muted hover:text-ink'}`}
                >
                  {a === 'leitura'
                    ? t('leitura.abaLeitura')
                    : a === 'estudo'
                      ? t('leitura.abaEstudo')
                      : t('leitura.abaAnotacoes')}
                </button>
              ))}
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-3xl px-4 py-8 sm:px-8">
        {aba === 'leitura' && (
          <div id="painel-leitura" role="tabpanel">
            {capitulos.length > 1 && (
              <nav aria-label={t('leitura.capitulosDoDia')} className="mb-8 flex flex-wrap gap-2">
                {capitulos.map((c) => (
                  <a
                    key={`${c.ab}${c.capitulo}`}
                    href={`#cap-${c.ab}-${c.capitulo}`}
                    className="min-h-11 content-center rounded-sm border border-line px-4 text-[0.8125rem] font-medium text-ink-muted hover:text-ink"
                  >
                    {abDoLivro(c.ab, idioma)} {c.capitulo}
                  </a>
                ))}
              </nav>
            )}
            <Leitor capitulos={capitulos} aoMudarCapitulo={aoMudarCapitulo} />
            <NotaColchetes className="mt-10 text-[0.8125rem] text-ink-muted" />

            <div className="mt-10 flex flex-col items-start gap-3 border-t border-line pt-8">
              {feito ? (
                <>
                  <p className="font-medium text-ink">{t('leitura.leituraMarcada', { dia })}</p>
                  <div className="flex flex-wrap gap-3">
                    {estado.D !== null && estado.D !== dia && (
                      <button
                        type="button"
                        onClick={() => router.push(`/leitura?dia=${estado.D}`)}
                        className="botao-principal"
                      >
                        {t('leitura.irParaODia', { dia: estado.D })}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setAba('estudo')}
                      className="botao-secundario text-ink"
                    >
                      {t('leitura.verOEstudo')}
                    </button>
                    <button
                      type="button"
                      onClick={() => void alternar(diaDoPlano(dia).chs, false)}
                      className="min-h-11 px-2 text-[0.9375rem] font-semibold text-ink-muted hover:text-ink"
                    >
                      {t('comum.desmarcar')}
                    </button>
                  </div>
                </>
              ) : (
                <button
                  type="button"
                  onClick={() => void marcar()}
                  className="botao-principal w-full sm:w-auto"
                >
                  {t('comum.marcarComoLido')}
                </button>
              )}
            </div>
            <section aria-labelledby="titulo-estudo" className="mt-14">
              <h2 id="titulo-estudo" className="sobrelinha mb-4 text-ink-muted">
                {t('hoje.estudoDoDia')}
              </h2>
              <Estudo tipo="dia" id={dia} gerarAoAbrir={ehAtual} />
            </section>
            <CreditoTexto className="mt-12 text-[0.75rem] leading-relaxed text-ink-muted" />
          </div>
        )}
        {aba === 'estudo' && (
          <div id="painel-estudo" role="tabpanel">
            <Estudo tipo="dia" id={dia} gerarAoAbrir={ehAtual} mostrarAusente />
          </div>
        )}
        {aba === 'anotacoes' && (
          <div id="painel-anotacoes" role="tabpanel">
            <Anotacoes dia={dia} />
          </div>
        )}
      </div>

      {festa && (
        <Celebracao
          titulo={festa.titulo}
          {...(festa.texto ? { texto: festa.texto } : {})}
          duracao={festa.duracao}
          aoFim={() => setFesta(null)}
        />
      )}
    </main>
  );
}

export default function PaginaLeitura() {
  return (
    <Suspense fallback={<Carregando />}>
      <LeituraDoDia />
    </Suspense>
  );
}
