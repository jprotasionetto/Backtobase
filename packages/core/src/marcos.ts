import { plural } from './formato.ts';

export interface Marco {
  dia: number;
  /** "fim de Gênesis". */
  descricao: string;
}

export const MARCOS: readonly Marco[] = [
  { dia: 24, descricao: 'fim de Gênesis' },
  { dia: 55, descricao: 'fim de Levítico' },
  { dia: 87, descricao: 'fim do Pentateuco' },
  { dia: 125, descricao: 'fim dos Evangelhos' },
  { dia: 163, descricao: 'fim de Atos' },
  { dia: 175, descricao: 'metade da Bíblia' },
  { dia: 204, descricao: 'fim dos livros históricos' },
  { dia: 247, descricao: 'fim dos poéticos' },
  { dia: 332, descricao: 'fim dos profetas maiores' },
  { dia: 364, descricao: 'fim do Novo Testamento' },
  { dia: 365, descricao: 'Bíblia completa' },
];

export interface ProximoMarco extends Marco {
  /** Leituras que faltam, contando a do dia atual. */
  faltam: number;
  /** "fim de Gênesis em 21 leituras". */
  texto: string;
}

/** Próximo marco = o primeiro com dia >= D. */
export function proximoMarco(diaAtual: number): ProximoMarco | null {
  const m = MARCOS.find((x) => x.dia >= diaAtual);
  if (!m) return null;
  const faltam = m.dia - diaAtual + 1;
  const texto =
    faltam === 1
      ? `${m.descricao} na leitura de hoje`
      : `${m.descricao} em ${plural(faltam, 'leitura', 'leituras')}`;
  return { ...m, faltam, texto };
}

/** Marco alcançado ao concluir exatamente este dia do plano (para a celebração). */
export function marcoDoDia(dia: number): Marco | undefined {
  return MARCOS.find((m) => m.dia === dia);
}
