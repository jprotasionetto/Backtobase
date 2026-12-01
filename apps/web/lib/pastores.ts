'use client';

import type { TipoPublicacao } from '@back-to-base/core';
import { useCallback, useEffect, useState } from 'react';
import { useLeitor } from './leitor';
import { rpc } from './rpc';
import { supabase } from './supabase';

/**
 * Pastores na plataforma (Etapas 4 e 5): perfil, verificação, seguidores, planos, devocionais
 * e publicações. Toda leitura e escrita passa por funções do banco, que conferem quem chama.
 */
export type StatusPastor = 'pendente' | 'verificado' | 'suspenso';
export type StatusVerificacao = 'enviada' | 'aprovada' | 'mais_informacao' | 'recusada';
export type TipoDocumento = 'credencial' | 'certificado' | 'carta';
export const NOME_DOCUMENTO: Record<TipoDocumento, string> = {
  credencial: 'Credencial de convenção ou denominação',
  certificado: 'Certificado de consagração ou ordenação',
  carta: 'Carta da liderança em papel timbrado',
};
export const UFS =
  'AC AL AP AM BA CE DF ES GO MA MT MS MG PA PB PR PE PI RJ RN RS RO RR SC SP SE TO'.split(' ');

export interface Autor {
  id: string;
  slug: string;
  nome: string;
  foto_url: string | null;
  igreja: string;
  verificado: boolean;
}
export interface PastorLista extends Autor {
  cidade: string;
  estado: string;
  denominacao: string | null;
  bio: string | null;
  seguidores: number;
  eu_sigo: boolean;
}
export interface LinksPastor {
  instagram?: string;
  youtube?: string;
  site?: string;
}
export interface PlanoResumo {
  id: string;
  titulo: string;
  descricao: string | null;
  capa_url: string | null;
  total_dias: number;
  biblia_inteira: boolean;
  visibilidade: 'publico' | 'seguidores' | 'igreja';
  inscritos: number;
}
export interface PastorPublico extends Autor {
  capa_url: string | null;
  cidade: string;
  estado: string;
  denominacao: string | null;
  cargo: 'titular' | 'auxiliar';
  bio: string | null;
  link_oficial: string;
  links: LinksPastor;
  status: StatusPastor;
  meu: boolean;
  seguidores: number;
  eu_sigo: boolean;
  planos: PlanoResumo[];
}
export interface MeuPerfilPastor {
  id: string;
  slug: string;
  nome_publico: string;
  nome_completo: string;
  foto_url: string | null;
  capa_url: string | null;
  igreja: string;
  cargo: 'titular' | 'auxiliar';
  cidade: string;
  estado: string;
  denominacao: string | null;
  bio: string | null;
  link_oficial: string;
  links: LinksPastor;
  status: StatusPastor;
  motivo_suspensao: string | null;
  seguidores: number;
  verificacao: {
    status: StatusVerificacao;
    mensagem: string | null;
    tipo_documento: TipoDocumento | null;
    enviada_em: string;
    analisado_em: string | null;
  } | null;
  /** Conteúdo oculto por denúncias, aguardando a revisão do administrador. */
  ocultos: { tipo: 'publicacao' | 'plano' | 'devocional'; id: string; titulo: string }[];
}
export interface MeuPlano extends PlanoResumo {
  status: 'rascunho' | 'publicado';
  oculto: boolean;
  modelo_origem: string;
  cobertos: number;
  devocionais: number;
}
export interface PlanoCompleto {
  id: string;
  titulo: string;
  descricao: string | null;
  capa_url: string | null;
  modelo_origem: string;
  total_dias: number;
  biblia_inteira: boolean;
  data_inicio: string | null;
  visibilidade: 'publico' | 'seguidores' | 'igreja';
  status: 'rascunho' | 'publicado';
  oculto: boolean;
  meu: boolean;
  autor: Autor;
  /** Capítulos de cada dia ("Gn.1"); índice 0 = dia 1. */
  dias: string[][];
  /** Dias com devocional no ar. */
  devocionais: number[];
  inscritos: number;
  inscricao: { data_inicio: string; dias_concluidos: number[]; ativa: boolean } | null;
}
export interface DevocionalPastor {
  dia: number;
  leituras: string;
  titulo: string;
  contexto: string;
  o_que_o_texto_diz: string;
  cristo_em_toda_a_biblia: string;
  para_hoje: string;
  oracao: string;
  audio_url: string | null;
  status: 'rascunho' | 'publicado';
  publicar_em: string | null;
  oculto?: boolean;
}
export interface DevocionalNoAr extends Omit<DevocionalPastor, 'status' | 'publicar_em'> {
  plano_id: string;
  autor: Autor;
}
export interface Publicacao {
  id: string;
  tipo: TipoPublicacao;
  titulo: string;
  resumo: string;
  corpo: string | null;
  livro: string | null;
  capitulo: number | null;
  versiculo_inicio: number | null;
  versiculo_fim: number | null;
  imagem_url: string | null;
  video_url: string | null;
  audio_url: string | null;
  visibilidade: 'publico' | 'seguidores';
  status: 'rascunho' | 'publicado';
  publicar_em: string | null;
  oculto: boolean;
  autor: Autor;
  leituras?: number;
}
export interface PublicacaoNova {
  id?: string;
  tipo: TipoPublicacao;
  titulo: string;
  corpo: string;
  livro: string | null;
  capitulo: number | null;
  versiculo_inicio: number | null;
  versiculo_fim: number | null;
  imagem_url: string | null;
  video_url: string | null;
  audio_url: string | null;
  visibilidade: 'publico' | 'seguidores';
  status: 'rascunho' | 'publicado';
  publicar_em: string | null;
}
export interface PlanoDoLeitor {
  plano_id: string;
  titulo: string;
  total_dias: number;
  data_inicio: string;
  dias_concluidos: number[];
  dias_com_leitura: number;
  /** null = plano concluído. */
  dia_atual: number | null;
  leituras: string[];
  devocional: DevocionalNoAr | null;
  autor: Autor;
}
export interface Painel {
  seguidores: number;
  planos: {
    id: string;
    titulo: string;
    status: 'rascunho' | 'publicado';
    inscritos: number;
    leram_hoje: number;
  }[];
  publicacoes: { id: string; titulo: string; tipo: TipoPublicacao; leituras: number }[];
  total_publicacoes: number;
}
export interface VerificacaoFila {
  id: string;
  status: StatusVerificacao;
  mensagem: string | null;
  tipo_documento: TipoDocumento | null;
  comprovacao_path: string | null;
  documento_foto_path: string | null;
  criado_em: string;
  pastor: {
    id: string;
    slug: string;
    nome_publico: string;
    nome_completo: string;
    foto_url: string | null;
    igreja: string;
    cargo: 'titular' | 'auxiliar';
    cidade: string;
    estado: string;
    denominacao: string | null;
    link_oficial: string;
    status: StatusPastor;
  };
}
export interface DenunciaFila {
  tipo: TipoDenuncia;
  conteudo_id: string;
  total: number;
  motivos: string[];
  pastor: { id: string; slug: string; nome: string; status: StatusPastor } | null;
  titulo: string | null;
  oculto: boolean;
}
export type TipoDenuncia = 'perfil' | 'plano' | 'devocional' | 'publicacao';

