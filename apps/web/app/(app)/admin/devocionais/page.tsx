'use client';

import {
  historicoDevocional,
  listarDevocionais,
  publicarDevocionais,
  salvarDevocionais,
  souAdmin,
  type Devocional,
  type DevocionalNovo,
} from '@back-to-base/api';
import {
  contarPalavras,
  LIMITE_PALAVRAS,
  validarDevocionais,
  type ErroDevocional,
  type LinhaDevocional,
} from '@back-to-base/core';
import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { useAviso } from '@/components/app/Avisos';
import { SecoesDevocional } from '@/components/app/DevocionalDoDia';
import { Carregando } from '@/components/app/Estados';
import { esquecerDevocional, type DevocionalDia } from '@/lib/devocional';
import { useLeitor } from '@/lib/leitor';
import { supabase } from '@/lib/supabase';

const PLANO = 'dois-trilhos';
const paraGravar = (l: LinhaDevocional): DevocionalNovo => ({
  ...l,
  plano_id: PLANO,
  publicado: false,
});
const paraVer = (d: LinhaDevocional): DevocionalDia => ({
  dia: d.dia,
  titulo: d.titulo,
  leituras: d.leituras,
  contexto: d.contexto,
  diz: d.o_que_o_texto_diz,
  cristo: d.cristo_em_toda_a_biblia,
  paraHoje: d.para_hoje,
  oracao: d.oracao,
  audio: d.audio_url,
  autor: d.autor,
  origem: 'publicado',
});
const QUANDO = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeStyle: 'short' });
const CAMPO = 'w-full rounded-sm border border-line bg-surface px-4 text-ink';

/** Exatamente como o leitor verá, na largura do celular ou do computador. */
function Previa({ d, fechar }: { d: LinhaDevocional; fechar: () => void }) {
  const [largura, setLargura] = useState<'celular' | 'desktop'>('celular');
  return (
    <section aria-label={`Pré-visualização do dia ${d.dia}`} className="cartao mt-6 p-4 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div role="group" aria-label="Largura" className="flex gap-2">
          {(['celular', 'desktop'] as const).map((l) => (
            <button
              key={l}
              type="button"
              aria-pressed={largura === l}
              onClick={() => setLargura(l)}
              className={`min-h-11 rounded-full border px-4 text-[0.875rem] ${largura === l ? 'border-[var(--btb-gold)] text-ink' : 'border-line text-ink-muted'}`}
            >
              {l === 'celular' ? 'Celular' : 'Computador'}
            </button>
          ))}
        </div>
        <button type="button" onClick={fechar} className="min-h-11 text-ink-muted hover:text-ink">
          Fechar
        </button>
      </div>
      <div
        className={`mx-auto mt-5 rounded-md border border-line bg-bg p-5 ${largura === 'celular' ? 'max-w-[375px]' : 'max-w-none sm:p-10'}`}
      >
        <p className="rotulo-ouro">Estudo do dia · Dia {d.dia}</p>
        <p className="frase mt-3 text-[1.875rem] leading-tight text-ink">{d.titulo}</p>
        <p className="mt-2 text-[0.875rem] text-ink-muted">
          {d.leituras} · {d.autor}
        </p>
        {d.audio_url && (
          <audio controls preload="none" src={d.audio_url} className="mt-5 w-full">
            <track kind="captions" />
          </audio>
        )}
        <div className="mt-8">
          <SecoesDevocional d={paraVer(d)} />
        </div>
      </div>
    </section>
  );
}

