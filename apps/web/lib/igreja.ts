'use client';

import { useCallback, useEffect, useState } from 'react';
import { useLeitor } from './leitor';
import { rpc } from './rpc';

export type Papel = 'titular' | 'autor' | 'lider' | 'membro';
export const NOME_PAPEL: Record<Papel, string> = {
  titular: 'Pastor titular',
  autor: 'Autor (mídia)',
  lider: 'Líder de célula',
  membro: 'Membro',
};

export interface MinhaIgreja {
  igreja: { id: string; nome: string; cidade: string; uf: string; codigo: string | null };
  papel: Papel;
  nome: string;
  compartilha_leitura: boolean;
  celula: {
    id: string;
    nome: string;
    plano: string | null;
    sou_lider: boolean;
    codigo: string | null;
    lembrete_hoje: boolean | null;
  } | null;
}
export interface Sermao {
  id: string;
  data: string;
  titulo: string;
  pregador: string | null;
  textos: string[];
  pontos: string[];
  perguntas: string[];
  link_culto: string | null;
}
export interface Pedido {
  id: string;
  texto: string;
  destino: 'celula' | 'pastor';
  criado_em: string;
  respondido_em: string | null;
  oculto: boolean;
  meu: boolean;
  autor: string | null;
  oraram: number;
  eu_orei: boolean;
  posso_ocultar: boolean;
}

export const api = {
  minha: () => rpc<MinhaIgreja | null>('igreja_minha'),
  criar: (nome: string, cidade: string, uf: string, meuNome: string) =>
    rpc<string>('igreja_criar', { p_nome: nome, p_cidade: cidade, p_uf: uf, p_meu_nome: meuNome }),
  entrar: (codigo: string, meuNome: string, compartilha: boolean) =>
    rpc<string>('igreja_entrar', {
      p_codigo: codigo,
      p_meu_nome: meuNome,
      p_compartilha: compartilha,
    }),
  consentir: (compartilha: boolean) =>
    rpc<null>('igreja_consentir', { p_compartilha: compartilha }),
  sair: () => rpc<null>('igreja_sair'),
  membros: () => rpc<{ user_id: string; nome: string; papel: Papel }[]>('igreja_membros'),
  definirPapel: (user: string, papel: Papel) =>
    rpc<null>('igreja_definir_papel', { p_user: user, p_papel: papel }),
  sermoes: () => rpc<Sermao[]>('sermoes_recentes'),
  publicarSermao: (s: Omit<Sermao, 'id'> & { id?: string }) =>
    rpc<string>('sermao_publicar', { p: s }),
  apagarSermao: (id: string) => rpc<null>('sermao_apagar', { p_id: id }),
  criarCelula: (nome: string) => rpc<string>('celula_criar', { p_nome: nome }),
  entrarCelula: (codigo: string) => rpc<string>('celula_entrar', { p_codigo: codigo }),
  sairCelula: () => rpc<null>('celula_sair'),
  membrosCelula: () =>
    rpc<{ visiveis: { nome: string; leu_hoje: boolean; eu: boolean }[]; total: number }>(
      'celula_membros',
    ),
  planoCelula: (plano: string) => rpc<null>('celula_definir_plano', { p_plano: plano }),
  lembrar: () => rpc<boolean>('celula_lembrar'),
  pedidos: () => rpc<Pedido[]>('pedidos_visiveis'),
  pedir: (texto: string, destino: 'celula' | 'pastor') =>
    rpc<string>('pedido_criar', { p_texto: texto, p_destino: destino }),
  orei: (id: string, orei: boolean) => rpc<null>('pedido_orei', { p_id: id, p_orei: orei }),
  respondido: (id: string, sim: boolean) =>
    rpc<null>('pedido_respondido', { p_id: id, p_sim: sim }),
  apagarPedido: (id: string) => rpc<null>('pedido_apagar', { p_id: id }),
  ocultar: (id: string, oculto: boolean) =>
    rpc<null>('pedido_ocultar', { p_id: id, p_oculto: oculto }),
  contador: () =>
    rpc<{ igreja: string; capitulos_mes: number; participantes: number; membros: number } | null>(
      'igreja_contador',
    ),
};

/** Estado da pessoa na igreja: undefined = carregando; null = sem igreja. */
export function useIgreja() {
  const { pronto, local } = useLeitor();
  const [minha, setMinha] = useState<MinhaIgreja | null | undefined>(undefined);
  const [erro, setErro] = useState<string | null>(null);
  const recarregar = useCallback(async () => {
    try {
      setMinha(await api.minha());
      setErro(null);
    } catch (e) {
      setErro((e as Error).message);
      setMinha(null);
    }
  }, []);
  useEffect(() => {
    if (!pronto) return;
    if (local) return setMinha(null);
    void recarregar();
  }, [pronto, local, recarregar]);
  return { pronto, local, minha, erro, recarregar };
}