export const api = {
  // leitor
  explorar: (busca: string) => rpc<PastorLista[]>('pastores_explorar', { p_busca: busca }),
  perfil: (slug: string) => rpc<PastorPublico | null>('pastor_publico', { p_slug: slug }),
  seguir: (pastor: string, seguir: boolean) =>
    rpc<number>('pastor_seguir', { p_pastor: pastor, p_seguir: seguir }),
  seguindo: () => rpc<(Autor & { cidade: string; estado: string })[]>('seguindo_pastores'),
  publicacoesDoPastor: (slug: string, tipo: TipoPublicacao | null) =>
    rpc<Publicacao[]>('publicacoes_do_pastor', { p_slug: slug, p_tipo: tipo }),
  publicacoesSeguindo: (tipo: TipoPublicacao | null, limite = 30) =>
    rpc<Publicacao[]>('publicacoes_seguindo', { p_tipo: tipo, p_limite: limite }),
  publicacoesDaPassagem: (livro: string, capitulo: number, versiculo: number | null) =>
    rpc<Publicacao[]>('publicacoes_da_passagem', {
      p_livro: livro,
      p_capitulo: capitulo,
      p_versiculo: versiculo,
    }),
  publicacao: (id: string) => rpc<Publicacao | null>('publicacao_ver', { p_id: id }),
  plano: (id: string) => rpc<PlanoCompleto | null>('plano_ver', { p_id: id }),
  devocionalDoPlano: (plano: string, dia: number) =>
    rpc<DevocionalNoAr | null>('devocional_do_plano', { p_plano: plano, p_dia: dia }),
  entrarNoPlano: (id: string, dataInicio: string | null) =>
    rpc<{ trocou: boolean }>('plano_entrar', { p_id: id, p_data_inicio: dataInicio }),
  sairDoPlano: (id: string, apagar = false) =>
    rpc<null>('plano_sair', { p_id: id, p_apagar: apagar }),
  marcarDia: (id: string, dia: number, feito: boolean) =>
    rpc<number[]>('plano_marcar_dia', { p_id: id, p_dia: dia, p_feito: feito }),
  meuPlano: () => rpc<PlanoDoLeitor | null>('plano_meu'),
  denunciar: (tipo: TipoDenuncia, id: string, motivo: string) =>
    rpc<null>('denunciar', { p_tipo: tipo, p_id: id, p_motivo: motivo }),
  // pastor
  cadastrar: (p: Record<string, unknown>) => rpc<string>('pastor_cadastrar', { p }),
  meu: () => rpc<MeuPerfilPastor | null>('pastor_meu'),
  atualizar: (p: Record<string, unknown>) => rpc<StatusPastor>('pastor_atualizar', { p }),
  reenviar: (p: Record<string, unknown>) => rpc<null>('pastor_reenviar', { p }),
  meusPlanos: () => rpc<MeuPlano[]>('planos_meus'),
  salvarPlano: (p: Record<string, unknown>) => rpc<string>('plano_salvar', { p }),
  publicarPlano: (id: string, publicar: boolean) =>
    rpc<null>('plano_publicar', { p_id: id, p_publicar: publicar }),
  apagarPlano: (id: string) => rpc<null>('plano_apagar', { p_id: id }),
  meusDevocionais: (plano: string) =>
    rpc<DevocionalPastor[]>('devocionais_pastor_meus', { p_plano: plano }),
  salvarDevocionais: (plano: string, linhas: DevocionalPastor[]) =>
    rpc<number>('devocionais_pastor_salvar', { p_plano: plano, p_linhas: linhas }),
  apagarDevocional: (plano: string, dia: number) =>
    rpc<null>('devocional_pastor_apagar', { p_plano: plano, p_dia: dia }),
  minhasPublicacoes: () => rpc<Publicacao[]>('publicacoes_minhas'),
  salvarPublicacao: (p: PublicacaoNova) => rpc<string>('publicacao_salvar', { p }),
  apagarPublicacao: (id: string) => rpc<null>('publicacao_apagar', { p_id: id }),
  painel: () => rpc<Painel | null>('estudio_painel'),
  // administração
  filaVerificacao: (todas = false) =>
    rpc<VerificacaoFila[]>('admin_verificacoes', { p_todas: todas }),
  decidirVerificacao: (
    id: string,
    decisao: 'aprovar' | 'mais_informacao' | 'recusar',
    mensagem: string,
  ) =>
    rpc<null>('admin_verificacao_decidir', {
      p_id: id,
      p_decisao: decisao,
      p_mensagem: mensagem,
    }),
  suspender: (pastor: string, suspender: boolean, motivo: string) =>
    rpc<null>('admin_pastor_suspender', {
      p_pastor: pastor,
      p_suspender: suspender,
      p_motivo: motivo,
    }),
  filaDenuncias: () => rpc<DenunciaFila[]>('admin_denuncias'),
  decidirDenuncia: (tipo: TipoDenuncia, id: string, procedente: boolean, decisao: string) =>
    rpc<null>('admin_denuncia_decidir', {
      p_tipo: tipo,
      p_id: id,
      p_procedente: procedente,
      p_decisao: decisao,
    }),
};

