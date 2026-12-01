'use client';

import { contarPalavras, dividirEmPartes, LIMITE_PALAVRAS_IMAGEM } from '@back-to-base/core';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  baixarImagem,
  compartilharImagem,
  FORMATOS_IMAGEM,
  FUNDOS_COR,
  fundosDeImagem,
  gerarImagemVersiculo,
  podeCompartilharArquivo,
  registrarImagemGerada,
  type FormatoImagem,
  versaoDoTexto,
} from '@/lib/imagem-compartilhar';
import { useIdioma } from '@/lib/i18n';
import { useAviso } from './Avisos';
import { IconeCompartilhar, IconeFechar } from './Icones';

export interface TrechoImagem {
  texto: string;
  referencia: string;
  /** Livro e capítulo, para oferecer as imagens do livro como fundo. */
  ab?: string;
  capitulo?: number;
}

const nomeArquivo = (referencia: string, parte: number | null) =>
  `back-to-base-${referencia
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')}${parte === null ? '' : `-${parte + 1}`}.png`;

/**
 * Imagem com versículo: escolhe formato e fundo, vê a prévia e compartilha (celular) ou
 * baixa o PNG (computador). Acima de 60 palavras, sugere dividir em mais de uma imagem.
 */
export function EditorImagem({
  trecho,
  acoesFixas = false,
}: {
  trecho: TrechoImagem;
  /** Na janela do celular, os botões ficam presos embaixo, sempre à vista. */
  acoesFixas?: boolean;
}) {
  const avisar = useAviso();
  const { idioma, t } = useIdioma();
  const [formato, setFormato] = useState<FormatoImagem>('stories');
  const [iFundo, setIFundo] = useState(0);
  const [dividido, setDividido] = useState(false);
  const [parte, setParte] = useState(0);
  const [previa, setPrevia] = useState<{ url: string; blob: Blob } | null>(null);
  const [erro, setErro] = useState(false);
  const [podeCompartilhar, setPodeCompartilhar] = useState(false);
  useEffect(() => setPodeCompartilhar(podeCompartilharArquivo()), []);

  const fundos = useMemo(
    () => [...FUNDOS_COR, ...fundosDeImagem(trecho.ab, trecho.capitulo)],
    [trecho.ab, trecho.capitulo],
  );
  const palavras = contarPalavras(trecho.texto);
  const partes = useMemo(() => dividirEmPartes(trecho.texto), [trecho.texto]);
  const excede = palavras > LIMITE_PALAVRAS_IMAGEM;
  const bloqueado = excede && !dividido;
  const indice = excede && dividido ? Math.min(parte, partes.length - 1) : null;
  const texto = indice === null ? trecho.texto : (partes[indice] ?? '');
  const referencia =
    indice === null ? trecho.referencia : `${trecho.referencia} (${indice + 1}/${partes.length})`;
  const fundo = fundos[iFundo] ?? fundos[0];
  const dimensoes = FORMATOS_IMAGEM.find((f) => f.id === formato) ?? FORMATOS_IMAGEM[0];

  useEffect(() => {
    setDividido(false);
    setParte(0);
  }, [trecho.texto]);

  useEffect(() => {
    if (bloqueado || !texto.trim() || !fundo) return setPrevia(null);
    let vivo = true;
    let url = '';
    setErro(false);
    void gerarImagemVersiculo({ texto, referencia, formato, fundo })
      .then((blob) => {
        if (!vivo) return;
        url = URL.createObjectURL(blob);
        setPrevia({ url, blob });
      })
      .catch(() => vivo && setErro(true));
    return () => {
      vivo = false;
      if (url) URL.revokeObjectURL(url);
    };
  }, [texto, referencia, formato, fundo, bloqueado]);

  async function compartilhar() {
    if (!previa) return;
    registrarImagemGerada(formato, trecho.referencia);
    const r = await compartilharImagem(
      previa.blob,
      nomeArquivo(trecho.referencia, indice),
      `${referencia} · ${versaoDoTexto(idioma)}`,
    );
    if (r === 'baixado') avisar(t('hoje.imagemSalva'), 'sucesso');
  }
  function baixar() {
    if (!previa) return;
    registrarImagemGerada(formato, trecho.referencia);
    baixarImagem(previa.blob, nomeArquivo(trecho.referencia, indice));
    avisar(t('hoje.imagemSalva'), 'sucesso');
  }

  const chip = (ligado: boolean) =>
    `min-h-11 rounded-full border px-4 text-[0.875rem] font-semibold transition-colors ${ligado ? 'border-ink bg-ink text-bg' : 'border-line text-ink-suave hover:text-ink'}`;

  return (
    <div className="grid gap-6 md:grid-cols-[minmax(0,320px)_1fr] md:items-start">
      <div
        className="mx-auto flex w-full items-center justify-center"
        style={{ maxWidth: `min(100%, calc(42svh * ${dimensoes.largura / dimensoes.altura}))` }}
      >
        <div
          className="relative w-full overflow-hidden rounded-[14px] border border-line bg-surface-2"
          style={{ aspectRatio: `${dimensoes.largura} / ${dimensoes.altura}` }}
        >
          {previa && !bloqueado ? (
            // Prévia gerada no aparelho (blob), não passa pelo otimizador de imagens.
            <img
              src={previa.url}
              alt={t('leitura.previaDaImagem', { referencia })}
              className="h-full w-full object-contain"
            />
          ) : (
            <p
              role="status"
              className="absolute inset-0 grid place-items-center p-4 text-center text-[0.875rem] text-ink-suave"
            >
              {bloqueado
                ? t('leitura.dividaParaVer')
                : erro
                  ? t('hoje.erroImagem')
                  : t('leitura.gerandoPrevia')}
            </p>
          )}
        </div>
      </div>

      <div className="flex min-w-0 flex-col gap-5">
        {excede && (
          <div className="rounded-[14px] border border-[var(--btb-gold)] p-4 text-[0.9375rem] text-ink">
            <p>{t('leitura.trechoLongo', { palavras, limite: LIMITE_PALAVRAS_IMAGEM })}</p>
            {dividido ? (
              <div
                role="group"
                aria-label={t('leitura.parteDoTrecho')}
                className="mt-3 flex flex-wrap items-center gap-2"
              >
                {partes.map((_, i) => (
                  <button
                    key={i}
                    type="button"
                    aria-pressed={indice === i}
                    onClick={() => setParte(i)}
                    className={chip(indice === i)}
                  >
                    {t('leitura.parteDe', { a: i + 1, b: partes.length })}
                  </button>
                ))}
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setDividido(true)}
                className="mt-3 min-h-11 rounded-full bg-ink px-5 text-[0.875rem] font-semibold text-bg"
              >
                {t('leitura.dividirEm', { n: partes.length })}
              </button>
            )}
          </div>
        )}

        <fieldset>
          <legend className="sobrelinha mb-2.5 text-ink-suave">{t('leitura.formato')}</legend>
          <div className="flex flex-wrap gap-2">
            {FORMATOS_IMAGEM.map((f) => (
              <button
                key={f.id}
                type="button"
                aria-pressed={formato === f.id}
                onClick={() => setFormato(f.id)}
                className={chip(formato === f.id)}
              >
                {f.nome}
                <span className="sr-only">
                  , {f.largura} por {f.altura}
                </span>
              </button>
            ))}
          </div>
        </fieldset>

        <fieldset className="min-w-0">
          <legend className="sobrelinha mb-2.5 text-ink-suave">{t('leitura.fundo')}</legend>
          <div className="-mx-1 flex gap-2 overflow-x-auto px-1 py-1">
            {fundos.map((f, i) => (
              <button
                key={f.tipo === 'cor' ? f.cor : f.src}
                type="button"
                aria-pressed={iFundo === i}
                aria-label={t('leitura.fundoNome', { nome: f.nome })}
                title={f.nome}
                onClick={() => setIFundo(i)}
                className={`h-12 w-12 shrink-0 rounded-[10px] border-2 bg-cover bg-center ${iFundo === i ? 'border-[var(--focus)] shadow-[0_0_0_2px_var(--bg),0_0_0_4px_var(--focus)]' : 'border-line'}`}
                style={
                  f.tipo === 'cor'
                    ? { backgroundColor: f.cor }
                    : { backgroundImage: `url(${f.src})`, backgroundPosition: f.foco }
                }
              />
            ))}
          </div>
        </fieldset>

        <p className="text-[0.8125rem] text-ink-suave">
          {t('leitura.imagemNoAparelho', { versao: versaoDoTexto(idioma) })}
        </p>

        <div
          className={`flex flex-wrap gap-3 ${acoesFixas ? 'max-md:sticky max-md:bottom-0 max-md:-mx-5 max-md:-mb-5 max-md:border-t max-md:border-line max-md:bg-surface max-md:px-5 max-md:pb-[calc(12px+env(safe-area-inset-bottom))] max-md:pt-3' : ''}`}
        >
          {podeCompartilhar && (
            <button
              type="button"
              disabled={!previa}
              onClick={() => void compartilhar()}
              className="botao-principal flex-1 disabled:opacity-50"
            >
              <IconeCompartilhar className="h-4 w-4" /> {t('comum.compartilhar')}
            </button>
          )}
          <button
            type="button"
            disabled={!previa}
            onClick={baixar}
            className={`${podeCompartilhar ? 'min-h-[54px] rounded-full border border-line px-6 text-[0.875rem] font-semibold text-ink' : 'botao-principal flex-1'} disabled:opacity-50`}
          >
            {t('leitura.baixarPng')}
          </button>
        </div>
      </div>
    </div>
  );
}

