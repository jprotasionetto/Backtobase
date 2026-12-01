/**
 * pnpm import:pessoas
 *
 * Pessoas e lugares da Bíblia, de duas fontes que se completam (por isso um script só):
 *  - TIPNR, do STEPBible Data (CC BY 4.0): cada pessoa e cada lugar separados, com todas as
 *    referências e, para pessoas, pais, irmãos, cônjuges e filhos.
 *  - Bible Geocoding Data, da OpenBible.info (CC BY 4.0): coordenadas e grau de confiança
 *    de cada identificação. https://github.com/openbibleinfo/Bible-Geocoding-Data
 * NÃO usa Theographic (CC BY-SA).
 *
 * Os nomes do TIPNR vêm em inglês (ESV). O nome em português é achado no próprio texto
 * BLIVRE: a palavra com inicial maiúscula mais frequente nos versículos em que a pessoa ou o
 * lugar aparece e que é parecida com o nome inglês. Nomes muito diferentes (James/Tiago)
 * vêm de conteudo/easton-principais.json. Tudo isso é automático: `revisado: false`.
 * As descrições curtas (@Short) do TIPNR estão em inglês e também aguardam tradução.
 *
 * Saída em apps/web/public/dados/enciclopedia/:
 *   pessoas/indice.json   [[id, nome, nomePt, resumoCurto, nRefs, tipo], ...]
 *   pessoas/{letra}.json  { id: Pessoa }
 *   lugares/indice.json   [[id, nome, nomePt, resumoCurto, nRefs, lat, lon, confianca], ...]
 *   lugares/{letra}.json  { id: Lugar }
 * Referências: "livro.cap.v" (livro = índice 0 a 65), só as que existem no texto BLIVRE.
 */
import { readFileSync } from 'node:fs';
import {
  baixar,
  blivre,
  distancia,
  existeVersiculo,
  gravar,
  idxStep,
  kb,
  lerConteudo,
  LIVROS,
  registrarFonte,
  semAcento,
  slug,
} from './_comum.ts';
import { COMMIT_STEP } from './commits.ts';

const COMMIT_GEO = '7eb18a5ee62f27b9b93bd6689ea272d76dd23b8f';
const URL_TIPNR = `https://raw.githubusercontent.com/STEPBible/STEPBible-Data/${COMMIT_STEP}/Proper%20Nouns/${encodeURIComponent('TIPNR - Translators Individualised Proper Names with all References - STEPBible.org CC BY.txt')}`;
const URL_GEO = `https://raw.githubusercontent.com/openbibleinfo/Bible-Geocoding-Data/${COMMIT_GEO}/data/ancient.jsonl`;
/** Pontuação (0 a 1000) a partir da qual a identificação é "local provável". */
const LIMIAR_PROVAVEL = 500;

interface Base {
  /** Nome em inglês (ESV), como no TIPNR. */
  n: string;
  /** Nome em português achado no texto BLIVRE (automático, em revisão). */
  pt?: string;
  /** Strong unificado. */
  s: string;
  /** Outros nomes (inglês). */
  nomes?: string[];
  /** Resumo de uma frase, em inglês (TIPNR @Short). */
  en?: string;
  refs: string[];
}
interface Pessoa extends Base {
  tp: 'homem' | 'mulher' | 'grupo';
  /** Descrição do TIPNR em inglês ("Man living at the time of the Patriarchs"). */
  d?: string;
  tribo?: string;
  pai?: string;
  mae?: string;
  ir?: string[];
  cj?: string[];
  fi?: string[];
}
interface Lugar extends Base {
  area?: string;
  lat?: number;
  lon?: number;
  /** provavel ou incerto (Bible Geocoding Data). */
  conf?: 'provavel' | 'incerto';
  /** Identificação moderna mais votada. */
  mod?: string;
}

const chaveDe = (unificado: string) =>
  /^(.+?@(?:LXX)?[1-3]?[A-Za-z]{2,3}\.\d+\.\d+)/.exec(unificado.trim())?.[1] ?? '';
const idDe = (unificado: string) => slug(chaveDe(unificado));