/** Perfil de pastor de quem está logado: undefined = carregando; null = não tem. */
export function useMeuPerfilPastor() {
  const { pronto, local } = useLeitor();
  const [perfil, setPerfil] = useState<MeuPerfilPastor | null | undefined>(undefined);
  const [erro, setErro] = useState<string | null>(null);
  const recarregar = useCallback(async () => {
    try {
      setPerfil(await api.meu());
      setErro(null);
    } catch (e) {
      setErro((e as Error).message);
      setPerfil(null);
    }
  }, []);
  useEffect(() => {
    if (!pronto) return;
    if (local) return setPerfil(null);
    void recarregar();
  }, [pronto, local, recarregar]);
  return { pronto, local, perfil, erro, recarregar };
}

// ---------------------------------------------------------------- arquivos
const BUCKET_MIDIA = 'pastores-midia';
const BUCKET_DOCS = 'verificacao-docs';
const idArquivo = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;

/** Comprime no navegador antes de enviar: WebP, lado maior até 1600 px. */
export async function comprimirImagem(arquivo: File, lado = 1600): Promise<Blob> {
  if (!arquivo.type.startsWith('image/')) throw new Error('Escolha um arquivo de imagem.');
  const img = await createImageBitmap(arquivo).catch(() => null);
  if (!img) throw new Error('Não deu para ler esta imagem. Tente JPG ou PNG.');
  const escala = Math.min(1, lado / Math.max(img.width, img.height));
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(img.width * escala));
  c.height = Math.max(1, Math.round(img.height * escala));
  const g = c.getContext('2d');
  if (!g) throw new Error('Não deu para preparar a imagem neste navegador.');
  g.drawImage(img, 0, 0, c.width, c.height);
  img.close();
  const blob = await new Promise<Blob | null>((ok) => c.toBlob(ok, 'image/webp', 0.82));
  if (!blob) throw new Error('Não deu para comprimir a imagem.');
  return blob;
}

