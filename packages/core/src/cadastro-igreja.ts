/**
 * Validações do cadastro completo da igreja (CNPJ, chave PIX, conta, razão social).
 * As mesmas regras existem no banco (funções bb_cnpj_valido, bb_normalizar_nome, bb_pix_normalizar);
 * aqui elas servem ao formulário e aos testes.
 */

const soDigitos = (v: string) => v.replace(/\D/g, '');

/** Tira a máscara do CNPJ. Aceita o CNPJ alfanumérico (12 letras ou dígitos e 2 dígitos). */
export function limparCnpj(v: string): string {
  return v
    .toUpperCase()
    .replace(/[^0-9A-Z]/g, '')
    .slice(0, 14);
}

/** "12345678000195" -> "12.345.678/0001-95" (funciona com o valor parcial, durante a digitação). */
export function mascararCnpj(v: string): string {
  const c = limparCnpj(v);
  let s = c.slice(0, 2);
  if (c.length > 2) s += '.' + c.slice(2, 5);
  if (c.length > 5) s += '.' + c.slice(5, 8);
  if (c.length > 8) s += '/' + c.slice(8, 12);
  if (c.length > 12) s += '-' + c.slice(12, 14);
  return s;
}

function digitoCnpj(base: string): number {
  let soma = 0;
  let peso = 2;
  for (let i = base.length - 1; i >= 0; i--) {
    soma += (base.charCodeAt(i) - 48) * peso;
    peso = peso === 9 ? 2 : peso + 1;
  }
  const resto = soma % 11;
  return resto < 2 ? 0 : 11 - resto;
}

/** Confere formato e os dois dígitos verificadores (módulo 11), numérico ou alfanumérico. */
export function validarCnpj(v: string): boolean {
  const c = limparCnpj(v);
  if (!/^[0-9A-Z]{12}[0-9]{2}$/.test(c)) return false;
  if (/^(.)\1{13}$/.test(c)) return false;
  const d1 = digitoCnpj(c.slice(0, 12));
  const d2 = digitoCnpj(c.slice(0, 12) + String(d1));
  return c.slice(12) === `${d1}${d2}`;
}

/** "77001000" -> "77001-000". */
export function mascararCep(v: string): string {
  const d = soDigitos(v).slice(0, 8);
  return d.length > 5 ? `${d.slice(0, 5)}-${d.slice(5)}` : d;
}
export const validarCep = (v: string) => /^\d{8}$/.test(soDigitos(v));

function dddENumero(v: string): string {
  let d = soDigitos(v);
  if (d.length > 11 && d.startsWith('55')) d = d.slice(2);
  return d.slice(0, 11);
}

/** Telefone brasileiro com DDD: "(63) 99999-0000" ou "(63) 3222-0000". */
export function mascararTelefone(v: string): string {
  const d = dddENumero(v);
  if (d.length <= 2) return d.length ? `(${d}` : '';
  const meio = d.length > 10 ? 7 : 6;
  let s = `(${d.slice(0, 2)}) ${d.slice(2, meio)}`;
  if (d.length > meio) s += `-${d.slice(meio)}`;
  return s;
}
/** DDD válido (11 a 99) e 8 dígitos (fixo) ou 9 dígitos começando em 9 (celular). */
export const validarTelefone = (v: string) => /^[1-9][1-9](9\d{8}|[2-5]\d{7})$/.test(dddENumero(v));

export const validarEmail = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim());

export type TipoPix = 'aleatoria' | 'telefone' | 'cnpj';
export const NOME_TIPO_PIX: Record<TipoPix, string> = {
  aleatoria: 'Chave aleatória',
  telefone: 'Telefone',
  cnpj: 'CNPJ',
};

/** Máscara da chave conforme o tipo, durante a digitação. */
export function mascararPix(tipo: TipoPix, v: string): string {
  if (tipo === 'cnpj') return mascararCnpj(v);
  if (tipo === 'telefone') return mascararTelefone(v);
  const h = v
    .toLowerCase()
    .replace(/[^0-9a-f]/g, '')
    .slice(0, 32);
  return [h.slice(0, 8), h.slice(8, 12), h.slice(12, 16), h.slice(16, 20), h.slice(20)]
    .filter(Boolean)
    .join('-');
}

/**
 * Forma guardada da chave: aleatória = UUID em minúsculas; telefone = +55 e 11 dígitos
 * (celular); CNPJ = 14 caracteres sem máscara, igual ao CNPJ da igreja quando ele é informado.
 * Devolve null se a chave for inválida para o tipo.
 */
export function normalizarPix(tipo: TipoPix, v: string, cnpjDaIgreja?: string): string | null {
  if (tipo === 'aleatoria') {
    const m = mascararPix('aleatoria', v);
    return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(m) ? m : null;
  }
  if (tipo === 'telefone') {
    const d = dddENumero(v);
    return /^[1-9][1-9]9\d{8}$/.test(d) ? `+55${d}` : null;
  }
  const c = limparCnpj(v);
  if (!validarCnpj(c)) return null;
  if (cnpjDaIgreja !== undefined && limparCnpj(cnpjDaIgreja) !== c) return null;
  return c;
}

/**
 * Compara razões sociais ignorando acentos, maiúsculas, pontuação e espaços repetidos:
 * "Igreja Batista Central de Palmas." = "IGREJA BATISTA CENTRAL DE PALMAS".
 */
export function normalizarRazaoSocial(v: string): string {
  return v
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, ' ')
    .trim();
}
export const mesmaRazaoSocial = (a: string, b: string) =>
  normalizarRazaoSocial(a) !== '' && normalizarRazaoSocial(a) === normalizarRazaoSocial(b);

export interface ContaRepasse {
  banco_codigo: string;
  agencia: string;
  conta: string;
  digito: string;
}
/** Formato da conta corrente: banco com 3 dígitos, agência com 4, conta até 12 e um dígito (0 a 9 ou X). */
export function errosDaConta(c: Partial<ContaRepasse>): string[] {
  const e: string[] = [];
  if (!/^\d{3}$/.test(c.banco_codigo ?? '')) e.push('Escolha o banco na lista.');
  if (!/^\d{4}$/.test(c.agencia ?? ''))
    e.push('A agência tem 4 dígitos, sem o dígito verificador.');
  if (!/^\d{1,12}$/.test(c.conta ?? '')) e.push('A conta tem só números, sem o dígito.');
  if (!/^[0-9Xx]$/.test(c.digito ?? '')) e.push('O dígito da conta é um número ou a letra X.');
  return e;
}
