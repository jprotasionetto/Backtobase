'use client';

import { diaDoPlano, livroPorAb, marcoDoDia, resumoProgresso } from '@back-to-base/core';
import { useCallback, useState } from 'react';
import { useLeitor } from './leitor';

export interface Festa {
  titulo: string;
  texto?: string;
  duracao: number;
}

/** Marca o dia inteiro e escolhe a celebração (dia, livro concluído, marco ou Bíblia completa). */
export function useMarcarDia() {
  const { lidos, alternar } = useLeitor();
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
          titulo: 'Bíblia completa.',
          texto: 'Every day, back to the Word.',
          duracao: 2500,
        });
      else if (marco)
        setFesta({
          titulo: `Marco alcançado: ${marco.descricao}.`,
          texto: 'A Palavra continua sendo a base.',
          duracao: 2200,
        });
      else if (novoLivro)
        setFesta({
          titulo: `Você terminou ${livroPorAb(novoLivro.ab)?.nome}.`,
          texto: 'Um livro inteiro, um dia de cada vez.',
          duracao: 2000,
        });
      else
        setFesta({
          titulo: 'Leitura de hoje feita.',
          texto: 'Amanhã a porta continua aberta.',
          duracao: 1500,
        });
      return true;
    },
    [lidos, alternar],
  );

  const desmarcar = useCallback((dia: number) => alternar(diaDoPlano(dia).chs, false), [alternar]);
  return { marcar, desmarcar, festa, fecharFesta: () => setFesta(null) };
}
