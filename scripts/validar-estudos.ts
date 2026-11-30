/**
 * Valida os estudos em packages/data/estudos (dia-001.txt ... dia-365.txt, p-0.txt ... p-71.txt).
 *   pnpm -s tsx scripts/validar-estudos.ts            (todos)
 *   pnpm -s tsx scripts/validar-estudos.ts dia-007    (um)
 */
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { citacoesAusentes, extrasDoDia, posProcessar } from '../packages/core/src/index.ts';
import type { TextoLivro } from '../packages/data/src/index.ts';
import { montarConteudo } from '../supabase/functions/_shared/estudo/logica.ts';

const DIR = new URL('../packages/data/estudos/', import.meta.url);
const carregar = async (usfm: string) =>
  JSON.parse(readFileSync(new URL(`../packages/data/generated/biblia/${usfm}.json`, import.meta.url), 'utf8')) as TextoLivro;
const SECOES = ['Versículos-chave', 'Contexto', 'O que o texto diz', 'Temas teológicos', 'Conexão com Cristo e com toda a Bíblia', 'Aplicação', 'Pergunta para reflexão', 'Oração'];

/** Estudos da página antiga, anteriores às regras de extras: preservados como estão (imutáveis). */
const LEGADO = new Set(['dia-001', 'dia-004', 'dia-005', 'p-21', 'p-23', 'p-31', 'p-36', 'p-59', 'p-69']);
const alvo = process.argv[2];
const arquivos = existsSync(DIR) ? readdirSync(DIR).filter((f) => f.endsWith('.txt') && (!alvo || f === `${alvo}.txt`)).sort() : [];
let ruins = 0;
for (const arq of arquivos) {
  const nome = arq.replace('.txt', '');
  if (LEGADO.has(nome)) {
    console.log(`= ${nome} (legado, preservado)`);
    continue;
  }
  const texto = readFileSync(new URL(arq, DIR), 'utf8');
  const problemas: string[] = [];
  const ehDia = nome.startsWith('dia-');
  const id = ehDia ? String(Number(nome.slice(4))) : nome;
  const c = await montarConteudo({ tipo: ehDia ? 'dia' : 'passagem', id }, carregar);
  if (/[—–]/.test(texto)) problemas.push('tem travessão');
  if (/\*|^#/m.test(texto)) problemas.push('tem markdown');
  if (posProcessar(texto) !== texto.trim()) problemas.push('pós-processamento mudaria o texto');
  SECOES.forEach((s, i) => {
    if (!new RegExp(`^${i + 1}\\. ${s}\\s*$`, 'm').test(texto)) problemas.push(`falta a seção "${i + 1}. ${s}"`);
  });
  const palavras = texto.split(/\s+/).filter(Boolean).length;
  if (palavras < 700 || palavras > 1150) problemas.push(`${palavras} palavras (alvo 700 a 1000)`);
  const ausentes = citacoesAusentes(texto, c.texto);
  if (ausentes.length) problemas.push(`citação não literal: "${ausentes[0]?.slice(0, 70)}"`);
  if (ehDia) {
    const extras = extrasDoDia(Number(id));
    if (extras.some((e) => e.includes('Como ler este trecho')) && !/^Como ler este trecho/m.test(texto)) problemas.push('falta "Como ler este trecho"');
    for (const e of extras.filter((x) => x.includes('BibleProject'))) {
      const livro = e.match(/sobre (.+)\.$/)?.[1] ?? '';
      if (!texto.includes('BibleProject') || !texto.includes(livro)) problemas.push(`falta indicar o vídeo do BibleProject sobre ${livro}`);
    }
    if (extras.some((e) => e.includes('Revisão da semana')) && !/^Revisão da semana/m.test(texto)) problemas.push('falta "Revisão da semana"');
  }
  if (problemas.length) {
    ruins++;
    console.log(`✗ ${nome}: ${problemas.join('; ')}`);
  } else console.log(`✓ ${nome} (${palavras} palavras)`);
}
console.log(`${arquivos.length} estudos, ${ruins} com problema.`);
process.exit(ruins ? 1 : 0);
