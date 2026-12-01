'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import type { Idioma } from './i18n';
import {
  aoMudarVoz,
  criarAncora,
  escolherVoz,
  tomDaVoz,
  vozNaturalDesejada,
  type Trecho,
} from './voz';
import type { VozNatural } from './voz-natural/catalogo';
import {
  avaliarDesempenho,
  chaveDoTrecho,
  planoDeSintese,
  trechosADescartar,
  type Medida,
} from './voz-natural/fila';
import { prepararQuandoOcioso } from './voz-natural/antecipar';
import {
  aoMudarVozesNaturais,
  conferirVozes,
  estadoDaVoz,
  prepararVoz,
  sintetizar,
  vozesConferidas,
  vozNaturalPronta,
} from './voz-natural/motor';
import { passoDaPassagem, quemFalaOTrecho } from './voz-natural/preparo';

/**
 * Uma faixa: MP3 publicado (url) ou leitura falada (trechos), pela voz natural quando ela já
 * está preparada no aparelho, ou pela voz do aparelho enquanto ela se prepara sozinha.
 */
export interface Faixa {
  dia: number;
  titulo: string;
  url?: string;
  trechos?: Trecho[];
  /** Idioma dos trechos (o MP3 é sempre em português). */
  idioma?: Idioma;
}

/** O que a pessoa pediu ao tocar em "Ouvir": a faixa e, se for o caso, de onde começar. */
export interface PedidoDeAudio {
  faixa: Faixa;
  inicio?: number;
}

interface EstadoAudio {
  faixa: Faixa | null;
  modo: 'mp3' | 'voz' | null;
  tocando: boolean;
  carregando: boolean;
  erro: boolean;
  /** mp3: segundos. voz: índice do trecho. */
  tempo: number;
  /** mp3: duração em segundos. voz: número de trechos. */
  duracao: number;
  /** Seção que está sendo lida (voz). */
  secao: string;
  velocidade: number;
  /** Quem está falando no modo voz: a voz natural ou a do aparelho. */
  motor: 'natural' | 'aparelho' | null;
  /** lento: a voz natural está mais lenta que a fala; falhou: ela parou de funcionar aqui. */
  aviso: 'lento' | 'falhou' | null;
  dispensarAviso: () => void;
  /** Painel de áudio (tocar, velocidade e voz), aberto pelo mesmo botão que inicia o áudio. */
  painel: PedidoDeAudio | null;
  abrirPainel: (faixa?: Faixa, inicio?: number) => void;
  fecharPainel: () => void;
  /** inicio (voz): índice do trecho de onde começar. */
  tocar: (f?: Faixa, inicio?: number) => void;
  /**
   * Chame dentro do toque quando o roteiro ainda vai ser carregado (capítulo da Bíblia): libera
   * o som no iPhone para o tocar() que vem logo depois.
   */
  destravar: () => void;
  pausar: () => void;
  alternar: () => void;
  /** mp3: segundos. voz: só o sinal conta (trecho anterior ou seguinte). */
  pular: (n: number) => void;
  irPara: (posicao: number) => void;
  definirVelocidade: (v: number) => void;
  fechar: () => void;
}

export const VELOCIDADES = [0.75, 1, 1.25, 1.5, 2] as const;
const CHAVE_VEL = 'bb-audio-vel';
const chavePos = (f: Faixa) => `bb-audio-pos-${f.url ? '' : 'voz-'}${f.dia}`;
const idFaixa = (f: Faixa) => f.url ?? `voz-${f.dia}`;

function ler(chave: string): string | null {
  try {
    return localStorage.getItem(chave);
  } catch {
    return null;
  }
}
function gravar(chave: string, v: string | null) {
  try {
    if (v === null) localStorage.removeItem(chave);
    else localStorage.setItem(chave, v);
  } catch {
    /* sem armazenamento: só não lembra a posição */
  }
}

const Contexto = createContext<EstadoAudio | null>(null);

