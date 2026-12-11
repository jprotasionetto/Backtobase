'use client';

import {
  grifar,
  importarLidos,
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
import { lerOrigem } from './eventos';
import { aplicarTema, type Tema } from './tema';
import {
  definirConta,
  lerDestaquesLocais,
  limparDestaquesLocais,
  sincronizarPessoal,
} from './pessoal';

interface ContextoLeitor {
  pronto: boolean;
  /** Sem conta: progresso e preferências ficam no aparelho e vão para a conta ao entrar. */
  local: boolean;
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

// ---------------------------------------------------------------- modo sem login (no aparelho)
const CHAVE_LOCAL = 'bb-local';
interface DadosLocais {
  perfil: Partial<Perfil>;
  lidos: [string, string][];
}
function lerLocal(): DadosLocais {
  try {
    return JSON.parse(localStorage.getItem(CHAVE_LOCAL) ?? 'null') ?? { perfil: {}, lidos: [] };
  } catch {
    return { perfil: {}, lidos: [] };
  }
}
function gravarLocal(d: DadosLocais) {
  try {
    localStorage.setItem(CHAVE_LOCAL, JSON.stringify(d));
  } catch {
    /* sem espaço ou modo privado */
  }
}
function perfilLocal(p: Partial<Perfil>): Perfil {
  const agora = new Date().toISOString();
  return {
    id: 'local',
    nome: null,
    data_inicio: null,
    fuso: Intl.DateTimeFormat().resolvedOptions().timeZone || FUSO_PADRAO,
    hora_lembrete: '05:24:00',
    lembrete_ativo: false,
    tema: 'escuro',
    fonte_leitura: 21,
    criado_em: agora,
    atualizado_em: agora,
    ...p,
  } as Perfil;
}

export function aplicarPreferencias(p: Perfil | null) {
  if (!p) return;
  const tema: Tema = p.tema === 'claro' ? 'claro' : p.tema === 'auto' ? 'auto' : 'escuro';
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

  const carregar = useCallback(
    async (s: Session | null) => {
      setSessao(s);
      if (!s) {
        definirConta(false);
        const loc = lerLocal();
        const p = perfilLocal(loc.perfil);
        setPerfil(p);
        setLidos(new Map(loc.lidos));
        aplicarPreferencias(p);
        setErro(null);
        setPronto(true);
        return;
      }
      // Entrou na conta: leva o que foi feito no aparelho sem login.
      const loc = lerLocal();
      definirConta(true);
      // Campanha de onde a pessoa veio (só uma vez, sem travar a abertura).
      const origem = lerOrigem();
      if (origem && !localStorage.getItem('bb-origem-salva'))
        void lerPerfil(supabase())
          .then((a) => (a?.origem ? null : salvarPerfil(supabase(), { origem })))
          .then(() => localStorage.setItem('bb-origem-salva', '1'))
          .catch(() => {
            /* tenta de novo no próximo acesso */
          });
      // Anotações, memorizar e diário: junta aparelho e conta (sem travar a abertura).
      void import('./progresso-jornadas')
        .then((m) => m.sincronizarJornadas())
        .catch(() => {
          /* tenta de novo no próximo acesso */
        });
      void sincronizarPessoal().catch(() => {
        /* tenta de novo no próximo acesso */
      });
      // Salmo e Provérbio do dia marcados sem conta.
      void import('./leituras-avulsas')
        .then((m) => m.sincronizarAvulsas())
        .catch(() => {
          /* tenta de novo no próximo acesso */
        });
      // Destaques feitos sem conta sobem como grifos.
      const destaquesLocais = lerDestaquesLocais();
      if (destaquesLocais.length) {
        try {
          const porCapitulo = new Map<string, number[]>();
          for (const k of destaquesLocais) {
            const [ab = '', cap = '', v = ''] = k.split('.');
            porCapitulo.set(`${ab}.${cap}`, [
              ...(porCapitulo.get(`${ab}.${cap}`) ?? []),
              Number(v),
            ]);
          }
          for (const [c, vs] of porCapitulo) {
            const [ab = '', cap = ''] = c.split('.');
            await grifar(supabase(), ab, Number(cap), vs, 'laranja');
          }
          limparDestaquesLocais();
        } catch {
          /* tenta de novo no próximo acesso */
        }
      }
      if (loc.lidos.length || loc.perfil.data_inicio) {
        try {
          await importarLidos(supabase(), new Map(loc.lidos));
          const atual = await lerPerfil(supabase());
          const mudancas: PerfilEditavel = {};
          if (!atual?.data_inicio && loc.perfil.data_inicio)
            mudancas.data_inicio = loc.perfil.data_inicio;
          if (!atual?.nome && loc.perfil.nome) mudancas.nome = loc.perfil.nome;
          if (Object.keys(mudancas).length) await salvarPerfil(supabase(), mudancas);
          localStorage.removeItem(CHAVE_LOCAL);
          if (loc.lidos.length)
            avisar('Seu progresso deste aparelho foi guardado na sua conta.', 'sucesso');
        } catch {
          /* tenta de novo no próximo acesso; os dados locais continuam guardados */
        }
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
    },
    [avisar],
  );

  useEffect(() => {
    const sb = supabase();
    void sb.auth.getSession().then(({ data }) => carregar(data.session));
    const { data } = sb.auth.onAuthStateChange((evento, s) => {
      if (
        evento === 'SIGNED_IN' ||
        evento === 'SIGNED_OUT' ||
        evento === 'USER_UPDATED' ||
        // Quem chega pelo link de "esqueci a senha" também entra na conta.
        evento === 'PASSWORD_RECOVERY'
      )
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
      if (!sessao) {
        const loc = lerLocal();
        gravarLocal({ ...loc, lidos: [...depois] });
        return true;
      }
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
    [avisar, sessao],
  );

  const atualizarPerfil = useCallback(
    async (m: PerfilEditavel) => {
      const anterior = perfil;
      if (!sessao) {
        const loc = lerLocal();
        const p = perfilLocal({ ...loc.perfil, ...m });
        gravarLocal({ ...loc, perfil: { ...loc.perfil, ...m } as Partial<Perfil> });
        setPerfil(p);
        aplicarPreferencias(p);
        return;
      }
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
    [perfil, avisar, sessao],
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

  const recarregar = useCallback(
    async () => carregar((await supabase().auth.getSession()).data.session),
    [carregar],
  );
  // O mesmo objeto enquanto nada muda: quem usa o contexto não redesenha à toa.
  const valor = useMemo<ContextoLeitor>(
    () => ({
      pronto,
      local: !sessao,
      sessao,
      perfil,
      lidos,
      estado,
      sequencia,
      online,
      erro,
      recarregar,
      alternar,
      atualizarPerfil,
      sair,
    }),
    [
      pronto,
      sessao,
      perfil,
      lidos,
      estado,
      sequencia,
      online,
      erro,
      recarregar,
      alternar,
      atualizarPerfil,
      sair,
    ],
  );
  return <Ctx.Provider value={valor}>{children}</Ctx.Provider>;
}
