'use client';

import type { TipoPublicacao } from '@back-to-base/core';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { useAviso } from '@/components/app/Avisos';
import { Carregando, ErroComTentar, Esqueleto } from '@/components/app/Estados';
import {
  BotaoDenunciar,
  BotaoSeguir,
  CartaoPublicacao,
  FiltroTipo,
  FotoPastor,
  SeloVerificado,
  useLista,
} from '@/components/app/Pastores';
import { compartilharImagem } from '@/lib/imagem-compartilhar';
import { api, plural, type PastorPublico } from '@/lib/pastores';

/** Imagem 9:16 para story: foto, nome, igreja e o endereço do perfil. */
async function imagemParaStory(p: PastorPublico, link: string): Promise<Blob> {
  const W = 1080;
  const H = 1920;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const g = c.getContext('2d');
  if (!g) throw new Error('Canvas indisponível');
  const css = getComputedStyle(document.documentElement);
  const fam = (v: string, reserva: string) => css.getPropertyValue(v).trim() || reserva;
  await document.fonts.ready;
  g.fillStyle = '#0A0A0A';
  g.fillRect(0, 0, W, H);
  g.textAlign = 'center';
  if (p.foto_url) {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.src = p.foto_url;
    await img.decode().catch(() => undefined);
    if (img.naturalWidth) {
      const lado = Math.min(img.naturalWidth, img.naturalHeight);
      g.save();
      g.beginPath();
      g.arc(W / 2, 620, 180, 0, Math.PI * 2);
      g.clip();
      g.drawImage(
        img,
        (img.naturalWidth - lado) / 2,
        (img.naturalHeight - lado) / 2,
        lado,
        lado,
        W / 2 - 180,
        440,
        360,
        360,
      );
      g.restore();
    }
  }
  g.fillStyle = '#D4A857';
  g.font = `600 30px ${fam('--font-montserrat', 'system-ui, sans-serif')}`;
  g.fillText('S I G A   N O   B A C K   T O   B A S E', W / 2, 930);
  g.fillStyle = '#F2EFE8';
  g.font = `italic 500 92px ${fam('--font-cormorant', 'Georgia, serif')}`;
  const palavras = p.nome.split(/\s+/);
  const linhas: string[] = [];
  let linha = '';
  for (const w of palavras) {
    const teste = linha ? `${linha} ${w}` : w;
    if (g.measureText(teste).width > W - 160 && linha) {
      linhas.push(linha);
      linha = w;
    } else linha = teste;
  }
  if (linha) linhas.push(linha);
  let y = 1060;
  for (const l of linhas.slice(0, 3)) {
    g.fillText(l, W / 2, y);
    y += 110;
  }
  g.font = `500 40px ${fam('--font-inter', 'system-ui, sans-serif')}`;
  g.fillStyle = 'rgba(242,239,232,0.75)';
  g.fillText(p.igreja.slice(0, 44), W / 2, y + 10);
  g.fillStyle = '#7A1E3A';
  g.fillRect(W / 2 - 40, y + 60, 80, 4);
  g.fillStyle = '#F2EFE8';
  g.font = `600 38px ${fam('--font-inter', 'system-ui, sans-serif')}`;
  g.fillText(link.replace(/^https?:\/\//, ''), W / 2, H - 220);
  return new Promise((ok, falha) =>
    c.toBlob((b) => (b ? ok(b) : falha(new Error('Falha ao gerar a imagem'))), 'image/png'),
  );
}

const NOME_LINK = { instagram: 'Instagram', youtube: 'YouTube', site: 'Site da igreja' } as const;

function Publicacoes({ slug }: { slug: string }) {
  const [tipo, setTipo] = useState<TipoPublicacao | null>(null);
  const { lista, erro, recarregar } = useLista(
    () => api.publicacoesDoPastor(slug, tipo),
    [slug, tipo],
  );
  return (
    <section aria-labelledby="t-publicacoes" className="mt-12">
      <h2 id="t-publicacoes" className="frase m-0 text-[2rem] text-ink">
        Publicações
      </h2>
      <div className="mt-4">
        <FiltroTipo valor={tipo} aoMudar={setTipo} />
      </div>
      <div className="mt-6" aria-live="polite">
        {erro ? (
          <ErroComTentar mensagem={erro} aoTentar={recarregar} />
        ) : lista === null ? (
          <Esqueleto linhas={5} />
        ) : lista.length === 0 ? (
          <p className="text-ink-suave">
            {tipo ? 'Nada deste tipo por enquanto.' : 'Nenhuma publicação por enquanto.'}
          </p>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {lista.map((p) => (
              <CartaoPublicacao key={p.id} p={p} comAutor={false} />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

/** Perfil público do pastor: /pr/[slug]. */
export default function PerfilPublico() {
  const { slug } = useParams<{ slug: string }>();
  const avisar = useAviso();
  const [p, setP] = useState<PastorPublico | null | undefined>(undefined);
  const [erro, setErro] = useState<string | null>(null);
  const [volta, setVolta] = useState(0);
  useEffect(() => {
    let vivo = true;
    api
      .perfil(slug)
      .then((x) => vivo && setP(x))
      .catch((e: Error) => vivo && setErro(e.message));
    return () => {
      vivo = false;
    };
  }, [slug, volta]);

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
        <p className="rotulo-ouro">Perfil não encontrado</p>
        <h1 className="frase mt-3 text-[2.5rem] leading-tight text-ink">
          Este perfil não existe ou ainda não foi verificado.
        </h1>
        <Link href="/explorar" className="botao-secundario mt-8">
          Explorar pastores
        </Link>
      </main>
    );

  const endereco = () => `${window.location.origin}/pr/${p.slug}`;
  async function compartilhar() {
    const dados = { title: `${p?.nome} no Back to Base`, url: endereco() };
    try {
      if (navigator.share) await navigator.share(dados);
      else {
        await navigator.clipboard.writeText(dados.url);
        avisar('Link do perfil copiado.', 'sucesso');
      }
    } catch (e) {
      if ((e as Error).name !== 'AbortError') avisar('Não deu para compartilhar agora.', 'erro');
    }
  }
  async function story() {
    if (!p) return;
    try {
      const r = await compartilharImagem(
        await imagemParaStory(p, endereco()),
        `back-to-base-${p.slug}.png`,
        `${p.nome} no Back to Base: ${endereco()}`,
      );
      if (r === 'baixado') avisar('Imagem salva no aparelho.', 'sucesso');
    } catch {
      avisar('Não deu para gerar a imagem agora.', 'erro');
    }
  }
  const links = (Object.keys(NOME_LINK) as (keyof typeof NOME_LINK)[]).filter((k) => p.links[k]);

  return (
    <main className="pb-16">
      <div className="relative h-40 bg-surface-2 sm:h-60">
        {p.capa_url && <img src={p.capa_url} alt="" className="h-full w-full object-cover" />}
      </div>
      <div className="mx-auto max-w-5xl px-4 sm:px-10">
        <div className="relative z-10 -mt-12 flex flex-wrap items-end gap-4 sm:-mt-14">
          <div className="rounded-full border-4 border-[var(--bg)] bg-bg">
            <FotoPastor autor={p} tamanho={112} />
          </div>
        </div>
        {p.meu && p.status !== 'verificado' && (
          <p role="status" className="cartao mt-6 border-[var(--btb-gold)] p-4 text-ink">
            {p.status === 'suspenso'
              ? 'Seu perfil está suspenso e não aparece para os leitores.'
              : 'Só você vê esta página por enquanto: o perfil aparece para os leitores depois da verificação.'}{' '}
            <Link href="/estudio" className="underline underline-offset-4">
              Abrir o Estúdio
            </Link>
          </p>
        )}
        <h1 className="frase mt-5 text-[clamp(2.25rem,7vw,3.25rem)] leading-[1.05] text-ink">
          {p.nome}
        </h1>
        <p className="m-0 mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-ink-suave">
          {p.verificado && <SeloVerificado />}
          <span>
            {p.cargo === 'titular' ? 'Pastor titular' : 'Pastor auxiliar'} · {p.igreja}
          </span>
        </p>
        <p className="m-0 mt-1 text-[0.9375rem] text-ink-muted">
          {p.cidade}, {p.estado}
          {p.denominacao ? ` · ${p.denominacao}` : ''} ·{' '}
          {plural(p.seguidores, 'seguidor', 'seguidores')}
        </p>
        {p.bio && <p className="mt-5 max-w-[60ch] whitespace-pre-line text-ink">{p.bio}</p>}
        <div className="mt-6 flex flex-wrap items-center gap-3">
          {!p.meu && (
            <BotaoSeguir
              pastor={p.id}
              seguindo={p.eu_sigo}
              voltar={`/pr/${p.slug}`}
              aoMudar={(s, t) => setP({ ...p, eu_sigo: s, seguidores: t })}
            />
          )}
          <button
            type="button"
            onClick={() => void compartilhar()}
            className="botao-secundario min-h-11"
          >
            Compartilhar
          </button>
          <button type="button" onClick={() => void story()} className="botao-secundario min-h-11">
            Imagem para story
          </button>
        </div>
        <ul className="m-0 mt-5 flex list-none flex-wrap gap-x-5 gap-y-1 p-0 text-[0.9375rem]">
          <li>
            <a
              href={p.link_oficial}
              target="_blank"
              rel="noopener noreferrer nofollow"
              className="inline-block min-h-11 content-center text-ink-suave underline underline-offset-4 hover:text-ink"
            >
              Link oficial da igreja
            </a>
          </li>
          {links.map((k) => (
            <li key={k}>
              <a
                href={p.links[k]}
                target="_blank"
                rel="noopener noreferrer nofollow"
                className="inline-block min-h-11 content-center text-ink-suave underline underline-offset-4 hover:text-ink"
              >
                {NOME_LINK[k]}
              </a>
            </li>
          ))}
        </ul>

        <section aria-labelledby="t-planos" className="mt-12">
          <h2 id="t-planos" className="frase m-0 text-[2rem] text-ink">
            Planos de leitura
          </h2>
          {p.planos.length === 0 ? (
            <p className="mt-4 text-ink-suave">Nenhum plano publicado por enquanto.</p>
          ) : (
            <ul className="m-0 mt-5 grid list-none gap-4 p-0 md:grid-cols-2">
              {p.planos.map((l) => (
                <li key={l.id}>
                  <Link
                    href={`/pr/${p.slug}/plano/${l.id}`}
                    className="cartao flex h-full flex-col gap-2 p-5 transition-colors hover:border-ink-muted sm:p-6"
                  >
                    <span className="rotulo-ouro">
                      {plural(l.total_dias, 'dia', 'dias')}
                      {l.biblia_inteira ? ' · Bíblia inteira' : ''}
                      {l.visibilidade !== 'publico'
                        ? l.visibilidade === 'igreja'
                          ? ' · só para a igreja'
                          : ' · só para seguidores'
                        : ''}
                    </span>
                    <span className="frase text-[1.625rem] leading-tight text-ink">{l.titulo}</span>
                    {l.descricao && (
                      <span className="line-clamp-3 text-[0.9375rem] text-ink-suave">
                        {l.descricao}
                      </span>
                    )}
                    <span className="mt-auto text-[0.8125rem] text-ink-muted">
                      {plural(l.inscritos, 'pessoa neste plano', 'pessoas neste plano')}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        <Publicacoes slug={p.slug} />

        {!p.meu && (
          <p className="mt-12 border-t border-line pt-4">
            <BotaoDenunciar tipo="perfil" id={p.id} />
          </p>
        )}
      </div>
    </main>
  );
}
