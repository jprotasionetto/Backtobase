'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useAviso } from '@/components/app/Avisos';
import { imagemDa } from '@/components/app/CardJornada';
import { compartilharImagem, gerarImagemVersiculo } from '@/lib/imagem-compartilhar';
import { jornadaPorId } from '@/lib/jornadas';
import { lerProgresso, type Progresso } from '@/lib/progresso-jornadas';

const DATA = new Intl.DateTimeFormat('pt-BR', { day: 'numeric', month: 'long', year: 'numeric' });

/** Fim da jornada: retrospectiva para guardar e compartilhar. */
export function ConclusaoJornada({ id }: { id: string }) {
  const j = jornadaPorId(id);
  const avisar = useAviso();
  const [p, setP] = useState<Progresso | null | undefined>(undefined);
  const [gerando, setGerando] = useState(false);
  useEffect(() => setP(lerProgresso()[id] ?? null), [id]);
  if (!j || p === undefined) return null;

  if (!p?.concluida)
    return (
      <main className="mx-auto max-w-2xl px-4 pb-16 pt-[max(env(safe-area-inset-top),32px)] sm:px-10">
        <div className="cartao p-7">
          <h1 className="frase m-0 text-[1.75rem] text-ink">
            Esta jornada ainda está em andamento.
          </h1>
          <Link href={`/jornadas/${j.id}`} className="botao-principal mt-5 inline-flex">
            Continuar
          </Link>
        </div>
      </main>
    );

  const dias = Math.max(
    1,
    Math.round((Date.parse(p.concluida) - Date.parse(p.entrou)) / 86_400_000) + 1,
  );
  const livros = new Set(j.dias.map((d) => d.passagem.replace(/\s+\d.*$/u, '')));
  const img = imagemDa(j);

  const jornada = j;
  async function compartilhar() {
    setGerando(true);
    try {
      const blob = await gerarImagemVersiculo({
        texto: `Concluí a jornada ${jornada.nome}: ${jornada.duracao} dias na Palavra.`,
        referencia: 'Back to Base',
      });
      const r = await compartilharImagem(
        blob,
        `jornada-${jornada.id}.png`,
        `Concluí a jornada ${jornada.nome} no Back to Base.`,
      );
      if (r === 'baixado') avisar('Imagem salva. É só postar no story.');
    } catch {
      avisar('Não deu para criar a imagem agora.');
    } finally {
      setGerando(false);
    }
  }

  return (
    <main className="pb-16">
      <section className="relative flex min-h-[440px] items-end overflow-hidden">
        <Image src={img.src} alt={img.alt} fill priority sizes="100vw" className="object-cover" />
        <div
          aria-hidden
          className="absolute inset-0 bg-[linear-gradient(0deg,#0a0a0a_0%,rgb(10_10_10/0.75)_55%,rgb(10_10_10/0.25)_100%)]"
        />
        <div className="relative flex max-w-[640px] flex-col gap-4 px-5 pb-10 pt-32 sm:px-10 md:px-12">
          <span className="rotulo-ouro">Jornada concluída</span>
          <h1 className="frase m-0 text-[clamp(2.75rem,8vw,4rem)] leading-[1.02] text-[#F2EFE8]">
            {j.nome}
          </h1>
          <p className="m-0 text-[1.0625rem] text-[#D9D4CA]">
            Você chegou ao fim. Que a Palavra continue fazendo morada em você.
          </p>
        </div>
      </section>
      <div className="mx-auto flex max-w-3xl flex-col gap-6 px-4 pt-6 sm:px-10 md:mx-0 md:px-12">
        <dl className="m-0 grid grid-cols-3 gap-3">
          {[
            [String(j.duracao), 'dias concluídos'],
            [String(livros.size), livros.size === 1 ? 'livro da Bíblia' : 'livros da Bíblia'],
            [String(dias), dias === 1 ? 'dia de caminhada' : 'dias de caminhada'],
          ].map(([n, t]) => (
            <div key={t} className="cartao flex flex-col gap-1 p-5">
              <dt className="order-2 text-[0.8125rem] text-ink-muted">{t}</dt>
              <dd className="frase order-1 m-0 text-[2.5rem] leading-none text-ouro">{n}</dd>
            </div>
          ))}
        </dl>
        <p className="m-0 text-[0.9375rem] text-ink-muted">
          De {DATA.format(new Date(p.entrou))} a {DATA.format(new Date(p.concluida))}.
        </p>
        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={compartilhar}
            disabled={gerando}
            className="botao-principal"
          >
            {gerando ? 'Criando…' : 'Compartilhar'}
          </button>
          <Link href="/jornadas" className="botao-secundario">
            Escolher outra jornada
          </Link>
        </div>
        <section aria-labelledby="t-caminho">
          <h2 id="t-caminho" className="rotulo-ouro m-0">
            O caminho que você fez
          </h2>
          <ol className="m-0 mt-4 flex list-none flex-col gap-2 p-0">
            {j.dias.map((d) => (
              <li key={d.dia} className="flex gap-3 border-b border-line py-3">
                <span className="w-7 shrink-0 text-ink-muted">{d.dia}</span>
                <span className="flex flex-col">
                  <span className="font-semibold text-ink">{d.titulo}</span>
                  <span className="text-[0.8125rem] text-ink-muted">{d.passagem}</span>
                </span>
              </li>
            ))}
          </ol>
        </section>
      </div>
    </main>
  );
}
