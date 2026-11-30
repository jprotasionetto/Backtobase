/**
 * Mostra o prompt exato (SISTEMA + USUARIO com o texto da BLIVRE) de um estudo.
 *   pnpm -s tsx scripts/estudo-prompt.ts dia 7
 *   pnpm -s tsx scripts/estudo-prompt.ts passagem p-12
 */
import { readFileSync } from 'node:fs';
import type { TextoLivro } from '../packages/data/src/index.ts';
import { montarConteudo } from '../supabase/functions/_shared/estudo/logica.ts';

const [tipo, id] = process.argv.slice(2);
if ((tipo !== 'dia' && tipo !== 'passagem') || !id) {
  console.error('Uso: tsx scripts/estudo-prompt.ts dia 7 | passagem p-12');
  process.exit(1);
}
const carregar = async (usfm: string) =>
  JSON.parse(readFileSync(new URL(`../packages/data/generated/biblia/${usfm}.json`, import.meta.url), 'utf8')) as TextoLivro;
const c = await montarConteudo({ tipo, id: tipo === 'dia' ? String(Number(id)) : id }, carregar);
console.log(`=== SISTEMA ===\n${c.prompt.sistema}\n\n=== USUARIO ===\n${c.prompt.usuario}`);
