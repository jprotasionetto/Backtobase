'use client';

import { useIdioma, type Chave } from '@/lib/i18n';
import { useEffect, useState } from 'react';
import {
  aoMudarVoz,
  guardarPreferenciaVoz,
  lerPreferenciaVoz,
  TONS,
  vozesDisponiveis,
  vozSuportada,
  type OpcaoVoz,
  type PreferenciaVoz,
} from '@/lib/voz';

/** Rótulo de cada tom de lib/voz.ts (TONS), pela ordem. */
const CHAVE_TOM: Chave[] = ['conta.tom0', 'conta.tom1', 'conta.tom2', 'conta.tom3'];

const AMOSTRA = 'O Senhor é o meu pastor; nada me faltará.';

/** Escolha da voz e do tom do áudio falado. As vozes são as instaladas no aparelho. */
export function EscolhaDeVoz({ compacto = false }: { compacto?: boolean }) {
  const [vozes, setVozes] = useState<OpcaoVoz[] | null>(null);
  const [pref, setPref] = useState<PreferenciaVoz>({ voz: '', tom: 1 });
  const [ouvindo, setOuvindo] = useState<string | null>(null);
  const { t } = useIdioma();

  useEffect(() => {
    if (!vozSuportada()) return setVozes([]);
    const ler = () => setVozes(vozesDisponiveis());
    const lerPref = () => setPref(lerPreferenciaVoz());
    ler();
    lerPref();
    // Alguns navegadores só entregam a lista de vozes um instante depois.
    speechSynthesis.addEventListener('voiceschanged', ler);
    const fim = aoMudarVoz(lerPref);
    return () => {
      speechSynthesis.removeEventListener('voiceschanged', ler);
      fim();
      speechSynthesis.cancel();
    };
  }, []);

  if (vozes === null) return null;
  if (!vozes.length) return <p className="text-[0.9375rem] text-ink-muted">{t('conta.semVoz')}</p>;

  const escolhida = vozes.find((v) => v.id === pref.voz)?.id ?? vozes[0]?.id ?? '';
  function ouvir(v: OpcaoVoz, tom = pref.tom) {
    speechSynthesis.cancel();
    if (ouvindo === v.id && tom === pref.tom) return setOuvindo(null);
    const u = new SpeechSynthesisUtterance(AMOSTRA);
    u.lang = v.voz.lang;
    u.voice = v.voz;
    u.pitch = tom;
    u.onend = () => setOuvindo(null);
    u.onerror = () => setOuvindo(null);
    setOuvindo(v.id);
    speechSynthesis.speak(u);
  }
  const mudar = (p: PreferenciaVoz) => {
    setPref(p);
    guardarPreferenciaVoz(p);
  };
  const lista = compacto ? vozes.slice(0, 6) : vozes;

  return (
    <div className="flex flex-col gap-5">
      <fieldset className="flex flex-col gap-2">
        <legend className="mb-2 font-medium text-ink">{t('conta.voz')}</legend>
        {lista.map((v) => (
          <div
            key={v.id}
            className={`flex items-center gap-3 rounded-sm border p-3 ${escolhida === v.id ? 'border-[var(--btb-gold)]' : 'border-line'}`}
          >
            <label className="flex min-h-11 flex-1 cursor-pointer items-center gap-3">
              <input
                type="radio"
                name={compacto ? 'voz-compacta' : 'voz'}
                checked={escolhida === v.id}
                onChange={() => {
                  mudar({ ...pref, voz: v.id });
                  ouvir(v);
                }}
                className="h-5 w-5 shrink-0"
              />
              <span className="min-w-0">
                <span className="block truncate font-semibold text-ink">{v.nome}</span>
                <span className="block text-[0.8125rem] text-ink-muted">{v.detalhe}</span>
              </span>
            </label>
            <button
              type="button"
              onClick={() => ouvir(v)}
              aria-label={t(ouvindo === v.id ? 'conta.pararVoz' : 'conta.ouvirVoz', {
                nome: v.nome,
              })}
              className="min-h-11 shrink-0 rounded-full border border-line px-4 text-[0.875rem] text-ink-suave hover:text-ink"
            >
              {ouvindo === v.id ? t('conta.parar') : t('comum.ouvir')}
            </button>
          </div>
        ))}
      </fieldset>
      <div role="group" aria-label={t('conta.tomDaVoz')} className="flex flex-col gap-2">
        <span className="font-medium text-ink">{t('conta.tom')}</span>
        <div className="flex flex-wrap gap-2">
          {TONS.map((tom, i) => (
            <button
              key={tom.valor}
              type="button"
              aria-pressed={pref.tom === tom.valor}
              onClick={() => {
                mudar({ ...pref, tom: tom.valor });
                const v = vozes.find((x) => x.id === escolhida);
                if (v) ouvir(v, tom.valor);
              }}
              className={`min-h-11 rounded-full border px-4 text-[0.875rem] ${pref.tom === tom.valor ? 'border-[var(--btb-gold)] font-semibold text-ink' : 'border-line text-ink-suave'}`}
            >
              {CHAVE_TOM[i] ? t(CHAVE_TOM[i]) : tom.rotulo}
            </button>
          ))}
        </div>
      </div>
      {!compacto && (
        <details className="text-[0.9375rem] text-ink-suave">
          <summary className="min-h-11 cursor-pointer content-center font-medium text-ink">
            {t('conta.querVozesMelhores')}
          </summary>
          <ul className="mt-2 flex list-disc flex-col gap-2 pl-5">
            <li>{t('conta.vozIphone')}</li>
            <li>{t('conta.vozAndroid')}</li>
            <li>{t('conta.vozComputador')}</li>
          </ul>
          <p className="mt-2 text-[0.8125rem] text-ink-muted">{t('conta.vozDepois')}</p>
        </details>
      )}
    </div>
  );
}
