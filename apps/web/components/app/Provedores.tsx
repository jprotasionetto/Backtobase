'use client';

import { ProvedorLeitor } from '@/lib/leitor';
import { ProvedorAvisos } from './Avisos';

export function Provedores({ children }: { children: React.ReactNode }) {
  return (
    <ProvedorAvisos>
      <ProvedorLeitor>{children}</ProvedorLeitor>
    </ProvedorAvisos>
  );
}
