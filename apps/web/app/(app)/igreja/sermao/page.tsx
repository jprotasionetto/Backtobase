'use client';

import { useIdioma } from '@/lib/i18n';
import { acharLivro, parseReferencia } from '@back-to-base/core';
import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { useAviso } from '@/components/app/Avisos';
import { PortaIgreja } from '@/components/app/PortaIgreja';
import { api, type MinhaIgreja, type Sermao } from '@/lib/igreja';
import { anotar, aoMudarPessoal, lerNotas } from '@/lib/pessoal';

const DATA = new Intl.DateTimeFormat('pt-BR', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
  timeZone: 'UTC',
});
const CAMPO =
  'w-full rounded-sm border border-line bg-surface px-4 text-ink placeholder:text-ink-muted';
const linhas = (t: string) =>
  t
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);

/** "João 15.1-11" -> chave do primeiro versículo ("Jo.15.1") e link para a Bíblia. */
function alvo(texto: string) {
  const r = parseReferencia(texto);
  if (r)
    return {
      chave: `${r.livro.ab}.${r.capitulo}.${r.versiculoInicio ?? 1}`,
      ab: r.livro.ab,
      cap: r.capitulo,
      v: r.versiculoInicio ?? 1,
    };
  const m = /^(.+?)\s+(\d+)/u.exec(texto);
  const livro = m ? acharLivro(m[1] ?? '') : undefined;
  return livro && m
    ? { chave: `${livro.ab}.${m[2]}.1`, ab: livro.ab, cap: Number(m[2]), v: 1 }
    : null;
}

/** Anotação do culto, ligada ao versículo: vai para "Destaques e anotações" (só a pessoa vê). */
function NotaDoTexto({ texto }: { texto: string }) {
  const a = alvo(texto);
  const [nota, setNota] = useState('');
  const [salva, setSalva] = useState(true);
  useEffect(() => {
    if (!a) return;
    const ler = () =>
      setNota((n) =>
        document.activeElement?.id === `nota-${a.chave}` ? n : (lerNotas()[a.chave]?.texto ?? ''),
      );
    ler();
    return aoMudarPessoal(ler);
  }, [a?.chave]);
  if (!a) return <li className="cartao p-5 text-ink">{texto}</li>;
  return (
    <li className="cartao flex flex-col gap-3 p-5">
      <Link
        href={`/biblia?livro=${encodeURIComponent(a.ab)}&cap=${a.cap}&v=${a.v}`}
        className="frase text-[1.5rem] text-ink underline-offset-4 hover:underline"
      >
        {texto}
      </Link>
      <label htmlFor={`nota-${a.chave}`} className="sr-only">
        Sua anotação em {texto}
      </label>
      <textarea
        id={`nota-${a.chave}`}
        rows={2}
        value={nota}
        onChange={(e) => {
          setNota(e.target.value);
          setSalva(false);
        }}
        onBlur={() => {
          anotar(a.chave, nota);
          setSalva(true);
        }}
        placeholder="Anote durante o culto..."
        className={`${CAMPO} resize-none py-3`}
      />
      <span className="text-[0.75rem] text-ink-muted" aria-live="polite">
        {salva ? 'Só você vê. Fica em Destaques e anotações.' : 'Salva ao sair do campo.'}
      </span>
    </li>
  );
}

