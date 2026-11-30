'use client';

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useState } from 'react';
import { Assinatura } from '@/components/marca/Logo';
import { useLeitor } from '@/lib/leitor';
import { supabase } from '@/lib/supabase';

function Entrar() {
  const { pronto, sessao } = useLeitor();
  const router = useRouter();
  const voltar = useSearchParams().get('voltar') ?? '/inicio';
  const [email, setEmail] = useState('');
  const [estado, setEstado] = useState<'livre' | 'enviando' | 'enviado' | 'erro'>('livre');
  const [mensagem, setMensagem] = useState('');

  useEffect(() => {
    if (pronto && sessao) router.replace(voltar.startsWith('/') ? voltar : '/inicio');
  }, [pronto, sessao, router, voltar]);

  const retorno = () =>
    `${window.location.origin}/auth/callback?voltar=${encodeURIComponent(voltar)}`;

  async function enviarLink(e: React.FormEvent) {
    e.preventDefault();
    setEstado('enviando');
    const { error } = await supabase().auth.signInWithOtp({
      email: email.trim(),
      options: { emailRedirectTo: retorno() },
    });
    if (error) {
      setEstado('erro');
      setMensagem(
        navigator.onLine
          ? 'Não deu para enviar o link agora. Confira o e-mail e tente de novo.'
          : 'Sem internet agora. Conecte e tente de novo.',
      );
    } else setEstado('enviado');
  }

  async function entrarGoogle() {
    const { error } = await supabase().auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: retorno() },
    });
    if (error) {
      setEstado('erro');
      setMensagem('O login com Google não respondeu. Tente pelo e-mail.');
    }
  }

  return (
    <main className="palco flex min-h-[100svh] flex-col px-4 pb-10 pt-[max(env(safe-area-inset-top),16px)]">
      <header className="flex items-center justify-between py-4">
        <Link href="/" className="text-[#EDE6DA]">
          <Assinatura />
        </Link>
      </header>
      <div className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center">
        <p className="sobrelinha text-[#A49CA6]">Entrar</p>
        <h1 className="mt-3 font-ui text-h2 font-extrabold text-[#EDE6DA]">
          Bem-vindo de volta à base.
        </h1>
        <p className="mt-2 font-accent text-lg italic text-[#EDE6DA]">Todo dia, de volta à base.</p>

        {estado === 'enviado' ? (
          <div
            role="status"
            className="mt-10 rounded-md border border-[rgb(237_230_218/0.16)] bg-[#18151B] p-5 text-[#EDE6DA]"
          >
            <p className="font-semibold">Link enviado para {email}.</p>
            <p className="mt-1 text-[0.9375rem] text-[#A49CA6]">
              Abra o e-mail neste aparelho e toque no link para entrar. Pode levar um minutinho.
            </p>
            <button
              type="button"
              onClick={() => setEstado('livre')}
              className="mt-4 min-h-11 text-[0.9375rem] font-semibold text-base-laranja-claro"
            >
              Usar outro e-mail
            </button>
          </div>
        ) : (
          <>
            <form onSubmit={enviarLink} className="mt-10 flex flex-col gap-3">
              <label htmlFor="email" className="text-[0.9375rem] font-semibold text-[#EDE6DA]">
                Seu e-mail
              </label>
              <input
                id="email"
                type="email"
                required
                autoComplete="email"
                inputMode="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="voce@email.com"
                className="min-h-12 rounded-md border border-[rgb(237_230_218/0.2)] bg-[#18151B] px-4 text-[#EDE6DA] placeholder:text-[#6B6570]"
              />
              <button
                type="submit"
                disabled={estado === 'enviando'}
                className="botao-principal mt-1 disabled:opacity-60"
              >
                {estado === 'enviando' ? 'Enviando…' : 'Receber link de acesso'}
              </button>
            </form>
            <div className="my-6 flex items-center gap-3 text-[0.8125rem] text-[#A49CA6]">
              <span className="h-px flex-1 bg-[rgb(237_230_218/0.16)]" />
              ou
              <span className="h-px flex-1 bg-[rgb(237_230_218/0.16)]" />
            </div>
            <button
              type="button"
              onClick={entrarGoogle}
              className="botao-secundario text-[#EDE6DA]"
            >
              Continuar com Google
            </button>
            {estado === 'erro' && (
              <p role="alert" className="mt-4 text-[0.9375rem] text-base-laranja-claro">
                {mensagem}
              </p>
            )}
          </>
        )}
      </div>
    </main>
  );
}

export default function PaginaEntrar() {
  return (
    <Suspense>
      <Entrar />
    </Suspense>
  );
}
