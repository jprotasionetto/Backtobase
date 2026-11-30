/** Busca de texto sem acentos, com destaque. Pura: roda num Web Worker ou no servidor. */

export interface VersiculoIndexado {
  ab: string;
  capitulo: number;
  versiculo: number;
  texto: string;
}

export interface ResultadoBusca extends VersiculoIndexado {
  /** Intervalos [início, fim) no texto ORIGINAL para destacar. */
  destaques: [number, number][];
}

/** Normaliza preservando o mapa de posições para o texto original. */
function normalizarComMapa(s: string): { norm: string; mapa: number[] } {
  let norm = '';
  const mapa: number[] = [];
  let i = 0;
  for (const ch of s) {
    const n = ch.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
    for (let k = 0; k < n.length; k++) mapa.push(i);
    norm += n;
    i += ch.length;
  }
  mapa.push(i);
  return { norm, mapa };
}

export function normalizarBusca(s: string): string {
  return s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/\s+/g, ' ').trim();
}

export function buscarTexto(
  indice: readonly VersiculoIndexado[],
  consulta: string,
  limite = 60,
): { total: number; resultados: ResultadoBusca[] } {
  const q = normalizarBusca(consulta);
  if (q.length < 2) return { total: 0, resultados: [] };
  let total = 0;
  const resultados: ResultadoBusca[] = [];
  for (const v of indice) {
    const { norm, mapa } = normalizarComMapa(v.texto);
    let pos = norm.indexOf(q);
    if (pos < 0) continue;
    total++;
    if (resultados.length >= limite) continue;
    const destaques: [number, number][] = [];
    while (pos >= 0) {
      destaques.push([mapa[pos] ?? 0, mapa[pos + q.length] ?? v.texto.length]);
      pos = norm.indexOf(q, pos + q.length);
    }
    resultados.push({ ...v, destaques });
  }
  return { total, resultados };
}
