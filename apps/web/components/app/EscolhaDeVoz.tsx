'use client';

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

const AMOSTRA = 'O Senhor é o meu pastor; nada me faltará.';

/** Escolha da voz e do tom do áudio falado. As vozes são as instaladas no aparelho. */
export function EscolhaDeVoz({ compacto = false }: { compacto?: boolean }) {
  const [vozes, setVozes] = useState<OpcaoVoz[] | null>(null);
  const [pref, setPref] = useState<PreferenciaVoz>({ voz: '', tom: 1 });
  const [ouvindo, setOuvindo] = useState<string | null>(null);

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
  if (!vozes.length)
    return (
      <p className="text-[0.9375rem] text-ink-muted">
        Este aparelho não tem voz em português instalada. Veja abaixo como instalar.
      </p>
    );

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
        <legend className="mb-2 font-medium text-ink">Voz</legend>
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
              aria-label={`${ouvindo === v.id ? 'Parar' : 'Ouvir'} a voz ${v.nome}`}
              className="min-h-11 shrink-0 rounded-full border border-line px-4 text-[0.875rem] text-ink-suave hover:text-ink"
            >
              {ouvindo === v.id ? 'Parar' : 'Ouvir'}
            </button>
          </div>
        ))}
      </fieldset>
      <div role="group" aria-label="Tom da voz" className="flex flex-col gap-2">
        <span className="font-medium text-ink">Tom</span>
        <div className="flex flex-wrap gap-2">
          {TONS.map((t) => (
            <button
              key={t.valor}
              type="button"
              aria-pressed={pref.tom === t.valor}
              onClick={() => {
                mudar({ ...pref, tom: t.valor });
                const v = vozes.find((x) => x.id === escolhida);
                if (v) ouvir(v, t.valor);
              }}
              className={`min-h-11 rounded-full border px-4 text-[0.875rem] ${pref.tom === t.valor ? 'border-[var(--btb-gold)] font-semibold text-ink' : 'border-line text-ink-suave'}`}
            >
              {t.rotulo}
            </button>
          ))}
        </div>
      </div>
      {!compacto && (
        <details className="text-[0.9375rem] text-ink-suave">
          <summary className="min-h-11 cursor-pointer content-center font-medium text-ink">
            Quer vozes melhores? Veja como instalar no seu aparelho
          </summary>
          <ul className="mt-2 flex list-disc flex-col gap-2 pl-5">
            <li>
              iPhone e iPad: Ajustes, Acessibilidade, Conteúdo Falado, Vozes, Português (Brasil).
              Baixe uma voz "Aprimorada" ou "Premium" (Luciana ou Felipe).
            </li>
            <li>
              Android: Configurações, Sistema, Idiomas, Conversão de texto em voz. No mecanismo do
              Google, instale os dados de voz de Português (Brasil) e escolha uma das vozes.
            </li>
            <li>
              Computador: no navegador Edge aparecem as vozes naturais Francisca, Antonio e Thalita.
              No Chrome, a voz "Google português do Brasil".
            </li>
          </ul>
          <p className="mt-2 text-[0.8125rem] text-ink-muted">
            Depois de instalar, feche e abra o app: a voz nova aparece nesta lista.
          </p>
        </details>
      )}
    </div>
  );
}
