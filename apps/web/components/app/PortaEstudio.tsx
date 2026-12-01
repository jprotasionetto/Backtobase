'use client';

import { pareceColagemBiblica } from '@back-to-base/core';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState } from 'react';
import { enviarAudio, useMeuPerfilPastor, type MeuPerfilPastor } from '@/lib/pastores';
import { useAviso } from './Avisos';
import { Carregando } from './Estados';
import { CabecalhoPagina } from './Hub';
import { pilula } from './Pastores';
import { CAMPO, SituacaoVerificacao } from './VerificacaoPastor';

const ABAS = [
  { href: '/estudio', rotulo: 'Painel' },
  { href: '/estudio/planos', rotulo: 'Meus planos' },
  { href: '/estudio/devocionais', rotulo: 'Devocionais' },
  { href: '/estudio/publicacoes', rotulo: 'Publicações' },
  { href: '/estudio/perfil', rotulo: 'Perfil' },
] as const;

/**
 * Porta do Estúdio: pede conta e perfil de pastor, mostra a situação da verificação, os avisos
 * de conteúdo oculto por denúncia e as abas. Tudo aqui é grátis e sem limite para o pastor.
 */
export function PortaEstudio({
  titulo,
  texto,
  largo = false,
  children,
}: {
  titulo: string;
  texto?: string;
  largo?: boolean;
  children: (perfil: MeuPerfilPastor, recarregar: () => Promise<void>) => React.ReactNode;
}) {
  const rota = usePathname();
  const { pronto, local, perfil, recarregar } = useMeuPerfilPastor();
  if (!pronto || perfil === undefined) return <Carregando />;
  return (
    <main
      className={`mx-auto px-4 pb-16 pt-[max(env(safe-area-inset-top),32px)] sm:px-10 ${largo ? 'max-w-6xl' : 'max-w-4xl'}`}
    >
      <CabecalhoPagina
        rotulo={perfil ? `Estúdio · ${perfil.nome_publico}` : 'Estúdio'}
        titulo={perfil ? titulo : 'O Estúdio do pastor.'}
        {...(perfil && texto ? { texto } : {})}
      />
      {!perfil ? (
        <div className="cartao mt-8 flex flex-col items-start gap-4 p-6 sm:p-7">
          <p className="m-0 text-ink-suave">
            No Estúdio o pastor monta planos de leitura, escreve o devocional de cada dia e publica
            palavras, reflexões, análises e pregações para quem o segue. É grátis, sem limite de
            uso.
          </p>
          {local ? (
            <Link href="/entrar?voltar=/estudio" className="botao-principal">
              Entrar com e-mail
            </Link>
          ) : (
            <Link href="/pastor/cadastro" className="botao-principal">
              Sou pastor: criar meu perfil
            </Link>
          )}
          <Link href="/pastores" className="text-ink-suave underline underline-offset-4">
            Como funciona para pastores
          </Link>
        </div>
      ) : (
        <>
          <nav aria-label="Estúdio" className="mt-8 flex flex-wrap gap-2">
            {ABAS.map((a) => {
              const on = a.href === '/estudio' ? rota === a.href : rota.startsWith(a.href);
              return (
                <Link
                  key={a.href}
                  href={a.href}
                  aria-current={on ? 'page' : undefined}
                  className={pilula(on)}
                >
                  {a.rotulo}
                </Link>
              );
            })}
            {perfil.status === 'verificado' && (
              <Link href={`/pr/${perfil.slug}`} className={pilula(false)}>
                Ver meu perfil público
              </Link>
            )}
          </nav>
          <div className="mt-6 empty:hidden">
            <SituacaoVerificacao perfil={perfil} recarregar={recarregar} />
          </div>
          {perfil.ocultos.length > 0 && (
            <div role="status" className="cartao mt-6 border-[var(--btb-gold)] p-5">
              <p className="rotulo-ouro m-0">Conteúdo oculto por denúncias</p>
              <p className="m-0 mt-3 text-ink">
                Estes itens receberam três denúncias e saíram do ar até a revisão da equipe do Back
                to Base. Você não precisa fazer nada: se a revisão não encontrar problema, eles
                voltam sozinhos.
              </p>
              <ul className="m-0 mt-3 flex list-disc flex-col gap-1 pl-5 text-ink-suave">
                {perfil.ocultos.map((o) => (
                  <li key={`${o.tipo}-${o.id}`}>
                    {o.tipo === 'plano'
                      ? 'Plano'
                      : o.tipo === 'devocional'
                        ? 'Devocional'
                        : 'Publicação'}
                    : {o.titulo}
                  </li>
                ))}
              </ul>
            </div>
          )}
          {perfil.status !== 'suspenso' && (
            <div className="mt-8">{children(perfil, recarregar)}</div>
          )}
        </>
      )}
    </main>
  );
}

/**
 * Aviso de colagem longa que parece texto bíblico de outra tradução (ARA, NAA, NVI...).
 * Não bloqueia: o pastor confere e decide.
 */
