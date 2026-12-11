'use client';

import { useEffect, useRef, useState } from 'react';
import { useAviso } from '@/components/app/Avisos';
import { EscolhaDeVoz } from '@/components/app/EscolhaDeVoz';
import { useAudio, VELOCIDADES, type PedidoDeAudio } from '@/lib/audio';
import { useIdioma } from '@/lib/i18n';
import {
  guardarPreferenciaVoz,
  lerPreferenciaVoz,
  usePreferenciaVoz,
  vozNaturalDesejada,
} from '@/lib/voz';
import type { VozNatural } from '@/lib/voz-natural/catalogo';
import { aquecerVoz, useVozesNaturais } from '@/lib/voz-natural/motor';
import { pctDoAviso } from '@/lib/voz-natural/preparo';
import { IconeFechar, IconePausar, IconeTocar } from './Icones';

const usarVozDoAparelho = () =>
  guardarPreferenciaVoz({ ...lerPreferenciaVoz(), motor: 'aparelho' });

/**
 * O aviso do preparo da voz natural: "Preparando a voz natural… 40%" enquanto ela chega ao
 * aparelho e, por alguns segundos, "Voz natural pronta". Fora disso, null.
 */
function useAvisoDePreparo(voz: VozNatural | null): string | null {
  const { t } = useIdioma();
  const estado = useVozesNaturais()[voz?.id ?? ''];
  const anterior = useRef<{ id: string; estado: string } | null>(null);
  const [pronta, setPronta] = useState<string | null>(null);
  useEffect(() => {
    const antes = anterior.current;
    anterior.current = voz && estado ? { id: voz.id, estado: estado.estado } : null;
    if (voz && estado?.estado === 'pronta' && antes?.id === voz.id && antes.estado === 'baixando')
      setPronta(voz.id);
  }, [voz, estado]);
  useEffect(() => {
    if (!pronta) return;
    const prazo = setTimeout(() => setPronta(null), 6000);
    return () => clearTimeout(prazo);
  }, [pronta]);
  if (!voz) return null;
  if (estado?.estado === 'baixando')
    return t('leitura.preparandoVozNatural', { pct: pctDoAviso(estado.pct) });
  if (estado?.estado === 'pronta' && pronta === voz.id) return t('leitura.vozNaturalPronta');
  return null;
}

/**
 * Aviso discreto, fora do painel, para quem está ouvindo pela voz do aparelho enquanto a voz
 * natural se prepara sozinha. A região fica sempre montada para o leitor de tela anunciar.
 */
function AvisoDePreparo({ visivel }: { visivel: boolean }) {
  const a = useAudio();
  const pref = usePreferenciaVoz();
  const ouvindo = !!a.faixa && !a.faixa.url;
  const voz = ouvindo ? vozNaturalDesejada(a.faixa?.idioma ?? 'pt', pref) : null;
  const texto = useAvisoDePreparo(voz);
  return (
    <div
      role="status"
      className="pointer-events-none fixed inset-x-0 bottom-[calc(140px+env(safe-area-inset-bottom))] z-40 flex justify-center px-4 md:bottom-24 md:left-[264px]"
    >
      {visivel && texto && (
        <span className="rounded-full border border-line bg-surface-2 px-4 py-2 text-[0.8125rem] text-ink shadow-float">
          {texto}
        </span>
      )}
    </div>
  );
}

/**
 * Painel de áudio: abre pelo MESMO botão que inicia o áudio (tela Hoje, leitura do dia e Bíblia)
 * e reúne tocar ou pausar, a velocidade e a voz. Fica montado uma vez, no layout do app.
 */
export function PainelAudio() {
  const a = useAudio();
  const avisar = useAviso();
  const { t } = useIdioma();
  const { aviso, painel, dispensarAviso } = a;

  // Com o painel fechado, o aviso da voz natural aparece como aviso curto no rodapé.
  useEffect(() => {
    if (!aviso || painel) return;
    if (aviso === 'lento')
      avisar(t('leitura.avisoLento'), 'info', {
        rotulo: t('leitura.usarVozDoAparelho'),
        fazer: usarVozDoAparelho,
      });
    else avisar(t('leitura.avisoFalhou'), 'erro');
    dispensarAviso();
  }, [aviso, painel, avisar, dispensarAviso, t]);

  return (
    <>
      <AvisoDePreparo visivel={!painel} />
      {painel && <Folha pedido={painel} />}
    </>
  );
}

