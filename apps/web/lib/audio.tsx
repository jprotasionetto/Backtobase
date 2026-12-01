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
import { criarAncora, escolherVoz, tomDaVoz, type Trecho } from './voz';

/** Uma faixa: MP3 publicado (url) ou leitura pela voz do aparelho (trechos). */
export interface Faixa {
  dia: number;
  titulo: string;
  url?: string;
  trechos?: Trecho[];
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
  /** inicio (voz): índice do trecho de onde começar. */
  tocar: (f?: Faixa, inicio?: number) => void;
  pausar: () => void;
  alternar: () => void;
  /** mp3: segundos. voz: só o sinal conta (trecho anterior ou seguinte). */
  pular: (n: number) => void;
  irPara: (posicao: number) => void;
  trocarVelocidade: () => void;
  fechar: () => void;
}

export const VELOCIDADES = [1, 1.5, 2] as const;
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
  const modo = faixa ? (faixa.url ? 'mp3' : 'voz') : null;

  const audio = useCallback(() => {
    if (!ref.current) {
      const a = new Audio();
      a.preload = 'metadata';
      ref.current = a;
    }
    return ref.current;
  }, []);

  // ---------- voz do aparelho
  const pararVoz = useCallback(() => {
    falando.current = false;
    if (typeof speechSynthesis !== 'undefined') speechSynthesis.cancel();
    ancora.current?.pause();
  }, []);

  const falarDe = useCallback((i: number) => {
    const f = faixaRef.current;
    const ts = f?.trechos;
    if (!f || !ts?.length) return;
    speechSynthesis.cancel();
    if (i >= ts.length) {
      falando.current = false;
      ancora.current?.pause();
      setTocando(false);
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
    const u = new SpeechSynthesisUtterance(t?.texto ?? '');
    u.lang = 'pt-BR';
    u.voice = escolherVoz();
    u.pitch = tomDaVoz();
    u.rate = velRef.current;
    u.onend = () => {
      if (falando.current && faixaRef.current === f && indice.current === i) falarDe(i + 1);
    };
    u.onerror = (e) => {
      if (e.error === 'interrupted' || e.error === 'canceled') return;
      setErro(true);
      falando.current = false;
      setTocando(false);
    };
    speechSynthesis.speak(u);
    if ('mediaSession' in navigator && t)
      navigator.mediaSession.metadata = new MediaMetadata({
        title: f.titulo,
        artist: 'Back to Base',
        album: t.secao,
        artwork: [{ src: '/icons/icone-512.png', sizes: '512x512', type: 'image/png' }],
      });
  }, []);

  // ---------- eventos do MP3 e velocidade guardada
  useEffect(() => {
    const a = audio();
    const v = Number(ler(CHAVE_VEL));
    if ((VELOCIDADES as readonly number[]).includes(v)) {
      a.playbackRate = v;
      velRef.current = v;
      setVelocidade(v);
    }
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
        if (f.trechos) faixaRef.current = { ...atual, trechos: f.trechos };
        return;
      }
      const a = audio();
      a.pause();
      pararVoz();
      faixaRef.current = f;
      setFaixa(f);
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
    [audio, pararVoz],
  );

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
      falarDe(indice.current);
    },
    [audio, preparar, falarDe],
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

  const trocarVelocidade = useCallback(() => {
    const i = VELOCIDADES.indexOf(velRef.current as (typeof VELOCIDADES)[number]);
    const v = VELOCIDADES[(i + 1) % VELOCIDADES.length] ?? 1;
    velRef.current = v;
    audio().playbackRate = v;
    setVelocidade(v);
    gravar(CHAVE_VEL, String(v));
    if (!faixaRef.current?.url && falando.current) falarDe(indice.current);
  }, [audio, falarDe]);

  const fechar = useCallback(() => {
    const a = audio();
    a.pause();
    a.removeAttribute('src');
    pararVoz();
    faixaRef.current = null;
    setFaixa(null);
    setTocando(false);
    setTempo(0);
    setDuracao(0);
  }, [audio, pararVoz]);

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
      tocar,
      pausar,
      alternar,
      pular,
      irPara,
      trocarVelocidade,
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
      tocar,
      pausar,
      alternar,
      pular,
      irPara,
      trocarVelocidade,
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