function Editor({
  inicial,
  salvar,
  fechar,
}: {
  inicial: LinhaDevocional;
  salvar: (d: LinhaDevocional) => Promise<void>;
  fechar: () => void;
}) {
  const [d, setD] = useState(inicial);
  const [historico, setHistorico] = useState<{ id: number; alterado_em: string; acao: string }[]>(
    [],
  );
  const [salvando, setSalvando] = useState(false);
  useEffect(() => {
    void historicoDevocional(supabase(), inicial.dia)
      .then(setHistorico)
      .catch(() => setHistorico([]));
  }, [inicial.dia]);
  const longos: [keyof LinhaDevocional, string, number][] = [
    ['contexto', 'Contexto', 4],
    ['o_que_o_texto_diz', 'O que o texto diz', 6],
    ['cristo_em_toda_a_biblia', 'Cristo em toda a Bíblia', 4],
    ['para_hoje', 'Para hoje (aplicação e uma pergunta)', 4],
    ['oracao', 'Oração', 4],
  ];
  const acima = longos.some(([c]) => {
    const max = LIMITE_PALAVRAS[c as keyof typeof LIMITE_PALAVRAS];
    return max !== undefined && contarPalavras(String(d[c] ?? '')) > max;
  });
  return (
    <form
      className="cartao mt-6 flex flex-col gap-5 p-5 sm:p-7"
      onSubmit={(e) => {
        e.preventDefault();
        setSalvando(true);
        void salvar(d).finally(() => setSalvando(false));
      }}
    >
      <h2 className="frase m-0 text-[1.75rem] text-ink">Editar o dia {d.dia}</h2>
      {(
        [
          ['titulo', 'Título'],
          ['leituras', 'Leituras'],
          ['autor', 'Autor'],
          ['revisor', 'Revisor'],
          ['audio_url', 'Endereço do áudio (https://)'],
        ] as const
      ).map(([c, r]) => (
        <label key={c} className="flex flex-col gap-2">
          <span className="font-medium text-ink">{r}</span>
          <input
            value={d[c] ?? ''}
            onChange={(e) =>
              setD({
                ...d,
                [c]: c === 'revisor' || c === 'audio_url' ? e.target.value || null : e.target.value,
              })
            }
            required={c !== 'revisor' && c !== 'audio_url'}
            className={`${CAMPO} min-h-12`}
          />
        </label>
      ))}
      {longos.map(([c, r, linhas]) => {
        const max = LIMITE_PALAVRAS[c as keyof typeof LIMITE_PALAVRAS];
        const n = contarPalavras(String(d[c] ?? ''));
        return (
          <label key={c} className="flex flex-col gap-2">
            <span className="font-medium text-ink">{r}</span>
            <textarea
              value={String(d[c] ?? '')}
              onChange={(e) => setD({ ...d, [c]: e.target.value })}
              rows={linhas}
              required
              className={`${CAMPO} py-3 leading-relaxed`}
            />
            {max !== undefined && (
              <span
                className={`text-[0.8125rem] ${n > max ? 'font-semibold text-ink' : 'text-ink-muted'}`}
              >
                {n} de {max} palavras{n > max ? ': acima do limite' : ''}
              </span>
            )}
          </label>
        );
      })}
      <label className="flex flex-col gap-2">
        <span className="font-medium text-ink">Status</span>
        <select
          value={d.status}
          onChange={(e) => setD({ ...d, status: e.target.value as LinhaDevocional['status'] })}
          className={`${CAMPO} min-h-12`}
        >
          <option value="rascunho">Rascunho</option>
          <option value="aprovado">Aprovado</option>
        </select>
      </label>
      <div className="flex flex-wrap items-center gap-3">
        <button
          type="submit"
          disabled={salvando || acima}
          className="botao-principal disabled:opacity-60"
        >
          {salvando ? 'Salvando…' : 'Salvar'}
        </button>
        <button type="button" onClick={fechar} className="botao-secundario">
          Cancelar
        </button>
      </div>
      {historico.length > 0 && (
        <details className="border-t border-line pt-4 text-[0.875rem] text-ink-muted">
          <summary className="min-h-11 cursor-pointer content-center text-ink-suave">
            Histórico de alterações ({historico.length})
          </summary>
          <ul className="m-0 mt-2 flex list-none flex-col gap-1 p-0">
            {historico.map((h) => (
              <li key={h.id}>
                {QUANDO.format(new Date(h.alterado_em))} ·{' '}
                {h.acao === 'insert' ? 'criado' : h.acao === 'update' ? 'alterado' : 'apagado'}
              </li>
            ))}
          </ul>
        </details>
      )}
    </form>
  );
}

