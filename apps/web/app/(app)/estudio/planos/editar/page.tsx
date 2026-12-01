'use client';

import {
  diaDaSemana,
  ehDataISO,
  gerarPlano,
  lerLeituras,
  MAX_DIAS_PLANO,
  MODELOS_PLANO,
  somarDias,
  textoDasLeituras,
  validarPlano,
  type ModeloPlano,
  type ValidacaoPlano,
} from '@back-to-base/core';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useMemo, useState } from 'react';
import { useAviso } from '@/components/app/Avisos';
import { ErroComTentar, Esqueleto } from '@/components/app/Estados';
import { pilula } from '@/components/app/Pastores';
import { PortaEstudio } from '@/components/app/PortaEstudio';
import { CAMPO } from '@/components/app/VerificacaoPastor';
import { api, plural, type MeuPerfilPastor } from '@/lib/pastores';

const SEMANA = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];
const MES = new Intl.DateTimeFormat('pt-BR', { month: 'long', year: 'numeric', timeZone: 'UTC' });
const POR_BLOCO = 30;
const ehModelo = (m: string | null): m is ModeloPlano => MODELOS_PLANO.some((x) => x.id === m);

interface Meta {
  id: string | null;
  titulo: string;
  descricao: string;
  modelo: ModeloPlano;
  bibliaInteira: boolean;
  visibilidade: 'publico' | 'seguidores' | 'igreja';
  dataInicio: string;
  status: 'rascunho' | 'publicado';
}

/** Blocos da grade: um por mês do calendário (com data de início) ou de 30 em 30 dias. */
function blocos(total: number, inicio: string) {
  const out: { rotulo: string; de: number; ate: number }[] = [];
  if (ehDataISO(inicio)) {
    for (let i = 0; i < total; i++) {
      const data = somarDias(inicio, i);
      const rotulo = MES.format(new Date(`${data}T12:00:00Z`));
      const ultimo = out.at(-1);
      if (ultimo?.rotulo === rotulo) ultimo.ate = i;
      else out.push({ rotulo, de: i, ate: i });
    }
  } else {
    for (let i = 0; i < total; i += POR_BLOCO)
      out.push({
        rotulo: `Dias ${i + 1} a ${Math.min(total, i + POR_BLOCO)}`,
        de: i,
        ate: Math.min(total, i + POR_BLOCO) - 1,
      });
  }
  return out;
}