function Formulario({
  inicial,
  aoSalvar,
  cancelar,
}: {
  inicial?: Sermao | undefined;
  aoSalvar: () => Promise<void>;
  cancelar: () => void;
}) {
  const avisar = useAviso();
  const [ocupado, setOcupado] = useState(false);
  async function enviar(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const pontos = linhas(String(f.get('pontos')));
    if (pontos.length > 3) return avisar('São até 3 pontos principais.', 'erro');
    const link = String(f.get('link')).trim();
    if (link && !/^https:\/\//.test(link))
      return avisar('O link do culto precisa começar com https://', 'erro');
    setOcupado(true);
    try {
      await api.publicarSermao({
        ...(inicial ? { id: inicial.id } : {}),
        data: String(f.get('data')),
        titulo: String(f.get('titulo')),
        pregador: String(f.get('pregador')) || null,
        textos: linhas(String(f.get('textos'))),
        pontos,
        perguntas: linhas(String(f.get('perguntas'))),
        link_culto: link || null,
      });
      avisar('Sermão publicado para a igreja.', 'sucesso');
      await aoSalvar();
    } catch (er) {
      avisar((er as Error).message, 'erro');
    } finally {
      setOcupado(false);
    }
  }
  const hoje = new Date().toISOString().slice(0, 10);
  return (
    <form onSubmit={enviar} className="cartao mt-8 flex flex-col gap-5 p-5 sm:p-7">
      <h2 className="frase m-0 text-[1.75rem] text-ink">
        {inicial ? 'Editar sermão' : 'Publicar sermão'}
      </h2>
      <div className="grid gap-4 sm:grid-cols-[160px_1fr]">
        <label className="flex flex-col gap-2">
          <span className="font-semibold text-ink">Data</span>
          <input
            name="data"
            type="date"
            required
            defaultValue={inicial?.data ?? hoje}
            className={`${CAMPO} min-h-12`}
          />
        </label>
        <label className="flex flex-col gap-2">
          <span className="font-semibold text-ink">Título</span>
          <input
            name="titulo"
            required
            minLength={2}
            maxLength={160}
            defaultValue={inicial?.titulo}
            className={`${CAMPO} min-h-12`}
          />
        </label>
      </div>
      <label className="flex flex-col gap-2">
        <span className="font-semibold text-ink">Pregador</span>
        <input
          name="pregador"
          maxLength={120}
          defaultValue={inicial?.pregador ?? ''}
          className={`${CAMPO} min-h-12`}
        />
      </label>
      {(
        [
          ['textos', 'Textos bíblicos (um por linha)', 'João 15.1-11', inicial?.textos, 3],
          ['pontos', 'Pontos principais (até 3, um por linha)', '', inicial?.pontos, 3],
          ['perguntas', 'Perguntas para a célula (uma por linha)', '', inicial?.perguntas, 4],
        ] as const
      ).map(([n, r, ph, v, l]) => (
        <label key={n} className="flex flex-col gap-2">
          <span className="font-semibold text-ink">{r}</span>
          <textarea
            name={n}
            rows={l}
            placeholder={ph}
            defaultValue={(v ?? []).join('\n')}
            className={`${CAMPO} py-3`}
          />
        </label>
      ))}
      <label className="flex flex-col gap-2">
        <span className="font-semibold text-ink">Link do culto gravado</span>
        <input
          name="link"
          type="url"
          placeholder="https://"
          defaultValue={inicial?.link_culto ?? ''}
          className={`${CAMPO} min-h-12`}
        />
      </label>
      <div className="flex flex-wrap gap-3">
        <button type="submit" disabled={ocupado} className="botao-principal disabled:opacity-60">
          {ocupado ? 'Publicando…' : 'Publicar'}
        </button>
        <button type="button" onClick={cancelar} className="botao-secundario">
          Cancelar
        </button>
      </div>
    </form>
  );
}

function Sermoes({ m }: { m: MinhaIgreja }) {
  const avisar = useAviso();
  const [lista, setLista] = useState<Sermao[] | null>(null);
  const [editando, setEditando] = useState<Sermao | 'novo' | null>(null);
  const [aberto, setAberto] = useState<string | null>(null);
  const carregar = useCallback(
    () =>
      api
        .sermoes()
        .then((l) => {
          setLista(l);
          setAberto((a) => a ?? l[0]?.id ?? null);
        })
        .catch((e: Error) => avisar(e.message, 'erro')),
    [avisar],
  );
  useEffect(() => void carregar(), [carregar]);
  const publica = m.papel === 'titular' || m.papel === 'autor';
  const s = lista?.find((x) => x.id === aberto);

  return (
    <>
      {publica && !editando && (
        <button type="button" onClick={() => setEditando('novo')} className="botao-principal mt-8">
          Publicar sermão
        </button>
      )}
      {editando && (
        <Formulario
          inicial={editando === 'novo' ? undefined : editando}
          cancelar={() => setEditando(null)}
          aoSalvar={async () => {
            setEditando(null);
            await carregar();
          }}
        />
      )}
      {lista === null ? (
        <p className="mt-8 text-ink-muted">Carregando…</p>
      ) : !s ? (
        <p className="mt-8 max-w-prose text-ink-muted">
          Nenhum sermão publicado ainda.{' '}
          {publica
            ? 'Publique o de domingo para a igreja acompanhar.'
            : 'Quando o pastor publicar, ele aparece aqui.'}
        </p>
      ) : (
        <article className="mt-10 flex flex-col gap-8">
          <header>
            <p className="rotulo-ouro m-0 first-letter:uppercase">
              {DATA.format(new Date(`${s.data}T12:00:00Z`))}
            </p>
            <h2 className="frase m-0 mt-2 text-[clamp(2rem,6vw,2.75rem)] leading-[1.05] text-ink">
              {s.titulo}
            </h2>
            {s.pregador && <p className="m-0 mt-2 text-ink-muted">{s.pregador}</p>}
            <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2">
              {s.link_culto && (
                <a
                  href={s.link_culto}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="botao-secundario"
                >
                  Assistir ao culto
                </a>
              )}
              {publica && (
                <>
                  <button
                    type="button"
                    onClick={() => setEditando(s)}
                    className="min-h-11 text-ink-suave underline underline-offset-4"
                  >
                    Editar
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (confirm('Apagar este sermão?'))
                        void api
                          .apagarSermao(s.id)
                          .then(() => {
                            setAberto(null);
                            return carregar();
                          })
                          .catch((e: Error) => avisar(e.message, 'erro'));
                    }}
                    className="min-h-11 text-ink-muted underline underline-offset-4"
                  >
                    Apagar
                  </button>
                </>
              )}
            </div>
          </header>
          {s.textos.length > 0 && (
            <section aria-labelledby="t-textos">
              <h3 id="t-textos" className="rotulo-ouro m-0">
                Textos e suas anotações
              </h3>
              <ul className="m-0 mt-4 flex list-none flex-col gap-3 p-0">
                {s.textos.map((t) => (
                  <NotaDoTexto key={t} texto={t} />
                ))}
              </ul>
            </section>
          )}
          {s.pontos.length > 0 && (
            <section aria-labelledby="t-pontos">
              <h3 id="t-pontos" className="rotulo-ouro m-0">
                Pontos principais
              </h3>
              <ol className="m-0 mt-4 flex list-none flex-col gap-3 p-0">
                {s.pontos.map((p, i) => (
                  <li key={i} className="flex gap-4">
                    <span className="frase text-[2rem] leading-none text-ouro">{i + 1}</span>
                    <span className="text-[1.0625rem] text-ink">{p}</span>
                  </li>
                ))}
              </ol>
            </section>
          )}
          {s.perguntas.length > 0 && (
            <section aria-labelledby="t-perguntas" className="cartao p-6">
              <h3 id="t-perguntas" className="rotulo-ouro m-0">
                Para conversar na célula
              </h3>
              <ul className="m-0 mt-4 flex list-disc flex-col gap-2 pl-5 text-ink">
                {s.perguntas.map((p, i) => (
                  <li key={i}>{p}</li>
                ))}
              </ul>
            </section>
          )}
        </article>
      )}
      {lista && lista.length > 1 && (
        <section aria-labelledby="t-anteriores" className="mt-12">
          <h2 id="t-anteriores" className="rotulo-ouro m-0">
            Sermões anteriores
          </h2>
          <ul className="m-0 mt-4 flex list-none flex-col gap-2 p-0">
            {lista
              .filter((x) => x.id !== aberto)
              .map((x) => (
                <li key={x.id}>
                  <button
                    type="button"
                    onClick={() => {
                      setAberto(x.id);
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    className="cartao flex min-h-14 w-full flex-wrap items-center justify-between gap-2 px-5 py-3 text-left hover:border-ink-muted"
                  >
                    <span className="font-semibold text-ink">{x.titulo}</span>
                    <span className="text-[0.8125rem] text-ink-muted">
                      {DATA.format(new Date(`${x.data}T12:00:00Z`))}
                    </span>
                  </button>
                </li>
              ))}
          </ul>
        </section>
      )}
    </>
  );
}

export default function SermaoDeDomingo() {
  const { t } = useIdioma();
  return (
    <PortaIgreja
      arte="sermao"
      rotulo="Sermão de domingo"
      titulo={t('artes.sermaoTitulo')}
      texto="O texto, os pontos da mensagem e as suas anotações do culto."
    >
      {(m) => <Sermoes m={m} />}
    </PortaIgreja>
  );
}
