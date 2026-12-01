// Monta o pacote enxuto de dados do espeak-ng (só português do Brasil e inglês) usado pela voz
// natural. Uso (uma vez, quando a versão dos dados mudar):
//
//   pip download piper-tts==1.8.0 --no-deps -d /tmp/piper && unzip /tmp/piper/*.whl -d /tmp/piper/whl
//   node scripts/empacotar-espeak.mjs /tmp/piper/whl/piper/espeak-ng-data
//
// Os dados precisam ser os MESMOS com que as vozes do Piper 1.5+ foram treinadas (os do pacote
// piper-tts, GPL-3.0-or-later): com os dados antigos do espeak-ng os fonemas do português saem
// diferentes e a voz piora. O resultado (public/voz/espeak-ng.data e o manifesto) fica no
// repositório: cerca de 1 MB, em vez dos 20 MB do pacote completo.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const origem = process.argv[2];
if (!origem) {
  console.error('Informe a pasta espeak-ng-data do pacote piper-tts.');
  process.exit(1);
}
const ARQUIVOS = [
  'phontab',
  'phonindex',
  'phondata',
  'intonations',
  'pt_dict',
  'en_dict',
  'lang/roa/pt-BR',
  'lang/roa/pt',
  'lang/gmw/en-US',
  'lang/gmw/en',
];
const destino = join(dirname(fileURLToPath(import.meta.url)), '..', 'public', 'voz');
mkdirSync(destino, { recursive: true });
const partes = [];
const files = [];
let pos = 0;
for (const nome of ARQUIVOS) {
  const b = readFileSync(join(origem, nome));
  files.push({ filename: `/usr/share/espeak-ng-data/${nome}`, start: pos, end: pos + b.length });
  partes.push(b);
  pos += b.length;
}
writeFileSync(join(destino, 'espeak-ng.data'), Buffer.concat(partes));
writeFileSync(
  join(destino, 'espeak-ng.manifesto.json'),
  JSON.stringify({ files, remote_package_size: pos }, null, 2) + '\n',
);
console.log(`espeak-ng.data: ${ARQUIVOS.length} arquivos, ${pos} bytes`);
