'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useAviso } from '@/components/app/Avisos';
import { Carregando, ErroComTentar } from '@/components/app/Estados';
import { CabecalhoArte, type ArteDePagina } from '@/components/app/HeroArte';
import { CabecalhoPagina } from '@/components/app/Hub';
import { api, useIgreja, type MinhaIgreja } from '@/lib/igreja';
import { useLeitor } from '@/lib/leitor';

const CAMPO =
  'min-h-12 w-full rounded-sm border border-line bg-surface px-4 text-ink placeholder:text-ink-muted';
const UFS =
  'AC AL AP AM BA CE DF ES GO MA MT MS MG PA PB PR PE PI RJ RN RS RO RR SC SP SE TO'.split(' ');

/** O que a igreja vê e o que nunca vê: mostrado antes de entrar e na tela de privacidade. */
export function TermoConsentimento() {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <div className="rounded-md border border-line p-5">
        <p className="rotulo-ouro m-0">O que a igreja pode ver</p>
        <ul className="m-0 mt-3 flex list-disc flex-col gap-2 pl-5 text-[0.9375rem] text-ink-suave">
          <li>O nome que você escolher mostrar.</li>
          <li>Se você leu hoje ou ainda não, e só se você aceitar abaixo.</li>
          <li>Os pedidos de oração que você mesmo decidir compartilhar.</li>
        </ul>
      </div>
      <div className="rounded-md border border-line p-5">
        <p className="rotulo-ouro m-0">O que a igreja nunca vê</p>
        <ul className="m-0 mt-3 flex list-disc flex-col gap-2 pl-5 text-[0.9375rem] text-ink-suave">
          <li>Suas anotações, destaques e versículos para memorizar.</li>
          <li>Seu diário de oração.</li>
          <li>Dias perdidos, atraso ou quais capítulos você leu.</li>
        </ul>
      </div>
    </div>
  );
}

function Entrada({ aoEntrar }: { aoEntrar: () => Promise<void> }) {
  const { perfil } = useLeitor();
  const avisar = useAviso();
  const [modo, setModo] = useState<'codigo' | 'nova'>('codigo');
  const [nome, setNome] = useState(perfil?.nome ?? '');
  const [codigo, setCodigo] = useState('');
  // Link de convite: /igreja?codigo=ABC234 já traz o código preenchido.
  useEffect(() => {
    const c = new URLSearchParams(location.search).get('codigo');
    if (c) setCodigo(c.toUpperCase().slice(0, 8));
  }, []);
  const [compartilha, setCompartilha] = useState(false);
  const [ocupado, setOcupado] = useState(false);

  async function enviar(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setOcupado(true);
    try {
      if (modo === 'codigo') await api.entrar(codigo, nome, compartilha);
      else {
        await api.criar(
          String(f.get('igreja')),
          String(f.get('cidade')),
          String(f.get('uf')),
          nome,
        );
        if (compartilha) await api.consentir(true);
      }
      await aoEntrar();
    } catch (er) {
      avisar((er as Error).message, 'erro');
    } finally {
      setOcupado(false);
    }
  }

  return (
    <form onSubmit={enviar} className="mt-8 flex flex-col gap-6">
      <div role="group" aria-label="Como entrar" className="flex flex-wrap gap-2">
        {(
          [
            ['codigo', 'Tenho um código'],
            ['nova', 'Cadastrar minha igreja'],
          ] as const
        ).map(([m, r]) => (
          <button
            key={m}
            type="button"
            aria-pressed={modo === m}
            onClick={() => setModo(m)}
            className={`min-h-11 rounded-full border px-5 text-[0.9375rem] ${modo === m ? 'border-[#F2EFE8] bg-[#F2EFE8] font-semibold text-[#0A0A0A]' : 'border-line text-ink-suave'}`}
          >
            {r}
          </button>
        ))}
      </div>
      {modo === 'codigo' ? (
        <label className="flex flex-col gap-2">
          <span className="font-semibold text-ink">Código da igreja ou da célula</span>
          <input
            value={codigo}
            onChange={(e) => setCodigo(e.target.value.toUpperCase())}
            required
            minLength={6}
            maxLength={8}
            autoCapitalize="characters"
            placeholder="ABC234"
            className={`${CAMPO} max-w-[220px] text-center text-[1.25rem] tracking-[0.3em]`}
          />
          <span className="text-[0.8125rem] text-ink-muted">
            Peça ao seu pastor ou líder de célula.
          </span>
        </label>
      ) : (
        <>
          <p className="m-0 text-ink-suave">
            Qualquer igreja pode se cadastrar. Você entra como pastor titular e recebe o código de
            convite para passar à igreja.
          </p>
          <label className="flex flex-col gap-2">
            <span className="font-semibold text-ink">Nome da igreja</span>
            <input name="igreja" required minLength={2} maxLength={120} className={CAMPO} />
          </label>
          <div className="grid grid-cols-[1fr_96px] gap-3">
            <label className="flex flex-col gap-2">
              <span className="font-semibold text-ink">Cidade</span>
              <input name="cidade" required minLength={2} maxLength={120} className={CAMPO} />
            </label>
            <label className="flex flex-col gap-2">
              <span className="font-semibold text-ink">UF</span>
              <select name="uf" defaultValue="TO" className={CAMPO}>
                {UFS.map((u) => (
                  <option key={u}>{u}</option>
                ))}
              </select>
            </label>
          </div>
        </>
      )}
      <label className="flex flex-col gap-2">
        <span className="font-semibold text-ink">Como você quer aparecer</span>
        <input
          value={nome}
          onChange={(e) => setNome(e.target.value)}
          required
          minLength={2}
          maxLength={80}
          autoComplete="name"
          className={CAMPO}
        />
      </label>
      <TermoConsentimento />
      <label className="flex items-start gap-3 text-ink">
        <input
          type="checkbox"
          checked={compartilha}
          onChange={(e) => setCompartilha(e.target.checked)}
          className="mt-1 h-5 w-5 shrink-0"
        />
        <span>
          Aceito que a minha célula veja se eu li hoje e que a minha leitura entre no contador da
          igreja.
          <span className="block text-[0.8125rem] text-ink-muted">
            É opcional e você pode mudar quando quiser. Sem aceitar, nada sobre a sua leitura é
            compartilhado.
          </span>
        </span>
      </label>
      <button
        type="submit"
        disabled={ocupado}
        className="botao-principal self-start disabled:opacity-60"
      >
        {ocupado ? 'Entrando…' : modo === 'codigo' ? 'Entrar na igreja' : 'Cadastrar igreja'}
      </button>
    </form>
  );
}

