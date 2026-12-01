'use client';

import { useCallback, useEffect, useState } from 'react';
import { useAviso } from '@/components/app/Avisos';
import { PortaIgreja } from '@/components/app/PortaIgreja';
import { api, NOME_PAPEL, type MinhaIgreja, type Papel } from '@/lib/igreja';

function Membros({ m }: { m: MinhaIgreja }) {
  const avisar = useAviso();
  const [lista, setLista] = useState<Awaited<ReturnType<typeof api.membros>> | null>(null);
  const carregar = useCallback(
    () =>
      api
        .membros()
        .then(setLista)
        .catch((e: Error) => {
          avisar(e.message, 'erro');
          setLista([]);
        }),
    [avisar],
  );
  useEffect(() => void carregar(), [carregar]);
  if (m.papel !== 'titular')
    return <p className="mt-8 text-ink-muted">Só o pastor titular define os papéis.</p>;
  return (
    <>
      <p className="mt-4 text-ink-suave">
        Código de convite da igreja:{' '}
        <strong className="tracking-[0.2em] text-ink">{m.igreja.codigo}</strong>
      </p>
      {lista === null ? (
        <p className="mt-8 text-ink-muted">Carregando…</p>
      ) : (
        <ul className="m-0 mt-8 flex list-none flex-col gap-2 p-0">
          {lista.map((x) => (
            <li
              key={x.user_id}
              className="cartao flex flex-wrap items-center justify-between gap-3 p-4"
            >
              <span className="font-semibold text-ink">{x.nome}</span>
              <label className="flex items-center gap-2 text-[0.875rem] text-ink-muted">
                <span className="sr-only">Papel de {x.nome}</span>
                <select
                  value={x.papel}
                  onChange={(e) =>
                    void api
                      .definirPapel(x.user_id, e.target.value as Papel)
                      .then(carregar)
                      .then(() => avisar('Papel atualizado.', 'sucesso'))
                      .catch((er: Error) => avisar(er.message, 'erro'))
                  }
                  className="min-h-11 rounded-sm border border-line bg-surface px-3 text-ink"
                >
                  {(Object.keys(NOME_PAPEL) as Papel[]).map((p) => (
                    <option key={p} value={p}>
                      {NOME_PAPEL[p]}
                    </option>
                  ))}
                </select>
              </label>
            </li>
          ))}
        </ul>
      )}
      <p className="mt-6 text-[0.8125rem] text-ink-muted">
        Aqui aparecem só o nome e o papel. A leitura, as anotações e o diário de cada pessoa nunca
        ficam visíveis para a igreja.
      </p>
    </>
  );
}

export default function MembrosEPapeis() {
  return (
    <PortaIgreja
      titulo="Membros e papéis"
      texto="Pastor titular, autores (mídia), líderes de célula e membros."
    >
      {(m) => <Membros m={m} />}
    </PortaIgreja>
  );
}
