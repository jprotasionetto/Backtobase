'use client';

import { useIdioma } from '@/lib/i18n';
import { useAudio } from '@/lib/audio';
import { useFaixaDoDia } from '@/lib/faixa-dia';
import { inicioDasSecoes } from '@/lib/voz';
import { IconeOuvir, IconePausar } from './Icones';

/** No leitor: começa a ouvir o dia a partir do capítulo que está na tela e abre o painel de áudio. */
export function BotaoOuvir({ dia, capitulo }: { dia: number; capitulo: string }) {
  const a = useAudio();
  const { t } = useIdioma();
  const { faixa, pronta } = useFaixaDoDia(dia);
  if (!faixa) return null;
  const ativa = a.faixa?.dia === dia && !!a.faixa.url === !!faixa.url;
  const tocando = ativa && a.tocando;
  const inicio = inicioDasSecoes(faixa.trechos ?? []).find((s) => s.ref === capitulo)?.indice;
  return (
    <button
      type="button"
      disabled={!pronta}
      aria-haspopup="dialog"
      onClick={() => {
        // Um toque só: a leitura começa na hora e o painel (pausar, velocidade e voz) abre junto.
        // Pausado no mesmo capítulo, continua de onde parou; senão, começa no capítulo da tela.
        const mesmo = ativa && a.faixa?.trechos?.[a.tempo]?.ref === capitulo;
        const de = mesmo || tocando ? undefined : inicio;
        if (!tocando) a.tocar(faixa, de);
        a.abrirPainel(faixa, de);
      }}
      aria-label={
        tocando ? t('leitura.controlesDoAudio') : t('leitura.ouvirAPartirDeCap', { capitulo })
      }
      className="grid h-11 w-11 place-items-center text-ink-muted hover:text-ink disabled:opacity-30"
    >
      {tocando ? <IconePausar /> : <IconeOuvir />}
    </button>
  );
}
