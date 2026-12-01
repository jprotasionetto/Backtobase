'use client';

import { CabecalhoArte } from '@/components/app/HeroArte';
import {
  livroPorAb,
  parseReferencia,
  rotuloReferencia,
  separarTituloSalmo,
  type Referencia,
  type RespostaBusca,
  type ResultadoBusca,
} from '@back-to-base/core';
import { livros } from '@back-to-base/data';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useRef, useState } from 'react';
import { Carregando } from '@/components/app/Estados';
import {
  Abas,
  AvisoRevisao,
  CampoBusca,
  ChipPassagem,
  CreditoFonte,
  Selo,
  useDados,
} from '@/components/app/Ferramentas';
import { idiomaAtual } from '@/lib/i18n';
import { carregarLivro } from '@/lib/biblia';
import { hrefBiblia, type Colecao } from '@/lib/dados';

const ATALHOS = ['amor', 'fé', 'graça', 'perdão', 'ansiedade'];
const PASSO = 50;
const TESTAMENTOS = [
  ['todos', 'Toda a Bíblia'],
  ['at', 'Antigo Testamento'],
  ['nt', 'Novo Testamento'],
] as const;
type Testamento = (typeof TESTAMENTOS)[number][0];

function Destaque({ r }: { r: ResultadoBusca }) {
  const partes: React.ReactNode[] = [];
  let i = 0;
  r.destaques.forEach(([a, b], k) => {
    if (a < i) return;
    partes.push(
      r.texto.slice(i, a),
      <mark key={k} className="rounded-[3px] bg-[rgb(212_168_87/0.28)] px-0.5 text-ink">
        {r.texto.slice(a, b)}
      </mark>,
    );
    i = b;
  });
  partes.push(r.texto.slice(i));
  return <>{partes}</>;
}

/** A passagem pedida por referência ("1 Co 13:4-7"), aberta na própria página. */
function Passagem({ referencia }: { referencia: Referencia }) {
  const { livro, capitulo, versiculoInicio, versiculoFim } = referencia;
  const [versos, setVersos] = useState<{ n: number; texto: string }[] | null>(null);
  const [erro, setErro] = useState(false);
  useEffect(() => {
    let vivo = true;
    setVersos(null);
    setErro(false);
    carregarLivro(livro.ab)
      .then((t) => {
        if (!vivo) return;
        const cap = t[capitulo - 1] ?? [];
        const ini = versiculoInicio ?? 1;
        const fim = Math.min(
          versiculoFim ?? (versiculoInicio ? versiculoInicio : cap.length),
          cap.length,
        );
        setVersos(
          cap.slice(ini - 1, fim).map((bruto, k) => ({
            n: ini + k,
            texto: separarTituloSalmo(bruto).texto,
          })),
        );
      })
      .catch(() => vivo && setErro(true));
    return () => {
      vivo = false;
    };
  }, [livro.ab, capitulo, versiculoInicio, versiculoFim]);

  const rotulo = rotuloReferencia(referencia, true);
  return (
    <section aria-labelledby="t-passagem" className="cartao flex flex-col gap-4 p-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="rotulo-ouro">Passagem</p>
          <h2 id="t-passagem" className="frase mt-2 text-[2.25rem] leading-none text-ink">
            {rotulo}
          </h2>
        </div>
        <Link
          href={hrefBiblia(livro.ab, capitulo, versiculoInicio)}
          className="botao-principal min-h-11"
        >
          Abrir na Bíblia
        </Link>
      </div>
      {erro && <p className="text-ink-suave">Não deu para abrir este livro agora.</p>}
      {!erro && !versos && (
        <p role="status" className="text-ink-muted">
          Abrindo a passagem…
        </p>
      )}
      {versos?.length === 0 && (
        <p className="text-ink-suave">Este capítulo não tem esse versículo.</p>
      )}
      {versos && versos.length > 0 && (
        <p className="font-read text-[1.1875rem] leading-[1.65] text-ink">
          {versos.map((v) => (
            <span key={v.n}>
              <sup className="mr-1 font-ui text-[0.6875rem] font-semibold text-ouro">{v.n}</sup>
              {v.texto}{' '}
            </span>
          ))}
        </p>
      )}
      <p className="text-[0.75rem] text-ink-muted">Bíblia Livre (BLIVRE)</p>
    </section>
  );
}

