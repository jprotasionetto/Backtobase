'use client';

import { ErroDeTela } from '@/components/app/ErroDeTela';

/** Erro inesperado numa tela (dentro do layout do app: a navegação continua na tela). */
export default function Erro(props: { error: Error & { digest?: string }; reset: () => void }) {
  return <ErroDeTela {...props} />;
}
