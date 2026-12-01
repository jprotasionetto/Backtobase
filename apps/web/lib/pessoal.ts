'use client';

import type { MemorizarConta, OracaoConta } from '@back-to-base/api';

/**
 * Dados pessoais da área "Eu": diário de oração, anotações por versículo, versículos para
 * memorizar, salvos, destaques sem conta e passagens vistas recentemente.
 * Sempre ficam no aparelho (funciona sem conta). Com conta, anotações, memorizar e diário
 * também vão para o banco (tabelas privadas, RLS), e ao entrar os dois lados se juntam.
 * Tudo é privado: nada disso aparece para igreja, célula ou pastor.
 */

const EVENTO = 'bb-pessoal';

function ler<T>(chave: string, padrao: T): T {
  try {
    const v = localStorage.getItem(chave);
    return v ? (JSON.parse(v) as T) : padrao;
  } catch {
    return padrao;
  }
}
function gravar(chave: string, valor: unknown) {
  try {
    localStorage.setItem(chave, JSON.stringify(valor));
    window.dispatchEvent(new Event(EVENTO));
  } catch {
    /* sem armazenamento: não guarda */
  }
}
export const aoMudarPessoal = (f: () => void) => {
  window.addEventListener(EVENTO, f);
  window.addEventListener('storage', f);
  return () => {
    window.removeEventListener(EVENTO, f);
    window.removeEventListener('storage', f);
  };
};

/* ---------- conta: quando há sessão, as mudanças também vão para o banco */
let comConta = false;
export const definirConta = (v: boolean) => {
  comConta = v;
};
export async function naConta(
  f: (
    c: ReturnType<typeof import('./supabase').supabase>,
    api: typeof import('@back-to-base/api'),
  ) => Promise<void>,
) {
  if (!comConta) return;
  try {
    const [{ supabase }, api] = await Promise.all([
      import('./supabase'),
      import('@back-to-base/api'),
    ]);
    await f(supabase(), api);
  } catch {
    /* fica no aparelho; sobe na próxima sincronização */
  }
}

/* ---------- diário de oração */
export interface Oracao {
  id: string;
  em: string;
  texto: string;
  tipo: 'pedido' | 'agradecimento';
  /** Referência que inspirou a oração (ex.: "Salmos 23.1"). */
  ref?: string;
  /** Data em que a pessoa marcou "Deus respondeu". */
  respondidoEm?: string;
}
const DIARIO = 'bb-diario';
export const lerDiario = () =>
  ler<Oracao[]>(DIARIO, [])
    .map((o) => ({ ...o, tipo: o.tipo ?? 'pedido' }))
    .sort((a, b) => b.em.localeCompare(a.em));
const paraConta = (o: Oracao): OracaoConta => ({
  id: o.id,
  tipo: o.tipo,
  texto: o.texto,
  ref: o.ref ?? null,
  criado_em: o.em,
  respondido_em: o.respondidoEm ?? null,
});
export function guardarOracao(texto: string, ref?: string, tipo: Oracao['tipo'] = 'pedido') {
  const o: Oracao = {
    id: `${Date.now()}`,
    em: new Date().toISOString(),
    texto: texto.trim(),
    tipo,
    ...(ref ? { ref } : {}),
  };
  gravar(DIARIO, [o, ...lerDiario()]);
  void naConta((c, api) => api.salvarOracoes(c, [paraConta(o)]));
  return o;
}
export function marcarRespondida(id: string, respondida: boolean) {
  const l: Oracao[] = lerDiario().map((o) => {
    if (o.id !== id) return o;
    if (respondida) return { ...o, respondidoEm: new Date().toISOString() };
    const sem: Oracao = {
      id: o.id,
      em: o.em,
      texto: o.texto,
      tipo: o.tipo,
      ...(o.ref ? { ref: o.ref } : {}),
    };
    return sem;
  });
  gravar(DIARIO, l);
  const o = l.find((x) => x.id === id);
  if (o) void naConta((c, api) => api.salvarOracoes(c, [paraConta(o)]));
}
export function apagarOracao(id: string) {
  gravar(
    DIARIO,
    lerDiario().filter((o) => o.id !== id),
  );
  void naConta((c, api) => api.apagarOracaoConta(c, id));
}
/** O diário inteiro em texto, para a pessoa guardar. */
export function diarioEmTexto(): string {
  const data = new Intl.DateTimeFormat('pt-BR', { day: 'numeric', month: 'long', year: 'numeric' });
  const linhas = ['Diário de oração · Back to Base', ''];
  for (const o of lerDiario()) {
    linhas.push(
      `${data.format(new Date(o.em))} · ${o.tipo === 'agradecimento' ? 'Agradecimento' : 'Pedido'}${o.ref ? ` · ${o.ref}` : ''}`,
    );
    linhas.push(o.texto);
    if (o.respondidoEm) linhas.push(`Deus respondeu em ${data.format(new Date(o.respondidoEm))}.`);
    linhas.push('');
  }
  return linhas.join('\n');
}