/**
 * Porta da área "Minha igreja": pede conta, depois igreja (com consentimento),
 * e só então mostra a tela.
 */
export function PortaIgreja({
  rotulo = 'Minha igreja',
  titulo,
  texto,
  arte,
  children,
}: {
  rotulo?: string;
  titulo: string;
  texto?: string;
  /** Foto de topo: com ela o título da página aparece sobre a imagem, com ou sem igreja. */
  arte?: ArteDePagina;
  children: (m: MinhaIgreja, recarregar: () => Promise<void>) => React.ReactNode;
}) {
  const { local, minha, erro, recarregar } = useIgreja();
  if (minha === undefined) return <Carregando />;
  // Não deu para saber se a pessoa tem igreja (servidor fora do ar): avisa, em vez de oferecer
  // "entrar numa igreja" a quem já está em uma.
  if (!minha && erro)
    return (
      <main className="px-4 pb-16 pt-[max(env(safe-area-inset-top),64px)]">
        <h1 className="sr-only">{rotulo}</h1>
        <ErroComTentar mensagem={erro} aoTentar={() => void recarregar()} />
      </main>
    );
  const textoSemIgreja =
    'Sermão de domingo, sua célula e os pedidos de oração da igreja, num só lugar.';
  const CORPO = 'mx-auto max-w-3xl px-4 pb-16 sm:px-10';
  return (
    <main className={arte ? '' : `${CORPO} pt-[max(env(safe-area-inset-top),32px)]`}>
      {arte ? (
        <CabecalhoArte
          arte={arte}
          rotulo={minha ? `${rotulo} · ${minha.igreja.nome}` : rotulo}
          titulo={titulo}
          {...(minha ? (texto ? { texto } : {}) : { texto: textoSemIgreja })}
        />
      ) : minha ? (
        <CabecalhoPagina
          rotulo={`${rotulo} · ${minha.igreja.nome}`}
          titulo={titulo}
          {...(texto ? { texto } : {})}
        />
      ) : (
        <CabecalhoPagina rotulo={rotulo} titulo="Juntos na Palavra." texto={textoSemIgreja} />
      )}
      <div className={arte ? CORPO : ''}>
        {minha ? (
          children(minha, recarregar)
        ) : (
          <>
            {local ? (
              <div className="cartao mt-8 flex flex-col gap-4 p-6 sm:p-7">
                <p className="m-0 text-ink-suave">
                  Para participar com a sua igreja é preciso entrar com o seu e-mail. O que você já
                  leu e guardou neste aparelho vai junto para a sua conta.
                </p>
                <Link href="/entrar?voltar=/igreja" className="botao-principal self-start">
                  Entrar com e-mail
                </Link>
                <TermoConsentimento />
              </div>
            ) : (
              <Entrada aoEntrar={recarregar} />
            )}
          </>
        )}
      </div>
    </main>
  );
}
