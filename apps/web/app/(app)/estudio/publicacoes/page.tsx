'use client';

import {
  contarPalavras,
  idYouTube,
  MAX_PALAVRAS_PUBLICACAO,
  temPedidoDeDinheiro,
  TIPOS_PUBLICACAO,
  type TipoPublicacao,
} from '@back-to-base/core';
import { livros } from '@back-to-base/data';
import Link from 'next/link';
import { useState } from 'react';
import { useAviso } from '@/components/app/Avisos';
import { ErroComTentar, Esqueleto } from '@/components/app/Estados';
import {
  linkPublicacao,
  MidiaPublicacao,
  NOME_TIPO,
  pilula,
  useLista,
} from '@/components/app/Pastores';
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
  dataCurta,
  enviarImagem,
  type MeuPerfilPastor,
  type Publicacao,
  type PublicacaoNova,
} from '@/lib/pastores';

const nova = (): PublicacaoNova => ({
  tipo: 'palavra',
  titulo: '',
  corpo: '',
  livro: null,
  capitulo: null,
  versiculo_inicio: null,
  versiculo_fim: null,
  imagem_url: null,
  video_url: null,
  audio_url: null,
  visibilidade: 'publico',
  status: 'rascunho',
  publicar_em: null,
});
const deExistente = (p: Publicacao): PublicacaoNova => ({
  id: p.id,
  tipo: p.tipo,
  titulo: p.titulo,
  corpo: p.corpo ?? '',
  livro: p.livro,
  capitulo: p.capitulo,
  versiculo_inicio: p.versiculo_inicio,
  versiculo_fim: p.versiculo_fim,
  imagem_url: p.imagem_url,
  video_url: p.video_url,
  audio_url: p.audio_url,
  visibilidade: p.visibilidade,
  status: p.status,
  publicar_em: p.publicar_em,
});
const numero = (v: string) => (v.trim() && Number(v) > 0 ? Math.floor(Number(v)) : null);

