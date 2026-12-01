'use client';

import { idiomaAtual } from '../i18n';
import { lerPreferenciaVoz, motorDaPreferencia } from '../voz';
import { vozNaturalEscolhida } from './catalogo';
import { conferirVozes, naturalSuportada, prepararVoz, vozNaturalPronta } from './motor';
import {
  decidirPreparoAntecipado,
  type Armazenamento,
  type Conexao,
  type MotivoDoPreparo,
} from './preparo';

/** Quanto o app espera parado, depois de abrir, antes de preparar a voz sozinho. */
const ESPERA_OCIOSA = 4_000;

/**
 * Prepara sozinha a voz natural do idioma do app, se fizer sentido agora (regras em preparo.ts:
 * fora da rede celular, sem economia de dados e com espaço). Devolve o motivo da decisão.
 */
export async function prepararAntecipado(): Promise<MotivoDoPreparo> {
  await conferirVozes();
  const idioma = idiomaAtual();
  const pref = lerPreferenciaVoz();
  const voz = vozNaturalEscolhida(idioma, pref.naturais[idioma]);
  if (!voz) return 'sem-suporte';
  let armazenamento: Armazenamento | null = null;
  try {
    armazenamento = (await navigator.storage?.estimate?.()) ?? null;
  } catch {
    /* navegador que não informa o espaço: segue como se houvesse */
  }
  const { preparar, motivo } = decidirPreparoAntecipado({
    querNatural: motorDaPreferencia(pref) === 'natural',
    suportada: naturalSuportada(),
    pronta: vozNaturalPronta(voz.id),
    online: navigator.onLine !== false,
    conexao: (navigator as Navigator & { connection?: Conexao }).connection ?? null,
    armazenamento,
    bytes: voz.bytes,
  });
  if (preparar) void prepararVoz(voz).catch(() => undefined);
  return motivo;
}

/** Chama o preparo antecipado quando o app estiver aberto e parado. Devolve como cancelar. */
export function prepararQuandoOcioso(): () => void {
  let ocioso = 0;
  const prazo = window.setTimeout(() => {
    const fazer = () => void prepararAntecipado().catch(() => undefined);
    if (typeof window.requestIdleCallback === 'function')
      ocioso = window.requestIdleCallback(fazer, { timeout: 10_000 });
    else fazer();
  }, ESPERA_OCIOSA);
  return () => {
    window.clearTimeout(prazo);
    if (ocioso && typeof window.cancelIdleCallback === 'function')
      window.cancelIdleCallback(ocioso);
  };
}
