'use client';

import { rpc } from './rpc';

/** Mensagem que o banco devolve quando o CPF já está em outra conta (a tela traduz). */
export const MENSAGEM_CPF_REPETIDO =
  'Este CPF já está cadastrado. Entre com o e-mail usado no cadastro.';

export interface CadastroConcluido {
  nome: string | null;
  nome_completo: string;
  cadastro_concluido_em: string;
  aceite_privacidade_em: string;
}

/** Grava nome completo e CPF de quem está logado. O banco confere tudo de novo. */
export const concluirCadastro = (nome: string, cpf: string, aceite: boolean) =>
  rpc<CadastroConcluido>('perfil_concluir_cadastro', {
    p_nome: nome,
    p_cpf: cpf,
    p_aceite: aceite,
  });

export const alterarNomeCompleto = (nome: string) =>
  rpc<string>('perfil_alterar_nome_completo', { p_nome: nome });

/** "***.***.***-12", ou null se a conta ainda não tem CPF. */
export const lerCpfMascarado = () => rpc<string | null>('perfil_cpf_mascarado');

/** Pede (true) ou cancela (false) a exclusão da conta. Devolve a data do pedido, ou null. */
export const pedirExclusao = (pedir: boolean) =>
  rpc<string | null>('perfil_pedir_exclusao', { p_pedir: pedir });
