"""
Liga as traduções do léxico (scripts/import/conteudo/traducoes/lexico/{hebraico,grego}.json)
aos dados do app: grava apps/web/public/dados/lexico/pt/{faixa}.json no formato
{ strong: { g: glosa, pt: definição, revisado: false } }, a lista de faixas em
lexico/pt/indice.json e troca a glosa do índice de busca pela glosa em português.
Rode depois de `pnpm import:lexico` (que recria os índices em inglês).
"""
import json, re
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent.parent
TRAD = RAIZ / 'scripts/import/conteudo/traducoes/lexico'
LEX = RAIZ / 'apps/web/public/dados/lexico'


def faixa(strong: str) -> str:
    n = int(re.search(r'\d+', strong).group(0))
    return f"{'g' if strong.startswith('G') else 'h'}-{n // 500:02d}"


def gravar(caminho: Path, dados):
    caminho.parent.mkdir(parents=True, exist_ok=True)
    caminho.write_text(json.dumps(dados, ensure_ascii=False, separators=(',', ':')))


faixas: dict[str, dict] = {}
glosas: dict[str, str] = {}
for arq in ('hebraico.json', 'grego.json'):
    for strong, t in json.loads((TRAD / arq).read_text()).items():
        if not t['definicao_pt'].strip():
            continue
        faixas.setdefault(faixa(strong), {})[strong] = {
            'g': t['glosa_pt'].strip(), 'pt': t['definicao_pt'].strip(), 'revisado': False}
        glosas[strong] = t['glosa_pt'].strip()

fora = []
for f, mapa in faixas.items():
    original = json.loads((LEX / f'{f}.json').read_text())
    fora += [s for s in mapa if s not in original]
    gravar(LEX / 'pt' / f'{f}.json', {s: v for s, v in mapa.items() if s in original})
gravar(LEX / 'pt' / 'indice.json', sorted(faixas))

for lingua in ('h', 'g'):
    p = LEX / f'indice-{lingua}.json'
    linhas = json.loads(p.read_text())
    for l in linhas:
        if glosas.get(l[0]):
            l[3] = glosas[l[0]]
    gravar(p, linhas)

print(f'{len(glosas)} entradas em {len(faixas)} faixas; fora do léxico do app: {fora[:10]}')
