/**
 * Validações do cadastro da pessoa (nome completo e CPF).
 * As mesmas regras existem no banco (funções cpf_valido e bb_nome_completo);
 * aqui elas servem ao formulário e aos testes.
 */

/** Tira a máscara do CPF e limita a 11 dígitos. */
export function limparCpf(v: string): string {
  return v.replace(/\D/g, '').slice(0, 11);
}

/** "52998224725" -> "529.982.247-25" (funciona com o valor parcial, durante a digitação). */
export function mascararCpf(v: string): string {
  const c = limparCpf(v);
  let s = c.slice(0, 3);
  if (c.length > 3) s += '.' + c.slice(3, 6);
  if (c.length > 6) s += '.' + c.slice(6, 9);
  if (c.length > 9) s += '-' + c.slice(9, 11);
  return s;
}

function digitoCpf(base: string): number {
  let soma = 0;
  for (let i = 0; i < base.length; i++) soma += (base.charCodeAt(i) - 48) * (base.length + 1 - i);
  const resto = (soma * 10) % 11;
  return resto === 10 ? 0 : resto;
}

/**
 * Confere os 11 dígitos e os dois verificadores (módulo 11), com ou sem pontuação.
 * Recusa sequências repetidas (111.111.111-11), que passam na conta mas não existem.
 */
export function validarCpf(v: string): boolean {
  if (!/^[\d.\-\s]*$/.test(v)) return false;
  const c = v.replace(/\D/g, '');
  if (!/^\d{11}$/.test(c)) return false;
  if (/^(\d)\1{10}$/.test(c)) return false;
  const d1 = digitoCpf(c.slice(0, 9));
  const d2 = digitoCpf(c.slice(0, 9) + String(d1));
  return c.slice(9) === `${d1}${d2}`;
}

/** Tira espaços sobrando do nome ("  Maria   da Silva " -> "Maria da Silva"). */
export function normalizarNomeCompleto(v: string): string {
  return v.trim().replace(/\s+/g, ' ');
}

export type ErroNomeCompleto = 'curto' | 'caracteres' | 'longo';

/** Nome e sobrenome: pelo menos duas palavras de duas letras, só letras, até 120 caracteres. */
export function erroNomeCompleto(v: string): ErroNomeCompleto | null {
  const nome = normalizarNomeCompleto(v);
  if (nome.length > 120) return 'longo';
  if (/[0-9@_<>/\\|{}()=+*&^%$#!?;:",[\]]/.test(nome)) return 'caracteres';
  if (nome.split(' ').filter((p) => p.length >= 2).length < 2) return 'curto';
  return null;
}
export const validarNomeCompleto = (v: string) => erroNomeCompleto(v) === null;

/** As 27 unidades da federação, em ordem alfabética do nome. */
export const UFS = [
  { sigla: 'AC', nome: 'Acre' },
  { sigla: 'AL', nome: 'Alagoas' },
  { sigla: 'AP', nome: 'Amapá' },
  { sigla: 'AM', nome: 'Amazonas' },
  { sigla: 'BA', nome: 'Bahia' },
  { sigla: 'CE', nome: 'Ceará' },
  { sigla: 'DF', nome: 'Distrito Federal' },
  { sigla: 'ES', nome: 'Espírito Santo' },
  { sigla: 'GO', nome: 'Goiás' },
  { sigla: 'MA', nome: 'Maranhão' },
  { sigla: 'MT', nome: 'Mato Grosso' },
  { sigla: 'MS', nome: 'Mato Grosso do Sul' },
  { sigla: 'MG', nome: 'Minas Gerais' },
  { sigla: 'PA', nome: 'Pará' },
  { sigla: 'PB', nome: 'Paraíba' },
  { sigla: 'PR', nome: 'Paraná' },
  { sigla: 'PE', nome: 'Pernambuco' },
  { sigla: 'PI', nome: 'Piauí' },
  { sigla: 'RJ', nome: 'Rio de Janeiro' },
  { sigla: 'RN', nome: 'Rio Grande do Norte' },
  { sigla: 'RS', nome: 'Rio Grande do Sul' },
  { sigla: 'RO', nome: 'Rondônia' },
  { sigla: 'RR', nome: 'Roraima' },
  { sigla: 'SC', nome: 'Santa Catarina' },
  { sigla: 'SP', nome: 'São Paulo' },
  { sigla: 'SE', nome: 'Sergipe' },
  { sigla: 'TO', nome: 'Tocantins' },
] as const;
export const validarUf = (v: string) => UFS.some((u) => u.sigla === v);

/** Tira espaços sobrando do nome da cidade. */
export const normalizarCidade = (v: string) => v.trim().replace(/\s+/g, ' ');
/** Cidade em texto livre: 2 a 80 caracteres, sem números nem símbolos estranhos. */
export function validarCidade(v: string): boolean {
  const c = normalizarCidade(v);
  return c.length >= 2 && c.length <= 80 && !/[0-9@_<>/\\|{}=+*^%$#;:"]/.test(c);
}