function Colecoes() {
  const { dados, erro } = useDados<Colecao[]>('colecoes.json');
  if (erro) return <p className="text-ink-muted">{erro}</p>;
  if (!dados) return null;
  return (
    <section aria-labelledby="t-colecoes" className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-3">
        <h2 id="t-colecoes" className="sobrelinha text-ink-muted">
          Coleções
        </h2>
        <Selo>Em revisão</Selo>
      </div>
      {dados.map((c) => (
        <details key={c.id} className="cartao group px-5">
          <summary className="flex min-h-[64px] cursor-pointer list-none items-center justify-between gap-4 py-3">
            <span>
              <span className="frase block text-[1.625rem] leading-tight text-ink">{c.titulo}</span>
              <span className="mt-0.5 block text-[0.875rem] text-ink-muted">
                {c.itens.length} passagens · {c.descricao}
              </span>
            </span>
            <span aria-hidden className="text-ink-muted transition-transform group-open:rotate-180">
              ▾
            </span>
          </summary>
          <ul className="divide-y divide-line border-t border-line pb-2">
            {c.itens.map((i) => (
              <li
                key={i.titulo}
                className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 py-3"
              >
                <span className="min-w-0 flex-1 basis-[240px]">
                  <span className="block font-semibold text-ink">{i.titulo}</span>
                  <span className="block text-[0.875rem] text-ink-suave">{i.resumo}</span>
                </span>
                <ChipPassagem referencia={i.referencia} />
              </li>
            ))}
          </ul>
        </details>
      ))}
      <AvisoRevisao />
    </section>
  );
}

type Estado =
  | { tipo: 'parado' }
  | { tipo: 'buscando'; progresso?: string }
  | { tipo: 'erro'; mensagem: string }
  | { tipo: 'pronto'; consulta: string; resposta: RespostaBusca };

