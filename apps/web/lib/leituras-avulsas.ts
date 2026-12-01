'use client';

import {
  dataDoConteudo,
  sequenciaAvulsa,
  type SequenciaAvulsa,
  type TipoAvulsa,
} from '@back-to-base/core';
import { useEffect, useState } from 'react';
import { naConta } from './pessoal';
import { rpc } from './rpc';

/**
 * Salmo do dia e Provérbio do dia marcados como lidos. Sequência própria, separada do
 * plano anual. Fica no aparelho (funciona sem conta) e, com conta, também no banco
 * (privado: só o dono lê). Ao entrar, os dois lados se juntam.
 */
export interface LeituraAvulsa {
  tipo: TipoAvulsa;
  referencia: string;
  /** Data (yyyy-mm-dd) no fuso de São Paulo. */
  data: string;
}

const CHAVE = 'bb-avulsas';
const CHAVE_30 = 'bb-salmos-30';
const EVENTO = 'bb-avulsas';

const mesma = (a: LeituraAvulsa, b: LeituraAvulsa) =>
  a.tipo === b.tipo && a.referencia === b.referencia && a.data === b.data;

export function lerAvulsas(): LeituraAvulsa[] {
  try {
    const v = JSON.parse(localStorage.getItem(CHAVE) ?? '[]') as LeituraAvulsa[];
    return Array.isArray(v) ? v : [];
  } catch {
    return [];
  }
}
function gravar(l: LeituraAvulsa[]) {
  try {
    localStorage.setItem(CHAVE, JSON.stringify(l));
    window.dispatchEvent(new Event(EVENTO));
  } catch {
    /* sem armazenamento */
  }
}
export const aoMudarAvulsas = (f: () => void) => {
  window.addEventListener(EVENTO, f);
  window.addEventListener('storage', f);
  return () => {
    window.removeEventListener(EVENTO, f);
    window.removeEventListener('storage', f);
  };
};

export const hojeDoConteudo = () => dataDoConteudo(new Date());

/** Marca (ou desmarca) uma leitura na data de hoje. */
export function marcarAvulsa(tipo: TipoAvulsa, referencia: string, lida: boolean) {
  const item: LeituraAvulsa = { tipo, referencia, data: hojeDoConteudo() };
  const resto = lerAvulsas().filter((l) => !mesma(l, item));
  gravar(lida ? [...resto, item] : resto);
  void naConta(async () => {
    await rpc<null>('leitura_avulsa_marcar', {
      p_tipo: tipo,
      p_referencia: referencia,
      p_data: item.data,
      p_lida: lida,
    });
  });
}

/** Junta aparelho e conta: o que só existe no aparelho sobe, o que só existe na conta desce. */
export async function sincronizarAvulsas() {
  const locais = lerAvulsas();
  const remotas = await rpc<LeituraAvulsa[]>('leituras_avulsas_sincronizar', { p_itens: locais });
  const todas = [...locais];
  for (const r of remotas ?? []) if (!todas.some((l) => mesma(l, r))) todas.push(r);
  gravar(todas);
}

export const sequenciaDasAvulsas = (l = lerAvulsas()): SequenciaAvulsa =>
  sequenciaAvulsa(
    l.map((x) => x.data),
    hojeDoConteudo(),
  );

/* ---------- preferência "Salmos em 30 dias" (fica no aparelho) */
export function lerSalmos30(): boolean {
  try {
    return localStorage.getItem(CHAVE_30) === '1';
  } catch {
    return false;
  }
}
export function definirSalmos30(ligado: boolean) {
  try {
    if (ligado) localStorage.setItem(CHAVE_30, '1');
    else localStorage.removeItem(CHAVE_30);
    window.dispatchEvent(new Event(EVENTO));
  } catch {
    /* sem armazenamento */
  }
}

/** Estado vivo para as telas: data de hoje em São Paulo, leituras, sequência e preferência. */
export function useAvulsas() {
  const [estado, setEstado] = useState<{
    hoje: string;
    leituras: LeituraAvulsa[];
    salmos30: boolean;
  } | null>(null);
  useEffect(() => {
    let ultima = '';
    const ler = () => {
      ultima = hojeDoConteudo();
      setEstado({ hoje: ultima, leituras: lerAvulsas(), salmos30: lerSalmos30() });
    };
    ler();
    // A data vira à meia-noite de São Paulo mesmo com o app aberto.
    const relogio = setInterval(() => {
      if (hojeDoConteudo() !== ultima) ler();
    }, 60_000);
    const parar = aoMudarAvulsas(ler);
    return () => {
      clearInterval(relogio);
      parar();
    };
  }, []);
  if (!estado) return null;
  const lidaHoje = (tipo: TipoAvulsa, referencia: string) =>
    estado.leituras.some((l) => mesma(l, { tipo, referencia, data: estado.hoje }));
  return {
    ...estado,
    lidaHoje,
    sequencia: sequenciaAvulsa(
      estado.leituras.map((l) => l.data),
      estado.hoje,
    ),
  };
}
