'use client';

import type { TipoPix } from '@back-to-base/core';
import { rpc } from './rpc';
import { supabase, URL_SUPABASE } from './supabase';

/** Assinatura Back to Base+ (simulada), cadastro da igreja para repasse e painéis. */

export type Listagem = 'rascunho' | 'listada' | 'pendencia' | 'suspensa';
export type StatusRepasse = 'retido' | 'liberado' | 'bloqueado';
export type StatusExtrato = 'retido' | 'bloqueado' | 'acumulado' | 'a_pagar' | 'pago';
export type Plano = 'anual_12x' | 'anual_avista';
export type Meio = 'cartao_recorrente' | 'cartao' | 'pix';

export const NOME_LISTAGEM: Record<Listagem, string> = {
  rascunho: 'Rascunho',
  listada: 'Na lista',
  pendencia: 'Com pendência',
  suspensa: 'Suspensa',
};
export const NOME_REPASSE: Record<StatusRepasse, string> = {
  retido: 'Retido até a conferência',
  liberado: 'Liberado',
  bloqueado: 'Bloqueado',
};
export const NOME_EXTRATO: Record<StatusExtrato, string> = {
  retido: 'Retido (acumulando)',
  bloqueado: 'Bloqueado (acumulando)',
  acumulado: 'Abaixo do mínimo (acumulando)',
  a_pagar: 'A pagar',
  pago: 'Pago',
};
export const NOME_MEIO: Record<Meio, string> = {
  cartao_recorrente: 'Cartão de crédito recorrente (12x)',
  cartao: 'Cartão de crédito à vista',
  pix: 'PIX à vista',
};

export interface ConfigPublica {
  parcela_centavos: number;
  parcelas: number;
  avista_centavos: number;
  pct_igreja: number;
}
export interface IgrejaListada {
  id: string;
  nome: string;
  cidade: string | null;
  uf: string | null;
  denominacao: string | null;
}
export interface IgrejaResumo extends IgrejaListada {
  listagem: Listagem;
}
export interface MinhaAssinatura {
  config: ConfigPublica;
  assinatura: {
    id: string;
    plano: Plano;
    meio: Meio;
    status: 'simulada';
    iniciada_em: string;
    igreja: IgrejaResumo | null;
    troca: { igreja: IgrejaResumo | null; vale_em: string } | null;
    pode_trocar: boolean;
    proxima_troca_em: string;
    pagamentos: {
      parcela: number;
      competencia: string;
      bruto_centavos: number;
      pago_em: string;
      status: 'confirmado' | 'estornado';
      igreja: string | null;
    }[];
  } | null;
}
export interface Aviso {
  id: number;
  texto: string;
  link: string | null;
  criado_em: string;
  lido: boolean;
}

export type TipoDocumento = 'cartao_cnpj' | 'estatuto_ata' | 'documento_representante';
export const DOCUMENTOS: { tipo: TipoDocumento; rotulo: string; ajuda: string }[] = [
  {
    tipo: 'cartao_cnpj',
    rotulo: 'Cartão CNPJ',
    ajuda: 'O comprovante de inscrição emitido no site da Receita Federal.',
  },
  {
    tipo: 'estatuto_ata',
    rotulo: 'Estatuto ou ata de eleição da diretoria atual',
    ajuda: 'O documento que mostra quem é o representante legal hoje.',
  },
  {
    tipo: 'documento_representante',
    rotulo: 'Documento com foto do representante legal',
    ajuda: 'RG, CNH ou outro documento oficial com foto.',
  },
];
export interface Documento {
  tipo: TipoDocumento;
  caminho: string;
  nome: string;
  mime: string;
  tamanho: number;
  enviado_em: string;
}
export interface DadosIgreja {
  razao_social: string | null;
  nome_fantasia: string | null;
  cnpj: string | null;
  cep: string | null;
  logradouro: string | null;
  numero: string | null;
  complemento: string | null;
  bairro: string | null;
  cidade: string | null;
  uf: string | null;
  telefone: string | null;
  email: string | null;
  denominacao: string | null;
}
export interface BancoIgreja {
  banco_codigo: string | null;
  banco_nome: string | null;
  agencia: string | null;
  conta: string | null;
  digito: string | null;
  pix_tipo: TipoPix | null;
  pix_chave: string | null;
}
export interface Checagem {
  item: string;
  ok: boolean;
  motivo: string | null;
  simulada?: boolean;
}
export const NOME_CHECAGEM: Record<string, string> = {
  cnpj: 'CNPJ válido e ainda não cadastrado',
  receita: 'Receita Federal: situação ativa e Organização Religiosa (322-0)',
  razao_social: 'Razão social igual à da Receita Federal',
  anexos: 'Três anexos obrigatórios',
  conta: 'Conta corrente e chave PIX',
  termo: 'Termo de parceria aceito',
  dados: 'Dados de contato e endereço',
  administracao: 'Conferência da administração',
};
export interface Historico {
  tipo: string;
  origem: 'representante' | 'administrador' | 'sistema';
  detalhe: Record<string, unknown>;
  criado_em: string;
}
export interface Cadastro {
  acesso: true;
  igreja_id: string;
  nome: string;
  listagem: Listagem;
  repasse: StatusRepasse;
  dados: DadosIgreja;
  etapa: number;
  banco: BancoIgreja | null;
  documentos: Documento[] | null;
  termo: {
    versao: string | null;
    nome: string | null;
    aceito_em: string | null;
    ip: string | null;
  };
  receita: {
    estado?: string;
    razao_social?: string;
    situacao?: string;
    natureza_codigo?: string;
    natureza_descricao?: string;
    simulada?: boolean;
    consultado_em?: string;
  } | null;
  receita_tentativas: number;
  receita_ultima_tentativa: string | null;
  checagens: Checagem[];
  enviado_em: string | null;
  listada_em: string | null;
  docs_conferidos_em: string | null;
  conta_conferida_em: string | null;
  motivo: string | null;
  cnpj_simulado: boolean;
  historico: Historico[];
}
export type CadastroOuRecusa = Cadastro | { acesso: false; motivo: string };

