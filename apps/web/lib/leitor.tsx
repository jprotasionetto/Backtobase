'use client';

import {
  desmarcarCapitulos,
  lerLidos,
  lerPerfil,
  marcarCapitulos,
  ouvirLidos,
  salvarPerfil,
  type Perfil,
  type PerfilEditavel,
} from '@back-to-base/api';
import {
  calcularSequencia,
  estadoLeitor,
  type EstadoLeitor,
  type Sequencia,
} from '@back-to-base/core';
import { FUSO_PADRAO } from '@back-to-base/data';
import type { Session } from '@supabase/supabase-js';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { useAviso } from '@/components/app/Avisos';
import { supabase } from './supabase';
import { aplicarTema, type Tema } from './tema';

interface ContextoLeitor {
  pronto: boolean;
  sessao: Session | null;
  perfil: Perfil | null;
  /** "Gn.1" -> lido_em */
  lidos: ReadonlyMap<string, string>;
  estado: EstadoLeitor | null;
  sequencia: Sequencia | null;
  online: boolean;
  erro: string | null;
  recarregar: () => Promise<void>;
  /** Marca ou desmarca (otimista: a tela muda na hora; se falhar, volta e avisa). */
  alternar: (ids: string[], marcar: boolean) => Promise<boolean>;
  atualizarPerfil: (m: PerfilEditavel) => Promise<void>;
  sair: () => Promise<void>;
}

const Ctx = createContext<ContextoLeitor | null>(null);
export function useLeitor(): ContextoLeitor {
  const c = useContext(Ctx);
  if (!c) throw new Error('useLeitor fora do ProvedorLeitor');
  return c;
}

const chaveCache = (id: string) => `bb-leitor-${id}`;
function lerCache(id: string): { perfil: Perfil | null; lidos: [string, string][] } | null {
  try {
    return JSON.parse(localStorage.getItem(chaveCache(id)) ?? 'null');
  } catch {
    return null;
  }
}
function gravarCache(id: string, perfil: Perfil | null, lidos: Map<string, string>) {
  try {
    localStorage.setItem(chaveCache(id), JSON.stringify({ perfil, lidos: [...lidos] }));
  } catch {
    /* sem espaço ou modo privado */
  }
}

export function aplicarPreferencias(p: Perfil | null) {
  if (!p) return;
  const tema: Tema = p.tema === 'escuro' ? 'escuro' : p.tema === 'auto' ? 'auto' : 'claro';
  aplicarTema(tema);
  document.documentElement.style.setProperty('--fs-read', `${p.fonte_leitura / 16}rem`);
  try {
    localStorage.setItem('bb-fonte', String(p.fonte_leitura));
  } catch {
    /* ok */
  }
}