async function meuId(): Promise<string> {
  const { data } = await supabase().auth.getSession();
  const id = data.session?.user.id;
  if (!id) throw new Error('Entre na sua conta para enviar arquivos.');
  return id;
}

async function enviar(bucket: string, caminho: string, corpo: Blob, tipo: string) {
  const { error } = await supabase()
    .storage.from(bucket)
    .upload(caminho, corpo, { contentType: tipo, cacheControl: '31536000', upsert: false });
  if (error) {
    if (/exceeded|too large|size/i.test(error.message))
      throw new Error('O arquivo passa do tamanho permitido.');
    if (/mime|type/i.test(error.message)) throw new Error('Este tipo de arquivo não é aceito.');
    throw new Error('Não deu para enviar o arquivo agora. Tente de novo.');
  }
}

/** Foto, capa ou imagem de publicação: comprime e devolve o endereço público. */
export async function enviarImagem(
  arquivo: File,
  pasta: 'foto' | 'capa' | 'publicacao' | 'plano',
): Promise<string> {
  const blob = await comprimirImagem(arquivo);
  const caminho = `${await meuId()}/${pasta}/${idArquivo()}.webp`;
  await enviar(BUCKET_MIDIA, caminho, blob, 'image/webp');
  return supabase().storage.from(BUCKET_MIDIA).getPublicUrl(caminho).data.publicUrl;
}

