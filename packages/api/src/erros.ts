/** Erros com mensagem em português, prontos para a interface. */
export class ErroBB extends Error {
  constructor(
    message: string,
    readonly codigo: string,
    readonly causa?: unknown,
  ) {
    super(message);
    this.name = 'ErroBB';
  }
}

export function falhar(acao: string, erro: { message?: string; code?: string } | null): never {
  const codigo = erro?.code ?? 'desconhecido';
  const offline =
    typeof navigator !== 'undefined' && 'onLine' in navigator && navigator.onLine === false;
  const msg = offline
    ? 'Sem conexão agora. Assim que voltar, a gente tenta de novo.'
    : `Não deu para ${acao} agora. Tente de novo.`;
  throw new ErroBB(msg, offline ? 'offline' : codigo, erro);
}
