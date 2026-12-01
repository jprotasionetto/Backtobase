// Conferência do CNPJ na base pública da Receita (BrasilAPI) e envio do cadastro da igreja.
// Sem dependências externas: a busca HTTP e o banco entram por parâmetro, para testar sem rede.

export type EstadoReceita = 'ok' | 'nao_encontrado' | 'instavel';

/** O que fica gravado em igrejas_cadastro.receita (o banco é quem decide se as checagens passam). */
export interface ResultadoReceita {
  estado: EstadoReceita;
  cnpj: string;
  fonte: 'brasilapi';
  razao_social?: string;
  situacao?: string;
  natureza_codigo?: string;
  natureza_descricao?: string;
  /** Motivo técnico curto, só para o registro (ex.: "http 503", "tempo esgotado"). */
  detalhe?: string;
}

export interface RespostaHttp {
  status: number;
  json(): Promise<unknown>;
}
export type Buscar = (url: string, opcoes: { signal: AbortSignal }) => Promise<RespostaHttp>;

export const URL_RECEITA = 'https://brasilapi.com.br/api/cnpj/v1/';
/** Até 3 tentativas em 1 hora, com este intervalo entre elas. */
export const MAX_TENTATIVAS = 3;
export const INTERVALO_TENTATIVAS_MS = 20 * 60 * 1000;

const texto = (v: unknown) => (typeof v === 'string' || typeof v === 'number' ? String(v) : '');

/**
 * Consulta um CNPJ. 200 vira `ok` com os campos que importam; 400 e 404 viram `nao_encontrado`;
 * qualquer outra coisa (429, 5xx, rede fora, resposta ilegível, demora) vira `instavel`.
 */
export async function consultarReceita(
  cnpj: string,
  buscar: Buscar,
  tempoLimiteMs = 8000,
): Promise<ResultadoReceita> {
  const base = { cnpj, fonte: 'brasilapi' as const };
  const controle = new AbortController();
  const relogio = setTimeout(() => controle.abort(), tempoLimiteMs);
  try {
    const r = await buscar(URL_RECEITA + encodeURIComponent(cnpj), { signal: controle.signal });
    if (r.status === 404 || r.status === 400)
      return { ...base, estado: 'nao_encontrado', detalhe: `http ${r.status}` };
    if (r.status !== 200) return { ...base, estado: 'instavel', detalhe: `http ${r.status}` };
    const corpo = (await r.json()) as Record<string, unknown> | null;
    const razao = texto(corpo?.['razao_social']).trim();
    if (!corpo || !razao)
      return { ...base, estado: 'instavel', detalhe: 'resposta sem razão social' };
    return {
      ...base,
      estado: 'ok',
      razao_social: razao,
      situacao: texto(corpo['descricao_situacao_cadastral']).trim().toUpperCase(),
      natureza_codigo: texto(corpo['codigo_natureza_juridica']).replace(/\D/g, ''),
      natureza_descricao: texto(corpo['natureza_juridica']).trim(),
    };
  } catch (e) {
    const abortou = controle.signal.aborted;
    return {
      ...base,
      estado: 'instavel',
      detalhe: abortou ? 'tempo esgotado' : e instanceof Error ? e.name : 'falha de rede',
    };
  } finally {
    clearTimeout(relogio);
  }
}

/** Estado do cadastro antes de consultar (função bb_receita_pedido). */
export interface PedidoReceita {
  cnpj: string | null;
  cnpj_valido: boolean;
  simulado: boolean;
  listagem: string;
  /** Tentativas que falharam por instabilidade na última hora. */
  tentativas: number;
  ultima_tentativa: string | null;
}
export interface ItemChecagem {
  item: string;
  ok: boolean;
  motivo: string | null;
  simulada?: boolean;
}
export interface ResultadoEnvio {
  listada: boolean;
  itens: ItemChecagem[];
  cnpj_simulado?: boolean;
  ja_estava?: boolean;
}
export interface RepositorioCadastro {
  pedido(usuario: string): Promise<PedidoReceita>;
  registrar(
    usuario: string,
    r: ResultadoReceita,
  ): Promise<{ tentativas: number; esgotou: boolean }>;
  enviar(usuario: string): Promise<ResultadoEnvio>;
}

export type SaidaConferencia =
  | { tipo: 'enviado'; resultado: ResultadoEnvio }
  | { tipo: 'aguardando'; tentativas: number; proxima_em: string; mensagem: string };

const aguardar = (tentativas: number, proxima: number): SaidaConferencia => ({
  tipo: 'aguardando',
  tentativas,
  proxima_em: new Date(proxima).toISOString(),
  mensagem: `A Receita Federal está instável agora (tentativa ${tentativas} de ${MAX_TENTATIVAS}). Vamos tentar de novo em alguns minutos; o cadastro fica guardado.`,
});

/**
 * "Enviar cadastro": consulta a Receita quando é preciso e manda o banco rodar as checagens.
 * - Modo simulado, igreja já listada ou CNPJ com dígitos inválidos: não consulta a Receita.
 * - Instabilidade: conta a tentativa e pede para tentar de novo; na 3ª em 1 hora, devolve ao pastor.
 */
export async function conferirEEnviar(
  usuario: string,
  deps: { repo: RepositorioCadastro; buscar: Buscar; agora?: () => number; tempoLimiteMs?: number },
): Promise<SaidaConferencia> {
  const agora = deps.agora ?? Date.now;
  const pedido = await deps.repo.pedido(usuario);
  if (pedido.simulado || pedido.listagem === 'listada' || !pedido.cnpj || !pedido.cnpj_valido)
    return { tipo: 'enviado', resultado: await deps.repo.enviar(usuario) };

  if (pedido.tentativas > 0 && pedido.tentativas < MAX_TENTATIVAS && pedido.ultima_tentativa) {
    const proxima = new Date(pedido.ultima_tentativa).getTime() + INTERVALO_TENTATIVAS_MS;
    if (agora() < proxima) return aguardar(pedido.tentativas, proxima);
  }

  const r = await consultarReceita(pedido.cnpj, deps.buscar, deps.tempoLimiteMs);
  const registro = await deps.repo.registrar(usuario, r);
  if (r.estado === 'instavel' && !registro.esgotou)
    return aguardar(registro.tentativas, agora() + INTERVALO_TENTATIVAS_MS);
  return { tipo: 'enviado', resultado: await deps.repo.enviar(usuario) };
}
