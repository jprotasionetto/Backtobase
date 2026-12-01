'use client';

import { dataNoFuso } from '@back-to-base/core';
import { FUSO_PADRAO } from '@back-to-base/data';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Carregando } from '@/components/app/Estados';
import { Assinatura } from '@/components/marca/Logo';
import { SeletorIdioma } from '@/components/SeletorIdioma';
import { dataExtenso, useIdioma } from '@/lib/i18n';
import { registrar } from '@/lib/eventos';
import { useLeitor } from '@/lib/leitor';

/** Primeiro acesso: cada pessoa escolhe a própria data de início (padrão: hoje). */
export default function BoasVindas() {
  const { pronto, perfil, local, atualizarPerfil } = useLeitor();
  const router = useRouter();
  const { idioma, t } = useIdioma();
  const hoje = dataNoFuso(new Date(), FUSO_PADRAO);
  const [nome, setNome] = useState('');
  const [inicio, setInicio] = useState(hoje);
  const [hora, setHora] = useState('05:24');
  const [salvando, setSalvando] = useState(false);

  useEffect(() => {
    if (perfil?.data_inicio) router.replace('/hoje');
    if (perfil?.nome) setNome(perfil.nome);
  }, [perfil, router]);

  if (!pronto) return <Carregando />;

  async function comecar(e: React.FormEvent) {
    e.preventDefault();
    setSalvando(true);
    try {
      const fuso = Intl.DateTimeFormat().resolvedOptions().timeZone || FUSO_PADRAO;
      await atualizarPerfil({
        nome: nome.trim() || null,
        data_inicio: inicio,
        hora_lembrete: hora,
        fuso,
      });
      registrar('inicio_dia_1');
      router.replace('/hoje');
    } catch {
      setSalvando(false);
    }
  }

  const campo = 'min-h-12 w-full rounded-sm border border-line bg-surface px-4 text-ink';
  return (
    <main className="mx-auto flex min-h-[100svh] max-w-md flex-col px-4 pb-10 pt-[max(env(safe-area-inset-top),24px)]">
      <div className="flex items-center justify-between gap-3">
        <Assinatura className="text-ink" />
        <SeletorIdioma />
      </div>
      <form onSubmit={comecar} className="mt-12 flex flex-1 flex-col gap-6">
        <div>
          <p className="rotulo-ouro">{t('acesso.primeiroPasso')}</p>
          <h1 className="mt-3 frase text-[2rem] leading-tight text-ink">
            {t('acesso.boasVindasTitulo')}
          </h1>
          <p className="mt-2 text-ink-muted">{t('acesso.boasVindasTexto')}</p>
        </div>
        <label className="flex flex-col gap-2">
          <span className="font-semibold text-ink">{t('acesso.comoChamar')}</span>
          <input
            className={campo}
            value={nome}
            onChange={(e) => setNome(e.target.value)}
            autoComplete="given-name"
            maxLength={80}
            placeholder={t('acesso.seuNome')}
          />
        </label>
        <label className="flex flex-col gap-2">
          <span className="font-semibold text-ink">{t('acesso.quandoComeca')}</span>
          <input
            className={campo}
            type="date"
            required
            value={inicio}
            onChange={(e) => setInicio(e.target.value)}
          />
          <span className="text-[0.8125rem] text-ink-muted">
            {t('acesso.dia1Em', { data: dataExtenso(inicio || hoje, idioma) })}
          </span>
        </label>
        <label className="flex flex-col gap-2">
          <span className="font-semibold text-ink">{t('acesso.horarioLembrete')}</span>
          <input
            className={campo}
            type="time"
            required
            value={hora}
            onChange={(e) => setHora(e.target.value)}
          />
          <span className="text-[0.8125rem] text-ink-muted">{t('acesso.lembreteDepois')}</span>
        </label>
        {local && <p className="text-[0.8125rem] text-ink-muted">{t('acesso.semLogin')}</p>}
        <button
          type="submit"
          disabled={salvando}
          className="botao-principal mt-auto disabled:opacity-60"
        >
          {salvando ? t('comum.salvando') : t('acesso.comecar')}
        </button>
      </form>
    </main>
  );
}
