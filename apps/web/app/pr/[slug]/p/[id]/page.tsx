'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { useAviso } from '@/components/app/Avisos';
import { Carregando, ErroComTentar } from '@/components/app/Estados';
import {
  BotaoDenunciar,
  FotoPastor,
  MidiaPublicacao,
  NOME_TIPO,
  SeloVerificado,
} from '@/components/app/Pastores';
import { api, dataCurta, linkPassagem, rotuloPassagem, type Publicacao } from '@/lib/pastores';

/** Uma publicação do pastor (palavra, reflexão, análise ou pregação). */
export default function PaginaPublicacao() {
  const { slug, id } = useParams<{ slug: string; id: string }>();
  const avisar = useAviso();
  const [p, setP] = useState<Publicacao | null | undefined>(undefined);
  const [erro, setErro] = useState<string | null>(null);
  const [volta, setVolta] = useState(0);
  useEffect(() => {
    let vivo = true;
    api
      .publicacao(id)
      .then((x) => vivo && setP(x))
      .catch((e: Error) => vivo && setErro(e.message));
    return () => {
      vivo = false;
    };
  }, [id, volta]);

  if (erro)
    return (
      <main className="px-4 py-16">
        <ErroComTentar
          mensagem={erro}
          aoTentar={() => {
            setErro(null);
            setVolta((v) => v + 1);
          }}
        />
      </main>
    );
  if (p === undefined) return <Carregando />;
  if (p === null)
    return (
      <main className="mx-auto max-w-2xl px-4 py-20 sm:px-8">
        <p className="rotulo-ouro">Publicação indisponível</p>
        <h1 className="frase mt-3 text-[2.5rem] leading-tight text-ink">
          Esta publicação não existe, ainda não saiu ou é só para quem segue o pastor.
        </h1>
        <Link href={`/pr/${slug}`} className="botao-secundario mt-8">
          Ver o perfil do pastor
        </Link>
      </main>
    );

  const passagem = rotuloPassagem(p);
  const noAr = p.status === 'publicado' && !p.oculto && new Date(p.publicar_em ?? 0) <= new Date();
  async function compartilhar() {
    const dados = { title: p?.titulo ?? '', url: window.location.href };
    try {
      if (navigator.share) await navigator.share(dados);
      else {
        await navigator.clipboard.writeText(dados.url);
        avisar('Link copiado.', 'sucesso');
      }
    } catch (e) {
      if ((e as Error).name !== 'AbortError') avisar('Não deu para compartilhar agora.', 'erro');
    }
  }

  return (
    <main className="mx-auto max-w-3xl px-4 pb-16 pt-8 sm:px-10">
      <article>
        <p className="rotulo-ouro">
          {NOME_TIPO[p.tipo]}
          {p.visibilidade === 'seguidores' ? ' · só para seguidores' : ''}
        </p>
        <h1 className="frase mt-3 text-[clamp(2.25rem,7vw,3.25rem)] leading-[1.05] text-ink">
          {p.titulo}
        </h1>
        <p className="m-0 mt-4 flex items-center gap-3 text-ink-suave">
          <FotoPastor autor={p.autor} tamanho={40} />
          <span>
            <Link href={`/pr/${p.autor.slug}`} className="font-semibold text-ink hover:underline">
              {p.autor.nome}
            </Link>{' '}
            {p.autor.verificado && <SeloVerificado curto />}
            <span className="block text-[0.8125rem] text-ink-muted">
              {p.autor.igreja}
              {p.publicar_em ? ` · ${dataCurta(p.publicar_em)}` : ''}
            </span>
          </span>
        </p>
        {!noAr && (
          <p role="status" className="cartao mt-6 border-[var(--btb-gold)] p-4 text-ink">
            {p.oculto
              ? 'Esta publicação está oculta por denúncias, aguardando a revisão da equipe.'
              : p.status === 'rascunho'
                ? 'Rascunho: só você vê.'
                : `Agendada para ${new Date(p.publicar_em ?? '').toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })}: só você vê até lá.`}
          </p>
        )}
        {passagem && (
          <p className="mt-5">
            <Link
              href={linkPassagem(p)}
              className="inline-flex min-h-11 items-center rounded-full border border-[var(--btb-gold)] px-4 text-[0.9375rem] font-semibold text-ink"
            >
              Ler {passagem} na Bíblia
            </Link>
          </p>
        )}
        {p.imagem_url && (
          <img src={p.imagem_url} alt="" className="mt-6 w-full rounded-md object-cover" />
        )}
        <div className="mt-6">
          <MidiaPublicacao p={p} />
        </div>
        <div className="mt-8">
          {(p.corpo ?? '').split(/\n{2,}/).map((par, i) => (
            <p key={i} className="texto-biblico mb-4 whitespace-pre-line text-ink">
              {par}
            </p>
          ))}
        </div>
      </article>
      <div className="mt-10 flex flex-wrap items-center gap-4 border-t border-line pt-4">
        <button
          type="button"
          onClick={() => void compartilhar()}
          className="botao-secundario min-h-11"
        >
          Compartilhar
        </button>
        <Link href={`/pr/${p.autor.slug}`} className="botao-secundario min-h-11">
          Mais de {p.autor.nome}
        </Link>
        <BotaoDenunciar tipo="publicacao" id={p.id} />
      </div>
    </main>
  );
}
