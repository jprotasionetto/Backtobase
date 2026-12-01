'use client';

import Link from 'next/link';
import { useRef, useState } from 'react';
import { useAviso } from '@/components/app/Avisos';
import { Carregando } from '@/components/app/Estados';
import {
  CAMPO,
  CamposDocumentos,
  enviarAnexos,
  SituacaoVerificacao,
} from '@/components/app/VerificacaoPastor';
import { Assinatura } from '@/components/marca/Logo';
import { SeletorIdioma } from '@/components/SeletorIdioma';
import { lerOrigem, registrar } from '@/lib/eventos';
import { useLeitor } from '@/lib/leitor';
import { api, enviarImagem, UFS, useMeuPerfilPastor, type TipoDocumento } from '@/lib/pastores';
import { supabase } from '@/lib/supabase';

const mascaraTelefone = (v: string) => {
  const d = v.replace(/\D/g, '').slice(0, 11);
  if (d.length <= 2) return d;
  if (d.length <= 7) return `(${d.slice(0, 2)}) ${d.slice(2)}`;
  return `(${d.slice(0, 2)}) ${d.slice(2, d.length - 4)}-${d.slice(-4)}`;
};

/** Alternativa para quem não tem conta: deixa o contato e a equipe chama depois. */
function InteressePastor() {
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
    <>
      {enviado ? (
        <div className="mt-6 flex flex-col gap-4" role="status">
          <p className="rotulo-ouro">Recebido</p>
          <p className="frase m-0 text-[2.25rem] leading-tight text-ink">Obrigado, pastor.</p>
          <p className="text-ink-suave">
            Vamos chamar você no WhatsApp para criar seu perfil e liberar o selo de verificado.
          </p>
          <Link href="/" className="botao-secundario mt-4 self-start">
            Conhecer o app
          </Link>
        </div>
      ) : (
        <form onSubmit={enviar} className="mt-6 flex flex-col gap-5">
          <p className="m-0 text-ink-suave">
            Deixe seu contato. A equipe do Back to Base chama você no WhatsApp para criar o perfil e
            fazer a verificação.
          </p>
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
    </>
  );
}

/** Termos de autor, em resumo, ao lado do aceite. */
function TermosDeAutor() {
  return (
    <div className="rounded-md border border-line p-5">
      <p className="rotulo-ouro m-0">Termos de autor</p>
      <ul className="m-0 mt-3 flex list-disc flex-col gap-2 pl-5 text-[0.9375rem] text-ink-suave">
        <li>
          O perfil, os planos, os devocionais e as publicações são gratuitos para o pastor, sem
          limite de uso.
        </li>
        <li>
          O conteúdo é seu. Você dá ao Back to Base o direito de exibir enquanto a sua conta
          existir, e pode apagar quando quiser.
        </li>
        <li>
          O texto bíblico vem só da tradução do app (Bíblia Livre). Não cole trechos de traduções
          com direitos reservados.
        </li>
        <li>Nesta fase não entram PIX, pedidos de oferta nem links de venda no conteúdo.</li>
        <li>
          Só perfis verificados publicam. Conteúdo denunciado pode ficar oculto até a revisão da
          equipe.
        </li>
      </ul>
    </div>
  );
}

/** Cadastro real: dados do perfil, foto, documentos e aceite dos termos. */
function FormularioPastor({ aoCriar }: { aoCriar: () => Promise<void> }) {
  const { perfil } = useLeitor();
  const avisar = useAviso();
  const [tipo, setTipo] = useState<TipoDocumento>('credencial');
  const [bio, setBio] = useState('');
  const [ocupado, setOcupado] = useState('');
  // Se o cadastro falhar depois do envio, os anexos não são enviados de novo.
  const anexos = useRef<Awaited<ReturnType<typeof enviarAnexos>> | null>(null);

  async function enviar(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const texto = (c: string) => String(f.get(c) ?? '').trim();
    const link = texto('link_oficial');
    if (!/^https:\/\//.test(link))
      return avisar('O link oficial da igreja precisa começar com https://', 'erro');
    try {
      setOcupado('Enviando os documentos…');
      anexos.current ??= await enviarAnexos(f);
      setOcupado('Criando o perfil…');
      await api.cadastrar({
        aceitou_termos: f.get('termos') === 'on',
        nome_completo: texto('nome_completo'),
        nome_publico: texto('nome_publico'),
        igreja: texto('igreja'),
        cargo: texto('cargo'),
        cidade: texto('cidade'),
        estado: texto('estado'),
        denominacao: texto('denominacao'),
        bio: bio.trim(),
        link_oficial: link,
        tipo_documento: tipo,
        ...anexos.current,
      });
      anexos.current = null;
      registrar('formulario_pastor_enviado');
      // A foto só pode subir depois que o perfil existe (regra do armazenamento).
      const foto = f.get('foto');
      if (foto instanceof File && foto.size) {
        setOcupado('Enviando a foto…');
        try {
          await api.atualizar({ foto_url: await enviarImagem(foto, 'foto') });
        } catch {
          avisar('O perfil foi criado, mas a foto não subiu. Envie de novo no Estúdio.', 'erro');
        }
      }
      await aoCriar();
    } catch (er) {
      avisar((er as Error).message, 'erro');
    } finally {
      setOcupado('');
    }
  }

  return (
    <form onSubmit={(e) => void enviar(e)} className="mt-8 flex flex-col gap-5">
      <label className="flex flex-col gap-2">
        <span className="font-semibold text-ink">Nome completo</span>
        <input
          name="nome_completo"
          required
          minLength={3}
          maxLength={120}
          autoComplete="name"
          className={CAMPO}
        />
        <span className="text-[0.8125rem] text-ink-muted">
          Como está no seu documento. Só a equipe de verificação vê.
        </span>
      </label>
      <label className="flex flex-col gap-2">
        <span className="font-semibold text-ink">Nome que aparece no perfil</span>
        <input
          name="nome_publico"
          required
          minLength={2}
          maxLength={80}
          defaultValue={perfil?.nome ?? ''}
          placeholder="Pr. João Silva"
          className={CAMPO}
        />
      </label>
      <label className="flex flex-col gap-2">
        <span className="font-semibold text-ink">Sua foto</span>
        <input
          name="foto"
          type="file"
          required
          accept="image/*"
          className="w-full min-w-0 text-ink-suave"
        />
        <span className="text-[0.8125rem] text-ink-muted">
          A imagem é reduzida no seu aparelho antes do envio. A capa você põe depois, no Estúdio.
        </span>
      </label>
      <label className="flex flex-col gap-2">
        <span className="font-semibold text-ink">Igreja</span>
        <input name="igreja" required minLength={2} maxLength={160} className={CAMPO} />
      </label>
      <label className="flex flex-col gap-2">
        <span className="font-semibold text-ink">Seu cargo</span>
        <select name="cargo" required defaultValue="titular" className={CAMPO}>
          <option value="titular">Pastor titular</option>
          <option value="auxiliar">Pastor auxiliar</option>
        </select>
      </label>
      <div className="grid grid-cols-[1fr_96px] gap-3">
        <label className="flex flex-col gap-2">
          <span className="font-semibold text-ink">Cidade</span>
          <input name="cidade" required minLength={2} maxLength={120} className={CAMPO} />
        </label>
        <label className="flex flex-col gap-2">
          <span className="font-semibold text-ink">UF</span>
          <select name="estado" required defaultValue="TO" className={CAMPO}>
            {UFS.map((u) => (
              <option key={u}>{u}</option>
            ))}
          </select>
        </label>
      </div>
      <label className="flex flex-col gap-2">
        <span className="font-semibold text-ink">Denominação (opcional)</span>
        <input name="denominacao" maxLength={80} className={CAMPO} />
      </label>
      <label className="flex flex-col gap-2">
        <span className="font-semibold text-ink">Link oficial da igreja</span>
        <input
          name="link_oficial"
          type="url"
          inputMode="url"
          required
          maxLength={300}
          placeholder="https://"
          className={CAMPO}
        />
        <span className="text-[0.8125rem] text-ink-muted">Site ou Instagram da igreja.</span>
      </label>
      <label className="flex flex-col gap-2">
        <span className="font-semibold text-ink">Apresentação (opcional)</span>
        <textarea
          value={bio}
          onChange={(e) => setBio(e.target.value)}
          maxLength={400}
          rows={4}
          className={`${CAMPO} py-3`}
        />
        <span className="text-[0.8125rem] text-ink-muted">{bio.length} de 400 caracteres</span>
      </label>
      <CamposDocumentos tipo={tipo} aoMudarTipo={setTipo} />
      <TermosDeAutor />
      <label className="flex items-start gap-3 text-ink">
        <input name="termos" type="checkbox" required className="mt-1 h-5 w-5 shrink-0" />
        <span>
          Li e aceito os termos de autor, os{' '}
          <Link href="/termos" className="underline underline-offset-4">
            termos de uso
          </Link>{' '}
          e a{' '}
          <Link href="/privacidade" className="underline underline-offset-4">
            política de privacidade
          </Link>
          .
        </span>
      </label>
      <button
        type="submit"
        disabled={!!ocupado}
        className="botao-principal self-start disabled:opacity-60"
      >
        {ocupado || 'Enviar para verificação'}
      </button>
    </form>
  );
}

/** "Sou pastor": cadastro real do perfil, com o formulário de interesse como alternativa. */
export default function CadastroPastor() {
  const { pronto, local, perfil, recarregar } = useMeuPerfilPastor();
  if (!pronto || perfil === undefined) return <Carregando />;
  return (
    <main className="mx-auto flex min-h-[100svh] max-w-xl flex-col px-4 pb-16 pt-[max(env(safe-area-inset-top),24px)]">
      <div className="flex items-center justify-between gap-3">
        <Link href="/pastores" aria-label="Voltar para Para pastores" className="text-ink">
          <Assinatura />
        </Link>
        <SeletorIdioma />
      </div>
      <p className="rotulo-ouro mt-12">Sou pastor</p>
      {perfil ? (
        <>
          <h1 className="frase mt-3 text-[2.25rem] leading-tight text-ink">
            {perfil.status === 'verificado' ? 'Perfil verificado.' : 'Cadastro recebido.'}
          </h1>
          <p className="mt-2 text-ink-suave">
            {perfil.nome_publico} · {perfil.igreja}
          </p>
          <div className="mt-8">
            <SituacaoVerificacao perfil={perfil} recarregar={recarregar} completa />
          </div>
          {perfil.status === 'verificado' && (
            <Link href="/estudio" className="botao-principal mt-6 self-start">
              Abrir o Estúdio
            </Link>
          )}
        </>
      ) : (
        <>
          <h1 className="frase mt-3 text-[2.25rem] leading-tight text-ink">
            Criar meu perfil grátis
          </h1>
          <p className="mt-2 text-ink-suave">
            Monte o seu plano de leitura, publique o devocional de cada dia, palavras, reflexões e
            pregações, e seja seguido por quem lê com você. Tudo de graça para o pastor.
          </p>
          {local ? (
            <>
              <div className="cartao mt-8 flex flex-col items-start gap-4 p-6">
                <p className="m-0 text-ink">
                  O cadastro é feito na sua conta: entre com o seu e-mail e volte para esta tela.
                </p>
                <Link href="/entrar?voltar=/pastor/cadastro" className="botao-principal">
                  Entrar com e-mail
                </Link>
                <p className="m-0 text-[0.875rem] text-ink-muted">
                  Você vai preencher os dados do perfil, enviar a comprovação ministerial e um
                  documento com foto, e aceitar os termos de autor.
                </p>
              </div>
              <details className="mt-8 border-t border-line pt-4">
                <summary className="min-h-11 cursor-pointer content-center font-semibold text-ink">
                  Prefiro que a equipe me chame no WhatsApp
                </summary>
                <InteressePastor />
              </details>
            </>
          ) : (
            <FormularioPastor aoCriar={recarregar} />
          )}
        </>
      )}
    </main>
  );
}