function Editor({
  inicial,
  perfil,
  aoSalvar,
  fechar,
}: {
  inicial: PublicacaoNova;
  perfil: MeuPerfilPastor;
  aoSalvar: () => void;
  fechar: () => void;
}) {
  const avisar = useAviso();
  const [d, setD] = useState(inicial);
  const [saida, setSaida] = useState<Saida>(saidaDe(inicial.status, inicial.publicar_em));
  const [quando, setQuando] = useState(paraCampoDataHora(inicial.publicar_em));
  const [previa, setPrevia] = useState(false);
  const [ocupado, setOcupado] = useState('');
  const { aoColar, aviso } = useAvisoColagem();
  const palavras = contarPalavras(d.corpo);
  const longo = palavras > MAX_PALAVRAS_PUBLICACAO;
  const dinheiro = temPedidoDeDinheiro(`${d.titulo} ${d.corpo}`);
  const videoRuim = !!d.video_url && !idYouTube(d.video_url);
  const livro = livros.find((l) => l.ab === d.livro);

  async function salvar(e: React.FormEvent) {
    e.preventDefault();
    if (longo) return avisar(`O texto passa de ${MAX_PALAVRAS_PUBLICACAO} palavras.`, 'erro');
    if (videoRuim) return avisar('Confira o link do YouTube.', 'erro');
    setOcupado('Salvando…');
    try {
      await api.salvarPublicacao({ ...d, ...gravarSaida(saida, quando, inicial.publicar_em) });
      avisar(
        saida === 'agora'
          ? 'Publicado. Já aparece para quem segue você.'
          : saida === 'agendar'
            ? 'Agendado.'
            : 'Rascunho salvo.',
        'sucesso',
      );
      aoSalvar();
    } catch (er) {
      avisar((er as Error).message, 'erro');
    } finally {
      setOcupado('');
    }
  }

  return (
    <form onSubmit={(e) => void salvar(e)} className="cartao flex flex-col gap-5 p-5 sm:p-7">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="frase m-0 text-[1.75rem] text-ink">
          {inicial.id ? 'Editar publicação' : 'Nova publicação'}
        </h2>
        <button type="button" onClick={fechar} className="min-h-11 text-ink-muted hover:text-ink">
          Fechar
        </button>
      </div>
      <fieldset className="m-0 border-0 p-0">
        <legend className="mb-2 font-semibold text-ink">Tipo</legend>
        <div className="flex flex-wrap gap-2">
          {TIPOS_PUBLICACAO.map((t) => (
            <button
              key={t.id}
              type="button"
              aria-pressed={d.tipo === t.id}
              onClick={() => setD({ ...d, tipo: t.id as TipoPublicacao })}
              className={pilula(d.tipo === t.id)}
            >
              {t.nome}
            </button>
          ))}
        </div>
      </fieldset>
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
      {d.tipo === 'pregacao' && (
        <>
          <label className="flex flex-col gap-2">
            <span className="font-semibold text-ink">Link do YouTube</span>
            <input
              type="url"
              inputMode="url"
              value={d.video_url ?? ''}
              onChange={(e) => setD({ ...d, video_url: e.target.value.trim() || null })}
              placeholder="https://www.youtube.com/watch?v="
              aria-invalid={videoRuim}
              className={CAMPO}
            />
            <span className="text-[0.8125rem] text-ink-muted">
              {videoRuim
                ? 'Este link não parece ser do YouTube. Nesta fase o vídeo entra só por link do YouTube.'
                : 'Nesta fase o vídeo entra só por link do YouTube.'}
            </span>
          </label>
          <CampoAudio
            valor={d.audio_url ?? ''}
            aoMudar={(u) => setD({ ...d, audio_url: u.trim() || null })}
          />
        </>
      )}
      <label className="flex flex-col gap-2">
        <span className="font-semibold text-ink">
          {d.tipo === 'pregacao' ? 'Resumo ou anotações (opcional)' : 'Texto'}
        </span>
        <textarea
          value={d.corpo}
          onChange={(e) => setD({ ...d, corpo: e.target.value })}
          onPaste={aoColar}
          rows={12}
          className={`${CAMPO} py-3 font-read text-[1.0625rem] leading-relaxed`}
        />
        <span className={`text-[0.8125rem] ${longo ? 'font-semibold text-ink' : 'text-ink-muted'}`}>
          {palavras.toLocaleString('pt-BR')} de {MAX_PALAVRAS_PUBLICACAO.toLocaleString('pt-BR')}{' '}
          palavras{longo ? ': acima do limite' : ''}
        </span>
      </label>
      {aviso}
      {dinheiro && (
        <p role="alert" className="cartao m-0 border-[var(--btb-gold)] p-4 text-ink">
          Nesta fase não entram PIX, pedidos de oferta nem links de venda no conteúdo. Tire esse
          trecho para conseguir salvar.
        </p>
      )}

      <fieldset className="m-0 flex min-w-0 flex-col gap-3 rounded-md border border-line p-4">
        <legend className="px-2 font-semibold text-ink">Passagem (opcional)</legend>
        <p className="m-0 text-[0.875rem] text-ink-suave">
          Ligada a uma passagem, a publicação aparece na Bíblia do app, na aba &quot;Dos
          pastores&quot; do versículo. O texto bíblico o leitor lê na Bíblia Livre.
        </p>
        <div className="grid gap-3 sm:grid-cols-[1fr_110px_110px_110px]">
          <label className="flex flex-col gap-1">
            <span className="text-[0.875rem] text-ink-suave">Livro</span>
            <select
              value={d.livro ?? ''}
              onChange={(e) =>
                setD(
                  e.target.value
                    ? { ...d, livro: e.target.value, capitulo: d.capitulo ?? 1 }
                    : {
                        ...d,
                        livro: null,
                        capitulo: null,
                        versiculo_inicio: null,
                        versiculo_fim: null,
                      },
                )
              }
              className={CAMPO}
            >
              <option value="">Sem passagem</option>
              {livros.map((l) => (
                <option key={l.ab} value={l.ab}>
                  {l.nome}
                </option>
              ))}
            </select>
          </label>
          {(
            [
              ['capitulo', 'Capítulo', livro?.caps ?? 150],
              ['versiculo_inicio', 'Do versículo', 176],
              ['versiculo_fim', 'Até', 176],
            ] as const
          ).map(([c, r, max]) => (
            <label key={c} className="flex flex-col gap-1">
              <span className="text-[0.875rem] text-ink-suave">{r}</span>
              <input
                type="number"
                inputMode="numeric"
                min={1}
                max={max}
                disabled={!d.livro}
                value={d[c] ?? ''}
                onChange={(e) => setD({ ...d, [c]: numero(e.target.value) })}
                className={`${CAMPO} disabled:opacity-50`}
              />
            </label>
          ))}
        </div>
      </fieldset>

      <div className="flex flex-col gap-2">
        <label className="flex flex-col gap-2">
          <span className="font-semibold text-ink">Imagem (opcional)</span>
          <input
            type="file"
            accept="image/*"
            disabled={!!ocupado}
            className="w-full min-w-0 text-ink-suave"
            onChange={(e) => {
              const arquivo = e.target.files?.[0];
              if (!arquivo) return;
              setOcupado('Enviando a imagem…');
              enviarImagem(arquivo, 'publicacao')
                .then((url) => setD((x) => ({ ...x, imagem_url: url })))
                .catch((er: Error) => avisar(er.message, 'erro'))
                .finally(() => setOcupado(''));
            }}
          />
        </label>
        {d.imagem_url && (
          <div className="flex flex-wrap items-end gap-3">
            <img src={d.imagem_url} alt="" className="max-h-40 rounded-md border border-line" />
            <button
              type="button"
              onClick={() => setD({ ...d, imagem_url: null })}
              className="min-h-11 text-ink-muted underline underline-offset-4 hover:text-ink"
            >
              Tirar a imagem
            </button>
          </div>
        )}
      </div>

      <label className="flex flex-col gap-2">
        <span className="font-semibold text-ink">Quem pode ver</span>
        <select
          value={d.visibilidade}
          onChange={(e) =>
            setD({ ...d, visibilidade: e.target.value as PublicacaoNova['visibilidade'] })
          }
          className={`${CAMPO} max-w-sm`}
        >
          <option value="publico">Todos</option>
          <option value="seguidores">Só quem me segue</option>
        </select>
      </label>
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
        <button type="submit" disabled={!!ocupado} className="botao-principal disabled:opacity-60">
          {ocupado ||
            (saida === 'agora' ? 'Publicar' : saida === 'agendar' ? 'Agendar' : 'Salvar rascunho')}
        </button>
        <button
          type="button"
          aria-expanded={previa}
          onClick={() => setPrevia((p) => !p)}
          className="botao-secundario"
        >
          {previa ? 'Fechar a pré-visualização' : 'Pré-visualizar'}
        </button>
      </div>
      {previa && (
        <div
          aria-label="Pré-visualização"
          className="mx-auto w-full max-w-[420px] rounded-md border border-line bg-bg p-5"
        >
          <p className="rotulo-ouro">{NOME_TIPO[d.tipo]}</p>
          <p className="frase mt-3 text-[1.875rem] leading-tight text-ink">
            {d.titulo || 'Sem título'}
          </p>
          <p className="mt-1 text-[0.875rem] text-ink-muted">{perfil.nome_publico}</p>
          {d.imagem_url && <img src={d.imagem_url} alt="" className="mt-4 w-full rounded-md" />}
          <div className="mt-4">
            <MidiaPublicacao p={d} />
          </div>
          {d.corpo.split(/\n{2,}/).map((par, i) => (
            <p key={i} className="texto-biblico mt-4 whitespace-pre-line text-ink">
              {par}
            </p>
          ))}
        </div>
      )}
    </form>
  );
}

