/**
 * Utilidades dos scripts de importação da Etapa 7 (Busca, Dicionário e Enciclopédia).
 *
 * Regras:
 *  - todo dado externo vem de um endereço com COMMIT FIXO (ou, quando a fonte não tem
 *    repositório, de um arquivo com data e sha256 anotados), nunca em tempo real pelo app;
 *  - o arquivo bruto fica só na pasta temporária (fora do repositório);
 *  - o que entra no repositório são os JSON enxutos em apps/web/public/dados/, fatiados
 *    para carregar sob demanda e funcionar sem internet (o service worker guarda);
 *  - cada script registra a sua fonte em apps/web/public/dados/fontes.json, que alimenta
 *    a página Créditos e licenças e a tabela `fontes` (pnpm import:fontes gera a migração).
 */
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const aqui = dirname(fileURLToPath(import.meta.url));
export const RAIZ = join(aqui, '..', '..');
export const DADOS = join(RAIZ, 'apps', 'web', 'public', 'dados');
export const CONTEUDO = join(aqui, 'conteudo');
const BRUTOS = process.env.BTB_IMPORT_CACHE ?? join(tmpdir(), 'btb-import');

export interface Livro {
  ab: string;
  nome: string;
  caps: number;
  usfm: string;
}

const livrosJson = JSON.parse(
  readFileSync(join(RAIZ, 'packages', 'data', 'raw', 'livros.json'), 'utf8'),
) as { antigo: Livro[]; novo: Livro[] };
/** Os 66 livros na ordem do cânon (índice 0 = Gênesis, 65 = Apocalipse). */
export const LIVROS: Livro[] = [...livrosJson.antigo, ...livrosJson.novo];

/** Códigos OSIS (OpenBible.info) na ordem do cânon. */
export const OSIS =
  'Gen Exod Lev Num Deut Josh Judg Ruth 1Sam 2Sam 1Kgs 2Kgs 1Chr 2Chr Ezra Neh Esth Job Ps Prov Eccl Song Isa Jer Lam Ezek Dan Hos Joel Amos Obad Jonah Mic Nah Hab Zeph Hag Zech Mal Matt Mark Luke John Acts Rom 1Cor 2Cor Gal Eph Phil Col 1Thess 2Thess 1Tim 2Tim Titus Phlm Heb Jas 1Pet 2Pet 1John 2John 3John Jude Rev'.split(
    ' ',
  );
/** Códigos de livro do STEPBible na ordem do cânon. */
export const STEP =
  'Gen Exo Lev Num Deu Jos Jdg Rut 1Sa 2Sa 1Ki 2Ki 1Ch 2Ch Ezr Neh Est Job Psa Pro Ecc Sng Isa Jer Lam Ezk Dan Hos Jol Amo Oba Jon Mic Nam Hab Zep Hag Zec Mal Mat Mrk Luk Jhn Act Rom 1Co 2Co Gal Eph Php Col 1Th 2Th 1Ti 2Ti Tit Phm Heb Jas 1Pe 2Pe 1Jn 2Jn 3Jn Jud Rev'.split(
    ' ',
  );
export const idxOsis = new Map(OSIS.map((c, i) => [c, i]));
export const idxStep = new Map(STEP.map((c, i) => [c, i]));

let biblia: Record<string, string[][]> | null = null;
/** Texto BLIVRE completo: abreviação do app -> capítulos -> versículos. */
export function blivre(): Record<string, string[][]> {
  biblia ??= JSON.parse(
    readFileSync(join(RAIZ, 'packages', 'data', 'raw', 'blivre.json'), 'utf8'),
  ) as Record<string, string[][]>;
  return biblia;
}

/** O versículo existe no texto BLIVRE? (livro pelo índice do cânon) */
export function existeVersiculo(livro: number, cap: number, v: number): boolean {
  const l = LIVROS[livro];
  if (!l) return false;
  return v >= 1 && v <= (blivre()[l.ab]?.[cap - 1]?.length ?? 0);
}

/** Baixa (uma vez) para a pasta temporária e devolve o caminho. Usa curl por causa do proxy. */
export function baixar(url: string, nome: string): string {
  mkdirSync(BRUTOS, { recursive: true });
  const destino = join(BRUTOS, nome);
  if (!existsSync(destino) || statSync(destino).size === 0) {
    console.log(`  baixando ${url}`);
    execFileSync('curl', ['-fsSL', '--retry', '3', '-o', destino, url], { stdio: 'inherit' });
  }
  return destino;
}

export function sha256(caminho: string): string {
  return createHash('sha256').update(readFileSync(caminho)).digest('hex');
}

/** Grava JSON compacto em apps/web/public/dados/<relativo> e devolve o tamanho em bytes. */
export function gravar(relativo: string, dados: unknown): number {
  const destino = join(DADOS, relativo);
  mkdirSync(dirname(destino), { recursive: true });
  // Regra do projeto: nenhum travessão em texto do app, nem no que vem das fontes.
  const json = JSON.stringify(dados).replace(/\s*\u2014\s*/g, ' - ');
  writeFileSync(destino, json);
  return Buffer.byteLength(json);
}

export function lerConteudo<T>(arquivo: string): T {
  return JSON.parse(readFileSync(join(CONTEUDO, arquivo), 'utf8')) as T;
}

export interface Fonte {
  /** Identificador estável (chave primária em `fontes`). */
  id: string;
  nome: string;
  url: string;
  licenca: string;
  /** Texto exigido pela licença, mostrado na página Créditos e licenças. */
  atribuicao: string;
  /** Commit fixo de onde os dados foram baixados (ou data/sha256 quando não há repositório). */
  commit: string;
  /** Data da importação (aaaa-mm-dd). */
  importado_em: string;
  /** O que foi importado e quantos registros. */
  uso: string;
  ordem: number;
}

/** Acrescenta ou atualiza uma fonte em fontes.json (ordenado por `ordem`). */
export function registrarFonte(f: Omit<Fonte, 'importado_em'> & { importado_em?: string }): void {
  const arq = join(DADOS, 'fontes.json');
  const atuais = existsSync(arq) ? (JSON.parse(readFileSync(arq, 'utf8')) as Fonte[]) : [];
  const hoje = new Date().toISOString().slice(0, 10);
  const nova: Fonte = { ...f, importado_em: f.importado_em ?? hoje };
  const lista = [...atuais.filter((x) => x.id !== f.id), nova].sort((a, b) => a.ordem - b.ordem);
  mkdirSync(DADOS, { recursive: true });
  writeFileSync(arq, JSON.stringify(lista, null, 1));
}

/** Minúsculas, sem acentos. */
export function semAcento(s: string): string {
  return s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
}

/** Identificador para URL: "Aaron@Exo.4.14" -> "aaron-exo-4-14". */
export function slug(s: string): string {
  return semAcento(s)
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

/** Distância de edição (Levenshtein). */
export function distancia(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  let ant = Array.from({ length: n + 1 }, (_, j) => j);
  for (let i = 1; i <= m; i++) {
    const atual = [i];
    for (let j = 1; j <= n; j++) {
      const custo = a[i - 1] === b[j - 1] ? 0 : 1;
      atual[j] = Math.min((ant[j] ?? 0) + 1, (atual[j - 1] ?? 0) + 1, (ant[j - 1] ?? 0) + custo);
    }
    ant = atual;
  }
  return ant[n] ?? 0;
}

export function kb(bytes: number): string {
  return `${(bytes / 1024).toFixed(0)} KB`;
}
