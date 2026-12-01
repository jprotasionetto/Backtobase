'use client';

import { idYouTube, TIPOS_PUBLICACAO, type TipoPublicacao } from '@back-to-base/core';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { useLeitor } from '@/lib/leitor';
import {
  api,
  dataCurta,
  linkPassagem,
  rotuloPassagem,
  type Autor,
  type Publicacao,
  type TipoDenuncia,
} from '@/lib/pastores';
import { useAviso } from './Avisos';

/** Peças comuns das telas de pastores: foto, selo, seguir, denunciar e cartão de publicação. */
export const NOME_TIPO = Object.fromEntries(TIPOS_PUBLICACAO.map((t) => [t.id, t.nome])) as Record<
  TipoPublicacao,
  string
>;
export const PILULA =
  'inline-flex min-h-11 items-center justify-center rounded-full border px-5 text-[0.9375rem]';
export const pilula = (ativa: boolean) =>
  `${PILULA} ${ativa ? 'border-[var(--btb-gold)] font-semibold text-ink' : 'border-line text-ink-suave hover:text-ink'}`;

export function FotoPastor({
  autor,
  tamanho = 48,
}: {
  autor: Pick<Autor, 'nome' | 'foto_url'>;
  tamanho?: number;
}) {
  const estilo = { width: tamanho, height: tamanho };
  if (autor.foto_url)
    return (
      // Foto enviada pelo pastor (bucket público do app).
      <img
        src={autor.foto_url}
        alt=""
        loading="lazy"
        style={estilo}
        className="shrink-0 rounded-full border border-line object-cover"
      />
    );
  return (
    <span
      aria-hidden
      style={{ ...estilo, fontSize: tamanho * 0.4 }}
      className="grid shrink-0 place-items-center rounded-full bg-vinho font-ui font-semibold text-[#F2EFE8]"
    >
      {autor.nome
        .replace(/^(pr|pra|pastor|pastora)\.?\s+/i, '')
        .charAt(0)
        .toUpperCase() || 'P'}
    </span>
  );
}

export function SeloVerificado({ curto = false }: { curto?: boolean }) {
  return (
    <span className="inline-flex items-center gap-1 align-middle text-[0.75rem] font-semibold text-ouro">
      <svg aria-hidden width="16" height="16" viewBox="0 0 24 24" fill="none">
        <path
          d="M12 2l2.4 1.8 3-.2 1 2.8 2.5 1.6-.9 2.9.9 2.9-2.5 1.6-1 2.8-3-.2L12 20l-2.4-1.8-3 .2-1-2.8-2.5-1.6.9-2.9-.9-2.9 2.5-1.6 1-2.8 3 .2L12 2z"
          fill="var(--btb-gold)"
        />
        <path d="M8.5 11.3l2.4 2.4 4.6-4.9" stroke="#0A0A0A" strokeWidth="2" />
      </svg>
      {curto ? <span className="sr-only">Pastor verificado</span> : 'Verificado'}
    </span>
  );
}

/** Seguir e deixar de seguir. Sem conta, leva para entrar e volta para a mesma página. */
export function BotaoSeguir({
  pastor,
  seguindo,
  aoMudar,
  voltar,
}: {
  pastor: string;
  seguindo: boolean;
  aoMudar: (seguindo: boolean, total: number) => void;
  voltar: string;
}) {
  const { local } = useLeitor();
  const avisar = useAviso();
  const [ocupado, setOcupado] = useState(false);
  if (local)
    return (
      <Link
        href={`/entrar?voltar=${encodeURIComponent(voltar)}`}
        className="botao-principal min-h-11"
      >
        Seguir
      </Link>
    );
  return (
    <button
      type="button"
      disabled={ocupado}
      aria-pressed={seguindo}
      onClick={() => {
        setOcupado(true);
        api
          .seguir(pastor, !seguindo)
          .then((total) => {
            aoMudar(!seguindo, total);
            avisar(seguindo ? 'Você deixou de seguir.' : 'Seguindo.', 'sucesso');
          })
          .catch((e: Error) => avisar(e.message, 'erro'))
          .finally(() => setOcupado(false));
      }}
      className={`${seguindo ? 'botao-secundario' : 'botao-principal'} min-h-11 disabled:opacity-60`}
    >
      {seguindo ? 'Seguindo' : 'Seguir'}
    </button>
  );
}