function refs(texto: string): string[] {
  const out = new Set<string>();
  for (const m of texto.matchAll(/(LXX)?([1-3]?[A-Za-z]{2,3})\.(\d+)\.(\d+)/g)) {
    if (m[1]) continue;
    const l = idxStep.get(m[2] ?? '');
    if (l === undefined) continue;
    const c = Number(m[3]);
    const v = Number(m[4]);
    if (existeVersiculo(l, c, v)) out.add(`${l}.${c}.${v}`);
  }
  return [...out];
}
const ordemRef = (a: string, b: string) => {
  const x = a.split('.').map(Number);
  const y = b.split('.').map(Number);
  return (x[0] ?? 0) - (y[0] ?? 0) || (x[1] ?? 0) - (y[1] ?? 0) || (x[2] ?? 0) - (y[2] ?? 0);
};
const lista = (s: string | undefined) =>
  (s ?? '')
    .split(/,\s*/)
    .map((x) => x.trim())
    .filter((x) => x.includes('@'));

// ---------- nomes em português ----------
const principais = lerConteudo<{
  pessoas: Record<string, string>;
  lugares: Record<string, string>;
}>('easton-principais.json');
const manual = new Map<string, string>();
for (const [en, pt] of [
  ...Object.entries(principais.pessoas),
  ...Object.entries(principais.lugares),
])
  if (!en.includes(',') && !en.includes(' ')) manual.set(en, pt);

const texto = blivre();
/** Nomes compostos frequentes, que o texto não resolve sozinho. */
const COMPOSTOS: Record<string, string> = {
  'Olives Mount': 'Monte das Oliveiras',
  'Red Sea': 'Mar Vermelho',
  'Salt Sea': 'Mar Morto',
  'Galilee Sea': 'Mar da Galileia',
  'Holy Place': 'Lugar Santo',
  'Most Holy Place': 'Lugar Santíssimo',
};
function nomePt(en: string, referencias: string[]): string | undefined {
  const fixo = manual.get(en) ?? COMPOSTOS[en];
  if (fixo) return fixo;
  const monte = /^(\S+) Mount$/.exec(en)?.[1];
  if (monte) return `Monte ${nomePt(monte, referencias) ?? monte}`;
  if (/[\s]/.test(en) || en.length < 2) return undefined;
  const alvo = semAcento(en).replace(/[^a-z]/g, '');
  const amostra = referencias.slice(0, 40);
  if (!amostra.length) return undefined;
  const conta = new Map<string, number>();
  for (const r of amostra) {
    const [l = 0, c = 0, v = 0] = r.split('.').map(Number);
    const verso = texto[LIVROS[l]?.ab ?? '']?.[c - 1]?.[v - 1] ?? '';
    for (const p of new Set(verso.match(/\p{Lu}\p{Ll}+(?:-\p{Lu}\p{Ll}+)*/gu) ?? []))
      conta.set(p, (conta.get(p) ?? 0) + 1);
  }
  let melhor: string | undefined;
  let nota = 0;
  for (const [palavra, n] of conta) {
    const cand = semAcento(palavra).replace(/[^a-z]/g, '');
    const sim = 1 - distancia(alvo, cand) / Math.max(alvo.length, cand.length);
    const freq = n / amostra.length;
    if (sim < 0.5 || cand[0] !== alvo[0] || freq < 0.5) continue;
    const s = sim * freq;
    if (s > nota) {
      nota = s;
      melhor = palavra;
    }
  }
  return melhor;
}

// ---------- Bible Geocoding Data ----------
interface Ancient {
  friendly_id: string;
  linked_data?: Record<string, { id?: string }>;
  identifications?: {
    description?: string;
    score?: { time_total?: number };
    resolutions?: { lonlat?: string }[];
  }[];
}
const geoPorTipnr = new Map<string, Ancient>();
const geoPorNome = new Map<string, Ancient>();
let lugaresGeo = 0;
for (const linha of readFileSync(
  baixar(URL_GEO, `ancient-${COMMIT_GEO.slice(0, 7)}.jsonl`),
  'utf8',
).split('\n')) {
  if (!linha.trim()) continue;
  const a = JSON.parse(linha) as Ancient;
  lugaresGeo++;
  geoPorNome.set(a.friendly_id, a);
  for (const v of Object.values(a.linked_data ?? {}))
    if (typeof v.id === 'string' && v.id.includes('@')) geoPorTipnr.set(v.id, a);
}

