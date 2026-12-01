'use client';

import Link from 'next/link';
import { useRef, useState } from 'react';
import {
  api,
  enviarDocumento,
  NOME_DOCUMENTO,
  type MeuPerfilPastor,
  type TipoDocumento,
} from '@/lib/pastores';
import { useAviso } from './Avisos';

export const CAMPO =
  'min-h-12 w-full rounded-sm border border-line bg-surface px-4 text-ink placeholder:text-ink-muted';

/** Os dois anexos da verificação e o tipo da comprovação (usado no cadastro e no reenvio). */
export function CamposDocumentos({
  tipo,
  aoMudarTipo,
}: {
  tipo: TipoDocumento;
  aoMudarTipo: (t: TipoDocumento) => void;
}) {
  return (
    <fieldset className="m-0 flex min-w-0 flex-col gap-5 rounded-md border border-line p-5">
      <legend className="rotulo-ouro px-2">Verificação</legend>
      <p className="m-0 text-[0.9375rem] text-ink-suave">
        Os dois arquivos ficam em armazenamento privado e só a equipe de verificação do Back to Base
        consegue abrir. PDF, JPG ou PNG, até 10 MB cada.
      </p>
      <label className="flex flex-col gap-2">
        <span className="font-semibold text-ink">Tipo da comprovação ministerial</span>
        <select
          value={tipo}
          onChange={(e) => aoMudarTipo(e.target.value as TipoDocumento)}
          className={CAMPO}
        >
          {(Object.keys(NOME_DOCUMENTO) as TipoDocumento[]).map((t) => (
            <option key={t} value={t}>
              {NOME_DOCUMENTO[t]}
            </option>
          ))}
        </select>
      </label>
      <label className="flex flex-col gap-2">
        <span className="font-semibold text-ink">Comprovação ministerial</span>
        <input
          name="comprovacao"
          type="file"
          required
          accept="application/pdf,image/jpeg,image/png"
          className="w-full min-w-0 text-ink-suave"
        />
      </label>
      <label className="flex flex-col gap-2">
        <span className="font-semibold text-ink">Documento pessoal com foto</span>
        <input
          name="documento"
          type="file"
          required
          accept="application/pdf,image/jpeg,image/png"
          className="w-full min-w-0 text-ink-suave"
        />
      </label>
    </fieldset>
  );
}

/** Envia os dois anexos do formulário e devolve os caminhos no bucket privado. */
export async function enviarAnexos(f: FormData) {
  const comprovacao = f.get('comprovacao');
  const documento = f.get('documento');
  if (!(comprovacao instanceof File) || !comprovacao.size)
    throw new Error('Escolha o arquivo da comprovação ministerial.');
  if (!(documento instanceof File) || !documento.size)
    throw new Error('Escolha o arquivo do documento com foto.');
  return {
    comprovacao_path: await enviarDocumento(comprovacao, 'comprovacao'),
    documento_foto_path: await enviarDocumento(documento, 'documento'),
  };
}

function Reenvio({ aoEnviar }: { aoEnviar: () => Promise<void> }) {
  const avisar = useAviso();
  const [tipo, setTipo] = useState<TipoDocumento>('credencial');
  const [ocupado, setOcupado] = useState(false);
  const anexos = useRef<Awaited<ReturnType<typeof enviarAnexos>> | null>(null);
  return (
    <form
      className="mt-5 flex flex-col gap-5"
      onSubmit={(e) => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        setOcupado(true);
        void (async () => {
          try {
            anexos.current ??= await enviarAnexos(f);
            await api.reenviar({ tipo_documento: tipo, ...anexos.current });
            anexos.current = null;
            await aoEnviar();
            avisar('Documentos enviados. Voltaram para a fila de análise.', 'sucesso');
          } catch (er) {
            avisar((er as Error).message, 'erro');
          } finally {
            setOcupado(false);
          }
        })();
      }}
    >
      <CamposDocumentos tipo={tipo} aoMudarTipo={setTipo} />
      <button
        type="submit"
        disabled={ocupado}
        className="botao-principal self-start disabled:opacity-60"
      >
        {ocupado ? 'Enviando…' : 'Enviar de novo para análise'}
      </button>
    </form>
  );
}

/**
 * Situação da verificação, mostrada no cadastro e no Estúdio. O pastor vê aqui cada mudança:
 * aguardando, pedido de mais informação (com a mensagem), recusa (com o motivo) e suspensão.
 */
export function SituacaoVerificacao({
  perfil,
  recarregar,
  completa = false,
}: {
  perfil: MeuPerfilPastor;
  recarregar: () => Promise<void>;
  completa?: boolean;
}) {
  const v = perfil.verificacao;
  if (perfil.status === 'suspenso')
    return (
      <div role="status" className="cartao border-[var(--btb-gold)] p-5 sm:p-6">
        <p className="rotulo-ouro m-0">Perfil suspenso</p>
        <p className="m-0 mt-3 text-ink">
          Seu perfil está suspenso e não aparece para os leitores.
          {perfil.motivo_suspensao ? ` Motivo: ${perfil.motivo_suspensao}` : ''}
        </p>
        <p className="m-0 mt-2 text-[0.9375rem] text-ink-suave">
          Se achar que foi engano, fale com a equipe do Back to Base.
        </p>
      </div>
    );
  if (perfil.status === 'verificado')
    return completa ? (
      <div role="status" className="cartao p-5 sm:p-6">
        <p className="rotulo-ouro m-0">Perfil verificado</p>
        <p className="m-0 mt-3 text-ink">
          Seu perfil tem o selo de verificado e já aparece em Explorar pastores. Tudo o que você
          publicar vai para quem segue você.
        </p>
        <p className="m-0 mt-2 text-[0.8125rem] text-ink-muted">
          Se você trocar o nome ou a igreja, a equipe confere a mudança. Seu conteúdo continua no ar
          enquanto isso.
        </p>
      </div>
    ) : null;
  const precisaReenviar = v?.status === 'mais_informacao' || v?.status === 'recusada';
  return (
    <div role="status" className="cartao border-[var(--btb-gold)] p-5 sm:p-6">
      <p className="rotulo-ouro m-0">
        {v?.status === 'mais_informacao'
          ? 'A equipe pediu mais informação'
          : v?.status === 'recusada'
            ? 'Verificação recusada'
            : 'Aguardando verificação'}
      </p>
      {precisaReenviar ? (
        <>
          <p className="m-0 mt-3 text-ink">
            {v?.status === 'recusada' ? 'Motivo: ' : 'Mensagem da equipe: '}
            <strong>{v?.mensagem}</strong>
          </p>
          <p className="m-0 mt-2 text-[0.9375rem] text-ink-suave">
            Envie os documentos de novo para voltar à fila. Enquanto isso, você pode preparar tudo
            no Estúdio: o conteúdo fica salvo como rascunho.
          </p>
          <Reenvio aoEnviar={recarregar} />
        </>
      ) : (
        <>
          <p className="m-0 mt-3 text-ink">
            Recebemos os seus dados e documentos. A equipe do Back to Base confere e libera o selo
            de verificado.
          </p>
          <p className="m-0 mt-2 text-[0.9375rem] text-ink-suave">
            Enquanto isso, você já pode pôr a foto e a capa, montar o seu plano e escrever
            devocionais e publicações: tudo fica salvo como rascunho e só vai ao ar depois da
            verificação.
          </p>
        </>
      )}
      {completa && (
        <p className="m-0 mt-5">
          <Link href="/estudio" className="botao-principal min-h-11">
            Abrir o Estúdio
          </Link>
        </p>
      )}
    </div>
  );
}