/** Denunciar perfil, plano, devocional ou publicação. Três denúncias ocultam até a revisão. */
export function BotaoDenunciar({ tipo, id }: { tipo: TipoDenuncia; id: string }) {
  const { local } = useLeitor();
  const avisar = useAviso();
  const ref = useRef<HTMLDialogElement>(null);
  const [motivo, setMotivo] = useState('');
  const [ocupado, setOcupado] = useState(false);
  return (
    <>
      <button
        type="button"
        onClick={() => ref.current?.showModal()}
        className="min-h-11 text-[0.875rem] text-ink-muted underline underline-offset-4 hover:text-ink"
      >
        Denunciar
      </button>
      <dialog
        ref={ref}
        aria-labelledby={`t-denuncia-${id}`}
        className="m-auto w-[min(92vw,480px)] rounded-lg border border-line bg-surface p-0 text-ink backdrop:bg-black/60"
      >
        <form
          className="flex flex-col gap-4 p-6"
          onSubmit={(e) => {
            e.preventDefault();
            setOcupado(true);
            api
              .denunciar(tipo, id, motivo)
              .then(() => {
                avisar('Denúncia enviada. A equipe do Back to Base vai revisar.', 'sucesso');
                setMotivo('');
                ref.current?.close();
              })
              .catch((er: Error) => avisar(er.message, 'erro'))
              .finally(() => setOcupado(false));
          }}
        >
          <h2 id={`t-denuncia-${id}`} className="rotulo-ouro m-0">
            Denunciar
          </h2>
          {local ? (
            <p className="m-0 text-ink-suave">
              Para denunciar é preciso entrar na sua conta, assim cada pessoa conta uma vez só.
            </p>
          ) : (
            <label className="flex flex-col gap-2">
              <span className="text-ink-suave">
                O que está errado? Seu nome não aparece para o pastor.
              </span>
              <textarea
                value={motivo}
                onChange={(e) => setMotivo(e.target.value)}
                required
                minLength={3}
                maxLength={500}
                rows={4}
                className="rounded-sm border border-line bg-bg p-3 text-ink"
              />
            </label>
          )}
          <div className="flex flex-wrap gap-3">
            {local ? (
              <Link href="/entrar" className="botao-principal min-h-11">
                Entrar
              </Link>
            ) : (
              <button
                type="submit"
                disabled={ocupado}
                className="botao-principal min-h-11 disabled:opacity-60"
              >
                Enviar denúncia
              </button>
            )}
            <button
              type="button"
              onClick={() => ref.current?.close()}
              className="botao-secundario min-h-11"
            >
              Cancelar
            </button>
          </div>
        </form>
      </dialog>
    </>
  );
}

/** Filtro por tipo de publicação (Todas, Palavras, Reflexões, Análises, Pregações). */
export function FiltroTipo({
  valor,
  aoMudar,
}: {
  valor: TipoPublicacao | null;
  aoMudar: (t: TipoPublicacao | null) => void;
}) {
  return (
    <div role="group" aria-label="Filtrar por tipo" className="flex flex-wrap gap-2">
      <button
        type="button"
        aria-pressed={valor === null}
        onClick={() => aoMudar(null)}
        className={pilula(valor === null)}
      >
        Todas
      </button>
      {TIPOS_PUBLICACAO.map((t) => (
        <button
          key={t.id}
          type="button"
          aria-pressed={valor === t.id}
          onClick={() => aoMudar(t.id)}
          className={pilula(valor === t.id)}
        >
          {t.plural}
        </button>
      ))}
    </div>
  );
}