export interface ResultadoEnvio {
  listada: boolean;
  itens: Checagem[];
  cnpj_simulado?: boolean;
  ja_estava?: boolean;
}
export type SaidaEnvio =
  | { tipo: 'enviado'; resultado: ResultadoEnvio }
  | { tipo: 'aguardando'; tentativas: number; proxima_em: string; mensagem: string };

export interface MesExtrato {
  competencia: string;
  assinantes: number;
  bruto_centavos: number;
  taxa_centavos: number;
  impostos_centavos: number;
  liquido_centavos: number;
  parte_centavos: number;
  estornos_centavos: number;
  saldo_anterior_centavos: number;
  devido_centavos: number;
  a_pagar_centavos: number;
  saldo_final_centavos: number;
  status: StatusExtrato;
  comprovante: string | null;
  pago_em: string | null;
}
export interface PainelIgreja {
  igreja: IgrejaResumo;
  repasse: StatusRepasse;
  tem_cadastro: boolean;
  motivo: string | null;
  pct_igreja: number;
  minimo_repasse_centavos: number;
  assinantes: number;
  saldo_centavos: number;
  meses: MesExtrato[];
  em_aberto: {
    competencia: string;
    assinantes: number;
    bruto_centavos: number;
    taxa_centavos: number;
    impostos_centavos: number;
    liquido_centavos: number;
    parte_centavos: number;
  }[];
}

export interface ConfigAdmin extends ConfigPublica {
  pct_impostos: number;
  minimo_repasse_centavos: number;
  taxa_recorrente_pct: number;
  taxa_recorrente_fixa: number;
  taxa_cartao_pct: number;
  taxa_cartao_fixa: number;
  taxa_pix_pct: number;
  taxa_pix_fixa: number;
  cnpj_simulado: boolean;
  atualizado_em: string;
}
export interface IgrejaNaFila {
  id: string;
  nome: string;
  razao_social: string | null;
  cnpj: string | null;
  cidade: string | null;
  uf: string | null;
  denominacao: string | null;
  listagem: Listagem;
  repasse: StatusRepasse;
  listada_em: string | null;
  enviado_em: string | null;
  motivo: string | null;
  razao_receita: string | null;
  cnpj_simulado: boolean;
  docs_conferidos: boolean;
  conta_conferida: boolean;
  assinantes: number;
  saldo_centavos: number;
}
export interface RepasseAdmin extends MesExtrato {
  id: string;
  igreja_id: string;
  igreja: string;
  razao_social: string | null;
  cnpj: string | null;
}
export interface Fechamento {
  competencia: string;
  pagamentos: number;
  bruto_centavos: number;
  taxa_centavos: number;
  impostos_centavos: number;
  liquido_centavos: number;
  igrejas_centavos: number;
  sem_igreja_centavos: number;
  parcelas_simuladas: number;
  fechado_em: string;
}
export interface PainelAdmin {
  mes_atual: string;
  ultimo_fechado: string | null;
  config: ConfigAdmin;
  fechamentos: Fechamento[];
  repasses: RepasseAdmin[];
  por_igreja: {
    igreja_id: string;
    igreja: string;
    cnpj: string | null;
    listagem: Listagem;
    repasse: StatusRepasse;
    assinantes: number;
    parte_centavos: number;
    estornos_centavos: number;
    pago_centavos: number;
    pendente_centavos: number;
    saldo_centavos: number;
    aberto_centavos: number;
  }[];
  em_aberto: {
    pagamentos: number;
    bruto_centavos: number;
    liquido_centavos: number;
    igrejas_centavos: number;
    sem_igreja_centavos: number;
  };
  assinaturas: { ativas: number; com_igreja: number; fiel_individual: number };
}
export interface PagamentoAdmin {
  id: string;
  competencia: string;
  meio: Meio;
  parcela: number;
  bruto_centavos: number;
  taxa_centavos: number;
  impostos_centavos: number;
  liquido_centavos: number;
  igreja_centavos: number;
  status: 'confirmado' | 'estornado';
  simulado: boolean;
  pago_em: string;
  fechado_na: string | null;
  igreja: string | null;
}

