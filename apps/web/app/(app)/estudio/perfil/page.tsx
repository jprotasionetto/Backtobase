'use client';

import { useState } from 'react';
import { useAviso } from '@/components/app/Avisos';
import { FotoPastor } from '@/components/app/Pastores';
import { PortaEstudio } from '@/components/app/PortaEstudio';
import { CAMPO } from '@/components/app/VerificacaoPastor';
import { api, enviarImagem, UFS, type MeuPerfilPastor } from '@/lib/pastores';

function Formulario({
  perfil,
  recarregar,
}: {
  perfil: MeuPerfilPastor;
  recarregar: () => Promise<void>;
}) {
  const avisar = useAviso();
  const [d, setD] = useState({
    nome_publico: perfil.nome_publico,
    nome_completo: perfil.nome_completo,
    igreja: perfil.igreja,
    cargo: perfil.cargo,
    cidade: perfil.cidade,
    estado: perfil.estado,
    denominacao: perfil.denominacao ?? '',
    bio: perfil.bio ?? '',
    link_oficial: perfil.link_oficial,
    instagram: perfil.links.instagram ?? '',
    youtube: perfil.links.youtube ?? '',
    site: perfil.links.site ?? '',
  });
  const [ocupado, setOcupado] = useState('');
  const mudar = (c: keyof typeof d) => (e: { target: { value: string } }) =>
    setD({ ...d, [c]: e.target.value });

  async function trocarImagem(arquivo: File | undefined, qual: 'foto' | 'capa') {
    if (!arquivo) return;
    setOcupado(qual === 'foto' ? 'Enviando a foto…' : 'Enviando a capa…');
    try {
      await api.atualizar({ [`${qual}_url`]: await enviarImagem(arquivo, qual) });
      await recarregar();
      avisar(qual === 'foto' ? 'Foto atualizada.' : 'Capa atualizada.', 'sucesso');
    } catch (e) {
      avisar((e as Error).message, 'erro');
    } finally {
      setOcupado('');
    }
  }

  async function salvar(e: React.FormEvent) {
    e.preventDefault();
    const mudouIdentidade =
      d.nome_publico.trim() !== perfil.nome_publico ||
      d.nome_completo.trim() !== perfil.nome_completo ||
      d.igreja.trim() !== perfil.igreja;
    if (
      perfil.status === 'verificado' &&
      mudouIdentidade &&
      !confirm(
        'Você mudou o nome ou a igreja. A equipe vai conferir a mudança; enquanto isso, seu perfil, seus planos e suas publicações continuam no ar. Continuar?',
      )
    )
      return;
    setOcupado('Salvando…');
    try {
      const { instagram, youtube, site, ...resto } = d;
      const status = await api.atualizar({ ...resto, links: { instagram, youtube, site } });
      await recarregar();
      avisar(
        status === 'pendente' && perfil.status === 'verificado'
          ? 'Perfil salvo. Ele voltou para análise.'
          : 'Perfil salvo.',
        'sucesso',
      );
    } catch (er) {
      avisar((er as Error).message, 'erro');
    } finally {
      setOcupado('');
    }
  }

  const texto = (
    c: keyof typeof d,
    rotulo: string,
    extra: React.InputHTMLAttributes<HTMLInputElement> = {},
  ) => (
    <label className="flex flex-col gap-2">
      <span className="font-semibold text-ink">{rotulo}</span>
      <input value={d[c]} onChange={mudar(c)} className={CAMPO} {...extra} />
    </label>
  );

  return (
    <>
      <section aria-labelledby="t-imagens" className="cartao overflow-hidden">
        <h2 id="t-imagens" className="sr-only">
          Foto e capa
        </h2>
        <div className="h-36 bg-surface-2 sm:h-48">
          {perfil.capa_url && (
            <img src={perfil.capa_url} alt="" className="h-full w-full object-cover" />
          )}
        </div>
        <div className="flex flex-wrap items-end gap-5 p-5">
          <div className="-mt-14 rounded-full border-4 border-[var(--surface)]">
            <FotoPastor
              autor={{ nome: perfil.nome_publico, foto_url: perfil.foto_url }}
              tamanho={96}
            />
          </div>
          <label className="flex flex-col gap-1 text-[0.875rem] text-ink-suave">
            <span className="font-semibold text-ink">Trocar a foto</span>
            <input
              type="file"
              accept="image/*"
              className="w-full min-w-0"
              disabled={!!ocupado}
              onChange={(e) => void trocarImagem(e.target.files?.[0], 'foto')}
            />
          </label>
          <label className="flex flex-col gap-1 text-[0.875rem] text-ink-suave">
            <span className="font-semibold text-ink">Trocar a capa</span>
            <input
              type="file"
              accept="image/*"
              className="w-full min-w-0"
              disabled={!!ocupado}
              onChange={(e) => void trocarImagem(e.target.files?.[0], 'capa')}
            />
          </label>
        </div>
        <p className="m-0 px-5 pb-5 text-[0.8125rem] text-ink-muted">
          As imagens são reduzidas no seu aparelho antes do envio (WebP, até 1600 px). Para a capa,
          prefira uma imagem larga.
        </p>
      </section>

      <form onSubmit={(e) => void salvar(e)} className="mt-8 flex flex-col gap-5">
        {texto('nome_publico', 'Nome que aparece no perfil', {
          required: true,
          minLength: 2,
          maxLength: 80,
        })}
        {texto('nome_completo', 'Nome completo (só a equipe de verificação vê)', {
          required: true,
          minLength: 3,
          maxLength: 120,
        })}
        {texto('igreja', 'Igreja', { required: true, minLength: 2, maxLength: 160 })}
        {perfil.status === 'verificado' && (
          <p className="m-0 text-[0.8125rem] text-ink-muted">
            Trocar o nome ou a igreja faz o perfil voltar para análise.
          </p>
        )}
        <label className="flex flex-col gap-2">
          <span className="font-semibold text-ink">Cargo</span>
          <select value={d.cargo} onChange={mudar('cargo')} className={CAMPO}>
            <option value="titular">Pastor titular</option>
            <option value="auxiliar">Pastor auxiliar</option>
          </select>
        </label>
        <div className="grid grid-cols-[1fr_96px] gap-3">
          {texto('cidade', 'Cidade', { required: true, minLength: 2, maxLength: 120 })}
          <label className="flex flex-col gap-2">
            <span className="font-semibold text-ink">UF</span>
            <select value={d.estado} onChange={mudar('estado')} className={CAMPO}>
              {UFS.map((u) => (
                <option key={u}>{u}</option>
              ))}
            </select>
          </label>
        </div>
        {texto('denominacao', 'Denominação (opcional)', { maxLength: 80 })}
        <label className="flex flex-col gap-2">
          <span className="font-semibold text-ink">Apresentação</span>
          <textarea
            value={d.bio}
            onChange={mudar('bio')}
            maxLength={400}
            rows={4}
            className={`${CAMPO} py-3`}
          />
          <span className="text-[0.8125rem] text-ink-muted">{d.bio.length} de 400 caracteres</span>
        </label>
        {texto('link_oficial', 'Link oficial da igreja', {
          required: true,
          type: 'url',
          inputMode: 'url',
          placeholder: 'https://',
          maxLength: 300,
        })}
        {texto('instagram', 'Instagram (opcional)', {
          type: 'url',
          inputMode: 'url',
          placeholder: 'https://instagram.com/',
          maxLength: 300,
        })}
        {texto('youtube', 'YouTube (opcional)', {
          type: 'url',
          inputMode: 'url',
          placeholder: 'https://youtube.com/',
          maxLength: 300,
        })}
        {texto('site', 'Site da igreja (opcional)', {
          type: 'url',
          inputMode: 'url',
          placeholder: 'https://',
          maxLength: 300,
        })}
        <div className="flex flex-wrap items-center gap-4">
          <button
            type="submit"
            disabled={!!ocupado}
            className="botao-principal disabled:opacity-60"
          >
            {ocupado || 'Salvar perfil'}
          </button>
          <span className="text-[0.875rem] text-ink-muted">
            Seu endereço público: /pr/{perfil.slug}
          </span>
        </div>
      </form>
    </>
  );
}

/** Estúdio > Perfil: foto, capa e dados que aparecem no perfil público. */
export default function PerfilDoPastor() {
  return (
    <PortaEstudio titulo="Seu perfil." texto="É assim que os leitores encontram e conhecem você.">
      {(perfil, recarregar) => <Formulario perfil={perfil} recarregar={recarregar} />}
    </PortaEstudio>
  );
}