function coordenadas(a: Ancient): Pick<Lugar, 'lat' | 'lon' | 'conf' | 'mod'> {
  const ids = [...(a.identifications ?? [])].sort(
    (x, y) => (y.score?.time_total ?? 0) - (x.score?.time_total ?? 0),
  );
  for (const i of ids) {
    const [lon, lat] = (i.resolutions?.[0]?.lonlat ?? '').split(',').map(Number);
    if (lon === undefined || lat === undefined || Number.isNaN(lon) || Number.isNaN(lat)) continue;
    const mod = (i.description ?? '').replace(/<[^>]+>/g, '').trim();
    return {
      lat: Math.round(lat * 1e5) / 1e5,
      lon: Math.round(lon * 1e5) / 1e5,
      conf: (i.score?.time_total ?? 0) >= LIMIAR_PROVAVEL ? 'provavel' : 'incerto',
      ...(mod ? { mod } : {}),
    };
  }
  return {};
}

// ---------- TIPNR ----------
const bruto = readFileSync(
  baixar(URL_TIPNR, `TIPNR-${COMMIT_STEP.slice(0, 7)}.txt`),
  'utf8',
).replace(/\r/g, '');
const pessoas = new Map<string, Pessoa>();
const lugares = new Map<string, Lugar>();
const brutoRel = new Map<string, { pais: string; ir: string; cj: string; fi: string }>();
let outros = 0;
let comCoordenada = 0;
let provaveis = 0;

