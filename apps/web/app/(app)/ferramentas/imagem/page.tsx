'use client';

import { livroPorAb } from '@back-to-base/core';
import { livros, type TextoLivro } from '@back-to-base/data';
import { useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useState } from 'react';
import { EditorImagem } from '@/components/app/CriarImagem';
import { Carregando, ErroComTentar } from '@/components/app/Estados';
import { CabecalhoPagina } from '@/components/app/Hub';
import { carregarLivro } from '@/lib/biblia';
import { rotuloTrecho, textoDosVersos } from '@/lib/trecho';

interface Escolha {
  ab: string;
  capitulo: number;
  de: number;
  ate: number;
}

/** "Sl.23.1-2" ou "Jo.3.16" na URL (?ref=). Sem isso, começa em João 3.16. */
function lerRef(ref: string | null): Escolha {
  const m = /^([^.]+)\.(\d+)\.(\d+)(?:-(\d+))?$/.exec(ref ?? '');
  const livro = m ? livroPorAb(m[1] ?? '') : undefined;
  if (!m || !livro) return { ab: 'Jo', capitulo: 3, de: 16, ate: 16 };
  const capitulo = Math.min(Math.max(Number(m[2]), 1), livro.caps);
  const de = Math.max(Number(m[3]), 1);
  return { ab: livro.ab, capitulo, de, ate: Math.max(Number(m[4] ?? de), de) };
}

const campo =
  'min-h-11 w-full rounded-[10px] border border-line bg-surface px-3 text-[1rem] text-ink';
const rotuloCampo = 'mb-1.5 block text-[0.8125rem] font-semibold text-ink-suave';

function Conteudo() {
  const inicial = useSearchParams().get('ref');
  const [e, setE] = useState<Escolha>(() => lerRef(inicial));
  const [livro, setLivro] = useState<{ ab: string; texto: TextoLivro } | null>(null);
  const [erro, setErro] = useState(false);
  const [tentativa, setTentativa] = useState(0);

  useEffect(() => {
    let vivo = true;
    setErro(false);
    carregarLivro(e.ab)
      .then((texto) => vivo && setLivro({ ab: e.ab, texto }))
      .catch(() => vivo && setErro(true));
    return () => {
      vivo = false;
    };
  }, [e.ab, tentativa]);

  const pronto = livro?.ab === e.ab ? livro.texto : null;
  const versos = pronto?.[e.capitulo - 1]?.length ?? 0;
  const de = versos ? Math.min(e.de, versos) : e.de;
  const ate = versos ? Math.min(Math.max(e.ate, de), versos) : e.ate;
  const texto = pronto ? textoDosVersos(pronto, e.capitulo, de, ate) : '';
  const caps = livroPorAb(e.ab)?.caps ?? 1;
  const numeros = (n: number, desde = 1) =>
    Array.from({ length: Math.max(n - desde + 1, 0) }, (_, i) => i + desde);

  return (
    <main className="mx-auto max-w-4xl px-5 pb-16 pt-[max(env(safe-area-inset-top),32px)] sm:px-10">
      <CabecalhoPagina
        rotulo="Ferramentas"
        titulo="Imagem com versículo"
        texto="Escolha o versículo, o formato e o fundo. A imagem é criada no seu aparelho."
      />

      <form
        className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-4"
        onSubmit={(ev) => ev.preventDefault()}
      >
        <div className="col-span-2 sm:col-span-1">
          <label htmlFor="img-1" className={rotuloCampo}>
            Livro
          </label>
          <select
            id="img-1"
            className={campo}
            value={e.ab}
            onChange={(ev) => setE({ ab: ev.target.value, capitulo: 1, de: 1, ate: 1 })}
          >
            {livros.map((l) => (
              <option key={l.ab} value={l.ab}>
                {l.nome}
              </option>
            ))}
          </select>
        </div>
        <div className="col-span-2 sm:col-span-1">
          <label htmlFor="img-2" className={rotuloCampo}>
            Capítulo
          </label>
          <select
            id="img-2"
            className={campo}
            value={e.capitulo}
            onChange={(ev) => setE({ ...e, capitulo: Number(ev.target.value), de: 1, ate: 1 })}
          >
            {numeros(caps).map((n) => (
              <option key={n}>{n}</option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="img-3" className={rotuloCampo}>
            Do versículo
          </label>
          <select
            id="img-3"
            className={campo}
            value={de}
            disabled={!versos}
            onChange={(ev) => {
              const v = Number(ev.target.value);
              setE({ ...e, de: v, ate: v });
            }}
          >
            {numeros(versos || de).map((n) => (
              <option key={n}>{n}</option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="img-4" className={rotuloCampo}>
            Até o versículo
          </label>
          <select
            id="img-4"
            className={campo}
            value={ate}
            disabled={!versos}
            onChange={(ev) => setE({ ...e, de, ate: Number(ev.target.value) })}
          >
            {numeros(versos || ate, de).map((n) => (
              <option key={n}>{n}</option>
            ))}
          </select>
        </div>
      </form>

      <section aria-label="Prévia e opções da imagem" className="mt-8">
        {erro ? (
          <ErroComTentar
            mensagem={
              navigator.onLine
                ? 'Não deu para abrir o texto agora.'
                : 'Sem internet e este livro ainda não foi guardado no aparelho.'
            }
            aoTentar={() => setTentativa((t) => t + 1)}
          />
        ) : texto ? (
          <EditorImagem
            trecho={{
              texto,
              referencia: rotuloTrecho(e.ab, e.capitulo, de, ate),
              ab: e.ab,
              capitulo: e.capitulo,
            }}
          />
        ) : (
          <p role="status" className="text-ink-suave">
            Abrindo o texto…
          </p>
        )}
      </section>
    </main>
  );
}

export default function ImagemComVersiculo() {
  return (
    <Suspense fallback={<Carregando />}>
      <Conteudo />
    </Suspense>
  );
}
