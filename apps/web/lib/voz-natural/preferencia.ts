import type { IdiomaVoz } from './texto';

type Idioma = IdiomaVoz;

export type MotorDeVoz = 'natural' | 'aparelho';
export interface PreferenciaVoz {
  /** Voz do aparelho escolhida (voiceURI); vazio = a melhor voz do aparelho no idioma. */
  voz: string;
  /** Tom da voz do aparelho: 1 é o normal; menor é mais grave, maior é mais agudo. */
  tom: number;
  /** Motor escolhido; null = a pessoa ainda não escolheu (vale a voz natural). */
  motor: MotorDeVoz | null;
  /** Voz natural escolhida em cada idioma (id do catálogo). */
  naturais: Partial<Record<Idioma, string>>;
}
export const PREFERENCIA_VAZIA: PreferenciaVoz = { voz: '', tom: 1, motor: null, naturais: {} };
/** Monta a preferência a partir do que estava guardado (inclusive o formato antigo, só voz e tom). */
export function interpretarPreferenciaVoz(guardado: string | null): PreferenciaVoz {
  try {
    const p = JSON.parse(guardado ?? '{}') as Partial<PreferenciaVoz> | null;
    if (!p || typeof p !== 'object') return PREFERENCIA_VAZIA;
    const naturais: PreferenciaVoz['naturais'] = {};
    if (typeof p.naturais?.pt === 'string') naturais.pt = p.naturais.pt;
    if (typeof p.naturais?.en === 'string') naturais.en = p.naturais.en;
    return {
      voz: typeof p.voz === 'string' ? p.voz : '',
      tom: typeof p.tom === 'number' ? p.tom : 1,
      motor: p.motor === 'natural' || p.motor === 'aparelho' ? p.motor : null,
      naturais,
    };
  } catch {
    return PREFERENCIA_VAZIA;
  }
}

/** Motor que vale: o escolhido; quem nunca escolheu fica com a voz natural. */
export const motorDaPreferencia = (p: PreferenciaVoz): MotorDeVoz => p.motor ?? 'natural';
