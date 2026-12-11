'use client';

import { ErroDeTela } from '@/components/app/ErroDeTela';

/** Erro inesperado numa tela (páginas fora do app). */
export default function Erro(props: { error: Error & { digest?: string }; reset: () => void }) {
  return <ErroDeTela {...props} />;
}
