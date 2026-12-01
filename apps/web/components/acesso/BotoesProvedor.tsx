'use client';

/**
 * Botões "Continuar com Google" e "Continuar com a Apple".
 * Seguem as diretrizes de cada marca de forma sóbria: fundo branco (a tela de entrada é sempre
 * escura), símbolo oficial em SVG embutido, texto sem caixa alta e sem trocar o nome da marca.
 */

const BASE =
  'flex min-h-12 w-full items-center justify-center gap-3 rounded-full border border-[#747775] bg-white px-5 font-ui text-[1rem] font-semibold text-[#1F1F1F] transition-opacity hover:opacity-90 disabled:opacity-60';

function SimboloGoogle() {
  return (
    <svg aria-hidden width="20" height="20" viewBox="0 0 48 48" className="shrink-0">
      <path
        fill="#EA4335"
        d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
      />
      <path
        fill="#4285F4"
        d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
      />
      <path
        fill="#FBBC05"
        d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
      />
      <path
        fill="#34A853"
        d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
      />
    </svg>
  );
}

function SimboloApple() {
  return (
    <svg
      aria-hidden
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="#000000"
      className="-mt-0.5 shrink-0"
    >
      <path d="M17.05 12.54c-.03-2.75 2.25-4.07 2.35-4.14-1.28-1.87-3.27-2.13-3.98-2.16-1.69-.17-3.31 1-4.17 1-.86 0-2.19-.97-3.6-.95-1.85.03-3.56 1.08-4.51 2.73-1.92 3.33-.49 8.27 1.38 10.98.92 1.32 2.01 2.81 3.44 2.76 1.38-.06 1.9-.89 3.57-.89 1.67 0 2.14.89 3.6.86 1.49-.03 2.43-1.35 3.34-2.68 1.05-1.54 1.49-3.03 1.51-3.11-.03-.01-2.9-1.11-2.93-4.4zM14.3 4.45c.76-.92 1.27-2.2 1.13-3.47-1.09.04-2.42.73-3.2 1.65-.7.81-1.32 2.11-1.15 3.36 1.22.09 2.46-.62 3.22-1.54z" />
    </svg>
  );
}

export function BotaoGoogle({
  rotulo,
  aoClicar,
  desligado = false,
}: {
  rotulo: string;
  aoClicar: () => void;
  desligado?: boolean;
}) {
  return (
    <button type="button" onClick={aoClicar} disabled={desligado} className={BASE}>
      <SimboloGoogle />
      {rotulo}
    </button>
  );
}

export function BotaoApple({
  rotulo,
  aoClicar,
  desligado = false,
}: {
  rotulo: string;
  aoClicar: () => void;
  desligado?: boolean;
}) {
  return (
    <button type="button" onClick={aoClicar} disabled={desligado} className={BASE}>
      <SimboloApple />
      {rotulo}
    </button>
  );
}
