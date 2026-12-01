'use client';

import { useEffect, useId, useRef, useState } from 'react';
import { useAudio } from '@/lib/audio';
import { useIdioma, type Chave } from '@/lib/i18n';
import {
  guardarPreferenciaVoz,
  lerPreferenciaVoz,
  motorDaPreferencia,
  TONS,
  usePreferenciaVoz,
  vozesDisponiveis,
  vozSuportada,
  type OpcaoVoz,
  type PreferenciaVoz,
} from '@/lib/voz';
import {
  megabytes,
  VOZES_NATURAIS,
  vozesNaturaisDoIdioma,
  vozNaturalEscolhida,
  type VozNatural,
} from '@/lib/voz-natural/catalogo';
import {
  apagarVoz,
  conferirVozes,
  naturalSuportada,
  prepararVoz,
  sintetizar,
  useVozesNaturais,
  vozNaturalPronta,
} from '@/lib/voz-natural/motor';
import { urlDeSilencio } from '@/lib/voz-natural/som';

/** Rótulo de cada tom de lib/voz.ts (TONS), pela ordem. */
const CHAVE_TOM: Chave[] = ['conta.tom0', 'conta.tom1', 'conta.tom2', 'conta.tom3'];

const AMOSTRA = {
  pt: 'O Senhor é o meu pastor; nada me faltará.',
  en: 'The Lord is my shepherd; I shall lack nothing.',
} as const;

const botaoLateral =
  'min-h-11 shrink-0 rounded-full border border-line px-4 text-[0.875rem] text-ink-suave hover:text-ink disabled:opacity-60';

/**
 * Escolha de quem lê: as vozes naturais (preparadas sozinhas no aparelho, cerca de 60 MB cada) e
 * a voz do aparelho, com o tom. Não há botão de baixar: escolher uma voz já começa o preparo.
 * É o mesmo componente no painel de áudio e na Conta.
 */
