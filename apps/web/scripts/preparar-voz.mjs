// Copia para public/voz/ o que a voz natural precisa e que NÃO fica no repositório (vem do npm):
// o onnxruntime-web (JS e WebAssembly) e o espeak-ng compilado para WebAssembly, este com a lista
// de arquivos trocada pelo pacote enxuto de public/voz/espeak-ng.data (só pt-BR e inglês).
// Roda antes de `next dev` e de `next build`. Nada disto é baixado de CDN de terceiros.
import { copyFileSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const destino = join(dirname(fileURLToPath(import.meta.url)), '..', 'public', 'voz');
mkdirSync(destino, { recursive: true });

// O pacote não exporta o package.json: a pasta sai do endereço do arquivo principal (dist/...).
const ort = join(dirname(require.resolve('onnxruntime-web')), '..');
copyFileSync(join(ort, 'dist', 'esm', 'ort.wasm.min.js'), join(destino, 'ort.wasm.min.js'));
copyFileSync(join(ort, 'dist', 'ort-wasm-simd.wasm'), join(destino, 'ort-wasm-simd.wasm'));

const espeak = require.resolve('@echogarden/espeak-ng-emscripten');
const fonte = readFileSync(espeak, 'utf8');
const manifesto = readFileSync(join(destino, 'espeak-ng.manifesto.json'), 'utf8');
const inicio = fonte.indexOf('loadPackage({files:[');
const fim = fonte.indexOf('})', inicio);
if (inicio < 0 || fim < 0) throw new Error('espeak-ng.js mudou: não achei a lista de arquivos.');
writeFileSync(
  join(destino, 'espeak-ng.js'),
  `${fonte.slice(0, inicio)}loadPackage(${JSON.stringify(JSON.parse(manifesto))})${fonte.slice(fim + 2)}`,
);

const kb = (f) => Math.round(statSync(join(destino, f)).size / 1024);
for (const f of ['ort.wasm.min.js', 'ort-wasm-simd.wasm', 'espeak-ng.js', 'espeak-ng.data'])
  console.log(`voz: ${f} ${kb(f)} kB`);