for (const registro of bruto.split(/\n\$=+ ?/).slice(1)) {
  const linhas = registro.split('\n');
  const tipo = (linhas[0] ?? '').split('\t')[0]?.trim() ?? '';
  const cab = (linhas[1] ?? '').split('\t');
  const m = /^(.+?)@(.+?)=([HG]\d{4,5}[A-Za-z]?)/.exec(cab[0] ?? '');
  if (!m) continue;
  const id = idDe(cab[0] ?? '');
  const nome = (m[1] ?? '').replace(/_/g, ' ').trim();
  const todas = new Set<string>();
  const doNome: string[] = [];
  const nomes = new Set<string>();
  let en = '';
  for (const l of linhas.slice(2)) {
    if (l.startsWith('@Short='))
      en = l
        .slice(7)
        .replace(/<[^>]+>/g, '')
        .replace(/\s*\(Multiple references.*$/i, '')
        .trim();
    if (!l.startsWith('–') || l.startsWith('– Total')) continue;
    const c = l.split('\t');
    const achadas = refs(c.slice(4).join(' '));
    achadas.forEach((r) => todas.add(r));
    const unico = c[1] ?? '';
    if (!unico.includes('|')) doNome.push(...achadas);
    else {
      const alt = unico.split('|')[0]?.replace(/_/g, ' ').trim();
      if (alt && alt !== nome) nomes.add(alt);
    }
  }
  const referencias = [...todas].sort(ordemRef);
  const pt = nomePt(nome, doNome.length ? doNome : referencias);
  const base: Base = {
    n: nome,
    ...(pt && pt !== nome ? { pt } : {}),
    s: m[3] ?? '',
    ...(nomes.size ? { nomes: [...nomes] } : {}),
    ...(en ? { en } : {}),
    refs: referencias,
  };
  if (tipo.startsWith('PERSON')) {
    const t = (cab[8] ?? '').trim();
    const [pai = '', mae = ''] = (cab[2] ?? '').split('+').map((x) => x.trim());
    const d = (cab[1] ?? '').trim();
    const tribo = (cab[6] ?? '').trim();
    pessoas.set(id, {
      ...base,
      tp: t === 'Female' ? 'mulher' : t === 'Group' ? 'grupo' : 'homem',
      ...(d ? { d } : {}),
      ...(tribo && tribo !== '>' ? { tribo } : {}),
      ...(pai.includes('@') ? { pai: idDe(pai) } : {}),
      ...(mae.includes('@') ? { mae: idDe(mae) } : {}),
    });
    brutoRel.set(id, { pais: '', ir: cab[3] ?? '', cj: cab[4] ?? '', fi: cab[5] ?? '' });
  } else if (tipo.startsWith('PLACE')) {
    const area = (cab[6] ?? '').trim();
    const nomeOpenBible = (cab[1] ?? '').split('=')[0]?.replace(/_/g, ' ').trim() ?? '';
    const geo =
      geoPorNome.get(nomeOpenBible) ??
      geoPorTipnr.get(chaveDe(cab[0] ?? '')) ??
      geoPorNome.get(nome);
    const coord = geo ? coordenadas(geo) : {};
    if (coord.lat !== undefined) comCoordenada++;
    if (coord.conf === 'provavel') provaveis++;
    lugares.set(id, { ...base, ...(area && area !== '>' ? { area } : {}), ...coord });
  } else outros++;
}

// Parentescos: só ligações para pessoas que existem.
for (const [id, p] of pessoas) {
  const r = brutoRel.get(id);
  const ligar = (s: string) =>
    [...new Set(lista(s).map(idDe))].filter((x) => x !== id && pessoas.has(x));
  if (p.pai && !pessoas.has(p.pai)) delete p.pai;
  if (p.mae && !pessoas.has(p.mae)) delete p.mae;
  if (!r) continue;
  const ir = ligar(r.ir);
  const cj = ligar(r.cj);
  const fi = ligar(r.fi);
  if (ir.length) p.ir = ir;
  if (cj.length) p.cj = cj;
  if (fi.length) p.fi = fi;
}

const curto = (s: string | undefined) => {
  if (!s || s.length <= 140) return s ?? '';
  return `${s.slice(0, 137).replace(/\s+\S*$/, '')}...`;
};

function fatiar<T extends Base>(mapa: Map<string, T>, pasta: string): number {
  const porLetra = new Map<string, Record<string, T>>();
  for (const [id, v] of mapa) {
    const letra = /^[a-z]/.test(id) ? (id[0] ?? '0') : '0';
    let m = porLetra.get(letra);
    if (!m) porLetra.set(letra, (m = {}));
    m[id] = v;
  }
  let b = 0;
  for (const [letra, m] of porLetra) b += gravar(`enciclopedia/${pasta}/${letra}.json`, m);
  return b;
}

let bytes = fatiar(pessoas, 'pessoas') + fatiar(lugares, 'lugares');
bytes += gravar(
  'enciclopedia/pessoas/indice.json',
  [...pessoas].map(([id, p]) => [id, p.n, p.pt ?? null, curto(p.en), p.refs.length, p.tp]),
);
bytes += gravar(
  'enciclopedia/lugares/indice.json',
  [...lugares].map(([id, l]) => [
    id,
    l.n,
    l.pt ?? null,
    curto(l.en),
    l.refs.length,
    l.lat ?? null,
    l.lon ?? null,
    l.conf ?? null,
  ]),
);

const comPt = (m: Map<string, Base>) => [...m.values()].filter((x) => x.pt).length;
const ligacoes = [...pessoas.values()].reduce(
  (n, p) =>
    n +
    (p.pai ? 1 : 0) +
    (p.mae ? 1 : 0) +
    (p.ir?.length ?? 0) +
    (p.cj?.length ?? 0) +
    (p.fi?.length ?? 0),
  0,
);
const refsPessoas = [...pessoas.values()].reduce((n, p) => n + p.refs.length, 0);
const refsLugares = [...lugares.values()].reduce((n, p) => n + p.refs.length, 0);

registrarFonte({
  id: 'stepbible-tipnr',
  nome: 'STEPBible Data · TIPNR (pessoas e lugares)',
  url: 'https://github.com/STEPBible/STEPBible-Data',
  licenca: 'CC BY 4.0',
  atribuicao: 'STEPBible.org, com base em trabalho da Tyndale House, Cambridge, CC BY 4.0',
  commit: COMMIT_STEP,
  uso: `Enciclopédia: ${pessoas.size} pessoas e grupos (${refsPessoas} referências, ${ligacoes} ligações de parentesco) e ${lugares.size} lugares (${refsLugares} referências).`,
  ordem: 31,
});
registrarFonte({
  id: 'openbible-geocoding',
  nome: 'OpenBible.info · Bible Geocoding Data',
  url: 'https://github.com/openbibleinfo/Bible-Geocoding-Data',
  licenca: 'CC BY 4.0',
  atribuicao: 'Coordenadas dos lugares: OpenBible.info (Bible Geocoding Data), CC BY 4.0',
  commit: COMMIT_GEO,
  uso: `Enciclopédia: coordenadas e grau de confiança de ${comCoordenada} lugares (${provaveis} como local provável, ${comCoordenada - provaveis} como local incerto).`,
  ordem: 21,
});

console.log(
  `Pessoas: ${pessoas.size} (${comPt(pessoas)} com nome em português), ${refsPessoas} referências, ${ligacoes} parentescos.`,
);
console.log(
  `Lugares: ${lugares.size} (${comPt(lugares)} com nome em português), ${refsLugares} referências; com coordenada ${comCoordenada} (provável ${provaveis}); geocoding tem ${lugaresGeo} lugares.`,
);
console.log(
  `Registros de outros tipos (meses, títulos, divindades) ignorados: ${outros}. Total gravado: ${kb(bytes)}.`,
);
