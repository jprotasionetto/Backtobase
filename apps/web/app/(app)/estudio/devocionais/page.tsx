'use client';

import {
  contarPalavras,
  LIMITE_PALAVRAS,
  temPedidoDeDinheiro,
  textoDasLeituras,
  validarDevocionais,
  type ErroDevocional,
  type LinhaDevocional,
} from '@back-to-base/core';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useCallback, useEffect, useState } from 'react';
import { useAviso } from '@/components/app/Avisos';
import { ErroComTentar, Esqueleto } from '@/components/app/Estados';
import { pilula } from '@/components/app/Pastores';
import { CorpoDevocional } from '@/components/app/PlanoDoPastor';
import {
  CampoAudio,
  CampoSaida,
  gravarSaida,
  paraCampoDataHora,
  PortaEstudio,
  saidaDe,
  useAvisoColagem,
  type Saida,
} from '@/components/app/PortaEstudio';
import { CAMPO } from '@/components/app/VerificacaoPastor';
import {
  api,
  type DevocionalPastor,
  type MeuPerfilPastor,
  type MeuPlano,
  type PlanoCompleto,
} from '@/lib/pastores';

const POR_BLOCO = 35;
const LONGOS = [
  ['contexto', 'Contexto', 4],
  ['o_que_o_texto_diz', 'O que o texto diz', 6],
  ['cristo_em_toda_a_biblia', 'Cristo em toda a Bíblia', 4],
  ['para_hoje', 'Para hoje (aplicação e uma pergunta)', 4],
  ['oracao', 'Oração', 4],
] as const;

const vazio = (dia: number, leituras: string): DevocionalPastor => ({
  dia,
  leituras,
  titulo: '',
  contexto: '',
  o_que_o_texto_diz: '',
  cristo_em_toda_a_biblia: '',
  para_hoje: '',
  oracao: '',
  audio_url: null,
  status: 'rascunho',
  publicar_em: null,
});

type Situacao = 'sem' | 'rascunho' | 'agendado' | 'no-ar' | 'oculto';
const situacao = (d: DevocionalPastor | undefined): Situacao =>
  !d
    ? 'sem'
    : d.oculto
      ? 'oculto'
      : d.status === 'rascunho'
        ? 'rascunho'
        : d.publicar_em && new Date(d.publicar_em) > new Date()
          ? 'agendado'
          : 'no-ar';
const NOME_SITUACAO: Record<Situacao, string> = {
  sem: 'sem devocional',
  rascunho: 'rascunho',
  agendado: 'agendado',
  'no-ar': 'no ar',
  oculto: 'oculto por denúncias',
};
const ESTILO: Record<Situacao, string> = {
  sem: 'border-line text-ink-muted',
  rascunho: 'border-dashed border-ink-muted text-ink',
  agendado: 'border-[var(--btb-gold)] text-ink',
  'no-ar': 'border-[var(--btb-gold)] bg-[var(--btb-gold)] font-semibold text-[#0A0A0A]',
  oculto: 'border-ink-muted text-ink-muted line-through',
};