export function ProvedorLeitor({ children }: { children: React.ReactNode }) {
  const avisar = useAviso();
  const [pronto, setPronto] = useState(false);
  const [sessao, setSessao] = useState<Session | null>(null);
  const [perfil, setPerfil] = useState<Perfil | null>(null);
  const [lidos, setLidos] = useState<Map<string, string>>(new Map());
  const [erro, setErro] = useState<string | null>(null);
  const [online, setOnline] = useState(true);
  const [agora, setAgora] = useState(() => new Date());
  const lidosRef = useRef(lidos);
  lidosRef.current = lidos;

  // Relógio: recalcula o "hoje" a cada minuto (virada do dia no fuso do leitor).
  useEffect(() => {
    const t = setInterval(() => setAgora(new Date()), 60_000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    const atualizar = () => setOnline(navigator.onLine);
    atualizar();
    window.addEventListener('online', atualizar);
    window.addEventListener('offline', atualizar);
    return () => {
      window.removeEventListener('online', atualizar);
      window.removeEventListener('offline', atualizar);
    };
  }, []);

  const carregar = useCallback(async (s: Session | null) => {
    setSessao(s);
    if (!s) {
      setPerfil(null);
      setLidos(new Map());
      setPronto(true);
      return;
    }
    // Primeiro o que está no aparelho (abre na hora, inclusive offline), depois o servidor.
    const cache = lerCache(s.user.id);
    if (cache) {
      setPerfil(cache.perfil);
      setLidos(new Map(cache.lidos));
      aplicarPreferencias(cache.perfil);
      setPronto(true);
    }
    try {
      const [p, l] = await Promise.all([lerPerfil(supabase()), lerLidos(supabase())]);
      setPerfil(p);
      setLidos(l);
      setErro(null);
      aplicarPreferencias(p);
      gravarCache(s.user.id, p, l);
    } catch (e) {
      if (!cache) setErro(e instanceof Error ? e.message : 'Não deu para carregar agora.');
    } finally {
      setPronto(true);
    }
  }, []);

  useEffect(() => {
    const sb = supabase();
    void sb.auth.getSession().then(({ data }) => carregar(data.session));
    const { data } = sb.auth.onAuthStateChange((evento, s) => {
      if (evento === 'SIGNED_IN' || evento === 'SIGNED_OUT' || evento === 'USER_UPDATED')
        void carregar(s);
      else setSessao(s);
    });
    return () => data.subscription.unsubscribe();
  }, [carregar]);

  // Tempo real: marcações feitas em outro aparelho.
  const userId = sessao?.user.id;
  useEffect(() => {
    if (!userId) return;
    return ouvirLidos(supabase(), userId, (m) => {
      setLidos((atual) => {
        const novo = new Map(atual);
        if (m.tipo === 'marcado') novo.set(m.id, m.lido_em ?? new Date().toISOString());
        else novo.delete(m.id);
        return novo;
      });
    });
  }, [userId]);

  useEffect(() => {
    if (userId && pronto) gravarCache(userId, perfil, lidos);
  }, [userId, pronto, perfil, lidos]);

  const alternar = useCallback(
    async (ids: string[], marcar: boolean) => {
      const antes = lidosRef.current;
      const depois = new Map(antes);
      const agoraIso = new Date().toISOString();
      for (const id of ids) {
        if (marcar) depois.set(id, antes.get(id) ?? agoraIso);
        else depois.delete(id);
      }
      setLidos(depois);
      try {
        if (marcar)
          await marcarCapitulos(
            supabase(),
            ids.filter((id) => !antes.has(id)),
          );
        else
          await desmarcarCapitulos(
            supabase(),
            ids.filter((id) => antes.has(id)),
          );
        return true;
      } catch (e) {
        setLidos(antes);
        avisar(
          e instanceof Error ? e.message : 'Não deu para salvar agora. Tente de novo.',
          'erro',
        );
        return false;
      }
    },
    [avisar],
  );

  const atualizarPerfil = useCallback(
    async (m: PerfilEditavel) => {
      const anterior = perfil;
      if (perfil) {
        const otimista = { ...perfil, ...m } as Perfil;
        setPerfil(otimista);
        aplicarPreferencias(otimista);
      }
      try {
        const p = await salvarPerfil(supabase(), m);
        setPerfil(p);
      } catch (e) {
        setPerfil(anterior);
        aplicarPreferencias(anterior);
        avisar(e instanceof Error ? e.message : 'Não deu para salvar.', 'erro');
        throw e;
      }
    },
    [perfil, avisar],
  );

  const sair = useCallback(async () => {
    if (userId) localStorage.removeItem(chaveCache(userId));
    await supabase().auth.signOut();
  }, [userId]);

  const fuso = perfil?.fuso ?? FUSO_PADRAO;
  const estado = useMemo(
    () =>
      perfil?.data_inicio
        ? estadoLeitor({
            lidos: new Set(lidos.keys()),
            dataInicio: perfil.data_inicio,
            fuso,
            agora,
          })
        : null,
    [lidos, perfil?.data_inicio, fuso, agora],
  );
  const sequencia = useMemo(
    () => (perfil ? calcularSequencia(lidos, fuso, agora) : null),
    [lidos, perfil, fuso, agora],
  );

  const valor: ContextoLeitor = {
    pronto,
    sessao,
    perfil,
    lidos,
    estado,
    sequencia,
    online,
    erro,
    recarregar: async () => carregar((await supabase().auth.getSession()).data.session),
    alternar,
    atualizarPerfil,
    sair,
  };
  return <Ctx.Provider value={valor}>{children}</Ctx.Provider>;
}
