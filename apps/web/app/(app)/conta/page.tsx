'use client';

import { EscolhaDeVoz } from '@/components/app/EscolhaDeVoz';
import { exportarMeusDados, souAdmin } from '@back-to-base/api';
import { formatarDataExtenso } from '@back-to-base/core';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { useAviso } from '@/components/app/Avisos';
import { Carregando } from '@/components/app/Estados';
import { baixarBibliaInteira, bibliaJaBaixada } from '@/lib/biblia';
import { definirSalmos30, lerSalmos30 } from '@/lib/leituras-avulsas';
import { useLeitor } from '@/lib/leitor';
import { supabase } from '@/lib/supabase';

const TEMAS = [
  { id: 'claro', rotulo: 'Claro' },
  { id: 'escuro', rotulo: 'Escuro' },
  { id: 'auto', rotulo: 'Automático' },
] as const;

export default function Conta() {
  const { perfil, sessao, local, atualizarPerfil, sair } = useLeitor();
  const avisar = useAviso();
  const router = useRouter();
  const [nome, setNome] = useState('');
  const [fonte, setFonte] = useState(19);
  const [download, setDownload] = useState<{ feitos: number; total: number } | null>(null);
  const [baixados, setBaixados] = useState(0);
  const [admin, setAdmin] = useState(false);
  const [salmos30, setSalmos30] = useState(false);
  useEffect(() => setSalmos30(lerSalmos30()), []);
  useEffect(() => {
    if (!local) void souAdmin(supabase()).then(setAdmin);
  }, [local]);

  useEffect(() => {
    if (perfil) {
      setNome(perfil.nome ?? '');
      setFonte(perfil.fonte_leitura);
    }
  }, [perfil]);
  useEffect(() => {
    void bibliaJaBaixada().then(setBaixados);
  }, [download]);

  if (!perfil) return <Carregando />;

  const salvar = (m: Parameters<typeof atualizarPerfil>[0], ok = 'Salvo.') =>
    atualizarPerfil(m)
      .then(() => avisar(ok, 'sucesso'))
      .catch(() => undefined);

  async function baixar() {
    setDownload({ feitos: 0, total: 66 });
    try {
      await baixarBibliaInteira((feitos, total) => setDownload({ feitos, total }));
      avisar('Bíblia inteira guardada no aparelho. Pode ler sem internet.', 'sucesso');
    } catch {
      avisar('O download parou no meio. Toque de novo para continuar.', 'erro');
    } finally {
      setDownload(null);
    }
  }

  async function exportar() {
    try {
      const dados = await exportarMeusDados(supabase());
      const blob = new Blob([JSON.stringify(dados, null, 2)], { type: 'application/json' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `back-to-base-meus-dados-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    } catch (e) {
      avisar(e instanceof Error ? e.message : 'Não deu para exportar agora.', 'erro');
    }
  }

  const campo = 'min-h-12 w-full rounded-sm border border-line bg-surface px-4 text-ink';
  const cartao = 'cartao p-6 space-y-4';

  return (
    <main className="mx-auto max-w-2xl space-y-6 px-4 pb-12 pt-[max(env(safe-area-inset-top),20px)] sm:px-8">
      <div className="pt-4">
        <p className="rotulo-ouro">Conta</p>
        <h1 className="mt-2 frase text-[2rem] leading-tight text-ink">
          {perfil.nome || 'Sua conta'}
        </h1>
        {local ? (
          <div className="mt-4 border border-line p-5">
            <p className="text-ink">Seu progresso está guardado só neste aparelho.</p>
            <p className="mt-1 text-[0.9375rem] text-ink-muted">
              Entre com seu e-mail para levar o progresso para a sua conta, usar grifos e anotações
              e ler em outros aparelhos.
            </p>
            <Link href="/entrar?voltar=/conta" className="botao-principal mt-4">
              Entrar com e-mail
            </Link>
          </div>
        ) : (
          <p className="text-[0.9375rem] text-ink-muted">{sessao?.user.email}</p>
        )}
      </div>

      <section className={cartao} aria-labelledby="t-plano">
        <h2 id="t-plano" className="font-ui text-h3 font-semibold text-ink">
          Seu plano
        </h2>
        <label className="block space-y-2">
          <span className="font-semibold text-ink">Nome</span>
          <input
            className={campo}
            value={nome}
            maxLength={80}
            onChange={(e) => setNome(e.target.value)}
            onBlur={() =>
              nome !== (perfil.nome ?? '') && void salvar({ nome: nome.trim() || null })
            }
          />
        </label>
        <label className="block space-y-2">
          <span className="font-semibold text-ink">Data de início</span>
          <input
            className={campo}
            type="date"
            value={perfil.data_inicio ?? ''}
            onChange={(e) =>
              e.target.value &&
              void salvar({ data_inicio: e.target.value }, 'Data de início atualizada.')
            }
          />
          <span className="block text-[0.8125rem] text-ink-muted">
            Dia 1 em {perfil.data_inicio ? formatarDataExtenso(perfil.data_inicio) : 'a definir'}.
            Mudar a data não apaga nada: o plano continua de onde você parou.
          </span>
        </label>
        <label className="block space-y-2">
          <span className="font-semibold text-ink">Horário do lembrete</span>
          <input
            className={campo}
            type="time"
            value={perfil.hora_lembrete.slice(0, 5)}
            onChange={(e) => e.target.value && void salvar({ hora_lembrete: e.target.value })}
          />
          <span className="block text-[0.8125rem] text-ink-muted">
            O lembrete diário chega numa próxima versão.
          </span>
        </label>
      </section>

      <section className={cartao} aria-labelledby="t-leitura">
        <h2 id="t-leitura" className="font-ui text-h3 font-semibold text-ink">
          Leitura
        </h2>
        <fieldset>
          <legend className="mb-2 font-semibold text-ink">Tema</legend>
          <div className="flex flex-wrap gap-2">
            {TEMAS.map((t) => (
              <button
                key={t.id}
                type="button"
                aria-pressed={perfil.tema === t.id}
                onClick={() => void salvar({ tema: t.id }, 'Tema atualizado.')}
                className={`min-h-11 rounded-sm px-4 font-semibold ${perfil.tema === t.id ? 'bg-ink text-bg' : 'bg-surface-2 text-ink-muted'}`}
              >
                {t.rotulo}
              </button>
            ))}
          </div>
        </fieldset>
        <label className="block space-y-2">
          <span className="font-semibold text-ink">Tamanho da letra: {fonte}px</span>
          <input
            type="range"
            min={16}
            max={24}
            step={1}
            value={fonte}
            onChange={(e) => {
              const v = Number(e.target.value);
              setFonte(v);
              document.documentElement.style.setProperty('--fs-read', `${v / 16}rem`);
            }}
            onPointerUp={() =>
              fonte !== perfil.fonte_leitura && void salvar({ fonte_leitura: fonte })
            }
            onKeyUp={() => fonte !== perfil.fonte_leitura && void salvar({ fonte_leitura: fonte })}
            className="w-full accent-[var(--accent)]"
          />
        </label>
        <p className="texto-biblico rounded-sm bg-surface-2 p-4 text-ink">
          <sup className="mr-1 font-ui text-[0.75rem] font-semibold text-ink-muted">105</sup>Tua
          palavra é lâmpada para os meus pés e luz para o meu caminho.
        </p>
      </section>

      <section className={cartao} aria-labelledby="t-salmos">
        <h2 id="t-salmos" className="scroll-mt-24 font-ui text-h3 font-semibold text-ink">
          Salmo do dia
        </h2>
        <label className="flex min-h-11 cursor-pointer items-start gap-3">
          <input
            type="checkbox"
            checked={salmos30}
            onChange={(e) => {
              setSalmos30(e.target.checked);
              definirSalmos30(e.target.checked);
              avisar(
                e.target.checked
                  ? 'Salmos em 30 dias ligado: cinco salmos por dia.'
                  : 'Voltou para um salmo por dia.',
                'sucesso',
              );
            }}
            className="mt-1 h-5 w-5 shrink-0 accent-[var(--accent)]"
          />
          <span>
            <span className="block font-semibold text-ink">Salmos em 30 dias</span>
            <span className="block text-[0.875rem] text-ink-muted">
              Cinco salmos por dia (o do dia do mês e os de 30 em 30), para ler os 150 em um mês.
              Desligado, você vê um salmo por dia, o mesmo para todos. Vale neste aparelho.
            </span>
          </span>
        </label>
      </section>

      <section className={cartao} aria-labelledby="t-voz">
        <h2 id="t-voz" className="scroll-mt-24 font-ui text-h3 font-semibold text-ink">
          Voz do áudio
        </h2>
        <p className="mb-4 mt-1 text-[0.9375rem] text-ink-muted">
          Escolha quem lê para você e o tom da voz. Vale para a leitura do dia, a Bíblia e a oração
          da noite.
        </p>
        <EscolhaDeVoz />
      </section>

      <section className={cartao} aria-labelledby="t-offline">
        <h2 id="t-offline" className="font-ui text-h3 font-semibold text-ink">
          Sem internet
        </h2>
        <p className="text-ink-muted">
          Os livros que você abre ficam guardados. Para ler tudo sem internet, baixe a Bíblia
          inteira (cerca de 4 MB).
        </p>
        {download ? (
          <div role="status">
            <div className="h-2 overflow-hidden rounded-sm bg-surface-2">
              <div
                className="h-full bg-accent transition-[width]"
                style={{ width: `${(download.feitos / download.total) * 100}%` }}
              />
            </div>
            <p className="mt-2 text-[0.8125rem] text-ink-muted">
              {download.feitos} de {download.total} livros
            </p>
          </div>
        ) : (
          <button type="button" onClick={() => void baixar()} className="botao-secundario text-ink">
            {baixados >= 66
              ? 'Bíblia inteira guardada · baixar de novo'
              : 'Baixar a Bíblia inteira para ler offline'}
          </button>
        )}
      </section>

      <section className={cartao} aria-labelledby="t-mais">
        <h2 id="t-mais" className="font-ui text-h3 font-semibold text-ink">
          Back to Base+
        </h2>
        <p className="text-ink-muted">
          Assine para sustentar a plataforma e destinar 30% do valor líquido à igreja que você
          escolher. Ler, ouvir e acompanhar o progresso continuam grátis.
        </p>
        <div className="flex flex-wrap gap-3">
          <Link href="/assinar" className="botao-secundario text-ink">
            Conhecer o Back to Base+
          </Link>
          {!local && (
            <Link href="/assinatura" className="botao-secundario text-ink">
              Minha assinatura
            </Link>
          )}
        </div>
      </section>

      <section className={cartao} aria-labelledby="t-dados">
        <h2 id="t-dados" className="font-ui text-h3 font-semibold text-ink">
          Seus dados
        </h2>
        <div className="flex flex-wrap gap-3">
          {!local && (
            <button
              type="button"
              onClick={() => void exportar()}
              className="botao-secundario text-ink"
            >
              Exportar meus dados (JSON)
            </button>
          )}
          <Link href="/sobre" className="botao-secundario text-ink">
            Sobre o Back to Base
          </Link>
          <Link href="/creditos" className="botao-secundario text-ink">
            Créditos e licenças
          </Link>
          {admin && (
            <Link href="/admin" className="botao-secundario text-ink">
              Editar estudos e áudios
            </Link>
          )}
        </div>
        {!local && (
          <button
            type="button"
            onClick={() => void sair().then(() => router.replace('/'))}
            className="min-h-11 font-semibold text-accent-text"
          >
            Sair da conta
          </button>
        )}
      </section>
    </main>
  );
}