export const repasse = {
  config: () => rpc<ConfigPublica>('assinatura_config_publica'),
  igrejas: (busca: string, cidade: string, denominacao: string) =>
    rpc<IgrejaListada[]>('igrejas_listadas', {
      p_busca: busca,
      p_cidade: cidade,
      p_denominacao: denominacao,
    }),
  minha: () => rpc<MinhaAssinatura>('assinatura_minha'),
  simular: (plano: Plano, meio: Meio, igreja: string | null) =>
    rpc<MinhaAssinatura>('assinatura_simular', { p_plano: plano, p_meio: meio, p_igreja: igreja }),
  trocar: (igreja: string | null) =>
    rpc<MinhaAssinatura>('assinatura_trocar_igreja', { p_igreja: igreja }),
  cancelar: () => rpc<MinhaAssinatura>('assinatura_cancelar'),
  avisos: () => rpc<Aviso[]>('assinatura_avisos'),
  avisosLidos: () => rpc<null>('assinatura_avisos_lidos'),

  cadastro: () => rpc<CadastroOuRecusa>('igreja_cadastro_meu'),
  salvar: (p: { dados?: DadosIgreja; banco?: BancoIgreja; etapa?: number }) =>
    rpc<Cadastro>('igreja_cadastro_salvar', { p }),
  aceitarTermo: (nome: string, versao: string) =>
    rpc<Cadastro>('igreja_cadastro_aceitar_termo', { p_nome: nome, p_versao: versao }),
  painel: () => rpc<PainelIgreja>('igreja_repasse_painel'),

  adminFila: () => rpc<{ cnpj_simulado: boolean; igrejas: IgrejaNaFila[] }>('admin_igrejas_fila'),
  adminDetalhe: (id: string) =>
    rpc<Omit<Cadastro, 'acesso'>>('admin_igreja_detalhe', { p_igreja: id }),
  adminLiberar: (id: string, docs: boolean, conta: boolean) =>
    rpc<null>('admin_igreja_liberar', { p_igreja: id, p_docs_ok: docs, p_conta_ok: conta }),
  adminBloquear: (id: string, motivo: string) =>
    rpc<null>('admin_igreja_bloquear', { p_igreja: id, p_motivo: motivo }),
  adminSuspender: (id: string, motivo: string) =>
    rpc<number>('admin_igreja_suspender', { p_igreja: id, p_motivo: motivo }),
  adminReativar: (id: string) => rpc<null>('admin_igreja_reativar', { p_igreja: id }),
  adminDevolver: (id: string, motivo: string) =>
    rpc<null>('admin_igreja_devolver', { p_igreja: id, p_motivo: motivo }),
  adminPainel: () => rpc<PainelAdmin>('admin_repasses'),
  adminConfig: (p: Partial<ConfigAdmin>) =>
    rpc<ConfigAdmin>('admin_assinatura_config_salvar', { p }),
  adminFechar: (mes: string) =>
    rpc<{
      competencia: string;
      pagamentos: number;
      parcelas_simuladas: number;
      igrejas: number;
      a_pagar_centavos: number;
    }>('repasse_fechar_mes', { p_mes: mes }),
  adminMarcarPago: (id: string, comprovante: string) =>
    rpc<null>('repasse_marcar_pago', { p_id: id, p_comprovante: comprovante }),
  adminPagamentos: (mes: string) => rpc<PagamentoAdmin[]>('admin_pagamentos', { p_mes: mes }),
  adminEstornar: (id: string) => rpc<null>('admin_pagamento_estornar', { p_id: id }),
};

/**
 * "Enviar cadastro": no modo simulado as checagens rodam direto no banco; fora dele,
 * a Edge Function consulta a Receita no servidor antes de rodar as checagens.
 */