/* ---------- anotações por versículo ("Gn.4.4" -> texto) */
const NOTAS = 'bb-notas-versiculos';
export const lerNotas = () => ler<Record<string, { texto: string; em: string }>>(NOTAS, {});
export function anotar(chave: string, texto: string) {
  const n = Object.fromEntries(Object.entries(lerNotas()).filter(([k]) => k !== chave));
  const t = texto.trim();
  const em = new Date().toISOString();
  if (t) n[chave] = { texto: t, em };
  gravar(NOTAS, n);
  void naConta((c, api) =>
    t ? api.salvarNotas(c, [{ chave, texto: t, atualizado_em: em }]) : api.apagarNota(c, chave),
  );
}

/* ---------- memorizar: revisão em cartões depois de 1, 3, 7 e 14 dias de cada acerto */
export const INTERVALOS = [1, 3, 7, 14];
export interface Memorizar {
  chave: string;
  referencia: string;
  texto: string;
  em: string;
  /** Acertos seguidos (0 = novo ou errou na última). */
  nivel: number;
  /** Quando volta para a revisão. */
  proxima: string;
}
const MEMO = 'bb-memorizar';
export const lerMemorizar = () =>
  ler<Memorizar[]>(MEMO, []).map((m) => ({
    ...m,
    nivel: m.nivel ?? 0,
    proxima: m.proxima ?? m.em,
  }));
const memoConta = (m: Memorizar): MemorizarConta => ({
  chave: m.chave,
  referencia: m.referencia,
  texto: m.texto,
  nivel: m.nivel,
  proxima: m.proxima,
  criado_em: m.em,
});
export function alternarMemorizar(m: Pick<Memorizar, 'chave' | 'referencia' | 'texto'>): boolean {
  const l = lerMemorizar();
  const tem = l.some((x) => x.chave === m.chave);
  const agora = new Date().toISOString();
  const novo: Memorizar = { ...m, em: agora, nivel: 0, proxima: agora };
  gravar(MEMO, tem ? l.filter((x) => x.chave !== m.chave) : [novo, ...l]);
  void naConta((c, api) =>
    tem ? api.apagarMemorizar(c, m.chave) : api.salvarMemorizar(c, [memoConta(novo)]),
  );
  return !tem;
}
/** Cartões a revisar agora. */
export const memorizarParaRevisar = (agora = new Date()) =>
  lerMemorizar()
    .filter((m) => new Date(m.proxima) <= agora)
    .sort((a, b) => a.proxima.localeCompare(b.proxima));
