'use client';

import Link from 'next/link';
import { useState } from 'react';
import { Assinatura } from '@/components/marca/Logo';
import { lerOrigem, registrar } from '@/lib/eventos';
import { supabase } from '@/lib/supabase';

const UFS =
  'AC AL AP AM BA CE DF ES GO MA MT MS MG PA PB PR PE PI RJ RN RS RO RR SC SP SE TO'.split(' ');

const mascaraTelefone = (v: string) => {
  const d = v.replace(/\D/g, '').slice(0, 11);
  if (d.length <= 2) return d;
  if (d.length <= 7) return `(${d.slice(0, 2)}) ${d.slice(2)}`;
  return `(${d.slice(0, 2)}) ${d.slice(2, d.length - 4)}-${d.slice(-4)}`;
};

/** Interesse de pastores: grava o contato para a equipe chamar depois. */
export default function InteressePastor() {
  const [enviado, setEnviado] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  const [tel, setTel] = useState('');

  async function enviar(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const whatsapp = tel.replace(/\D/g, '');
    if (whatsapp.length < 10) return setErro('Confira o WhatsApp, com DDD.');
    setEnviando(true);
    setErro(null);
    const { error } = await supabase()
      .from('interesse_pastores')
      .insert({
        nome: String(f.get('nome')).trim(),
        igreja: String(f.get('igreja')).trim(),
        cidade: String(f.get('cidade')).trim(),
        uf: String(f.get('uf')),
        whatsapp: `55${whatsapp}`,
        consentimento: f.get('consentimento') === 'on',
        origem: lerOrigem(),
      });
    setEnviando(false);
    if (error) return setErro('Não deu para enviar agora. Tente de novo em instantes.');
    registrar('formulario_pastor_enviado');
    setEnviado(true);
  }

  const campo =
    'min-h-12 w-full rounded-sm border border-line bg-surface px-4 text-ink placeholder:text-ink-muted';
  return (
    <main className="mx-auto flex min-h-[100svh] max-w-lg flex-col px-4 pb-12 pt-[max(env(safe-area-inset-top),24px)]">
      <Link href="/pastores" aria-label="Voltar para Para pastores" className="text-ink">
        <Assinatura />
      </Link>
      {enviado ? (
        <div className="mt-16 flex flex-col gap-4" role="status">
          <p className="rotulo-ouro">Recebido</p>
          <h1 className="frase text-[2.25rem] leading-tight text-ink">Obrigado, pastor.</h1>
          <p className="text-ink-suave">
            Vamos chamar você no WhatsApp para criar seu perfil e liberar o selo de verificado.
          </p>
          <Link href="/" className="botao-secundario mt-4 self-start">
            Conhecer o app
          </Link>
        </div>
      ) : (
        <form onSubmit={enviar} className="mt-12 flex flex-col gap-5">
          <div>
            <p className="rotulo-ouro">Para pastores</p>
            <h1 className="frase mt-3 text-[2.25rem] leading-tight text-ink">
              Criar meu perfil grátis
            </h1>
            <p className="mt-2 text-ink-suave">
              Deixe seu contato. A equipe do Back to Base chama você para criar o perfil e fazer a
              verificação.
            </p>
          </div>
          <label className="flex flex-col gap-2">
            <span className="font-semibold text-ink">Seu nome</span>
            <input
              name="nome"
              required
              minLength={2}
              maxLength={120}
              className={campo}
              autoComplete="name"
            />
          </label>
          <label className="flex flex-col gap-2">
            <span className="font-semibold text-ink">Igreja</span>
            <input name="igreja" required minLength={2} maxLength={160} className={campo} />
          </label>
          <div className="grid grid-cols-[1fr_96px] gap-3">
            <label className="flex flex-col gap-2">
              <span className="font-semibold text-ink">Cidade</span>
              <input name="cidade" required minLength={2} maxLength={120} className={campo} />
            </label>
            <label className="flex flex-col gap-2">
              <span className="font-semibold text-ink">UF</span>
              <select name="uf" required defaultValue="TO" className={campo}>
                {UFS.map((u) => (
                  <option key={u}>{u}</option>
                ))}
              </select>
            </label>
          </div>
          <label className="flex flex-col gap-2">
            <span className="font-semibold text-ink">WhatsApp</span>
            <input
              name="whatsapp"
              required
              inputMode="tel"
              autoComplete="tel-national"
              placeholder="(63) 99999-0000"
              value={tel}
              onChange={(e) => setTel(mascaraTelefone(e.target.value))}
              className={campo}
            />
          </label>
          <label className="flex items-start gap-3 text-[0.9375rem] text-ink-suave">
            <input
              name="consentimento"
              type="checkbox"
              required
              className="mt-1 h-5 w-5 shrink-0"
            />
            <span>
              Autorizo o Back to Base a usar estes dados só para falar comigo sobre o perfil de
              pastor. Veja a{' '}
              <Link href="/privacidade" className="underline underline-offset-4">
                política de privacidade
              </Link>
              .
            </span>
          </label>
          {erro && (
            <p role="alert" className="text-[0.9375rem] font-semibold text-ink">
              {erro}
            </p>
          )}
          <button type="submit" disabled={enviando} className="botao-principal disabled:opacity-60">
            {enviando ? 'Enviando…' : 'Enviar'}
          </button>
        </form>
      )}
    </main>
  );
}