export default function AdminDevocionais() {
  const { local, pronto } = useLeitor();
  const avisar = useAviso();
  const [admin, setAdmin] = useState<boolean | null>(null);
  const [lista, setLista] = useState<Devocional[]>([]);
  const [validas, setValidas] = useState<LinhaDevocional[]>([]);
  const [erros, setErros] = useState<ErroDevocional[] | null>(null);
  const [arquivo, setArquivo] = useState('');
  const [previa, setPrevia] = useState<LinhaDevocional | null>(null);
  const [editando, setEditando] = useState<LinhaDevocional | null>(null);
  const [ocupado, setOcupado] = useState(false);

  const carregar = useCallback(
    () =>
      listarDevocionais(supabase())
        .then(setLista)
        .catch((e: Error) => avisar(e.message, 'erro')),
    [avisar],
  );
  useEffect(() => {
    if (!pronto) return;
    if (local) return setAdmin(false);
    void souAdmin(supabase()).then((a) => {
      setAdmin(a);
      if (a) void carregar();
    });
  }, [pronto, local, carregar]);

  if (admin === null) return <Carregando />;
  if (!admin)
    return (
      <main className="mx-auto max-w-2xl px-4 pb-16 pt-[max(env(safe-area-inset-top),28px)] sm:px-8">
        <p className="sobrelinha text-ink-muted">Administração</p>
        <h1 className="frase mt-3 text-[2rem] leading-tight text-ink">Área restrita.</h1>
        <p className="mt-4 text-ink-muted">
          Só administradores importam e publicam devocionais.{' '}
          {local && (
            <Link
              href="/entrar?voltar=/admin/devocionais"
              className="text-ink underline underline-offset-4"
            >
              Entrar com e-mail
            </Link>
          )}
        </p>
      </main>
    );

  async function aoEscolher(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    if (!f) return;
    const r = validarDevocionais(await f.text());
    setArquivo(f.name);
    setValidas(r.linhas);
    setErros(r.erros);
    setPrevia(null);
  }
  async function executar(f: () => Promise<void>, ok: string) {
    setOcupado(true);
    try {
      await f();
      await carregar();
      avisar(ok, 'sucesso');
    } catch (e) {
      avisar(e instanceof Error ? e.message : 'Não deu certo.', 'erro');
    } finally {
      setOcupado(false);
    }
  }
  const gravar = () =>
    executar(
      async () => {
        await salvarDevocionais(supabase(), validas.map(paraGravar));
        validas.forEach((v) => esquecerDevocional(v.dia));
        setValidas([]);
        setErros(null);
        setArquivo('');
      },
      `${validas.length} ${validas.length === 1 ? 'dia gravado' : 'dias gravados'}. Publique os aprovados.`,
    );
  const publicar = (dias: number[], sim: boolean) =>
    executar(
      async () => {
        await publicarDevocionais(supabase(), dias, sim);
        dias.forEach(esquecerDevocional);
      },
      sim ? 'Publicado para os leitores.' : 'Tirado do ar.',
    );
  const aprovadosForaDoAr = lista
    .filter((d) => d.status === 'aprovado' && !d.publicado)
    .map((d) => d.dia);

  return (
    <main className="mx-auto max-w-4xl px-4 pb-16 pt-[max(env(safe-area-inset-top),28px)] sm:px-8">
      <p className="sobrelinha text-ink-muted">
        <Link href="/admin" className="underline underline-offset-4">
          Administração
        </Link>
      </p>
      <h1 className="frase mt-3 text-[2.25rem] leading-tight text-ink">Devocional diário</h1>
      <p className="mt-2 max-w-prose text-ink-suave">
        Importe a planilha (CSV do Google Sheets ou do Excel), confira os erros, veja como o leitor
        verá e publique. Rascunho nunca aparece para o leitor. Em dia sem devocional publicado, o
        app mostra o estudo que já existe.
      </p>

      <section aria-labelledby="t-importar" className="cartao mt-8 flex flex-col gap-4 p-5 sm:p-7">
        <h2 id="t-importar" className="rotulo-ouro m-0">
          1. Importar planilha
        </h2>
        <label className="flex flex-col gap-2">
          <span className="font-medium text-ink">Arquivo CSV</span>
          <input
            type="file"
            accept=".csv,text/csv"
            onChange={(e) => void aoEscolher(e)}
            className="text-ink-suave"
          />
          <span className="text-[0.8125rem] text-ink-muted">
            Colunas: dia, leituras, titulo, contexto, o_que_o_texto_diz, cristo_em_toda_a_biblia,
            para_hoje, oracao, audio_url, autor, revisor, status. O modelo está em
            devocional-modelo.csv, na raiz do projeto.
          </span>
        </label>
        {erros && (
          <div role="status" className="flex flex-col gap-3">
            <p className="m-0 font-semibold text-ink">
              {arquivo}: {validas.length} {validas.length === 1 ? 'linha válida' : 'linhas válidas'}
              , {erros.length} {erros.length === 1 ? 'erro' : 'erros'}.
            </p>
            {erros.length > 0 && (
              <ul className="m-0 flex max-h-72 list-none flex-col gap-2 overflow-auto rounded-sm border border-line p-3 text-[0.9375rem]">
                {erros.map((e, i) => (
                  <li key={i} className="text-ink-suave">
                    <strong className="text-ink">Linha {e.linha}</strong>
                    {e.dia ? ` (dia ${e.dia})` : ''}: {e.mensagem}
                  </li>
                ))}
              </ul>
            )}
            {validas.length > 0 && (
              <>
                <div className="flex flex-wrap gap-2">
                  {validas.slice(0, 40).map((v) => (
                    <button
                      key={v.dia}
                      type="button"
                      onClick={() => setPrevia(v)}
                      className="min-h-11 rounded-full border border-line px-4 text-[0.875rem] text-ink-suave hover:text-ink"
                    >
                      Ver dia {v.dia}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => void gravar()}
                  disabled={ocupado}
                  className="botao-principal self-start disabled:opacity-60"
                >
                  Gravar {validas.length} {validas.length === 1 ? 'dia válido' : 'dias válidos'}
                </button>
                {erros.length > 0 && (
                  <p className="m-0 text-[0.8125rem] text-ink-muted">
                    As linhas com erro não são gravadas. Corrija na planilha e importe de novo.
                  </p>
                )}
              </>
            )}
          </div>
        )}
      </section>

      {previa && <Previa d={previa} fechar={() => setPrevia(null)} />}
      {editando && (
        <Editor
          key={editando.dia}
          inicial={editando}
          fechar={() => setEditando(null)}
          salvar={async (d) => {
            const atual = lista.find((x) => x.dia === d.dia);
            await executar(async () => {
              await salvarDevocionais(supabase(), [
                { ...paraGravar(d), publicado: d.status === 'aprovado' && !!atual?.publicado },
              ]);
              esquecerDevocional(d.dia);
              setEditando(null);
            }, `Dia ${d.dia} salvo.`);
          }}
        />
      )}

      <section aria-labelledby="t-dias" className="mt-10">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 id="t-dias" className="rotulo-ouro m-0">
            2. Dias gravados ({lista.length} de 365)
          </h2>
          {aprovadosForaDoAr.length > 0 && (
            <button
              type="button"
              disabled={ocupado}
              onClick={() => void publicar(aprovadosForaDoAr, true)}
              className="botao-principal disabled:opacity-60"
            >
              Publicar {aprovadosForaDoAr.length}{' '}
              {aprovadosForaDoAr.length === 1 ? 'aprovado' : 'aprovados'}
            </button>
          )}
        </div>
        {lista.length === 0 ? (
          <p className="mt-4 text-ink-muted">Nenhum dia gravado ainda.</p>
        ) : (
          <ul className="m-0 mt-4 flex list-none flex-col gap-2 p-0">
            {lista.map((d) => (
              <li
                key={d.dia}
                className="cartao flex flex-wrap items-center justify-between gap-3 p-4"
              >
                <span className="flex min-w-0 flex-col">
                  <span className="font-semibold text-ink">
                    Dia {d.dia} · {d.titulo}
                  </span>
                  <span className="text-[0.8125rem] text-ink-muted">
                    {d.leituras} · {d.status === 'aprovado' ? 'Aprovado' : 'Rascunho'} ·{' '}
                    {d.publicado ? 'No ar' : 'Fora do ar'}
                  </span>
                </span>
                <span className="flex flex-wrap items-center gap-x-4 text-[0.875rem]">
                  <button
                    type="button"
                    onClick={() => setPrevia(d)}
                    className="min-h-11 text-ink-suave hover:text-ink"
                  >
                    Ver
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditando(d)}
                    className="min-h-11 text-ink-suave hover:text-ink"
                  >
                    Editar
                  </button>
                  {d.status === 'aprovado' && (
                    <button
                      type="button"
                      disabled={ocupado}
                      onClick={() => void publicar([d.dia], !d.publicado)}
                      className="min-h-11 font-semibold text-ink"
                    >
                      {d.publicado ? 'Tirar do ar' : 'Publicar'}
                    </button>
                  )}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </main>
  );
}
