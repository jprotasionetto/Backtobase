'use client';

import { createContext, useCallback, useContext, useState } from 'react';

type TipoAviso = 'info' | 'erro' | 'sucesso';
interface Aviso {
  id: number;
  texto: string;
  tipo: TipoAviso;
  acao?: { rotulo: string; fazer: () => void };
}

const Ctx = createContext<(texto: string, tipo?: TipoAviso, acao?: Aviso['acao']) => void>(
  () => undefined,
);
export const useAviso = () => useContext(Ctx);

/** Avisos curtos no rodapé (role=status), somem sozinhos. */
export function ProvedorAvisos({ children }: { children: React.ReactNode }) {
  const [avisos, setAvisos] = useState<Aviso[]>([]);
  const avisar = useCallback((texto: string, tipo: TipoAviso = 'info', acao?: Aviso['acao']) => {
    const id = Date.now() + Math.random();
    setAvisos((a) => [...a.slice(-2), { id, texto, tipo, ...(acao ? { acao } : {}) }]);
    setTimeout(() => setAvisos((a) => a.filter((x) => x.id !== id)), acao ? 7000 : 4000);
  }, []);
  return (
    <Ctx.Provider value={avisar}>
      {children}
      <div
        role="status"
        aria-live="polite"
        className="pointer-events-none fixed inset-x-0 bottom-[calc(88px+env(safe-area-inset-bottom))] z-50 flex flex-col items-center gap-2 px-4 md:bottom-6"
      >
        {avisos.map((a) => (
          <div
            key={a.id}
            className={`entra pointer-events-auto flex max-w-md items-center gap-4 rounded-md px-4 py-3 text-[0.9375rem] shadow-float ${
              a.tipo === 'erro'
                ? 'bg-base-noite text-[#EDE6DA] ring-1 ring-base-laranja'
                : 'bg-base-noite text-[#EDE6DA]'
            }`}
          >
            <span>{a.texto}</span>
            {a.acao && (
              <button
                type="button"
                onClick={a.acao.fazer}
                className="min-h-11 font-semibold text-base-laranja-claro"
              >
                {a.acao.rotulo}
              </button>
            )}
          </div>
        ))}
      </div>
    </Ctx.Provider>
  );
}
