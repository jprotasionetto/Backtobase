'use client';

import { diaDoPlano, marcoDoDia, resumoProgresso } from '@back-to-base/core';
import { useCallback, useState } from 'react';
import { nomeDoLivro, useIdioma, type Chave } from './i18n';
import { useLeitor } from './leitor';

export interface Festa {
  titulo: string;
  texto?: string;
  duracao: number;
}

/** Marca o dia inteiro e escolhe a celebração (dia, livro concluído, marco ou Bíblia completa). */
export function useMarcarDia() {
  const { lidos, alternar } = useLeitor();
  const { idioma, t } = useIdioma();
  const [festa, setFesta] = useState<Festa | null>(null);

  const marcar = useCallback(
    async (dia: number) => {
      const antes = new Set(lidos.keys());
      const ids = diaDoPlano(dia).chs;
      if (!(await alternar(ids, true))) return false;
      const ra = resumoProgresso(antes);
      const rd = resumoProgresso(new Set([...antes, ...ids]));
      const marco = marcoDoDia(dia);
      const novoLivro = Object.values(rd.porLivro).find(
        (l) => l.status === 'concluido' && ra.porLivro[l.ab]?.status !== 'concluido',
      );
      if (rd.total === 1189)
        setFesta({
          titulo: t('hoje.festaBibliaCompleta'),
          texto: 'Every day, back to the Word.',
          duracao: 2500,
        });
      else if (marco)
        setFesta({
          titulo: t('hoje.festaMarco', { marco: t(`hoje.marco${marco.dia}` as Chave) }),
          texto: t('hoje.festaMarcoTexto'),
          duracao: 2200,
        });
      else if (novoLivro)
        setFesta({
          titulo: t('hoje.festaLivro', { livro: nomeDoLivro(novoLivro.ab, idioma) }),
          texto: t('hoje.festaLivroTexto'),
          duracao: 2000,
        });
      else
        setFesta({
          titulo: t('hoje.festaDia'),
          texto: t('hoje.festaDiaTexto'),
          duracao: 1500,
        });
      return true;
    },
    [lidos, alternar, idioma, t],
  );

  const desmarcar = useCallback((dia: number) => alternar(diaDoPlano(dia).chs, false), [alternar]);
  return { marcar, desmarcar, festa, fecharFesta: () => setFesta(null) };
}