export function useAvisoColagem() {
  const [colou, setColou] = useState(false);
  const aoColar = (e: React.ClipboardEvent) => {
    if (pareceColagemBiblica(e.clipboardData.getData('text'))) setColou(true);
  };
  const aviso = colou ? (
    <div role="alert" className="cartao border-[var(--btb-gold)] p-4 text-[0.9375rem] text-ink">
      <strong>Confira o trecho colado.</strong> Ele parece texto bíblico copiado de outra tradução.
      No Back to Base o texto bíblico vem só da Bíblia Livre: traduções como ARA, NAA e NVI têm
      direitos reservados. Prefira citar a referência (por exemplo, João 3.16), que o app mostra o
      texto.{' '}
      <button
        type="button"
        onClick={() => setColou(false)}
        className="min-h-11 underline underline-offset-4"
      >
        Entendi
      </button>
    </div>
  ) : null;
  return { aoColar, aviso };
}

/** Áudio por link https ou por envio do arquivo gravado no celular. */
export function CampoAudio({ valor, aoMudar }: { valor: string; aoMudar: (url: string) => void }) {
  const avisar = useAviso();
  const [enviando, setEnviando] = useState(false);
  return (
    <div className="flex flex-col gap-2">
      <label className="flex flex-col gap-2">
        <span className="font-semibold text-ink">Áudio (opcional)</span>
        <input
          type="url"
          inputMode="url"
          value={valor}
          onChange={(e) => aoMudar(e.target.value)}
          placeholder="https://"
          className={CAMPO}
        />
      </label>
      <label className="flex flex-col gap-1 text-[0.875rem] text-ink-suave">
        <span>Ou envie o arquivo gravado no celular (até 60 minutos):</span>
        <input
          type="file"
          accept="audio/*"
          disabled={enviando}
          className="w-full min-w-0"
          onChange={(e) => {
            const arquivo = e.target.files?.[0];
            if (!arquivo) return;
            setEnviando(true);
            enviarAudio(arquivo)
              .then((url) => {
                aoMudar(url);
                avisar('Áudio enviado.', 'sucesso');
              })
              .catch((er: Error) => avisar(er.message, 'erro'))
              .finally(() => setEnviando(false));
          }}
        />
      </label>
      {enviando && (
        <p role="status" className="m-0 text-[0.875rem] text-ink-muted">
          Enviando o áudio…
        </p>
      )}
      {valor && /^https:\/\//.test(valor) && (
        <audio controls preload="none" src={valor} className="w-full">
          <track kind="captions" />
        </audio>
      )}
    </div>
  );
}

/** Rascunho, publicar agora ou agendar (data e hora). */
export type Saida = 'rascunho' | 'agora' | 'agendar';
export function CampoSaida({
  saida,
  quando,
  aoMudar,
  verificado,
}: {
  saida: Saida;
  quando: string;
  aoMudar: (s: Saida, quando: string) => void;
  verificado: boolean;
}) {
  return (
    <fieldset className="m-0 flex flex-col gap-3 border-0 p-0">
      <legend className="mb-2 font-semibold text-ink">Quando vai ao ar</legend>
      <div className="flex flex-wrap gap-2">
        {(
          [
            ['rascunho', 'Guardar como rascunho'],
            ['agora', 'Publicar agora'],
            ['agendar', 'Agendar'],
          ] as const
        ).map(([s, r]) => (
          <button
            key={s}
            type="button"
            aria-pressed={saida === s}
            disabled={!verificado && s !== 'rascunho'}
            onClick={() => aoMudar(s, quando)}
            className={`${pilula(saida === s)} disabled:opacity-50`}
          >
            {r}
          </button>
        ))}
      </div>
      {!verificado && (
        <p className="m-0 text-[0.8125rem] text-ink-muted">
          Publicar e agendar ficam liberados quando o seu perfil for verificado.
        </p>
      )}
      {saida === 'agendar' && (
        <label className="flex flex-col gap-2">
          <span className="text-ink-suave">Data e hora</span>
          <input
            type="datetime-local"
            required
            value={quando}
            onChange={(e) => aoMudar('agendar', e.target.value)}
            className={`${CAMPO} max-w-[280px]`}
          />
        </label>
      )}
    </fieldset>
  );
}
/** Valor para <input type="datetime-local"> a partir de uma data ISO (ou vazio). */
export const paraCampoDataHora = (iso: string | null) => {
  if (!iso) return '';
  const d = new Date(iso);
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
};
/** Como o item está: rascunho, agendado ou no ar. */
export function saidaDe(status: 'rascunho' | 'publicado', publicarEm: string | null): Saida {
  if (status === 'rascunho') return 'rascunho';
  return publicarEm && new Date(publicarEm) > new Date() ? 'agendar' : 'agora';
}
/** Monta status e publicar_em para gravar. Quem já está no ar mantém a data original. */
export function gravarSaida(saida: Saida, quando: string, original: string | null) {
  if (saida === 'rascunho') return { status: 'rascunho' as const, publicar_em: null };
  if (saida === 'agendar')
    return { status: 'publicado' as const, publicar_em: new Date(quando).toISOString() };
  const jaSaiu = original && new Date(original) <= new Date();
  return { status: 'publicado' as const, publicar_em: jaSaiu ? original : null };
}
