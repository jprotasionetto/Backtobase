/** Estudos escritos por IA (Edge Function gerar-estudo + chave da Anthropic). Desligado: só mostra estudos já guardados. */
export const ESTUDOS_IA = process.env.NEXT_PUBLIC_ESTUDOS_IA === 'true';

/** Botão "Continuar com Google": ligar só depois de configurar o provedor Google no Supabase. */
export const LOGIN_GOOGLE = process.env.NEXT_PUBLIC_LOGIN_GOOGLE === 'true';

/** Botão "Continuar com a Apple": ligar só depois de configurar o provedor Apple no Supabase. */
export const LOGIN_APPLE = process.env.NEXT_PUBLIC_LOGIN_APPLE === 'true';

/**
 * Cadastro obrigatório (conta + nome completo + CPF) para usar o app. Ligado por padrão;
 * NEXT_PUBLIC_EXIGIR_CADASTRO=false volta ao app que funciona sem conta, com o progresso no aparelho.
 */
export const EXIGIR_CADASTRO = process.env.NEXT_PUBLIC_EXIGIR_CADASTRO !== 'false';

const texto = (v: string | undefined) => (v ?? '').trim() || null;

/**
 * PREENCHER_DONO: dados de contato e da empresa, lidos das variáveis de ambiente do deploy.
 * Enquanto uma delas não existir, as telas (Conta, Termos, Privacidade, mensagem do CPF) não
 * prometem o que não há: sem e-mail de suporte, nenhum texto manda "falar com o suporte".
 *  - NEXT_PUBLIC_EMAIL_SUPORTE: e-mail de atendimento (vira link mailto)
 *  - NEXT_PUBLIC_RAZAO_SOCIAL e NEXT_PUBLIC_CNPJ: quem oferece o serviço (aparecem nos Termos)
 */
export const CONTATO = {
  email: texto(process.env.NEXT_PUBLIC_EMAIL_SUPORTE),
  razaoSocial: texto(process.env.NEXT_PUBLIC_RAZAO_SOCIAL),
  cnpj: texto(process.env.NEXT_PUBLIC_CNPJ),
} as const;

const FRASE_SUPORTE = /\s*Para corrigir, fale com o suporte\./;
/**
 * Mensagens que vêm do banco dizendo "fale com o suporte": com e-mail de suporte configurado,
 * a frase passa a dizer para onde escrever; sem ele, a frase sai.
 */
export function ajustarMencaoAoSuporte(mensagem: string, email: string | null = CONTATO.email) {
  if (!FRASE_SUPORTE.test(mensagem)) return mensagem;
  return mensagem.replace(FRASE_SUPORTE, email ? ` Para corrigir, escreva para ${email}.` : '');
}