function Folha({ pedido }: { pedido: PedidoDeAudio }) {
  const a = useAudio();
  const { idioma, t } = useIdioma();
  const ref = useRef<HTMLDialogElement>(null);
  const pref = usePreferenciaVoz();
  const estados = useVozesNaturais();
  const { faixa } = pedido;
  const gravado = !!faixa.url;
  const ativa = !!a.faixa && a.faixa.dia === faixa.dia && !!a.faixa.url === gravado;
  const tocando = ativa && a.tocando;
  const desejada = gravado ? null : vozNaturalDesejada(idioma, pref);
  const estado = desejada ? (estados[desejada.id]?.estado ?? 'ausente') : null;
  const avisoDePreparo = useAvisoDePreparo(desejada);

  useEffect(() => {
    const d = ref.current;
    if (d && !d.open) d.showModal();
  }, []);
  // Voz já preparada: carrega o motor enquanto a pessoa olha o painel, para o áudio começar logo.
  useEffect(() => {
    if (desejada && estado === 'pronta') aquecerVoz(desejada);
  }, [desejada, estado]);

  const tocar = () => a.tocar(faixa, ativa ? undefined : pedido.inicio);
  // 1,25 em português; 1.25 em inglês.
  const numero = (v: number) => String(v).replace('.', idioma === 'pt' ? ',' : '.');
  const principal =
    'flex min-h-14 w-full items-center justify-center gap-3 rounded-sm bg-accent px-5 font-ui text-[1rem] font-semibold text-accent-on transition-opacity hover:opacity-90 disabled:opacity-60';
  const secundario =
    'min-h-11 rounded-sm border border-line px-4 text-[0.9375rem] font-medium text-ink hover:border-ink-muted';

  return (
    <dialog
      ref={ref}
      onClose={a.fecharPainel}
      onClick={(e) => e.target === ref.current && ref.current.close()}
      aria-labelledby="titulo-painel-audio"
      className="m-0 mt-auto max-h-[92svh] w-full max-w-none overflow-y-auto rounded-t-[20px] border border-line bg-surface p-0 text-ink backdrop:bg-black/60 md:m-auto md:max-w-xl md:rounded-[20px]"
    >
      <div className="flex flex-col gap-6 p-5 md:p-7">
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <h2 id="titulo-painel-audio" className="rotulo-ouro">
              {t('leitura.painelTitulo')}
            </h2>
            <p className="mt-1 text-[0.9375rem] text-ink-suave">{faixa.titulo}</p>
          </div>
          <button
            type="button"
            onClick={() => ref.current?.close()}
            aria-label={t('comum.fechar')}
            className="-mr-2 -mt-2 grid h-11 w-11 shrink-0 place-items-center text-ink-suave"
          >
            <IconeFechar />
          </button>
        </div>

        <div className="flex flex-col gap-3">
          {tocando ? (
            <button type="button" autoFocus onClick={a.pausar} className={principal}>
              <IconePausar className="h-5 w-5" />
              {t('comum.pausar')}
            </button>
          ) : (
            <button type="button" autoFocus onClick={tocar} className={principal}>
              <IconeTocar className="h-5 w-5" />
              {t('leitura.tocar')}
            </button>
          )}
          <p className="min-h-5 text-[0.8125rem] text-ink-muted" role="status">
            {ativa && a.erro
              ? gravado
                ? t('leitura.erroTocar')
                : t('leitura.vozParou')
              : avisoDePreparo
                ? avisoDePreparo
                : ativa && a.carregando
                  ? gravado
                    ? t('comum.carregando')
                    : t('leitura.preparandoVoz')
                  : gravado
                    ? t('leitura.audioGravado')
                    : ativa && a.motor === 'aparelho'
                      ? t('leitura.naVozDoAparelho')
                      : desejada && estado === 'pronta'
                        ? t('leitura.naVozNatural', { nome: desejada.nome })
                        : ''}
          </p>
          {a.aviso && (
            <div className="flex flex-col gap-3 rounded-sm border border-detalhe p-3" role="alert">
              <p className="text-[0.9375rem] text-ink">
                {a.aviso === 'lento' ? t('leitura.avisoLento') : t('leitura.avisoFalhou')}
              </p>
              {a.aviso === 'lento' && (
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    className={secundario}
                    onClick={() => {
                      usarVozDoAparelho();
                      a.dispensarAviso();
                    }}
                  >
                    {t('leitura.usarVozDoAparelho')}
                  </button>
                  <button type="button" className={secundario} onClick={a.dispensarAviso}>
                    {t('leitura.continuarComVozNatural')}
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        <div role="group" aria-labelledby="titulo-velocidade" className="flex flex-col gap-2">
          <h3 id="titulo-velocidade" className="font-medium text-ink">
            {t('leitura.velocidadeTitulo')}
          </h3>
          <div className="flex flex-wrap gap-2">
            {VELOCIDADES.map((v) => (
              <button
                key={v}
                type="button"
                aria-pressed={a.velocidade === v}
                aria-label={t('leitura.velocidadeOpcao', { v: numero(v) })}
                onClick={() => a.definirVelocidade(v)}
                className={`min-h-11 min-w-[3.25rem] flex-1 rounded-full border px-2 text-[0.9375rem] tabular-nums ${a.velocidade === v ? 'border-[var(--btb-gold)] font-semibold text-ink' : 'border-line text-ink-suave'}`}
              >
                {numero(v)}x
              </button>
            ))}
          </div>
        </div>

        {!gravado && <EscolhaDeVoz compacto />}
      </div>
    </dialog>
  );
}