/** O editor numa janela (abre pelo versículo selecionado e pelos cards de Salmo e Provérbio). */
export function JanelaImagem({ trecho, aoFechar }: { trecho: TrechoImagem; aoFechar: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const { t } = useIdioma();
  useEffect(() => ref.current?.showModal(), []);
  return (
    <dialog
      ref={ref}
      onClose={aoFechar}
      aria-labelledby="titulo-imagem"
      className="m-0 mt-auto max-h-[94svh] w-full max-w-none overflow-y-auto rounded-t-[20px] border border-line bg-surface p-0 text-ink backdrop:bg-black/60 md:m-auto md:max-w-3xl md:rounded-[20px]"
    >
      <div className="flex flex-col gap-4 p-5 md:p-7">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 id="titulo-imagem" className="rotulo-ouro">
              {t('navegacao.imagemComVersiculo')}
            </h2>
            <p className="mt-1 text-[0.9375rem] text-ink-suave">{trecho.referencia}</p>
          </div>
          <button
            type="button"
            onClick={() => ref.current?.close()}
            aria-label={t('comum.fechar')}
            className="-mr-2 -mt-2 grid h-11 w-11 shrink-0 place-items-center text-ink-suave"
          >
            <IconeFechar />
          </button>
        </div>
        <EditorImagem trecho={trecho} acoesFixas />
      </div>
    </dialog>
  );
}