/** "Lembrei" sobe um nível (próxima em 1, 3, 7, 14 dias); "Ainda não" volta para amanhã. */
export function revisar(chave: string, lembrei: boolean) {
  const l = lerMemorizar().map((m) => {
    if (m.chave !== chave) return m;
    const nivel = lembrei ? m.nivel + 1 : 0;
    const dias = lembrei ? (INTERVALOS[Math.min(nivel, INTERVALOS.length) - 1] ?? 14) : 1;
    const proxima = new Date(Date.now() + dias * 86_400_000).toISOString();
    return { ...m, nivel, proxima };
  });
  gravar(MEMO, l);
  const m = l.find((x) => x.chave === chave);
  if (m) void naConta((c, api) => api.salvarMemorizar(c, [memoConta(m)]));
}

/* ---------- versículos salvos (sem login) */
const SALVOS = 'bb-salvos';
export const lerSalvos = () => ler<string[]>(SALVOS, []);
export function salvarReferencia(ref: string) {
  const l = lerSalvos();
  if (!l.includes(ref)) gravar(SALVOS, [ref, ...l]);
}

/* ---------- passagens vistas recentemente (ids da Passagem do dia) */
const RECENTES = 'bb-vistas-recentes';
export const lerRecentes = () => ler<string[]>(RECENTES, []);
export const registrarRecente = (id: string) =>
  gravar(RECENTES, [id, ...lerRecentes().filter((x) => x !== id)].slice(0, 8));

/* ---------- destaques sem conta ("Gn.4.4"); ao entrar, sobem para a conta como grifos */
const DESTAQUES = 'bb-destaques';
export const lerDestaquesLocais = () => ler<string[]>(DESTAQUES, []);
export function alternarDestaquesLocais(chaves: string[], ligar: boolean) {
  const atuais = new Set(lerDestaquesLocais());
  chaves.forEach((c) => (ligar ? atuais.add(c) : atuais.delete(c)));
  gravar(DESTAQUES, [...atuais]);
}
export const limparDestaquesLocais = () => gravar(DESTAQUES, []);

/**
 * Ao entrar (ou abrir o app com conta): junta o que está no aparelho com o que está no banco.
 * Anotações: vale a mais recente. Memorizar e diário: união pelos ids; o que só existe no
 * aparelho sobe. Apagar em um aparelho não apaga em outro que estava sem internet.
 */
export async function sincronizarPessoal() {
  const [{ supabase }, api] = await Promise.all([
    import('./supabase'),
    import('@back-to-base/api'),
  ]);
  const c = supabase();
  const remoto = await api.lerPessoal(c);

  const notas = lerNotas();
  for (const n of remoto.notas) {
    const local = notas[n.chave];
    if (!local || local.em < n.atualizado_em)
      notas[n.chave] = { texto: n.texto, em: n.atualizado_em };
  }
  gravar(NOTAS, notas);
  await api.salvarNotas(
    c,
    Object.entries(notas).map(([chave, n]) => ({ chave, texto: n.texto, atualizado_em: n.em })),
  );

  const memo = new Map(lerMemorizar().map((m) => [m.chave, m]));
  for (const m of remoto.memorizar)
    if (!memo.has(m.chave))
      memo.set(m.chave, {
        chave: m.chave,
        referencia: m.referencia,
        texto: m.texto,
        em: m.criado_em,
        nivel: m.nivel,
        proxima: m.proxima,
      });
  gravar(MEMO, [...memo.values()]);
  await api.salvarMemorizar(c, [...memo.values()].map(memoConta));

  const diario = new Map(lerDiario().map((o) => [o.id, o]));
  for (const o of remoto.diario) {
    const local = diario.get(o.id);
    diario.set(o.id, {
      id: o.id,
      em: o.criado_em,
      texto: o.texto,
      tipo: o.tipo,
      ...(o.ref ? { ref: o.ref } : {}),
      ...((local?.respondidoEm ?? o.respondido_em)
        ? { respondidoEm: (local?.respondidoEm ?? o.respondido_em) as string }
        : {}),
    });
  }
  gravar(DIARIO, [...diario.values()]);
  await api.salvarOracoes(c, [...diario.values()].map(paraConta));
}