function Lista({ perfil }: { perfil: MeuPerfilPastor }) {
  const avisar = useAviso();
  const { lista, erro, recarregar } = useLista(() => api.minhasPublicacoes(), []);
  const [editando, setEditando] = useState<PublicacaoNova | null>(null);
  const [chave, setChave] = useState(0);
  if (erro) return <ErroComTentar mensagem={erro} aoTentar={recarregar} />;
  const abrir = (p: PublicacaoNova) => {
    setEditando(p);
    setChave((c) => c + 1);
  };
  return (
    <>
      {editando ? (
        <Editor
          key={chave}
          inicial={editando}
          perfil={perfil}
          fechar={() => setEditando(null)}
          aoSalvar={() => {
            setEditando(null);
            recarregar();
          }}
        />
      ) : (
        <button type="button" onClick={() => abrir(nova())} className="botao-principal">
          Nova publicação
        </button>
      )}
      <section aria-labelledby="t-minhas" className="mt-10">
        <h2 id="t-minhas" className="frase m-0 text-[1.75rem] text-ink">
          Suas publicações
        </h2>
        {!lista ? (
          <div className="mt-4">
            <Esqueleto linhas={5} />
          </div>
        ) : lista.length === 0 ? (
          <p className="mt-3 text-ink-suave">
            Nada por aqui ainda. Escreva uma palavra, uma reflexão, uma análise de passagem ou
            publique uma pregação.
          </p>
        ) : (
          <ul className="m-0 mt-4 flex list-none flex-col gap-3 p-0">
            {lista.map((p) => {
              const agendada =
                p.status === 'publicado' && !!p.publicar_em && new Date(p.publicar_em) > new Date();
              return (
                <li
                  key={p.id}
                  className="cartao flex flex-wrap items-center justify-between gap-4 p-5"
                >
                  <span className="min-w-0">
                    <span className="rotulo-ouro block">
                      {NOME_TIPO[p.tipo]} ·{' '}
                      {p.oculto
                        ? 'oculta por denúncias'
                        : p.status === 'rascunho'
                          ? 'rascunho'
                          : agendada
                            ? `agendada para ${new Date(p.publicar_em ?? '').toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })}`
                            : `no ar desde ${dataCurta(p.publicar_em)}`}
                    </span>
                    <span className="frase block text-[1.5rem] leading-tight text-ink">
                      {p.titulo}
                    </span>
                    <span className="text-[0.8125rem] text-ink-muted">
                      {(p.leituras ?? 0).toLocaleString('pt-BR')}{' '}
                      {p.leituras === 1 ? 'leitura' : 'leituras'}
                      {p.visibilidade === 'seguidores' ? ' · só para seguidores' : ''}
                    </span>
                  </span>
                  <span className="flex flex-wrap items-center gap-x-4 text-[0.9375rem]">
                    <button
                      type="button"
                      onClick={() => {
                        abrir(deExistente(p));
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                      className="min-h-11 font-semibold text-ink underline underline-offset-4"
                    >
                      Editar
                    </button>
                    <Link
                      href={linkPublicacao(p)}
                      className="min-h-11 content-center text-ink-suave underline underline-offset-4"
                    >
                      Ver
                    </Link>
                    <button
                      type="button"
                      onClick={() => {
                        if (!confirm(`Apagar "${p.titulo}"?`)) return;
                        api
                          .apagarPublicacao(p.id)
                          .then(recarregar)
                          .then(() => avisar('Publicação apagada.', 'sucesso'))
                          .catch((e: Error) => avisar(e.message, 'erro'));
                      }}
                      className="min-h-11 text-ink-muted underline underline-offset-4 hover:text-ink"
                    >
                      Apagar
                    </button>
                  </span>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </>
  );
}

/** Estúdio > Publicações: palavra, reflexão, análise de passagem e pregação. */
export default function Publicacoes() {
  return (
    <PortaEstudio
      titulo="Publicações."
      texto="Palavras, reflexões, análises de passagem e pregações para quem segue você. Publique agora ou agende."
    >
      {(perfil) => <Lista perfil={perfil} />}
    </PortaEstudio>
  );
}