/** Player da pregação: vídeo do YouTube (sem cookies até tocar) e/ou áudio. */
export function MidiaPublicacao({
  p,
}: {
  p: Pick<Publicacao, 'video_url' | 'audio_url' | 'titulo'>;
}) {
  const video = p.video_url ? idYouTube(p.video_url) : null;
  if (!video && !p.audio_url) return null;
  return (
    <div className="flex flex-col gap-3">
      {video && (
        <iframe
          src={`https://www.youtube-nocookie.com/embed/${video}`}
          title={`Vídeo: ${p.titulo}`}
          loading="lazy"
          allow="accelerometer; encrypted-media; gyroscope; picture-in-picture; web-share"
          allowFullScreen
          referrerPolicy="strict-origin-when-cross-origin"
          className="aspect-video w-full rounded-md border border-line"
        />
      )}
      {p.audio_url && (
        <audio controls preload="none" src={p.audio_url} className="w-full">
          <track kind="captions" />
        </audio>
      )}
    </div>
  );
}

export const linkPublicacao = (p: Pick<Publicacao, 'id' | 'autor'>) =>
  `/pr/${p.autor.slug}/p/${p.id}`;

/** Cartão de publicação nas listas (perfil, Seguindo, Hoje e Bíblia). */
export function CartaoPublicacao({ p, comAutor = true }: { p: Publicacao; comAutor?: boolean }) {
  const passagem = rotuloPassagem(p);
  return (
    <article className="cartao flex flex-col gap-3 p-5 sm:p-6">
      <p className="rotulo-ouro m-0">
        {NOME_TIPO[p.tipo]}
        {p.visibilidade === 'seguidores' ? ' · só para seguidores' : ''}
      </p>
      <h3 className="frase m-0 text-[1.625rem] leading-tight text-ink">
        <Link href={linkPublicacao(p)} className="hover:underline">
          {p.titulo}
        </Link>
      </h3>
      {comAutor && (
        <p className="m-0 flex items-center gap-2 text-[0.875rem] text-ink-suave">
          <FotoPastor autor={p.autor} tamanho={28} />
          <Link href={`/pr/${p.autor.slug}`} className="hover:underline">
            {p.autor.nome}
          </Link>
          {p.autor.verificado && <SeloVerificado curto />}
        </p>
      )}
      {p.imagem_url && (
        <img
          src={p.imagem_url}
          alt=""
          loading="lazy"
          className="max-h-72 w-full rounded-md object-cover"
        />
      )}
      {p.tipo === 'pregacao' && <MidiaPublicacao p={p} />}
      {p.resumo && <p className="m-0 whitespace-pre-line text-ink-suave">{p.resumo}</p>}
      <p className="m-0 flex flex-wrap items-center gap-x-4 gap-y-1 text-[0.8125rem] text-ink-muted">
        <span>{dataCurta(p.publicar_em)}</span>
        {passagem && (
          <Link href={linkPassagem(p)} className="underline underline-offset-4 hover:text-ink">
            {passagem}
          </Link>
        )}
        <Link
          href={linkPublicacao(p)}
          className="min-h-11 content-center font-semibold text-ink underline underline-offset-4"
        >
          Ler
        </Link>
      </p>
    </article>
  );
}

/** Carrega uma lista e mostra carregando, erro e vazio do mesmo jeito em todas as telas. */
export function useLista<T>(buscar: () => Promise<T[]>, deps: unknown[]) {
  const [lista, setLista] = useState<T[] | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [volta, setVolta] = useState(0);
  useEffect(() => {
    let vivo = true;
    setLista(null);
    setErro(null);
    buscar()
      .then((l) => vivo && setLista(l))
      .catch((e: Error) => vivo && setErro(e.message));
    return () => {
      vivo = false;
    };
    // as dependências vêm de quem chama
    // eslint-disable-next-line
  }, [...deps, volta]);
  return { lista, erro, recarregar: () => setVolta((v) => v + 1) };
}