export function EscolhaDeVoz({ compacto = false }: { compacto?: boolean }) {
  const { idioma, t } = useIdioma();
  const audio = useAudio();
  const pref = usePreferenciaVoz();
  const estados = useVozesNaturais();
  const grupo = useId();
  const [vozes, setVozes] = useState<OpcaoVoz[]>([]);
  const [suportada, setSuportada] = useState(false);
  const [ouvindo, setOuvindo] = useState<string | null>(null);
  const [preparando, setPreparando] = useState<string | null>(null);
  const som = useRef<HTMLAudioElement | null>(null);
  const urlAmostra = useRef<string | null>(null);
  /** Há uma amostra saindo pela voz do aparelho (Web Speech). */
  const falandoAmostra = useRef(false);

  useEffect(() => {
    setSuportada(naturalSuportada());
    void conferirVozes();
    if (!vozSuportada()) return;
    const ler = () => setVozes(vozesDisponiveis(idioma));
    ler();
    // Alguns navegadores só entregam a lista de vozes um instante depois.
    speechSynthesis.addEventListener('voiceschanged', ler);
    return () => speechSynthesis.removeEventListener('voiceschanged', ler);
  }, [idioma]);

  useEffect(
    () => () => {
      som.current?.pause();
      if (urlAmostra.current) URL.revokeObjectURL(urlAmostra.current);
      // Só cala a voz do aparelho se for uma amostra daqui (não a leitura em andamento).
      if (falandoAmostra.current) speechSynthesis.cancel();
    },
    [],
  );

  const naturais = suportada ? vozesNaturaisDoIdioma(idioma) : [];
  const motor = naturais.length ? motorDaPreferencia(pref) : 'aparelho';
  const natural = vozNaturalEscolhida(idioma, pref.naturais[idioma])?.id ?? '';
  const doAparelho = vozes.find((v) => v.id === pref.voz)?.id ?? vozes[0]?.id ?? '';

  // Lê de novo antes de gravar: a preferência pode ter mudado em outra tela.
  const mudar = (parte: Partial<PreferenciaVoz>) =>
    guardarPreferenciaVoz({ ...lerPreferenciaVoz(), ...parte });
  const escolherNatural = (v: VozNatural) => {
    mudar({ motor: 'natural', naturais: { ...lerPreferenciaVoz().naturais, [idioma]: v.id } });
    // Escolher já prepara a voz, sem outro toque.
    void prepararVoz(v).catch(() => undefined);
  };
  /** Apagar a voz em uso passa a leitura para a voz do aparelho (senão ela voltaria sozinha). */
  const apagar = (v: VozNatural) => {
    if (motor === 'natural' && natural === v.id) mudar({ motor: 'aparelho' });
    void apagarVoz(v);
  };

  function calar() {
    som.current?.pause();
    if (falandoAmostra.current) speechSynthesis.cancel();
    falandoAmostra.current = false;
    setOuvindo(null);
  }

  async function amostraNatural(v: VozNatural) {
    const repetido = ouvindo === v.id;
    calar();
    if (repetido) return;
    audio.pausar();
    const a = (som.current ??= new Audio());
    // Começa a tocar (silêncio) dentro do toque; o áudio de verdade entra quando ficar pronto.
    a.src = urlDeSilencio();
    void a.play().catch(() => undefined);
    setPreparando(v.id);
    try {
      // Voz que ainda não está no aparelho: prepara sozinha e toca a amostra em seguida.
      if (!vozNaturalPronta(v.id)) await prepararVoz(v);
      const fala = await sintetizar(AMOSTRA[idioma], v);
      if (urlAmostra.current) URL.revokeObjectURL(urlAmostra.current);
      urlAmostra.current = URL.createObjectURL(fala.wav);
      a.src = urlAmostra.current;
      a.onended = () => setOuvindo(null);
      setOuvindo(v.id);
      await a.play();
    } catch {
      setOuvindo(null);
    } finally {
      setPreparando(null);
    }
  }

  function amostraDoAparelho(v: OpcaoVoz, tom = pref.tom) {
    const repetido = ouvindo === v.id && tom === pref.tom;
    calar();
    if (repetido) return;
    audio.pausar();
    const u = new SpeechSynthesisUtterance(AMOSTRA[idioma]);
    u.lang = v.voz.lang;
    u.voice = v.voz;
    u.pitch = tom;
    const fim = () => {
      falandoAmostra.current = false;
      setOuvindo(null);
    };
    u.onend = fim;
    u.onerror = fim;
    setOuvindo(v.id);
    falandoAmostra.current = true;
    // A leitura em andamento (se era pela voz do aparelho) já foi pausada acima.
    speechSynthesis.cancel();
    speechSynthesis.speak(u);
  }

  const cartao = (ativa: boolean) =>
    `flex flex-wrap items-center gap-x-3 gap-y-2 rounded-sm border p-3 ${ativa ? 'border-[var(--btb-gold)]' : 'border-line'}`;
  const lista = compacto ? vozes.slice(0, 6) : vozes;
  /** Vozes que ocupam espaço neste aparelho (de qualquer idioma). */
  const preparadas = suportada
    ? VOZES_NATURAIS.filter((v) => estados[v.id]?.estado === 'pronta')
    : [];

  return (
    <div className="flex flex-col gap-5">
      <fieldset className="flex flex-col gap-2">
        <legend className="mb-2 font-medium text-ink">{t('conta.voz')}</legend>
        {naturais.map((v) => {
          const e = estados[v.id] ?? { estado: 'ausente' };
          const ativa = motor === 'natural' && natural === v.id;
          return (
            <div key={v.id} className={cartao(ativa)}>
              <label className="flex min-h-11 min-w-0 flex-1 basis-40 cursor-pointer items-center gap-3">
                <input
                  type="radio"
                  name={`${grupo}-voz`}
                  checked={ativa}
                  onChange={() => escolherNatural(v)}
                  className="h-5 w-5 shrink-0"
                />
                <span className="min-w-0">
                  <span className="block font-semibold text-ink">{v.nome}</span>
                  <span className="block text-[0.8125rem] text-ink-muted">
                    {t(`leitura.${v.detalhe}`)}
                    {' · '}
                    <span data-estado-da-voz={e.estado}>
                      {e.estado === 'pronta'
                        ? t('leitura.vozPronta')
                        : e.estado === 'baixando'
                          ? t('leitura.preparandoPct', { pct: e.pct })
                          : e.estado === 'erro'
                            ? t('leitura.vozSemConexao')
                            : t('leitura.vozNaPrimeiraVez')}
                    </span>
                  </span>
                </span>
              </label>
              <button
                type="button"
                onClick={() => void amostraNatural(v)}
                disabled={preparando === v.id}
                aria-label={t(
                  ouvindo === v.id ? 'leitura.pararAmostra' : 'leitura.ouvirAmostraDe',
                  { nome: v.nome },
                )}
                className={botaoLateral}
              >
                {preparando === v.id
                  ? t('leitura.preparandoAmostra')
                  : ouvindo === v.id
                    ? t('conta.parar')
                    : t('leitura.ouvirAmostra')}
              </button>
            </div>
          );
        })}
        <div className={cartao(motor === 'aparelho')}>
          <label className="flex min-h-11 flex-1 cursor-pointer items-center gap-3">
            <input
              type="radio"
              name={`${grupo}-voz`}
              checked={motor === 'aparelho'}
              onChange={() => mudar({ motor: 'aparelho' })}
              className="h-5 w-5 shrink-0"
            />
            <span className="min-w-0">
              <span className="block font-semibold text-ink">{t('leitura.vozDoAparelho')}</span>
              <span className="block text-[0.8125rem] text-ink-muted">
                {t('leitura.vozDoAparelhoTexto')}
              </span>
            </span>
          </label>
        </div>
      </fieldset>

      {motor === 'aparelho' &&
        (lista.length ? (
          <>
            <fieldset className="flex flex-col gap-2">
              <legend className="mb-2 font-medium text-ink">{t('leitura.vozesDoAparelho')}</legend>
              {lista.map((v) => (
                <div key={v.id} className={cartao(doAparelho === v.id)}>
                  <label className="flex min-h-11 min-w-0 flex-1 basis-32 cursor-pointer items-center gap-3">
                    <input
                      type="radio"
                      name={`${grupo}-aparelho`}
                      checked={doAparelho === v.id}
                      onChange={() => {
                        mudar({ motor: 'aparelho', voz: v.id });
                        amostraDoAparelho(v);
                      }}
                      className="h-5 w-5 shrink-0"
                    />
                    <span className="min-w-0">
                      <span className="block truncate font-semibold text-ink">{v.nome}</span>
                      <span className="block text-[0.8125rem] text-ink-muted">{v.detalhe}</span>
                    </span>
                  </label>
                  <button
                    type="button"
                    onClick={() => amostraDoAparelho(v)}
                    aria-label={t(ouvindo === v.id ? 'conta.pararVoz' : 'conta.ouvirVoz', {
                      nome: v.nome,
                    })}
                    className={botaoLateral}
                  >
                    {ouvindo === v.id ? t('conta.parar') : t('comum.ouvir')}
                  </button>
                </div>
              ))}
            </fieldset>
            <div role="group" aria-label={t('conta.tomDaVoz')} className="flex flex-col gap-2">
              <span className="font-medium text-ink">{t('conta.tom')}</span>
              <div className="flex flex-wrap gap-2">
                {TONS.map((tom, i) => (
                  <button
                    key={tom.valor}
                    type="button"
                    aria-pressed={pref.tom === tom.valor}
                    onClick={() => {
                      mudar({ tom: tom.valor });
                      const v = vozes.find((x) => x.id === doAparelho);
                      if (v) amostraDoAparelho(v, tom.valor);
                    }}
                    className={`min-h-11 rounded-full border px-4 text-[0.875rem] ${pref.tom === tom.valor ? 'border-[var(--btb-gold)] font-semibold text-ink' : 'border-line text-ink-suave'}`}
                  >
                    {CHAVE_TOM[i] ? t(CHAVE_TOM[i]) : tom.rotulo}
                  </button>
                ))}
              </div>
            </div>
          </>
        ) : (
          <p className="text-[0.9375rem] text-ink-muted">
            {compacto || idioma !== 'pt' ? t('leitura.semVozDoAparelho') : t('conta.semVoz')}
          </p>
        ))}

      {naturais.length > 0 && (
        <details className="text-[0.9375rem] text-ink-suave">
          <summary className="min-h-11 cursor-pointer content-center font-medium text-ink">
            {t('leitura.espacoNoAparelho')}
          </summary>
          <p className="mt-1">
            {t('leitura.espacoTexto', { mb: naturais[0] ? megabytes(naturais[0]) : 60 })}
          </p>
          {preparadas.length ? (
            <ul className="mt-3 flex flex-col gap-2">
              {preparadas.map((v) => (
                <li key={v.id} className="flex items-center justify-between gap-3">
                  <span className="text-ink">
                    {v.nome}
                    <span className="text-ink-muted"> · {megabytes(v)} MB</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => apagar(v)}
                    aria-label={t('leitura.apagarVoz', { nome: v.nome })}
                    className={botaoLateral}
                  >
                    {t('leitura.apagar')}
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-2 text-[0.8125rem] text-ink-muted">
              {t('leitura.nenhumaVozPreparada')}
            </p>
          )}
        </details>
      )}

      {!compacto && (
        <details className="text-[0.9375rem] text-ink-suave">
          <summary className="min-h-11 cursor-pointer content-center font-medium text-ink">
            {t('conta.querVozesMelhores')}
          </summary>
          <ul className="mt-2 flex list-disc flex-col gap-2 pl-5">
            <li>{t('conta.vozIphone')}</li>
            <li>{t('conta.vozAndroid')}</li>
            <li>{t('conta.vozComputador')}</li>
          </ul>
          <p className="mt-2 text-[0.8125rem] text-ink-muted">{t('conta.vozDepois')}</p>
        </details>
      )}
    </div>
  );
}