function EditorDia({
  inicial,
  perfil,
  plano,
  salvar,
  apagar,
  fechar,
}: {
  inicial: DevocionalPastor;
  perfil: MeuPerfilPastor;
  plano: PlanoCompleto;
  salvar: (d: DevocionalPastor) => Promise<void>;
  apagar: (() => Promise<void>) | null;
  fechar: () => void;
}) {
  const [d, setD] = useState(inicial);
  const [saida, setSaida] = useState<Saida>(saidaDe(inicial.status, inicial.publicar_em));
  const [quando, setQuando] = useState(paraCampoDataHora(inicial.publicar_em));
  const [previa, setPrevia] = useState(false);
  const [ocupado, setOcupado] = useState(false);
  const { aoColar, aviso } = useAvisoColagem();
  const dinheiro = temPedidoDeDinheiro(LONGOS.map(([c]) => d[c]).join(' ') + d.titulo);
  return (
    <form
      aria-label={`Devocional do dia ${d.dia}`}
      className="cartao mt-6 flex flex-col gap-5 p-5 sm:p-7"
      onSubmit={(e) => {
        e.preventDefault();
        setOcupado(true);
        void salvar({ ...d, ...gravarSaida(saida, quando, inicial.publicar_em) }).finally(() =>
          setOcupado(false),
        );
      }}
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="frase m-0 text-[1.75rem] text-ink">Dia {d.dia}</h2>
        <button type="button" onClick={fechar} className="min-h-11 text-ink-muted hover:text-ink">
          Fechar
        </button>
      </div>
      <label className="flex flex-col gap-2">
        <span className="font-semibold text-ink">Título</span>
        <input
          value={d.titulo}
          onChange={(e) => setD({ ...d, titulo: e.target.value })}
          required
          minLength={2}
          maxLength={160}
          className={CAMPO}
        />
      </label>
      <label className="flex flex-col gap-2">
        <span className="font-semibold text-ink">Leituras do dia</span>
        <input
          value={d.leituras}
          onChange={(e) => setD({ ...d, leituras: e.target.value })}
          maxLength={200}
          className={CAMPO}
        />
        <span className="text-[0.8125rem] text-ink-muted">Vem do plano; ajuste se quiser.</span>
      </label>
      {LONGOS.map(([c, r, linhas]) => {
        const max = LIMITE_PALAVRAS[c as keyof typeof LIMITE_PALAVRAS];
        const n = contarPalavras(d[c]);
        return (
          <label key={c} className="flex flex-col gap-2">
            <span className="font-semibold text-ink">{r}</span>
            <textarea
              value={d[c]}
              onChange={(e) => setD({ ...d, [c]: e.target.value })}
              onPaste={aoColar}
              rows={linhas}
              className={`${CAMPO} py-3 leading-relaxed`}
            />
            {max !== undefined && (
              <span className="text-[0.8125rem] text-ink-muted">
                {n} palavras (sugestão: até {max})
              </span>
            )}
          </label>
        );
      })}
      {aviso}
      {dinheiro && (
        <p role="alert" className="cartao m-0 border-[var(--btb-gold)] p-4 text-ink">
          Nesta fase não entram PIX, pedidos de oferta nem links de venda no conteúdo. Tire esse
          trecho para conseguir salvar.
        </p>
      )}
      <CampoAudio valor={d.audio_url ?? ''} aoMudar={(u) => setD({ ...d, audio_url: u || null })} />
      <CampoSaida
        saida={saida}
        quando={quando}
        verificado={perfil.status === 'verificado'}
        aoMudar={(s, q) => {
          setSaida(s);
          setQuando(q);
        }}
      />
      <div className="flex flex-wrap items-center gap-3">
        <button type="submit" disabled={ocupado} className="botao-principal disabled:opacity-60">
          {ocupado
            ? 'Salvando…'
            : saida === 'agora'
              ? 'Salvar e publicar'
              : saida === 'agendar'
                ? 'Salvar e agendar'
                : 'Salvar rascunho'}
        </button>
        <button
          type="button"
          aria-expanded={previa}
          onClick={() => setPrevia((p) => !p)}
          className="botao-secundario"
        >
          {previa ? 'Fechar a pré-visualização' : 'Pré-visualizar'}
        </button>
        {apagar && (
          <button
            type="button"
            onClick={() => {
              if (confirm(`Apagar o devocional do dia ${d.dia}?`)) void apagar();
            }}
            className="min-h-11 text-ink-muted underline underline-offset-4 hover:text-ink"
          >
            Apagar
          </button>
        )}
      </div>
      {previa && (
        <div
          aria-label="Pré-visualização"
          className="mx-auto w-full max-w-[420px] rounded-md border border-line bg-bg p-5"
        >
          <p className="rotulo-ouro">Dia {d.dia}</p>
          <div className="mt-3">
            <CorpoDevocional
              d={{
                ...d,
                titulo: d.titulo || 'Sem título',
                plano_id: plano.id,
                autor: plano.autor,
              }}
            />
          </div>
        </div>
      )}
    </form>
  );
}

