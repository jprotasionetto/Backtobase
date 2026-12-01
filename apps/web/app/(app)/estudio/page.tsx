'use client';

import Link from 'next/link';
import { ErroComTentar, Esqueleto } from '@/components/app/Estados';
import { NOME_TIPO, useLista } from '@/components/app/Pastores';
import { PortaEstudio } from '@/components/app/PortaEstudio';
import { api, type Painel } from '@/lib/pastores';

function Numero({ valor, rotulo }: { valor: number; rotulo: string }) {
  return (
    <div className="cartao p-5">
      <p className="frase m-0 text-[3rem] leading-none text-ink">{valor.toLocaleString('pt-BR')}</p>
      <p className="m-0 mt-2 text-[0.875rem] text-ink-suave">{rotulo}</p>
    </div>
  );
}

function Numeros() {
  const { lista, erro, recarregar } = useLista<Painel>(
    () => api.painel().then((p) => (p ? [p] : [])),
    [],
  );
  if (erro) return <ErroComTentar mensagem={erro} aoTentar={recarregar} />;
  const p = lista?.[0];
  if (!lista) return <Esqueleto linhas={6} />;
  if (!p) return null;
  const inscritos = p.planos.reduce((s, l) => s + l.inscritos, 0);
  const leram = p.planos.reduce((s, l) => s + l.leram_hoje, 0);
  return (
    <>
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Numero valor={p.seguidores} rotulo="seguidores" />
        <Numero valor={inscritos} rotulo="pessoas nos seus planos" />
        <Numero valor={leram} rotulo="leram hoje" />
        <Numero valor={p.total_publicacoes} rotulo="publicações" />
      </div>
      <p className="mt-3 text-[0.8125rem] text-ink-muted">
        O painel mostra só números. Quem segue você e o que cada pessoa leu não aparecem para
        ninguém.
      </p>

      <section aria-labelledby="t-painel-planos" className="mt-10">
        <h2 id="t-painel-planos" className="frase m-0 text-[1.75rem] text-ink">
          Planos
        </h2>
        {p.planos.length === 0 ? (
          <p className="mt-3 text-ink-suave">
            Você ainda não tem plano.{' '}
            <Link href="/estudio/planos" className="text-ink underline underline-offset-4">
              Montar o primeiro
            </Link>
          </p>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[420px] border-collapse text-left text-[0.9375rem]">
              <thead>
                <tr className="border-b border-line text-ink-muted">
                  <th scope="col" className="py-2 pr-4 font-semibold">
                    Plano
                  </th>
                  <th scope="col" className="py-2 pr-4 font-semibold">
                    Inscritos
                  </th>
                  <th scope="col" className="py-2 font-semibold">
                    Leram hoje
                  </th>
                </tr>
              </thead>
              <tbody>
                {p.planos.map((l) => (
                  <tr key={l.id} className="border-b border-line">
                    <th scope="row" className="py-3 pr-4 font-normal text-ink">
                      <Link href={`/estudio/planos/editar?id=${l.id}`} className="hover:underline">
                        {l.titulo}
                      </Link>
                      {l.status === 'rascunho' && (
                        <span className="text-ink-muted"> · rascunho</span>
                      )}
                    </th>
                    <td className="py-3 pr-4 text-ink">{l.inscritos.toLocaleString('pt-BR')}</td>
                    <td className="py-3 text-ink">{l.leram_hoje.toLocaleString('pt-BR')}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section aria-labelledby="t-painel-pub" className="mt-10">
        <h2 id="t-painel-pub" className="frase m-0 text-[1.75rem] text-ink">
          Publicações mais lidas
        </h2>
        {p.publicacoes.length === 0 ? (
          <p className="mt-3 text-ink-suave">
            Nada publicado ainda.{' '}
            <Link href="/estudio/publicacoes" className="text-ink underline underline-offset-4">
              Escrever a primeira
            </Link>
          </p>
        ) : (
          <ol className="m-0 mt-4 flex list-none flex-col gap-2 p-0">
            {p.publicacoes.map((b) => (
              <li
                key={b.id}
                className="cartao flex items-center justify-between gap-4 px-5 py-3 text-ink"
              >
                <span className="min-w-0">
                  <span className="sobrelinha block text-ink-muted">{NOME_TIPO[b.tipo]}</span>
                  {b.titulo}
                </span>
                <span className="shrink-0 text-[0.875rem] text-ink-suave">
                  {b.leituras.toLocaleString('pt-BR')} {b.leituras === 1 ? 'leitura' : 'leituras'}
                </span>
              </li>
            ))}
          </ol>
        )}
      </section>
    </>
  );
}

/** Estúdio > Painel: seguidores, inscritos por plano, quantos leram hoje e as mais lidas. */
export default function Estudio() {
  return (
    <PortaEstudio
      titulo="Seu Estúdio."
      texto="Monte planos, escreva o devocional de cada dia e publique para quem segue você. Tudo grátis, sem limite."
    >
      {() => <Numeros />}
    </PortaEstudio>
  );
}