/** Painel de validação ao vivo: cobertura, repetidos, faltando e dias pesados. */
function Validacao({
  v,
  erros,
  irPara,
}: {
  v: ValidacaoPlano;
  erros: number[];
  irPara: (dia: number) => void;
}) {
  const pct = Math.floor((v.cobertos / v.totalBiblia) * 100);
  const dia = (n: number) => (
    <button
      key={n}
      type="button"
      onClick={() => irPara(n)}
      className="min-h-11 min-w-11 rounded-full border border-line px-2 text-[0.8125rem] text-ink-suave hover:text-ink"
    >
      {n}
    </button>
  );
  const linha = (rotulo: string, valor: string) => (
    <div className="flex items-baseline justify-between gap-4 border-b border-line py-2">
      <dt className="text-ink-suave">{rotulo}</dt>
      <dd className="m-0 text-right font-semibold text-ink">{valor}</dd>
    </div>
  );
  const n1 = (x: number) => x.toLocaleString('pt-BR', { maximumFractionDigits: 1 });
  return (
    <section aria-labelledby="t-validacao" aria-live="polite" className="cartao p-5">
      <h2 id="t-validacao" className="rotulo-ouro m-0">
        Validação do plano
      </h2>
      <p className="m-0 mt-4">
        <span className="frase text-[2.5rem] leading-none text-ink">
          {v.cobertos.toLocaleString('pt-BR')}
        </span>{' '}
        <span className="text-ink-suave">de 1.189 capítulos ({pct}%)</span>
      </p>
      <div
        role="progressbar"
        aria-label="Capítulos cobertos"
        aria-valuemin={0}
        aria-valuemax={v.totalBiblia}
        aria-valuenow={v.cobertos}
        className="mt-3 h-2 overflow-hidden rounded-full bg-surface-2"
      >
        <div className="h-full bg-[var(--btb-gold)]" style={{ width: `${pct}%` }} />
      </div>
      <dl className="m-0 mt-4 text-[0.9375rem]">
        {linha('Dias', `${v.totalDias} (${v.diasVazios} de descanso)`)}
        {linha(
          'Média por dia de leitura',
          `${n1(v.media)} cap. · ${Math.round(v.minutosMedia)} min`,
        )}
        {linha(
          'Dia mais longo',
          v.maximo ? `${v.maximo} cap. · ${Math.round(v.minutosMaximo)} min` : 'nenhum',
        )}
        {linha('Capítulos repetidos', String(v.repetidos.length))}
        {linha('Capítulos faltando', v.faltando.length.toLocaleString('pt-BR'))}
      </dl>
      <p className="m-0 mt-2 text-[0.75rem] text-ink-muted">
        Minutos estimados pela média da Bíblia Livre (cerca de 3,4 minutos por capítulo).
      </p>

      {erros.length > 0 && (
        <div className="mt-4">
          <p className="m-0 font-semibold text-ink">
            {plural(erros.length, 'dia com erro de digitação', 'dias com erro de digitação')}
          </p>
          <div className="mt-2 flex flex-wrap gap-1">{erros.slice(0, 20).map(dia)}</div>
        </div>
      )}
      {v.maximo > 0 && v.diasDoMaximo.length <= 12 && (
        <div className="mt-4">
          <p className="m-0 text-ink-suave">Dias com {v.maximo} capítulos (o máximo):</p>
          <div className="mt-2 flex flex-wrap gap-1">{v.diasDoMaximo.map(dia)}</div>
        </div>
      )}
      {v.diasPesados.length > 0 && (
        <div className="mt-4">
          <p className="m-0 font-semibold text-ink">
            {plural(v.diasPesados.length, 'dia pesado', 'dias pesados')} (mais que o dobro da média)
          </p>
          <div className="mt-2 flex flex-wrap gap-1">{v.diasPesados.slice(0, 20).map(dia)}</div>
        </div>
      )}
      {v.repetidos.length > 0 && (
        <details className="mt-4">
          <summary className="min-h-11 cursor-pointer content-center text-ink">
            Ver os repetidos ({v.repetidos.length})
          </summary>
          <ul className="m-0 flex list-none flex-col gap-1 p-0 text-[0.875rem] text-ink-suave">
            {v.repetidos.slice(0, 40).map((r) => (
              <li key={r.cap}>
                {textoDasLeituras([r.cap])}: dias {r.dias.join(', ')}
              </li>
            ))}
          </ul>
        </details>
      )}
      {v.faltando.length > 0 && (
        <details className="mt-2">
          <summary className="min-h-11 cursor-pointer content-center text-ink">
            Ver o que falta ({v.faltando.length.toLocaleString('pt-BR')})
          </summary>
          <p className="m-0 max-h-48 overflow-y-auto text-[0.875rem] leading-relaxed text-ink-suave">
            {textoDasLeituras(v.faltando)}
          </p>
        </details>
      )}
      {v.bibliaInteira && (
        <p className="m-0 mt-4 font-semibold text-ouro">O plano cobre a Bíblia inteira.</p>
      )}
    </section>
  );
}