function Importar({
  plano,
  verificado,
  gravar,
}: {
  plano: PlanoCompleto;
  verificado: boolean;
  gravar: (linhas: DevocionalPastor[]) => Promise<void>;
}) {
  const [arquivo, setArquivo] = useState('');
  const [validas, setValidas] = useState<LinhaDevocional[]>([]);
  const [erros, setErros] = useState<ErroDevocional[] | null>(null);
  const [ocupado, setOcupado] = useState(false);
  return (
    <details className="cartao mt-8 p-5 sm:p-7">
      <summary className="min-h-11 cursor-pointer content-center font-semibold text-ink">
        Importar planilha (CSV)
      </summary>
      <label className="mt-3 flex flex-col gap-2">
        <span className="text-ink-suave">
          Mesmo formato do devocional diário: dia, leituras, titulo, contexto, o_que_o_texto_diz,
          cristo_em_toda_a_biblia, para_hoje, oracao, audio_url, autor, revisor, status. As leituras
          precisam bater com as do seu plano. Linha com status &quot;aprovado&quot;
          {verificado ? ' vai ao ar na hora' : ' fica como rascunho até a sua verificação'}; as
          outras ficam como rascunho.
        </span>
        <input
          type="file"
          accept=".csv,text/csv"
          className="w-full min-w-0 text-ink-suave"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (!f) return;
            void f.text().then((texto) => {
              const r = validarDevocionais(texto, (dia) => plano.dias[dia - 1]);
              setArquivo(f.name);
              setValidas(r.linhas.filter((l) => l.dia <= plano.total_dias));
              setErros([
                ...r.erros,
                ...r.linhas
                  .filter((l) => l.dia > plano.total_dias)
                  .map((l) => ({
                    linha: 0,
                    dia: l.dia,
                    mensagem: `O dia ${l.dia} está fora do plano (1 a ${plano.total_dias}).`,
                  })),
              ]);
            });
          }}
        />
      </label>
      {erros && (
        <div role="status" className="mt-4 flex flex-col gap-3">
          <p className="m-0 font-semibold text-ink">
            {arquivo}: {validas.length} {validas.length === 1 ? 'linha válida' : 'linhas válidas'},{' '}
            {erros.length} {erros.length === 1 ? 'erro' : 'erros'}.
          </p>
          {erros.length > 0 && (
            <ul className="m-0 flex max-h-64 list-none flex-col gap-2 overflow-auto rounded-sm border border-line p-3 text-[0.9375rem]">
              {erros.map((e, i) => (
                <li key={i} className="text-ink-suave">
                  {e.linha > 0 && <strong className="text-ink">Linha {e.linha}</strong>}
                  {e.dia ? ` (dia ${e.dia})` : ''}: {e.mensagem}
                </li>
              ))}
            </ul>
          )}
          {validas.length > 0 && (
            <button
              type="button"
              disabled={ocupado}
              onClick={() => {
                setOcupado(true);
                void gravar(
                  validas.map((l) => ({
                    dia: l.dia,
                    leituras: l.leituras,
                    titulo: l.titulo,
                    contexto: l.contexto,
                    o_que_o_texto_diz: l.o_que_o_texto_diz,
                    cristo_em_toda_a_biblia: l.cristo_em_toda_a_biblia,
                    para_hoje: l.para_hoje,
                    oracao: l.oracao,
                    audio_url: l.audio_url,
                    status: l.status === 'aprovado' && verificado ? 'publicado' : 'rascunho',
                    publicar_em: null,
                  })),
                )
                  .then(() => {
                    setValidas([]);
                    setErros(null);
                  })
                  .finally(() => setOcupado(false));
              }}
              className="botao-principal self-start disabled:opacity-60"
            >
              Gravar {validas.length} {validas.length === 1 ? 'dia válido' : 'dias válidos'}
            </button>
          )}
        </div>
      )}
    </details>
  );
}