/** Um único player para o app inteiro: continua tocando ao trocar de tela. */
export function ProvedorAudio({ children }: { children: React.ReactNode }) {
  const ref = useRef<HTMLAudioElement | null>(null);
  const ancora = useRef<HTMLAudioElement | null>(null);
  const faixaRef = useRef<Faixa | null>(null);
  const indice = useRef(0);
  const falando = useRef(false);
  const velRef = useRef(1);
  const [faixa, setFaixa] = useState<Faixa | null>(null);
  const [tocando, setTocando] = useState(false);
  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState(false);
  const [tempo, setTempo] = useState(0);
  const [duracao, setDuracao] = useState(0);
  const [velocidade, setVelocidade] = useState(1);
  const [motor, setMotor] = useState<'natural' | 'aparelho' | null>(null);
  const [aviso, setAviso] = useState<'lento' | 'falhou' | null>(null);
  const [painel, setPainel] = useState<PedidoDeAudio | null>(null);
  const modo = faixa ? (faixa.url ? 'mp3' : 'voz') : null;
  // ---------- voz natural: um <audio> próprio, que toca um WAV por trecho
  const natural = useRef<HTMLAudioElement | null>(null);
  /** Áudios prontos ou a caminho, por chave (faixa, voz e trecho). */
  const guardados = useRef(new Map<string, Promise<{ url: string; segundos: number }>>());
  const urls = useRef(new Map<string, string>());
  /** Trecho que está no <audio> da voz natural. */
  const chaveNoAr = useRef('');
  const geracao = useRef(0);
  const medidas = useRef<Medida[]>([]);
  const julgado = useRef(false);
  /** A voz natural falhou nesta sessão: daqui em diante, voz do aparelho. */
  const desistiu = useRef(false);
  /** Quem está falando a leitura em curso (para a passagem da voz do aparelho para a natural). */
  const motorRef = useRef<'natural' | 'aparelho' | null>(null);
  /** Passagem da voz do aparelho para a natural: há um trecho-alvo sendo gerado; e a distância dele. */
  const passagem = useRef({ gerando: false, passo: 1 });
  /** Sem voz do aparelho: a leitura espera a voz natural ficar pronta. */
  const esperando = useRef(false);
  const definirMotor = useCallback((m: 'natural' | 'aparelho' | null) => {
    motorRef.current = m;
    setMotor(m);
  }, []);

  const audio = useCallback(() => {
    if (!ref.current) {
      const a = new Audio();
      a.preload = 'metadata';
      ref.current = a;
    }
    return ref.current;
  }, []);

  // ---------- voz falada (natural ou do aparelho)
  /** Silencia o que estiver falando, sem mexer na âncora nem no estado de "tocando". */
  const calar = useCallback(() => {
    if (typeof speechSynthesis !== 'undefined') speechSynthesis.cancel();
    natural.current?.pause();
  }, []);

  const pararVoz = useCallback(() => {
    falando.current = false;
    esperando.current = false;
    geracao.current++;
    calar();
    ancora.current?.pause();
  }, [calar]);

  /** A voz natural que a pessoa quer nesta faixa (pronta ou não), se o motor não falhou. */
  const vozQuerida = useCallback((f: Faixa): VozNatural | null => {
    if (desistiu.current) return null;
    return vozNaturalDesejada(f.idioma ?? 'pt');
  }, []);

  /** A voz natural que pode falar agora: a escolhida, se já estiver preparada e funcionando. */
  const vozNaturalEmUso = useCallback(
    (f: Faixa): VozNatural | null => {
      const v = vozQuerida(f);
      return v && vozNaturalPronta(v.id) ? v : null;
    },
    [vozQuerida],
  );

  /**
   * A pessoa pediu áudio e a voz natural ainda não está no aparelho: prepara sozinha, em segundo
   * plano. Enquanto isso (e se não der), a leitura segue pela voz do aparelho.
   */
  const prepararSeFaltar = useCallback(
    (f: Faixa) => {
      const v = vozQuerida(f);
      if (!v || vozNaturalPronta(v.id) || estadoDaVoz(v.id).estado === 'baixando') return;
      void prepararVoz(v).catch(() => undefined);
    },
    [vozQuerida],
  );

  const descartar = useCallback((chaves: string[]) => {
    for (const c of chaves) {
      if (c === chaveNoAr.current) continue;
      guardados.current.delete(c);
      const u = urls.current.get(c);
      if (u) URL.revokeObjectURL(u);
      urls.current.delete(c);
    }
  }, []);

  /** O áudio de um trecho com uma voz natural (sintetiza uma vez e guarda). */
  const obter = useCallback((f: Faixa, i: number, v: VozNatural) => {
    const chave = chaveDoTrecho(idFaixa(f), v.id, i);
    let p = guardados.current.get(chave);
    if (!p) {
      p = sintetizar(f.trechos?.[i]?.texto ?? '', v).then((fala) => {
        // Aparelho fraco: mede os primeiros segundos e avisa uma vez.
        if (!julgado.current) {
          medidas.current.push({ ms: fala.ms, segundos: fala.segundos });
          const r = avaliarDesempenho(medidas.current);
          if (r) julgado.current = true;
          if (r === 'lento') setAviso('lento');
        }
        const url = URL.createObjectURL(fala.wav);
        urls.current.set(chave, url);
        return { url, segundos: fala.segundos };
      });
      guardados.current.set(chave, p);
      p.catch(() => guardados.current.delete(chave));
    }
    return p;
  }, []);

  /** Deixa os próximos trechos prontos enquanto o atual toca, para não haver silêncio. */
  const adiantar = useCallback(() => {
    const f = faixaRef.current;
    if (!f?.trechos || !falando.current) return;
    const v = vozNaturalEmUso(f);
    if (!v) return;
    const i = indice.current;
    const guardadosAgora = [...new Set([...guardados.current.keys(), ...urls.current.keys()])];
    if (motorRef.current === 'aparelho') {
      // A voz natural ficou pronta com a leitura andando pela voz do aparelho: gera um
      // trecho-alvo por vez. Quando a leitura chega a um alvo já gerado, passa para a natural.
      const p = passagem.current;
      descartar(trechosADescartar(guardadosAgora, idFaixa(f), v.id, i, Math.max(2, p.passo)));
      const alvo = i + p.passo;
      if (p.gerando || alvo >= f.trechos.length) return;
      p.gerando = true;
      const fim = (deuCerto: boolean) => {
        p.gerando = false;
        if (motorRef.current !== 'aparelho' || faixaRef.current !== f) return;
        if (!deuCerto) {
          // Motor ou modelo falhou: a leitura fica na voz do aparelho, com aviso.
          desistiu.current = true;
          setAviso('falhou');
        } else if (indice.current >= alvo) {
          // A leitura passou do alvo antes de ele ficar pronto: mira mais à frente.
          p.passo = passoDaPassagem(i, indice.current);
          adiantarRef.current();
        }
      };
      obter(f, alvo, v).then(
        () => fim(true),
        () => fim(false),
      );
      return;
    }
    descartar(trechosADescartar(guardadosAgora, idFaixa(f), v.id, i));
    planoDeSintese(i + 1, f.trechos.length, 1).forEach((n) => {
      void obter(f, n, v).catch(() => undefined);
    });
  }, [vozNaturalEmUso, descartar, obter]);
  const adiantarRef = useRef(adiantar);
  useEffect(() => {
    adiantarRef.current = adiantar;
  }, [adiantar]);

  const anunciar = useCallback((f: Faixa, t: Trecho | undefined) => {
    if ('mediaSession' in navigator && t)
      navigator.mediaSession.metadata = new MediaMetadata({
        title: f.titulo,
        artist: 'Back to Base',
        album: t.secao,
        artwork: [{ src: '/icons/icone-512.png', sizes: '512x512', type: 'image/png' }],
      });
  }, []);

  const falarDe = useCallback(
    (i: number) => {
      const f = faixaRef.current;
      const ts = f?.trechos;
      if (!f || !ts?.length) return;
      calar();
      const ger = ++geracao.current;
      if (i >= ts.length) {
        falando.current = false;
        ancora.current?.pause();
        setTocando(false);
        setCarregando(false);
        indice.current = 0;
        setTempo(0);
        gravar(chavePos(f), null);
        return;
      }
      indice.current = i;
      setTempo(i);
      gravar(chavePos(f), String(i));
      falando.current = true;
      const t = ts[i];
      anunciar(f, t);

      const pelaVozDoAparelho = () => {
        definirMotor('aparelho');
        setCarregando(false);
        if (typeof speechSynthesis === 'undefined') {
          setErro(true);
          falando.current = false;
          setTocando(false);
          return;
        }
        const idioma = f.idioma ?? 'pt';
        const u = new SpeechSynthesisUtterance(t?.texto ?? '');
        u.lang = idioma === 'en' ? 'en-US' : 'pt-BR';
        u.voice = escolherVoz(idioma);
        u.pitch = tomDaVoz();
        u.rate = velRef.current;
        u.onend = () => {
          if (
            falando.current &&
            faixaRef.current &&
            idFaixa(faixaRef.current) === idFaixa(f) &&
            indice.current === i &&
            ger === geracao.current
          )
            falarDe(i + 1);
        };
        u.onerror = (e) => {
          if (e.error === 'interrupted' || e.error === 'canceled') return;
          // A voz do aparelho falhou (aparelho sem voz neste idioma) e a natural está a caminho
          // ou pronta: em vez de parar com erro, a leitura espera por ela e segue sozinha.
          const q = vozQuerida(f);
          if (q && ger === geracao.current && estadoDaVoz(q.id).estado !== 'erro') {
            definirMotor(null);
            if (vozNaturalPronta(q.id)) return falarDe(i);
            esperando.current = true;
            setCarregando(true);
            return;
          }
          setErro(true);
          falando.current = false;
          setTocando(false);
        };
        speechSynthesis.speak(u);
        adiantar();
      };

      esperando.current = false;
      const querida = vozQuerida(f);
      const v = vozNaturalEmUso(f);
      const chave = v ? chaveDoTrecho(idFaixa(f), v.id, i) : '';
      const quem = quemFalaOTrecho({
        querNatural: !!querida,
        pronta: !!v,
        audioPronto: urls.current.has(chave),
        vindoDoAparelho: motorRef.current === 'aparelho',
        temVozDoAparelho: typeof speechSynthesis !== 'undefined',
      });
      if (quem === 'esperar') {
        // Sem voz do aparelho: a leitura começa quando a voz natural ficar pronta.
        if (querida && estadoDaVoz(querida.id).estado === 'erro') {
          setErro(true);
          setCarregando(false);
          falando.current = false;
          setTocando(false);
          return;
        }
        esperando.current = true;
        setCarregando(true);
        return;
      }
      if (quem === 'aparelho' || !v) return pelaVozDoAparelho();
      definirMotor('natural');
      if (!urls.current.has(chave)) setCarregando(true);
      obter(f, i, v).then(
        ({ url }) => {
          if (ger !== geracao.current || !falando.current) return;
          const a = natural.current;
          if (!a) return pelaVozDoAparelho();
          setCarregando(false);
          chaveNoAr.current = chave;
          a.src = url;
          a.playbackRate = velRef.current;
          void a.play().catch(() => undefined);
          adiantar();
        },
        () => {
          // Motor ou modelo falhou: segue pela voz do aparelho, com aviso, sem travar o áudio.
          desistiu.current = true;
          setAviso('falhou');
          if (ger === geracao.current && falando.current) pelaVozDoAparelho();
        },
      );
    },
    [calar, anunciar, vozQuerida, vozNaturalEmUso, obter, adiantar, definirMotor],
  );

  // O <audio> da voz natural: quando um trecho acaba, vem o próximo.
  useEffect(() => {
    const a = new Audio();
    a.preload = 'auto';
    // A velocidade muda sem mudar o tom da voz (o Safari antigo usa o nome com prefixo).
    a.preservesPitch = true;
    (a as HTMLAudioElement & { webkitPreservesPitch?: boolean }).webkitPreservesPitch = true;
    natural.current = a;
    const aoFim = () => {
      if (!falando.current || !chaveNoAr.current) return;
      falarDe(indice.current + 1);
    };
    const aoErro = () => {
      if (!falando.current || !chaveNoAr.current || !a.src) return;
      desistiu.current = true;
      setAviso('falhou');
      falarDe(indice.current);
    };
    a.addEventListener('ended', aoFim);
    a.addEventListener('error', aoErro);
    void conferirVozes();
    // Voz trocada ou preparo concluído no meio da leitura: vale a partir do próximo trecho.
    const aoMudar = () => {
      const f = faixaRef.current;
      if (esperando.current && falando.current && f) {
        const q = vozQuerida(f);
        // A leitura estava esperando a voz natural: começa assim que ela fica pronta (ou avisa
        // que não deu; ou segue pela voz do aparelho, se a pessoa trocou).
        if (!q || vozNaturalPronta(q.id) || estadoDaVoz(q.id).estado === 'erro')
          return falarDe(indice.current);
      }
      adiantar();
    };
    const fimVoz = aoMudarVoz(aoMudar);
    const fimVozes = aoMudarVozesNaturais(aoMudar);
    const guardadosAgora = urls.current;
    return () => {
      a.removeEventListener('ended', aoFim);
      a.removeEventListener('error', aoErro);
      a.pause();
      fimVoz();
      fimVozes();
      guardadosAgora.forEach((u) => URL.revokeObjectURL(u));
    };
  }, [falarDe, adiantar, vozQuerida]);

  // App aberto e parado: prepara sozinha a voz natural do idioma, se a rede e o espaço permitirem.
  useEffect(() => prepararQuandoOcioso(), []);

  // ---------- eventos do MP3 e velocidade guardada
  useEffect(() => {
    const a = audio();
    const v = Number(ler(CHAVE_VEL));
    if ((VELOCIDADES as readonly number[]).includes(v)) {
      a.playbackRate = v;
      velRef.current = v;
      setVelocidade(v);
    }
    a.preservesPitch = true;
    let ultimo = 0;
    const guardar = () => {
      const f = faixaRef.current;
      if (!f?.url) return;
      const fim = a.duration && a.currentTime > a.duration - 5;
      gravar(chavePos(f), fim ? null : String(Math.floor(a.currentTime)));
    };
    const aoTempo = () => {
      if (!faixaRef.current?.url) return;
      setTempo(a.currentTime);
      if (Math.abs(a.currentTime - ultimo) >= 5) {
        ultimo = a.currentTime;
        guardar();
      }
    };
    const aoMeta = () => {
      const f = faixaRef.current;
      if (!f?.url) return;
      setDuracao(Number.isFinite(a.duration) ? a.duration : 0);
      const salvo = Number(ler(chavePos(f)));
      if (salvo > 0 && salvo < a.duration - 5) a.currentTime = salvo;
      setCarregando(false);
    };
    const eventos: [string, () => void][] = [
      ['timeupdate', aoTempo],
      ['loadedmetadata', aoMeta],
      ['play', () => faixaRef.current?.url && setTocando(true)],
      ['pause', () => faixaRef.current?.url && (setTocando(false), guardar())],
      ['ended', () => (setTocando(false), guardar())],
      ['waiting', () => setCarregando(true)],
      ['playing', () => setCarregando(false)],
      [
        'error',
        () => faixaRef.current?.url && (setErro(true), setCarregando(false), setTocando(false)),
      ],
    ];
    eventos.forEach(([e, f]) => a.addEventListener(e, f));
    return () => {
      eventos.forEach(([e, f]) => a.removeEventListener(e, f));
      if (typeof speechSynthesis !== 'undefined') speechSynthesis.cancel();
    };
  }, [audio]);

  const preparar = useCallback(
    (f: Faixa) => {
      const atual = faixaRef.current;
      if (atual && idFaixa(atual) === idFaixa(f)) {
        if (f.trechos && f.trechos !== atual.trechos) {
          // Mesma faixa com outro roteiro (o idioma do app mudou): os áudios prontos não servem.
          faixaRef.current = { ...atual, ...f };
          if ((f.idioma ?? 'pt') !== (atual.idioma ?? 'pt')) {
            chaveNoAr.current = '';
            setFaixa(faixaRef.current);
          }
          indice.current = Math.min(indice.current, Math.max(0, f.trechos.length - 1));
          setDuracao(f.trechos.length);
        }
        return;
      }
      const a = audio();
      a.pause();
      pararVoz();
      chaveNoAr.current = '';
      faixaRef.current = f;
      passagem.current.passo = 1;
      setFaixa(f);
      definirMotor(null);
      setErro(false);
      setTocando(false);
      const salvo = Number(ler(chavePos(f))) || 0;
      if (f.url) {
        setTempo(salvo);
        setDuracao(0);
        a.src = f.url;
        a.load();
      } else {
        a.removeAttribute('src');
        indice.current = Math.min(salvo, (f.trechos?.length ?? 1) - 1);
        setTempo(indice.current);
        setDuracao(f.trechos?.length ?? 0);
      }
    },
    [audio, pararVoz, definirMotor],
  );

  const destravar = useCallback(() => {
    ancora.current ??= criarAncora();
    void ancora.current.play().catch(() => undefined);
    const n = natural.current;
    if (n && n.paused && !chaveNoAr.current) {
      n.src = ancora.current.src;
      void n.play().catch(() => undefined);
    }
    // Uma fala vazia dentro do toque libera a voz do aparelho no iPhone.
    if (typeof speechSynthesis !== 'undefined' && !speechSynthesis.speaking)
      speechSynthesis.speak(new SpeechSynthesisUtterance(''));
  }, []);

  const tocar = useCallback(
    (f?: Faixa, inicio?: number) => {
      if (f) preparar(f);
      const atual = faixaRef.current;
      if (!atual) return;
      if (inicio !== undefined && !atual.url) indice.current = Math.max(0, inicio);
      setErro(false);
      if (atual.url) {
        const a = audio();
        setCarregando(a.readyState < 3);
        void a.play().catch(() => setCarregando(false));
        return;
      }
      // Voz: a âncora silenciosa começa no mesmo toque do usuário (exigência do iOS).
      ancora.current ??= criarAncora();
      void ancora.current.play().catch(() => undefined);
      setTocando(true);
      const n = natural.current;
      const v = vozNaturalEmUso(atual);
      // Pausado no meio de um trecho da voz natural: continua do ponto em que parou.
      if (
        n &&
        v &&
        inicio === undefined &&
        chaveNoAr.current === chaveDoTrecho(idFaixa(atual), v.id, indice.current) &&
        n.paused &&
        !n.ended &&
        n.currentTime > 0
      ) {
        falando.current = true;
        geracao.current++;
        n.playbackRate = velRef.current;
        void n.play().catch(() => undefined);
        adiantar();
        return;
      }
      // O <audio> da voz natural também precisa começar dentro do toque (iOS): toca um instante
      // de silêncio agora e recebe o trecho quando a síntese terminar. Vale também quando a voz
      // ainda está sendo preparada: ela entra no meio da leitura, sem outro toque.
      if (n && vozQuerida(atual) && n.paused) {
        chaveNoAr.current = '';
        n.src = ancora.current.src;
        void n.play().catch(() => undefined);
      }
      if (vozesConferidas()) {
        prepararSeFaltar(atual);
        falarDe(indice.current);
      } else {
        const ger = geracao.current;
        void conferirVozes().then(() => {
          if (ger !== geracao.current) return;
          prepararSeFaltar(atual);
          falarDe(indice.current);
        });
      }
    },
    [audio, preparar, falarDe, vozQuerida, vozNaturalEmUso, prepararSeFaltar, adiantar],
  );

  const pausar = useCallback(() => {
    if (faixaRef.current?.url) audio().pause();
    else {
      pararVoz();
      setTocando(false);
    }
  }, [audio, pararVoz]);

  const alternar = useCallback(() => {
    const emAndamento = faixaRef.current?.url ? !audio().paused : falando.current;
    if (emAndamento) pausar();
    else tocar();
  }, [audio, pausar, tocar]);

  const irPara = useCallback(
    (p: number) => {
      const f = faixaRef.current;
      if (!f) return;
      if (f.url) {
        const a = audio();
        const max = Number.isFinite(a.duration) ? a.duration : p;
        a.currentTime = Math.max(0, Math.min(max, p));
        setTempo(a.currentTime);
        return;
      }
      const i = Math.max(0, Math.min((f.trechos?.length ?? 1) - 1, Math.round(p)));
      indice.current = i;
      setTempo(i);
      gravar(chavePos(f), String(i));
      if (falando.current) falarDe(i);
    },
    [audio, falarDe],
  );

  const pular = useCallback(
    (n: number) => {
      if (faixaRef.current?.url) irPara(audio().currentTime + n);
      else irPara(indice.current + Math.sign(n));
    },
    [audio, irPara],
  );

  const definirVelocidade = useCallback(
    (v: number) => {
      if (!(VELOCIDADES as readonly number[]).includes(v)) return;
      velRef.current = v;
      audio().playbackRate = v;
      // Voz natural: muda na hora, sem mudar o tom (preservesPitch).
      if (natural.current) natural.current.playbackRate = v;
      setVelocidade(v);
      gravar(CHAVE_VEL, String(v));
      // Voz do aparelho: a velocidade só vale para uma fala nova, então repete o trecho.
      if (
        !faixaRef.current?.url &&
        falando.current &&
        typeof speechSynthesis !== 'undefined' &&
        (speechSynthesis.speaking || speechSynthesis.pending)
      )
        falarDe(indice.current);
    },
    [audio, falarDe],
  );

  const fechar = useCallback(() => {
    const a = audio();
    a.pause();
    a.removeAttribute('src');
    pararVoz();
    chaveNoAr.current = '';
    natural.current?.removeAttribute('src');
    descartar([...guardados.current.keys()]);
    faixaRef.current = null;
    setFaixa(null);
    definirMotor(null);
    setTocando(false);
    setCarregando(false);
    setTempo(0);
    setDuracao(0);
  }, [audio, pararVoz, descartar, definirMotor]);

  const abrirPainel = useCallback((f?: Faixa, inicio?: number) => {
    const alvo = f ?? faixaRef.current;
    if (!alvo) return;
    setPainel(inicio === undefined ? { faixa: alvo } : { faixa: alvo, inicio });
  }, []);
  const fecharPainel = useCallback(() => setPainel(null), []);
  const dispensarAviso = useCallback(() => setAviso(null), []);

  // Tela de bloqueio e fones (Media Session).
  useEffect(() => {
    if (!('mediaSession' in navigator) || !faixa) return;
    const ms = navigator.mediaSession;
    if (faixa.url)
      ms.metadata = new MediaMetadata({
        title: faixa.titulo,
        artist: 'Back to Base',
        album: 'A Bíblia em 1 ano',
        artwork: [{ src: '/icons/icone-512.png', sizes: '512x512', type: 'image/png' }],
      });
    const acoes: [MediaSessionAction, MediaSessionActionHandler][] = [
      ['play', () => tocar()],
      ['pause', pausar],
      ['seekbackward', () => pular(-15)],
      ['seekforward', () => pular(30)],
      ['previoustrack', () => pular(-1)],
      ['nexttrack', () => pular(1)],
    ];
    if (faixa.url) acoes.push(['seekto', (d) => d.seekTime !== undefined && irPara(d.seekTime)]);
    acoes.forEach(([a, h]) => {
      try {
        ms.setActionHandler(a, h);
      } catch {
        /* ação não suportada neste navegador */
      }
    });
    return () =>
      acoes.forEach(([a]) => {
        try {
          ms.setActionHandler(a, null);
        } catch {
          /* idem */
        }
      });
  }, [faixa, tocar, pausar, pular, irPara]);

  useEffect(() => {
    if ('mediaSession' in navigator)
      navigator.mediaSession.playbackState = tocando ? 'playing' : 'paused';
  }, [tocando]);

  const secao = faixa?.trechos?.[tempo]?.secao ?? '';
  const valor = useMemo<EstadoAudio>(
    () => ({
      faixa,
      modo,
      tocando,
      carregando,
      erro,
      tempo,
      duracao,
      secao,
      velocidade,
      motor,
      aviso,
      dispensarAviso,
      painel,
      abrirPainel,
      fecharPainel,
      tocar,
      destravar,
      pausar,
      alternar,
      pular,
      irPara,
      definirVelocidade,
      fechar,
    }),
    [
      faixa,
      modo,
      tocando,
      carregando,
      erro,
      tempo,
      duracao,
      secao,
      velocidade,
      motor,
      aviso,
      dispensarAviso,
      painel,
      abrirPainel,
      fecharPainel,
      tocar,
      destravar,
      pausar,
      alternar,
      pular,
      irPara,
      definirVelocidade,
      fechar,
    ],
  );
  return <Contexto.Provider value={valor}>{children}</Contexto.Provider>;
}

export function useAudio(): EstadoAudio {
  const c = useContext(Contexto);
  if (!c) throw new Error('useAudio fora do ProvedorAudio');
  return c;
}

/** 75 -> "1:15"; 3725 -> "1:02:05". */
export function formatarTempo(s: number): string {
  if (!Number.isFinite(s) || s < 0) s = 0;
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const seg = String(Math.floor(s % 60)).padStart(2, '0');
  return h ? `${h}:${String(m).padStart(2, '0')}:${seg}` : `${m}:${seg}`;
}