export async function enviarCadastro(simulado: boolean): Promise<SaidaEnvio> {
  if (simulado)
    return { tipo: 'enviado', resultado: await rpc<ResultadoEnvio>('igreja_cadastro_enviar') };
  const { data } = await supabase().auth.getSession();
  const token = data.session?.access_token;
  if (!token) throw new Error('Entre na sua conta para enviar o cadastro.');
  let resp: Response;
  try {
    resp = await fetch(`${URL_SUPABASE}/functions/v1/conferir-cnpj`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: '{}',
    });
  } catch {
    throw new Error('Sem conexão agora. O cadastro continua salvo; tente enviar de novo.');
  }
  const corpo = (await resp.json().catch(() => null)) as
    (SaidaEnvio & { mensagem?: string }) | { mensagem?: string; tipo?: undefined } | null;
  if (!resp.ok || !corpo || !corpo.tipo)
    throw new Error(
      corpo?.mensagem ?? 'Não deu para conferir o CNPJ agora. Tente de novo em instantes.',
    );
  return corpo;
}

const BUCKET = 'igrejas-documentos';
export const TIPOS_ACEITOS = ['application/pdf', 'image/jpeg', 'image/png'];
export const TAMANHO_MAXIMO = 10 * 1024 * 1024;

/** Envia o arquivo ao bucket privado e registra o anexo. O anterior do mesmo tipo é apagado. */
export async function enviarAnexo(igrejaId: string, tipo: TipoDocumento, arquivo: File) {
  if (!TIPOS_ACEITOS.includes(arquivo.type))
    throw new Error('Envie o documento em PDF, JPG ou PNG.');
  if (arquivo.size > TAMANHO_MAXIMO) throw new Error('O arquivo precisa ter no máximo 10 MB.');
  const ext =
    arquivo.type === 'application/pdf' ? 'pdf' : arquivo.type === 'image/png' ? 'png' : 'jpg';
  const caminho = `${igrejaId}/${tipo}-${Date.now()}.${ext}`;
  const balde = supabase().storage.from(BUCKET);
  const { error } = await balde.upload(caminho, arquivo, { contentType: arquivo.type });
  if (error) throw new Error('Não deu para enviar o arquivo. Tente de novo.');
  const r = await rpc<{ substituido: string | null }>('igreja_cadastro_anexar', {
    p_tipo: tipo,
    p_caminho: caminho,
    p_nome: arquivo.name,
    p_mime: arquivo.type,
    p_tamanho: arquivo.size,
  });
  if (r.substituido) void balde.remove([r.substituido]);
}

/** Abre um anexo por endereço assinado de 2 minutos (só o representante e o administrador conseguem). */
export async function abrirAnexo(caminho: string) {
  const { data, error } = await supabase().storage.from(BUCKET).createSignedUrl(caminho, 120);
  if (error || !data) throw new Error('Não deu para abrir o documento.');
  window.open(data.signedUrl, '_blank', 'noopener');
}

export interface EnderecoCep {
  logradouro: string;
  bairro: string;
  cidade: string;
  uf: string;
}
/** Consulta o CEP no ViaCEP. Devolve null se não achar ou se o serviço falhar (aí o preenchimento é manual). */
export async function buscarCep(cep: string): Promise<EnderecoCep | null> {
  const d = cep.replace(/\D/g, '');
  if (d.length !== 8) return null;
  try {
    const r = await fetch(`https://viacep.com.br/ws/${d}/json/`, {
      signal: AbortSignal.timeout(6000),
    });
    if (!r.ok) return null;
    const j = (await r.json()) as Record<string, unknown>;
    if (j.erro) return null;
    const s = (v: unknown) => (typeof v === 'string' ? v : '');
    return {
      logradouro: s(j.logradouro),
      bairro: s(j.bairro),
      cidade: s(j.localidade),
      uf: s(j.uf),
    };
  } catch {
    return null;
  }
}

const MES_ANO = new Intl.DateTimeFormat('pt-BR', {
  month: 'long',
  year: 'numeric',
  timeZone: 'UTC',
});
/** "2026-12-01" -> "dezembro de 2026". */
export const nomeDoMes = (competencia: string) =>
  MES_ANO.format(new Date(`${competencia.slice(0, 7)}-01T00:00:00Z`));
const DIA = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeZone: 'America/Sao_Paulo' });
const DIA_HORA = new Intl.DateTimeFormat('pt-BR', {
  dateStyle: 'short',
  timeStyle: 'short',
  timeZone: 'America/Sao_Paulo',
});
export const dataCurta = (iso: string) =>
  DIA.format(new Date(iso.length === 10 ? `${iso}T12:00:00Z` : iso));
export const dataHora = (iso: string) => DIA_HORA.format(new Date(iso));