function Calendario({ perfil }: { perfil: MeuPerfilPastor }) {
  const router = useRouter();
  const avisar = useAviso();
  const planoId = useSearchParams().get('plano');
  const [planos, setPlanos] = useState<MeuPlano[] | null>(null);
  const [plano, setPlano] = useState<PlanoCompleto | null>(null);
  const [devs, setDevs] = useState<Map<number, DevocionalPastor>>(new Map());
  const [erro, setErro] = useState<string | null>(null);
  const [bloco, setBloco] = useState(0);
  const [aberto, setAberto] = useState<number | null>(null);

  useEffect(() => {
    api
      .meusPlanos()
      .then((l) => {
        setPlanos(l);
        const primeiro = l[0];
        if (!planoId && primeiro) router.replace(`/estudio/devocionais?plano=${primeiro.id}`);
      })
      .catch((e: Error) => setErro(e.message));
  }, [planoId, router]);

  const carregar = useCallback(async () => {
    if (!planoId) return;
    try {
      const [p, d] = await Promise.all([api.plano(planoId), api.meusDevocionais(planoId)]);
      if (!p?.meu) return setErro('Plano não encontrado.');
      setPlano(p);
      setDevs(new Map(d.map((x) => [x.dia, x])));
      setErro(null);
    } catch (e) {
      setErro((e as Error).message);
    }
  }, [planoId]);
  useEffect(() => {
    setPlano(null);
    setAberto(null);
    setBloco(0);
    void carregar();
  }, [carregar]);

  if (erro) return <ErroComTentar mensagem={erro} aoTentar={() => void carregar()} />;
  if (!planos) return <Esqueleto linhas={6} />;
  if (planos.length === 0)
    return (
      <p className="text-ink-suave">
        O devocional acompanha os dias de um plano.{' '}
        <Link href="/estudio/planos" className="text-ink underline underline-offset-4">
          Monte um plano primeiro
        </Link>
        .
      </p>
    );

  async function gravar(linhas: DevocionalPastor[], ok: string) {
    if (!planoId) return;
    try {
      await api.salvarDevocionais(planoId, linhas);
      await carregar();
      avisar(ok, 'sucesso');
    } catch (e) {
      avisar((e as Error).message, 'erro');
      throw e;
    }
  }
  const blocos = plano ? Math.ceil(plano.total_dias / POR_BLOCO) : 0;
  const contagem = { rascunho: 0, agendado: 0, 'no-ar': 0, oculto: 0, sem: 0 };
  devs.forEach((d) => contagem[situacao(d)]++);
  const diaAberto = aberto !== null && plano ? aberto : null;

  return (
    <>
      <label className="flex max-w-xl flex-col gap-2">
        <span className="font-semibold text-ink">Plano</span>
        <select
          value={planoId ?? ''}
          onChange={(e) => router.replace(`/estudio/devocionais?plano=${e.target.value}`)}
          className={CAMPO}
        >
          {planos.map((l) => (
            <option key={l.id} value={l.id}>
              {l.titulo} ({l.total_dias} dias)
            </option>
          ))}
        </select>
      </label>
      {!plano ? (
        <div className="mt-6">
          <Esqueleto linhas={5} />
        </div>
      ) : (
        <>
          <p className="mt-4 text-[0.9375rem] text-ink-suave">
            {contagem['no-ar']} no ar · {contagem.agendado} agendados · {contagem.rascunho}{' '}
            rascunhos · {plano.total_dias - devs.size} dias sem devocional
            {plano.status !== 'publicado' ? ' · o plano ainda é rascunho' : ''}
          </p>
          {blocos > 1 && (
            <div role="group" aria-label="Período" className="mt-4 flex flex-wrap gap-2">
              {Array.from({ length: blocos }, (_, i) => (
                <button
                  key={i}
                  type="button"
                  aria-pressed={bloco === i}
                  onClick={() => setBloco(i)}
                  className={pilula(bloco === i)}
                >
                  {i * POR_BLOCO + 1} a {Math.min(plano.total_dias, (i + 1) * POR_BLOCO)}
                </button>
              ))}
            </div>
          )}
          <ol
            aria-label="Dias do plano"
            className="m-0 mt-5 grid list-none grid-cols-[repeat(auto-fill,minmax(48px,1fr))] gap-2 p-0"
          >
            {Array.from(
              { length: Math.min(POR_BLOCO, plano.total_dias - bloco * POR_BLOCO) },
              (_, k) => {
                const dia = bloco * POR_BLOCO + k + 1;
                const s = situacao(devs.get(dia));
                return (
                  <li key={dia}>
                    <button
                      type="button"
                      aria-pressed={aberto === dia}
                      aria-label={`Dia ${dia}: ${NOME_SITUACAO[s]}`}
                      onClick={() => setAberto(dia)}
                      className={`grid h-12 w-full place-items-center rounded-md border text-[0.9375rem] ${ESTILO[s]} ${aberto === dia ? 'outline outline-2 outline-offset-2 outline-[var(--btb-gold)]' : ''}`}
                    >
                      {dia}
                    </button>
                  </li>
                );
              },
            )}
          </ol>
          <p className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-[0.8125rem] text-ink-muted">
            <span>Preenchido: no ar</span>
            <span>Borda dourada: agendado</span>
            <span>Tracejado: rascunho</span>
            <span>Borda simples: sem devocional</span>
          </p>

          {diaAberto !== null && (
            <EditorDia
              key={`${plano.id}-${diaAberto}`}
              inicial={
                devs.get(diaAberto) ??
                vazio(diaAberto, textoDasLeituras(plano.dias[diaAberto - 1] ?? []))
              }
              perfil={perfil}
              plano={plano}
              fechar={() => setAberto(null)}
              salvar={(d) =>
                gravar([d], `Dia ${d.dia} salvo.`).catch(() => {
                  /* o aviso já foi mostrado */
                })
              }
              apagar={
                devs.has(diaAberto)
                  ? async () => {
                      try {
                        await api.apagarDevocional(plano.id, diaAberto);
                        setAberto(null);
                        await carregar();
                        avisar('Devocional apagado.', 'sucesso');
                      } catch (e) {
                        avisar((e as Error).message, 'erro');
                      }
                    }
                  : null
              }
            />
          )}

          <Importar
            plano={plano}
            verificado={perfil.status === 'verificado'}
            gravar={(linhas) =>
              gravar(
                linhas,
                `${linhas.length} ${linhas.length === 1 ? 'dia gravado' : 'dias gravados'}.`,
              ).catch(() => {
                /* o aviso já foi mostrado */
              })
            }
          />
        </>
      )}
    </>
  );
}

/** Estúdio > Devocionais: calendário dos dias do plano, editor, importação e agendamento. */
export default function Devocionais() {
  return (
    <PortaEstudio
      titulo="Devocionais."
      texto="O devocional de cada dia do seu plano: escreva aqui ou importe a planilha, veja como o leitor verá e publique ou agende."
    >
      {(perfil) => (
        <Suspense fallback={<Esqueleto linhas={6} />}>
          <Calendario perfil={perfil} />
        </Suspense>
      )}
    </PortaEstudio>
  );
}
