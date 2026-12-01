'use client';

import { dataNoFuso, formatarDataExtenso } from '@back-to-base/core';
import { FUSO_PADRAO } from '@back-to-base/data';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Carregando } from '@/components/app/Estados';
import { Assinatura } from '@/components/marca/Logo';
import { registrar } from '@/lib/eventos';
import { useLeitor } from '@/lib/leitor';

/** Primeiro acesso: cada pessoa escolhe a própria data de início (padrão: hoje). */
export default function BoasVindas() {
  const { pronto, perfil, local, atualizarPerfil } = useLeitor();
  const router = useRouter();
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
      <Assinatura className="text-ink" />
      <form onSubmit={comecar} className="mt-12 flex flex-1 flex-col gap-6">
        <div>
          <p className="rotulo-ouro">Primeiro passo</p>
          <h1 className="mt-3 frase text-[2rem] leading-tight text-ink">
            Vamos montar o seu plano.
          </h1>
          <p className="mt-2 text-ink-muted">
            O plano é seu: ele só avança quando você marca a leitura. A data de início serve de
            referência para o calendário.
          </p>
        </div>
        <label className="flex flex-col gap-2">
          <span className="font-semibold text-ink">Como podemos te chamar?</span>
          <input
            className={campo}
            value={nome}
            onChange={(e) => setNome(e.target.value)}
            autoComplete="given-name"
            maxLength={80}
            placeholder="Seu nome"
          />
        </label>
        <label className="flex flex-col gap-2">
          <span className="font-semibold text-ink">Quando você começa?</span>
          <input
            className={campo}
            type="date"
            required
            value={inicio}
            onChange={(e) => setInicio(e.target.value)}
          />
          <span className="text-[0.8125rem] text-ink-muted">
            Dia 1 em {formatarDataExtenso(inicio || hoje)}. Dá para mudar depois na sua conta.
          </span>
        </label>
        <label className="flex flex-col gap-2">
          <span className="font-semibold text-ink">Horário do lembrete</span>
          <input
            className={campo}
            type="time"
            required
            value={hora}
            onChange={(e) => setHora(e.target.value)}
          />
          <span className="text-[0.8125rem] text-ink-muted">
            O lembrete diário chega numa próxima versão.
          </span>
        </label>
        {local && (
          <p className="text-[0.8125rem] text-ink-muted">
            Sem login, seu progresso fica guardado neste aparelho. Quando entrar com seu e-mail, ele
            vai junto para a sua conta.
          </p>
        )}
        <button
          type="submit"
          disabled={salvando}
          className="botao-principal mt-auto disabled:opacity-60"
        >
          {salvando ? 'Salvando…' : 'Começar no dia 1'}
        </button>
      </form>
    </main>
  );
}