function Busca() {
  const params = useSearchParams();
  const router = useRouter();
  const [consulta, setConsulta] = useState(params.get('q') ?? '');
  const [testamento, setTestamento] = useState<Testamento>('todos');
  const [livro, setLivro] = useState('');
  const [limite, setLimite] = useState(PASSO);
  const [estado, setEstado] = useState<Estado>({ tipo: 'parado' });
  const worker = useRef<Worker | null>(null);
  const pedido = useRef(0);

  useEffect(() => () => worker.current?.terminate(), []);

  const q = consulta.trim();
  const referencia = q ? parseReferencia(q) : null;
  const ehReferencia = !!referencia;

  useEffect(() => {
    if (ehReferencia || q.length < 2) {
      pedido.current++;
      setEstado({ tipo: 'parado' });
      return;
    }
    const t = setTimeout(() => {
      worker.current ??= new Worker(new URL('../../../lib/busca.worker.ts', import.meta.url), {
        type: 'module',
      });
      const meu = ++pedido.current;
      setEstado((e) => (e.tipo === 'pronto' ? e : { tipo: 'buscando' }));
      worker.current.onmessage = (m: MessageEvent) => {
        const d = m.data as {
          tipo: string;
          id?: number;
          feitos?: number;
          mensagem?: string;
        } & RespostaBusca;
        if (d.tipo === 'progresso')
          return setEstado((e) =>
            e.tipo === 'buscando'
              ? { tipo: 'buscando', progresso: `Preparando a busca: ${d.feitos} de 66 livros` }
              : e,
          );
        if (d.id !== meu) return;
        if (d.tipo === 'erro')
          return setEstado({
            tipo: 'erro',
            mensagem: d.mensagem ?? 'A busca não funcionou agora.',
          });
        setEstado({
          tipo: 'pronto',
          consulta: q,
          resposta: {
            total: d.total,
            resultados: d.resultados,
            porLivro: d.porLivro,
            modo: d.modo,
            sugestoes: d.sugestoes,
          },
        });
      };
      worker.current.postMessage({
        id: meu,
        consulta: q,
        // O texto pesquisado é o do idioma do app (a interface desta tela ainda está em português).
        idioma: idiomaAtual(),
        opcoes: {
          limite,
          ...(testamento !== 'todos' ? { testamento } : {}),
          ...(livro ? { livro } : {}),
        },
      });
    }, 250);
    return () => clearTimeout(t);
  }, [q, ehReferencia, testamento, livro, limite]);

  function mudarConsulta(v: string) {
    setConsulta(v);
    setLivro('');
    setLimite(PASSO);
  }

  function enviar() {
    if (referencia)
      return router.push(
        hrefBiblia(referencia.livro.ab, referencia.capitulo, referencia.versiculoInicio),
      );
    const url = q ? `/busca?q=${encodeURIComponent(q)}` : '/busca';
    window.history.replaceState(null, '', url);
  }

  const resposta = estado.tipo === 'pronto' ? estado.resposta : null;
  const contagem = resposta
    ? livros
        .filter((l) => resposta.porLivro[l.ab])
        .map((l) => ({ ...l, n: resposta.porLivro[l.ab] ?? 0 }))
    : [];
  const totalSemLivro = contagem.reduce((n, l) => n + l.n, 0);

  return (
    <main>
      <CabecalhoArte
        arte="busca"
        rotulo="Ferramentas"
        titulo="Busca na Bíblia"
        texto="Procure uma palavra ou digite uma referência. A busca ignora acentos e funciona sem internet depois da primeira vez."
      />
      <div className="mx-auto flex max-w-4xl flex-col gap-8 px-5 pb-16 pt-8 sm:px-10">
        <div className="flex flex-col gap-3">
          <CampoBusca
            valor={consulta}
            aoMudar={mudarConsulta}
            aoEnviar={enviar}
            rotulo="Buscar na Bíblia"
            exemplo="Palavra ou referência (graça, Jo 3:16, 1 Co 13:4-7)"
          />
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[0.8125rem] text-ink-muted" id="rotulo-atalhos">
              Atalhos:
            </span>
            <ul aria-labelledby="rotulo-atalhos" className="flex flex-wrap gap-2">
              {ATALHOS.map((a) => (
                <li key={a}>
                  <button
                    type="button"
                    onClick={() => mudarConsulta(a)}
                    className="min-h-11 rounded-full border border-line bg-surface px-4 text-[0.875rem] font-semibold text-ink hover:border-ink-muted"
                  >
                    {a}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {referencia && <Passagem referencia={referencia} />}

        {!referencia && q.length >= 2 && (
          <section aria-labelledby="t-resultados" className="flex flex-col gap-5">
            <div className="flex flex-col gap-3">
              <Abas
                rotulo="Onde buscar"
                opcoes={TESTAMENTOS}
                atual={testamento}
                aoEscolher={(t) => {
                  setTestamento(t);
                  setLivro('');
                  setLimite(PASSO);
                }}
              />
              <label className="flex flex-wrap items-center gap-2 text-[0.875rem] text-ink-suave">
                <span>Livro:</span>
                <select
                  value={livro}
                  onChange={(e) => {
                    setLivro(e.target.value);
                    setLimite(PASSO);
                  }}
                  className="min-h-11 max-w-full rounded-full border border-line bg-surface px-4 text-ink"
                >
                  <option value="">Todos os livros{resposta ? ` (${totalSemLivro})` : ''}</option>
                  {(resposta ? contagem : livros.map((l) => ({ ...l, n: -1 }))).map((l) => (
                    <option key={l.ab} value={l.ab}>
                      {l.nome}
                      {l.n >= 0 ? ` (${l.n})` : ''}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <div aria-live="polite" className="flex flex-col gap-2">
              <h2 id="t-resultados" className="font-ui text-[1.0625rem] font-semibold text-ink">
                {estado.tipo === 'buscando' && (estado.progresso ?? 'Buscando…')}
                {estado.tipo === 'erro' && 'Busca indisponível'}
                {estado.tipo === 'parado' && 'Buscando…'}
                {resposta &&
                  (resposta.total === 0
                    ? `Nenhum versículo com “${estado.tipo === 'pronto' ? estado.consulta : q}”`
                    : `${resposta.total.toLocaleString('pt-BR')} ${resposta.total === 1 ? 'versículo' : 'versículos'} com “${estado.tipo === 'pronto' ? estado.consulta : q}”${livro ? ` em ${livroPorAb(livro)?.nome ?? livro}` : ''}`)}
              </h2>
              {estado.tipo === 'erro' && <p className="text-ink-suave">{estado.mensagem}</p>}
              {resposta?.modo === 'palavras' && (
                <p className="text-[0.875rem] text-ink-suave">
                  A frase exata não aparece. Mostrando versículos que têm todas as palavras.
                </p>
              )}
              {resposta?.modo === 'aproximada' && (
                <p className="text-[0.875rem] text-ink-suave">
                  Não achei exatamente o que você digitou. Mostrando resultados para:{' '}
                  <strong className="text-ink">{resposta.sugestoes.join(', ')}</strong>.
                </p>
              )}
              {resposta && resposta.total === 0 && (
                <p className="text-ink-suave">
                  Confira a grafia, tente outra palavra ou tire os filtros.
                </p>
              )}
            </div>

            {resposta && contagem.length > 1 && (
              <details className="cartao px-5">
                <summary className="flex min-h-[52px] cursor-pointer items-center text-[0.9375rem] font-semibold text-ink">
                  Contagem por livro ({contagem.length} livros)
                </summary>
                <ul className="flex flex-wrap gap-2 pb-4">
                  {contagem.map((l) => (
                    <li key={l.ab}>
                      <button
                        type="button"
                        aria-pressed={livro === l.ab}
                        onClick={() => {
                          setLivro(livro === l.ab ? '' : l.ab);
                          setLimite(PASSO);
                        }}
                        className={`min-h-11 rounded-full border px-3.5 text-[0.8125rem] font-semibold ${
                          livro === l.ab
                            ? 'border-ink bg-ink text-bg'
                            : 'border-line text-ink-suave hover:border-ink-muted'
                        }`}
                      >
                        {l.nome} <span className="tabular-nums">{l.n}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              </details>
            )}

            {resposta && resposta.resultados.length > 0 && (
              <>
                <ol className="divide-y divide-line">
                  {resposta.resultados.map((r) => (
                    <li key={`${r.ab}.${r.capitulo}.${r.versiculo}`}>
                      <Link href={hrefBiblia(r.ab, r.capitulo, r.versiculo)} className="block py-4">
                        <span className="sobrelinha text-ouro">
                          {livroPorAb(r.ab)?.nome} {r.capitulo}.{r.versiculo}
                        </span>
                        <span className="mt-1.5 block font-read text-[1.125rem] leading-relaxed text-ink">
                          <Destaque r={r} />
                        </span>
                      </Link>
                    </li>
                  ))}
                </ol>
                {resposta.total > resposta.resultados.length && (
                  <button
                    type="button"
                    onClick={() => setLimite((l) => l + PASSO)}
                    className="botao-secundario self-start text-ink"
                  >
                    Mostrar mais ({resposta.resultados.length} de{' '}
                    {resposta.total.toLocaleString('pt-BR')})
                  </button>
                )}
              </>
            )}
          </section>
        )}

        {!q && <Colecoes />}

        <CreditoFonte>
          Texto bíblico: Bíblia Livre (BLIVRE). Para ver passagens relacionadas, toque num versículo
          na Bíblia e escolha Relacionadas (referências cruzadas: OpenBible.info, CC BY).
        </CreditoFonte>
      </div>
    </main>
  );
}

export default function PaginaBusca() {
  return (
    <Suspense fallback={<Carregando />}>
      <Busca />
    </Suspense>
  );
}
