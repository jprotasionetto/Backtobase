'use client';

import { salvarEstudoDia, souAdmin } from '@back-to-base/api';
import { leituraDoDia } from '@back-to-base/core';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useAviso } from '@/components/app/Avisos';
import { Carregando } from '@/components/app/Estados';
import { buscarConteudoDia, esquecerDia } from '@/lib/estudos';
import { useLeitor } from '@/lib/leitor';
import { supabase } from '@/lib/supabase';

/** Painel dos administradores: texto do estudo e áudio de cada dia (tabela estudos). */
export default function Admin() {
  const { local, pronto } = useLeitor();
  const avisar = useAviso();
  const [admin, setAdmin] = useState<boolean | null>(null);
  const [dia, setDia] = useState(1);
  const [texto, setTexto] = useState('');
  const [audio, setAudio] = useState('');
  const [carregando, setCarregando] = useState(false);
  const [salvando, setSalvando] = useState(false);

  useEffect(() => {
    if (!pronto) return;
    if (local) return setAdmin(false);
    void souAdmin(supabase()).then(setAdmin);
  }, [pronto, local]);

  useEffect(() => {
    if (!admin) return;
    let vivo = true;
    setCarregando(true);
    esquecerDia(dia);
    void buscarConteudoDia(dia).then((c) => {
      if (!vivo) return;
      setTexto(c.texto ?? '');
      setAudio(c.audio ?? '');
      setCarregando(false);
    });
    return () => {
      vivo = false;
    };
  }, [admin, dia]);

  if (admin === null) return <Carregando />;
  if (!admin)
    return (
      <main className="mx-auto max-w-2xl px-4 pb-16 pt-[max(env(safe-area-inset-top),28px)] sm:px-8">
        <p className="sobrelinha text-ink-muted">Administração</p>
        <h1 className="frase mt-3 text-[2rem] leading-tight text-ink">Área restrita.</h1>
        <p className="mt-4 text-ink-muted">
          Só administradores editam os estudos.{' '}
          {local && (
            <Link href="/entrar?voltar=/admin" className="text-ink underline underline-offset-4">
              Entrar com e-mail
            </Link>
          )}
        </p>
      </main>
    );

  async function salvar(e: React.FormEvent) {
    e.preventDefault();
    if (audio.trim() && !/^https:\/\//.test(audio.trim()))
      return avisar('O endereço do áudio precisa começar com https://', 'erro');
    setSalvando(true);
    try {
      await salvarEstudoDia(supabase(), dia, { texto, url_audio: audio });
      esquecerDia(dia);
      avisar(`Dia ${dia} salvo.`, 'sucesso');
    } catch (erro) {
      avisar(erro instanceof Error ? erro.message : 'Não deu para salvar.', 'erro');
    } finally {
      setSalvando(false);
    }
  }

  const campo = 'w-full rounded-sm border border-line bg-surface px-4 text-ink';
  return (
    <main className="mx-auto max-w-3xl px-4 pb-16 pt-[max(env(safe-area-inset-top),28px)] sm:px-8">
      <p className="sobrelinha text-ink-muted">Administração</p>
      <h1 className="titulo-marca mt-3 text-[1.375rem] text-ink">Estudos do plano</h1>
      <p className="mt-3">
        <Link href="/admin/devocionais" className="text-ink underline underline-offset-4">
          Devocional diário: importar planilha e publicar
        </Link>
      </p>
      <p className="mt-2">
        <Link href="/admin/pastores" className="text-ink underline underline-offset-4">
          Pastores: fila de verificação, denúncias e suspensão
        </Link>
      </p>
      <p className="mt-2 flex flex-wrap gap-x-5 gap-y-1">
        <Link href="/admin/igrejas" className="text-ink underline underline-offset-4">
          Igrejas: fila de conferência
        </Link>
        <Link href="/admin/repasse" className="text-ink underline underline-offset-4">
          Repasse: fechamento, totais e configuração
        </Link>
      </p>
      <form onSubmit={salvar} className="mt-8 space-y-6">
        <label className="block space-y-2">
          <span className="font-medium text-ink">Dia</span>
          <div className="flex items-center gap-3">
            <input
              type="number"
              min={1}
              max={365}
              value={dia}
              onChange={(e) => setDia(Math.min(365, Math.max(1, Number(e.target.value) || 1)))}
              className={`${campo} min-h-12 w-28`}
            />
            <span className="text-ink-muted">{leituraDoDia(dia)}</span>
          </div>
        </label>
        <label className="block space-y-2">
          <span className="font-medium text-ink">Endereço do áudio (url_audio)</span>
          <input
            type="url"
            inputMode="url"
            placeholder="https://"
            value={audio}
            onChange={(e) => setAudio(e.target.value)}
            className={`${campo} min-h-12`}
          />
        </label>
        <label className="block space-y-2">
          <span className="font-medium text-ink">Texto do estudo</span>
          <textarea
            value={texto}
            onChange={(e) => setTexto(e.target.value)}
            rows={18}
            disabled={carregando}
            className={`${campo} py-3 font-read text-[1.0625rem] leading-relaxed`}
          />
          <span className="block text-[0.8125rem] text-ink-muted">
            Em branco, vale o estudo que já vem no app. O texto salvo aqui passa a valer para todos.
          </span>
        </label>
        <button
          type="submit"
          disabled={salvando || carregando}
          className="botao-principal disabled:opacity-60"
        >
          {salvando ? 'Salvando…' : `Salvar dia ${dia}`}
        </button>
      </form>
    </main>
  );
}
