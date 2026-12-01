'use client';

import { separarCapId } from '@back-to-base/core';
import { useEffect, useState } from 'react';
import { carregarLivro } from './biblia';
import { useIdioma } from './i18n';

/** Leitura em voz baixa: ~900 caracteres por minuto (cerca de 150 palavras). */
const POR_MINUTO = 900;

/** Minutos estimados para ler cada livro do dia: { Gn: 8, Mt: 6 }. */
export function useMinutosLeitura(chs: string[]): Record<string, number> {
  const { idioma } = useIdioma();
  const [min, setMin] = useState<Record<string, number>>({});
  const chave = `${idioma}|${chs.join('|')}`;
  useEffect(() => {
    let vivo = true;
    void (async () => {
      const total: Record<string, number> = {};
      for (const id of chs) {
        const { ab, capitulo } = separarCapId(id);
        try {
          const cap = (await carregarLivro(ab, idioma))[capitulo - 1] ?? [];
          total[ab] = (total[ab] ?? 0) + cap.join(' ').length;
        } catch {
          /* offline: sem estimativa */
        }
      }
      if (vivo)
        setMin(
          Object.fromEntries(
            Object.entries(total).map(([ab, c]) => [ab, Math.max(1, Math.round(c / POR_MINUTO))]),
          ),
        );
    })();
    return () => {
      vivo = false;
    };
    // a chave resume chs e o idioma
  }, [chave]);
  return min;
}

/** Minutos do áudio do dia pela quantidade de texto falado (~14 caracteres por segundo). */
export const minutosDeFala = (caracteres: number) => Math.max(1, Math.round(caracteres / 14 / 60));

const ISO = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

/**
 * Os 7 dias da semana atual (segunda a domingo) e se houve leitura marcada em cada um.
 * `indice` (0 = segunda) serve para o nome traduzido: t(`comum.sem${indice}`).
 */
export function semanaAtual(lidos: ReadonlyMap<string, string>, hoje = new Date()) {
  const comLeitura = new Set([...lidos.values()].map((t) => ISO(new Date(t))));
  const seg = new Date(hoje);
  seg.setHours(12, 0, 0, 0);
  seg.setDate(seg.getDate() - ((seg.getDay() + 6) % 7));
  const NOMES = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'];
  return NOMES.map((nome, i) => {
    const d = new Date(seg);
    d.setDate(seg.getDate() + i);
    return {
      nome,
      indice: i,
      dia: d.getDate(),
      lido: comLeitura.has(ISO(d)),
      hoje: ISO(d) === ISO(hoje),
    };
  });
}
