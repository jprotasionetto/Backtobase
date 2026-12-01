'use client';

import { useEffect, useState } from 'react';
import type { Fonte } from '@/lib/dados';
import { rpc } from '@/lib/rpc';

const data = (iso: string) => {
  const [a, m, d] = iso.split('-');
  return d && m && a ? `${d}/${m}/${a}` : iso;
};

/**
 * Fontes de dados e licenças. Começa com a cópia que vai junto com o app (funciona sem
 * internet) e, quando há conexão, troca pela tabela `fontes` do banco.
 */
export function ListaFontes({ iniciais }: { iniciais: Fonte[] }) {
  const [fontes, setFontes] = useState(iniciais);
  useEffect(() => {
    let vivo = true;
    rpc<Fonte[]>('fontes_listar')
      .then((r) => {
        if (!vivo || !Array.isArray(r) || r.length === 0) return;
        // Fonte que já vai com o app mas ainda não está na tabela (ex.: KJV) continua aparecendo.
        const ids = new Set(r.map((f) => f.id));
        const soLocais = iniciais.filter((f) => !ids.has(f.id));
        setFontes([...r, ...soLocais].sort((a, b) => a.ordem - b.ordem));
      })
      .catch(() => undefined);
    return () => {
      vivo = false;
    };
  }, [iniciais]);

  return (
    <ul className="mt-8 flex flex-col gap-4">
      {fontes.map((f) => (
        <li key={f.id} className="cartao flex flex-col gap-3 p-5">
          <h2 className="font-ui text-[1.125rem] font-semibold leading-snug text-ink">{f.nome}</h2>
          <p className="border-l-2 border-[var(--ouro)] pl-3 text-[1rem] leading-relaxed text-ink">
            {f.atribuicao}
          </p>
          <p className="text-[0.9375rem] leading-relaxed text-ink-suave">{f.uso}</p>
          <dl className="grid gap-x-5 gap-y-1 text-[0.8125rem] sm:grid-cols-[auto_1fr]">
            <dt className="text-ink-muted">Licença</dt>
            <dd className="text-ink">{f.licenca}</dd>
            <dt className="text-ink-muted">Origem</dt>
            <dd className="min-w-0">
              <a
                href={f.url}
                target="_blank"
                rel="noreferrer"
                className="inline-block break-all py-1 text-ink underline underline-offset-4"
              >
                {f.url}
              </a>
            </dd>
            <dt className="text-ink-muted">Versão importada</dt>
            <dd className="break-all text-ink-suave">{f.commit}</dd>
            <dt className="text-ink-muted">Importado em</dt>
            <dd className="text-ink-suave">{data(f.importado_em)}</dd>
          </dl>
        </li>
      ))}
    </ul>
  );
}