const EXT_AUDIO: Record<string, string> = {
  'audio/mpeg': 'mp3',
  'audio/mp4': 'm4a',
  'audio/x-m4a': 'm4a',
  'audio/aac': 'aac',
  'audio/ogg': 'ogg',
  'audio/webm': 'webm',
  'audio/wav': 'wav',
};
/** 60 minutos de áudio cabem com folga em 80 MB. */
export const MAX_AUDIO_MB = 80;

/** Áudio gravado no celular (devocional ou pregação): devolve o endereço público. */
export async function enviarAudio(arquivo: File): Promise<string> {
  const ext = EXT_AUDIO[arquivo.type];
  if (!ext) throw new Error('Envie o áudio em MP3, M4A, AAC, OGG, WEBM ou WAV.');
  if (arquivo.size > MAX_AUDIO_MB * 1024 * 1024)
    throw new Error(`O áudio passa de ${MAX_AUDIO_MB} MB (cerca de 60 minutos).`);
  const caminho = `${await meuId()}/audio/${idArquivo()}.${ext}`;
  await enviar(BUCKET_MIDIA, caminho, arquivo, arquivo.type);
  return supabase().storage.from(BUCKET_MIDIA).getPublicUrl(caminho).data.publicUrl;
}

const EXT_DOC: Record<string, string> = {
  'application/pdf': 'pdf',
  'image/jpeg': 'jpg',
  'image/png': 'png',
};
/** Documento de verificação (PDF, JPG ou PNG até 10 MB) no bucket privado: devolve o caminho. */
export async function enviarDocumento(
  arquivo: File,
  nome: 'comprovacao' | 'documento',
): Promise<string> {
  const ext = EXT_DOC[arquivo.type];
  if (!ext) throw new Error('Envie o documento em PDF, JPG ou PNG.');
  if (arquivo.size > 10 * 1024 * 1024) throw new Error('O documento passa de 10 MB.');
  const caminho = `${await meuId()}/${nome}-${idArquivo()}.${ext}`;
  await enviar(BUCKET_DOCS, caminho, arquivo, arquivo.type);
  return caminho;
}

/** Só o administrador consegue: link temporário (5 minutos) para ver um anexo. */
export async function linkDoDocumento(caminho: string): Promise<string> {
  const { data, error } = await supabase().storage.from(BUCKET_DOCS).createSignedUrl(caminho, 300);
  if (error || !data) throw new Error('Não deu para abrir o anexo (ele pode ter sido apagado).');
  return data.signedUrl;
}

// ---------------------------------------------------------------- formato
export const rotuloPassagem = (p: {
  livro: string | null;
  capitulo: number | null;
  versiculo_inicio: number | null;
  versiculo_fim: number | null;
}) => {
  if (!p.livro || !p.capitulo) return null;
  const v = p.versiculo_inicio
    ? `.${p.versiculo_inicio}${p.versiculo_fim && p.versiculo_fim !== p.versiculo_inicio ? `-${p.versiculo_fim}` : ''}`
    : '';
  return `${p.livro} ${p.capitulo}${v}`;
};
export const linkPassagem = (p: {
  livro: string | null;
  capitulo: number | null;
  versiculo_inicio: number | null;
}) =>
  `/biblia?livro=${encodeURIComponent(p.livro ?? '')}&cap=${p.capitulo ?? 1}${p.versiculo_inicio ? `&v=${p.versiculo_inicio}` : ''}`;

const DATA = new Intl.DateTimeFormat('pt-BR', { day: 'numeric', month: 'short', year: 'numeric' });
export const dataCurta = (iso: string | null) => (iso ? DATA.format(new Date(iso)) : '');
export const plural = (n: number, um: string, varios: string) =>
  `${n.toLocaleString('pt-BR')} ${n === 1 ? um : varios}`;
