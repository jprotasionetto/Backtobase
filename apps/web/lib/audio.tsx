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

export interface Faixa {
  dia: number;
  url: string;
  titulo: string;
}

interface EstadoAudio {
  faixa: Faixa | null;
  tocando: boolean;
  carregando: boolean;
  erro: boolean;
  tempo: number;
  duracao: number;
  velocidade: number;
  /** Prepara a faixa (sem tocar). Se já for a atual, não faz nada. */
  preparar: (f: Faixa) => void;
  tocar: (f?: Faixa) => void;
  pausar: () => void;
  alternar: () => void;
  pular: (segundos: number) => void;
  irPara: (segundos: number) => void;
  trocarVelocidade: () => void;
  fechar: () => void;
}

export const VELOCIDADES = [0.75, 1, 1.25, 1.5, 2] as const;
const CHAVE_VEL = 'bb-audio-vel';
const chavePos = (dia: number) => `bb-audio-pos-${dia}`;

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

/** Um único elemento de áudio para o app inteiro: continua tocando ao trocar de tela. */
export function ProvedorAudio({ children }: { children: React.ReactNode }) {
  const ref = useRef<HTMLAudioElement | null>(null);
  const [faixa, setFaixa] = useState<Faixa | null>(null);
  const faixaRef = useRef<Faixa | null>(null);
  const [tocando, setTocando] = useState(false);
  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState(false);
  const [tempo, setTempo] = useState(0);
  const [duracao, setDuracao] = useState(0);
  const [velocidade, setVelocidade] = useState(1);

  const audio = useCallback(() => {
    if (!ref.current) {
      const a = new Audio();
      a.preload = 'metadata';
      ref.current = a;
    }
    return ref.current;
  }, []);

  // Eventos do elemento e posição lembrada por dia.
  useEffect(() => {
    const a = audio();
    const v = Number(ler(CHAVE_VEL));
    if ((VELOCIDADES as readonly number[]).includes(v)) {
      a.playbackRate = v;
      setVelocidade(v);
    }
    let ultimoGravado = 0;
    const guardar = () => {
      const f = faixaRef.current;
      if (!f) return;
      const fim = a.duration && a.currentTime > a.duration - 5;
      gravar(chavePos(f.dia), fim ? null : String(Math.floor(a.currentTime)));
    };
    const aoTempo = () => {
      setTempo(a.currentTime);
      if (Math.abs(a.currentTime - ultimoGravado) >= 5) {
        ultimoGravado = a.currentTime;
        guardar();
      }
    };
    const aoMeta = () => {
      setDuracao(Number.isFinite(a.duration) ? a.duration : 0);
      const f = faixaRef.current;
      const salvo = f ? Number(ler(chavePos(f.dia))) : 0;
      if (salvo > 0 && salvo < a.duration - 5) a.currentTime = salvo;
      setCarregando(false);
    };
    const eventos: [string, () => void][] = [
      ['timeupdate', aoTempo],
      ['loadedmetadata', aoMeta],
      ['durationchange', () => setDuracao(Number.isFinite(a.duration) ? a.duration : 0)],
      ['play', () => setTocando(true)],
      ['pause', () => (setTocando(false), guardar())],
      ['ended', () => (setTocando(false), guardar())],
      ['waiting', () => setCarregando(true)],
      ['playing', () => setCarregando(false)],
      ['error', () => (setErro(true), setCarregando(false), setTocando(false))],
    ];
    eventos.forEach(([e, f]) => a.addEventListener(e, f));
    return () => eventos.forEach(([e, f]) => a.removeEventListener(e, f));
  }, [audio]);

  const preparar = useCallback(
    (f: Faixa) => {
      if (faixaRef.current?.url === f.url) return;
      const a = audio();
      a.pause();
      faixaRef.current = f;
      setFaixa(f);
      setErro(false);
      setTempo(Number(ler(chavePos(f.dia))) || 0);
      setDuracao(0);
      a.src = f.url;
      a.load();
    },
    [audio],
  );

  const tocar = useCallback(
    (f?: Faixa) => {
      if (f) preparar(f);
      const a = audio();
      if (!a.src) return;
      setErro(false);
      setCarregando(a.readyState < 3);
      void a.play().catch(() => setCarregando(false));
    },
    [audio, preparar],
  );
  const pausar = useCallback(() => audio().pause(), [audio]);
  const alternar = useCallback(() => (audio().paused ? tocar() : pausar()), [audio, tocar, pausar]);
  const irPara = useCallback(
    (s: number) => {
      const a = audio();
      const max = Number.isFinite(a.duration) ? a.duration : s;
      a.currentTime = Math.max(0, Math.min(max, s));
      setTempo(a.currentTime);
    },
    [audio],
  );
  const pular = useCallback((s: number) => irPara(audio().currentTime + s), [audio, irPara]);
  const trocarVelocidade = useCallback(() => {
    const a = audio();
    const i = VELOCIDADES.indexOf(a.playbackRate as (typeof VELOCIDADES)[number]);
    const v = VELOCIDADES[(i + 1) % VELOCIDADES.length] ?? 1;
    a.playbackRate = v;
    setVelocidade(v);
    gravar(CHAVE_VEL, String(v));
  }, [audio]);
  const fechar = useCallback(() => {
    const a = audio();
    a.pause();
    a.removeAttribute('src');
    a.load();
    faixaRef.current = null;
    setFaixa(null);
    setTempo(0);
    setDuracao(0);
  }, [audio]);

  // Tela de bloqueio e fones (Media Session).
  useEffect(() => {
    if (!('mediaSession' in navigator) || !faixa) return;
    navigator.mediaSession.metadata = new MediaMetadata({
      title: faixa.titulo,
      artist: 'Back to Base',
      album: 'A Bíblia em 1 ano',
      artwork: [{ src: '/icons/icone-512.png', sizes: '512x512', type: 'image/png' }],
    });
    const ms = navigator.mediaSession;
    ms.setActionHandler('play', () => tocar());
    ms.setActionHandler('pause', pausar);
    ms.setActionHandler('seekbackward', () => pular(-15));
    ms.setActionHandler('seekforward', () => pular(30));
    ms.setActionHandler('seekto', (d) => d.seekTime !== undefined && irPara(d.seekTime));
    return () => {
      (['play', 'pause', 'seekbackward', 'seekforward', 'seekto'] as const).forEach((a) =>
        ms.setActionHandler(a, null),
      );
    };
  }, [faixa, tocar, pausar, pular, irPara]);

  const valor = useMemo<EstadoAudio>(
    () => ({
      faixa,
      tocando,
      carregando,
      erro,
      tempo,
      duracao,
      velocidade,
      preparar,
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
      tocando,
      carregando,
      erro,
      tempo,
      duracao,
      velocidade,
      preparar,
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