function Editor({ perfil }: { perfil: MeuPerfilPastor }) {
  const router = useRouter();
  const params = useSearchParams();
  const avisar = useAviso();
  const id = params.get('id');
  const [meta, setMeta] = useState<Meta | null>(null);
  const [textos, setTextos] = useState<string[]>([]);
  const [erro, setErro] = useState<string | null>(null);
  const [bloco, setBloco] = useState(0);
  const [ocupado, setOcupado] = useState('');
  const [sujo, setSujo] = useState(false);

  // Abre um plano existente ou gera um novo a partir do modelo escolhido.
  useEffect(() => {
    let vivo = true;
    if (id) {
      api
        .plano(id)
        .then((p) => {
          if (!vivo) return;
          if (!p || !p.meu) return setErro('Plano não encontrado.');
          setMeta({
            id: p.id,
            titulo: p.titulo,
            descricao: p.descricao ?? '',
            modelo: ehModelo(p.modelo_origem) ? p.modelo_origem : 'em-branco',
            bibliaInteira: p.biblia_inteira,
            visibilidade: p.visibilidade,
            dataInicio: p.data_inicio ?? '',
            status: p.status,
          });
          setTextos(p.dias.map((d) => textoDasLeituras(d)));
        })
        .catch((e: Error) => vivo && setErro(e.message));
    } else {
      const m = params.get('modelo');
      const modelo: ModeloPlano = ehModelo(m) ? m : 'em-branco';
      const inicio = params.get('inicio') ?? '';
      try {
        const dias = gerarPlano({
          modelo,
          totalDias: Number(params.get('dias')) || 28,
          descanso: (params.get('descanso') ?? '')
            .split(',')
            .filter(Boolean)
            .map(Number)
            .filter((n) => n >= 0 && n <= 6),
          ...(ehDataISO(inicio) ? { dataInicio: inicio } : {}),
        });
        const cobreTudo = validarPlano(dias).bibliaInteira;
        setMeta({
          id: null,
          titulo: '',
          descricao: '',
          modelo,
          bibliaInteira: cobreTudo,
          visibilidade: 'publico',
          dataInicio: ehDataISO(inicio) ? inicio : '',
          status: 'rascunho',
        });
        setTextos(dias.map((d) => textoDasLeituras(d)));
        setSujo(true);
      } catch (e) {
        setErro((e as Error).message);
      }
    }
    return () => {
      vivo = false;
    };
    // só ao abrir: os parâmetros não mudam enquanto o editor está aberto
  }, [id]);

  // Aviso do navegador ao sair com mudanças não salvas.
  useEffect(() => {
    if (!sujo) return;
    const f = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener('beforeunload', f);
    return () => window.removeEventListener('beforeunload', f);
  }, [sujo]);

  const lidos = useMemo(() => textos.map(lerLeituras), [textos]);
  const v = useMemo(
    () =>
      validarPlano(
        lidos.map((l) => l.caps),
        meta?.bibliaInteira ?? false,
      ),
    [lidos, meta?.bibliaInteira],
  );
  const erros = useMemo(() => lidos.flatMap((l, i) => (l.erro ? [i + 1] : [])), [lidos]);
  const grade = useMemo(
    () => blocos(textos.length, meta?.dataInicio ?? ''),
    [textos.length, meta?.dataInicio],
  );

  if (erro)
    return <ErroComTentar mensagem={erro} aoTentar={() => router.replace('/estudio/planos')} />;
  if (!meta) return <Esqueleto linhas={10} />;

  const atual = grade[Math.min(bloco, grade.length - 1)];
  const mudarMeta = (m: Partial<Meta>) => {
    setMeta({ ...meta, ...m });
    setSujo(true);
  };
  const mudarDia = (i: number, texto: string) => {
    setTextos((t) => t.map((x, k) => (k === i ? texto : x)));
    setSujo(true);
  };
  /** Move um capítulo entre dias vizinhos: o último de `de` vai para o começo de `de + 1`, ou o contrário. */
  const mover = (i: number, sentido: 'frente' | 'tras') => {
    const a = lidos[i];
    const b = lidos[i + 1];
    if (!a || !b || a.erro || b.erro) return;
    const ca = [...a.caps];
    const cb = [...b.caps];
    if (sentido === 'frente') {
      const c = ca.pop();
      if (!c) return;
      cb.unshift(c);
    } else {
      const c = cb.shift();
      if (!c) return;
      ca.push(c);
    }
    setTextos((t) =>
      t.map((x, k) => (k === i ? textoDasLeituras(ca) : k === i + 1 ? textoDasLeituras(cb) : x)),
    );
    setSujo(true);
  };
  const irPara = (dia: number) => {
    const b = grade.findIndex((g) => dia - 1 >= g.de && dia - 1 <= g.ate);
    if (b >= 0) setBloco(b);
    setTimeout(() => document.getElementById(`dia-${dia}`)?.focus(), 50);
  };

  const impedimentos = [
    ...(erros.length
      ? [`Corrija ${plural(erros.length, 'dia', 'dias')} com erro de digitação.`]
      : []),
    ...v.impedimentos,
    ...(meta.titulo.trim().length < 2 ? ['Dê um título ao plano.'] : []),
  ];

  async function salvar(publicar: boolean | null) {
    if (!meta) return;
    if (erros.length) return avisar(`Corrija o dia ${erros[0]} antes de salvar.`, 'erro');
    if (meta.titulo.trim().length < 2) return avisar('Dê um título ao plano.', 'erro');
    setOcupado(publicar ? 'Publicando…' : 'Salvando…');
    try {
      const novoId = await api.salvarPlano({
        id: meta.id,
        titulo: meta.titulo,
        descricao: meta.descricao,
        modelo_origem: meta.modelo,
        biblia_inteira: meta.bibliaInteira,
        visibilidade: meta.visibilidade,
        data_inicio: ehDataISO(meta.dataInicio) ? meta.dataInicio : '',
        dias: lidos.map((l) => l.caps),
      });
      let status = meta.status;
      if (publicar !== null) {
        await api.publicarPlano(novoId, publicar);
        status = publicar ? 'publicado' : 'rascunho';
      }
      setMeta({ ...meta, id: novoId, status });
      setSujo(false);
      if (!meta.id) router.replace(`/estudio/planos/editar?id=${novoId}`);
      avisar(
        publicar === true
          ? 'Plano publicado. Ele já aparece no seu perfil.'
          : publicar === false
            ? 'Plano tirado do ar. Continua salvo como rascunho.'
            : 'Plano salvo.',
        'sucesso',
      );
    } catch (e) {
      avisar((e as Error).message, 'erro');
    } finally {
      setOcupado('');
    }
  }

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_340px]">
      <div className="min-w-0">
        <div className="flex flex-col gap-5">
          <label className="flex flex-col gap-2">
            <span className="font-semibold text-ink">Título do plano</span>
            <input
              value={meta.titulo}
              onChange={(e) => mudarMeta({ titulo: e.target.value })}
              maxLength={120}
              placeholder="A Bíblia em um ano"
              className={CAMPO}
            />
          </label>
          <label className="flex flex-col gap-2">
            <span className="font-semibold text-ink">Descrição</span>
            <textarea
              value={meta.descricao}
              onChange={(e) => mudarMeta({ descricao: e.target.value })}
              maxLength={600}
              rows={3}
              className={`${CAMPO} py-3`}
            />
          </label>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="flex flex-col gap-2">
              <span className="font-semibold text-ink">Data de início sugerida</span>
              <input
                type="date"
                value={meta.dataInicio}
                onChange={(e) => {
                  mudarMeta({ dataInicio: e.target.value });
                  setBloco(0);
                }}
                className={CAMPO}
              />
            </label>
            <label className="flex flex-col gap-2">
              <span className="font-semibold text-ink">Quem pode ver</span>
              <select
                value={meta.visibilidade}
                onChange={(e) =>
                  mudarMeta({ visibilidade: e.target.value as Meta['visibilidade'] })
                }
                className={CAMPO}
              >
                <option value="publico">Todos (link aberto)</option>
                <option value="seguidores">Só quem me segue</option>
                <option value="igreja">Só a minha igreja (Minha igreja)</option>
              </select>
            </label>
          </div>
          <label className="flex items-start gap-3 text-ink">
            <input
              type="checkbox"
              checked={meta.bibliaInteira}
              onChange={(e) => mudarMeta({ bibliaInteira: e.target.checked })}
              className="mt-1 h-5 w-5 shrink-0"
            />
            <span>
              Este plano é da Bíblia inteira
              <span className="block text-[0.8125rem] text-ink-muted">
                Marcado, só pode ser publicado cobrindo os 1.189 capítulos.
              </span>
            </span>
          </label>
        </div>

        <section aria-labelledby="t-grade" className="mt-10">
          <h2 id="t-grade" className="frase m-0 text-[1.75rem] text-ink">
            Leituras de cada dia
          </h2>
          <p className="mt-2 text-[0.9375rem] text-ink-suave">
            Escreva como &quot;Gn 1-3; Mt 1&quot;. Campo vazio é dia de descanso. As setas passam um
            capítulo para o dia vizinho.
          </p>
          <div role="group" aria-label="Período" className="mt-4 flex flex-wrap gap-2">
            {grade.map((g, i) => {
              const comErro = erros.some((d) => d - 1 >= g.de && d - 1 <= g.ate);
              return (
                <button
                  key={g.rotulo}
                  type="button"
                  aria-pressed={bloco === i}
                  onClick={() => setBloco(i)}
                  className={pilula(bloco === i)}
                >
                  {g.rotulo}
                  {comErro && <span className="ml-1 text-ouro">(erro)</span>}
                </button>
              );
            })}
          </div>
          {atual && (
            <ol className="m-0 mt-5 flex list-none flex-col gap-2 p-0">
              {textos.slice(atual.de, atual.ate + 1).map((texto, k) => {
                const i = atual.de + k;
                const l = lidos[i];
                const data = ehDataISO(meta.dataInicio) ? somarDias(meta.dataInicio, i) : null;
                const pesado = v.diasPesados.includes(i + 1);
                return (
                  <li key={i} className="rounded-md border border-line p-3">
                    <label
                      htmlFor={`dia-${i + 1}`}
                      className="flex flex-wrap items-baseline gap-x-3"
                    >
                      <span className="sobrelinha text-ink">Dia {i + 1}</span>
                      {data && (
                        <span className="text-[0.8125rem] text-ink-muted">
                          {SEMANA[diaDaSemana(data)]} {data.slice(8)}/{data.slice(5, 7)}
                        </span>
                      )}
                      <span className="text-[0.8125rem] text-ink-muted">
                        {l?.caps.length
                          ? plural(l.caps.length, 'capítulo', 'capítulos')
                          : 'descanso'}
                        {pesado ? ' · dia pesado' : ''}
                      </span>
                    </label>
                    <div className="mt-2 flex items-center gap-2">
                      <input
                        id={`dia-${i + 1}`}
                        value={texto}
                        onChange={(e) => mudarDia(i, e.target.value)}
                        aria-invalid={!!l?.erro}
                        aria-describedby={l?.erro ? `erro-dia-${i + 1}` : undefined}
                        placeholder="Descanso"
                        maxLength={300}
                        autoComplete="off"
                        className={`${CAMPO} min-w-0 flex-1 ${l?.erro ? 'border-[var(--btb-gold)]' : ''}`}
                      />
                      {i + 1 < textos.length && (
                        <>
                          <button
                            type="button"
                            onClick={() => mover(i, 'frente')}
                            disabled={!l?.caps.length}
                            aria-label={`Passar o último capítulo do dia ${i + 1} para o dia ${i + 2}`}
                            title="Passar o último capítulo para o dia seguinte"
                            className="grid h-11 w-11 shrink-0 place-items-center rounded-full border border-line text-ink disabled:opacity-40"
                          >
                            ↓
                          </button>
                          <button
                            type="button"
                            onClick={() => mover(i, 'tras')}
                            disabled={!lidos[i + 1]?.caps.length}
                            aria-label={`Trazer o primeiro capítulo do dia ${i + 2} para o dia ${i + 1}`}
                            title="Trazer o primeiro capítulo do dia seguinte"
                            className="grid h-11 w-11 shrink-0 place-items-center rounded-full border border-line text-ink disabled:opacity-40"
                          >
                            ↑
                          </button>
                        </>
                      )}
                    </div>
                    {l?.erro && (
                      <p
                        id={`erro-dia-${i + 1}`}
                        role="alert"
                        className="m-0 mt-2 text-[0.875rem] font-semibold text-ink"
                      >
                        {l.erro}
                      </p>
                    )}
                  </li>
                );
              })}
            </ol>
          )}
          <div className="mt-4 flex flex-wrap gap-3">
            <button
              type="button"
              disabled={textos.length >= MAX_DIAS_PLANO}
              onClick={() => {
                setTextos((t) => [...t, '']);
                setSujo(true);
                setBloco(grade.length);
              }}
              className="botao-secundario min-h-11"
            >
              Acrescentar um dia no fim
            </button>
            <button
              type="button"
              disabled={textos.length <= 1}
              onClick={() => {
                if (
                  textos.at(-1)?.trim() &&
                  !confirm(`Tirar o dia ${textos.length} e as leituras dele?`)
                )
                  return;
                setTextos((t) => t.slice(0, -1));
                setSujo(true);
              }}
              className="botao-secundario min-h-11"
            >
              Tirar o último dia
            </button>
          </div>
        </section>
      </div>

      <div className="flex flex-col gap-4 lg:sticky lg:top-6 lg:self-start">
        <Validacao v={v} erros={erros} irPara={irPara} />
        <div className="cartao flex flex-col gap-3 p-5">
          <p className="rotulo-ouro m-0">
            {meta.status === 'publicado' ? 'No ar' : 'Rascunho'}
            {sujo ? ' · mudanças não salvas' : ''}
          </p>
          {impedimentos.length > 0 && (
            <ul className="m-0 flex list-disc flex-col gap-1 pl-5 text-[0.875rem] text-ink">
              {impedimentos.map((m) => (
                <li key={m}>{m}</li>
              ))}
            </ul>
          )}
          {perfil.status !== 'verificado' && (
            <p className="m-0 text-[0.875rem] text-ink-suave">
              Só pastor verificado publica. Por enquanto o plano fica salvo como rascunho.
            </p>
          )}
          <button
            type="button"
            disabled={!!ocupado}
            onClick={() => void salvar(null)}
            className="botao-secundario disabled:opacity-60"
          >
            {ocupado === 'Salvando…'
              ? ocupado
              : meta.status === 'publicado'
                ? 'Salvar'
                : 'Salvar rascunho'}
          </button>
          {meta.status === 'publicado' ? (
            <button
              type="button"
              disabled={!!ocupado}
              onClick={() => void salvar(false)}
              className="min-h-11 text-[0.9375rem] text-ink-muted underline underline-offset-4 hover:text-ink"
            >
              Tirar do ar
            </button>
          ) : (
            <button
              type="button"
              disabled={!!ocupado || impedimentos.length > 0 || perfil.status !== 'verificado'}
              onClick={() => void salvar(true)}
              className="botao-principal disabled:opacity-50"
            >
              {ocupado === 'Publicando…' ? ocupado : 'Publicar plano'}
            </button>
          )}
          {meta.id && (
            <p className="m-0 flex flex-wrap gap-x-4 text-[0.875rem]">
              <Link
                href={`/estudio/devocionais?plano=${meta.id}`}
                className="min-h-11 content-center text-ink underline underline-offset-4"
              >
                Devocionais deste plano
              </Link>
              <Link
                href={`/pr/${perfil.slug}/plano/${meta.id}`}
                className="min-h-11 content-center text-ink-suave underline underline-offset-4"
              >
                Ver como o leitor
              </Link>
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

/** Estúdio > Meus planos > editor: grade por mês e painel de validação ao vivo. */
export default function EditarPlano() {
  return (
    <PortaEstudio titulo="Editor do plano." largo>
      {(perfil) => (
        <Suspense fallback={<Esqueleto linhas={10} />}>
          <Editor perfil={perfil} />
        </Suspense>
      )}
    </PortaEstudio>
  );
}
