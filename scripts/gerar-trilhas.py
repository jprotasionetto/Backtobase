"""
Gera os JSON de apps/web/content/trilhas a partir dos estudos que o app já tem
(estudos de passagem p-N e estudos do plano dia-NNN). Cada dia leva a passagem,
a Aplicação do estudo como reflexão, a pergunta e a oração, e fica marcado
"revisar": true para o pastor revisar ou trocar. Rode de novo só para recriar do zero:
arquivos já editados à mão são preservados (use --forcar para sobrescrever).
"""
import json, re, sys
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
EST = RAIZ / 'apps/web/public/estudos'
SAIDA = RAIZ / 'apps/web/content/trilhas'
DADOS = RAIZ / 'packages/data/raw'
livros = json.load(open(DADOS / 'livros.json'))
NOME = {l['ab']: l['nome'] for l in livros['antigo'] + livros['novo']}
PASS = {p['id']: p for p in json.load(open(DADOS / 'passagens.json'))}


def nome_ref(r):
    ab, resto = r.split(' ', 1) if ' ' in r else (r, '')
    return f"{NOME.get(ab, ab)} {resto}".strip()


def secoes(arquivo):
    t = (EST / f'{arquivo}.txt').read_text()
    partes = re.split(r'^\d\. (.+)$', t, flags=re.M)
    return {partes[i].strip(): partes[i + 1].strip() for i in range(1, len(partes) - 1, 2)}


def dia_de_passagem(pid):
    s = secoes(pid)
    p = PASS[pid]
    return {
        'passagem': nome_ref(p['refs'][0][0]),
        'outras': [nome_ref(r[0]) for r in p['refs'][1:]],
        'titulo': p['t'],
        'reflexao': s['Aplicação'],
        'pergunta': s['Pergunta para reflexão'],
        'oracao': s['Oração'],
        'estudo': pid,
    }


def dia_do_plano(dia, passagem, titulo):
    s = secoes(f'dia-{dia:03d}')
    return {
        'passagem': passagem,
        'outras': [],
        'titulo': titulo,
        'reflexao': s['Aplicação'],
        'pergunta': s['Pergunta para reflexão'],
        'oracao': s['Oração'],
        'estudo': f'dia-{dia:03d}',
    }


def p(*ids):
    return [dia_de_passagem(f'p-{i}') for i in ids]


TRILHAS = [
    dict(id='21-dias-de-oracao', tipo='campanha', nome='21 dias de oração', inicio='2027-01-04',
         imagem='/arte/landing/ore.webp', alt='Mãos postas sobre uma Bíblia aberta à luz de um abajur',
         descricao='Comece o ano com a sua igreja: um texto, uma reflexão e um motivo de oração por dia.',
         detalhe='Janeiro · 21 dias · 10 min por dia',
         dias=p(7, 8, 9, 10, 11, 12, 13, 14, 50, 46, 56, 23, 2, 3, 18, 19, 27, 34, 37, 41, 24)),
    dict(id='ansiedade-e-paz', tipo='tema', nome='Ansiedade e paz', imagem='marcos-tempestade',
         descricao='Sete dias para entregar a Deus o que tira o seu sono.',
         dias=p(60, 26, 46, 56, 8, 34, 27)),
    dict(id='casamento-e-familia', tipo='tema', nome='Casamento e família', imagem='cantares-noivos',
         descricao='Sete dias sobre amor, aliança e a vida em casa.',
         dias=p(65, 39, 48, 3, 67, 63, 58)),
    dict(id='trabalho-e-financas', tipo='tema', nome='Trabalho e finanças', imagem='2tessalonicenses-trabalho',
         descricao='Sete dias sobre trabalho, provisão e contentamento.',
         dias=p(70, 49, 66, 47, 43, 15, 29)),
    dict(id='luto-e-consolo', tipo='tema', nome='Luto e consolo', imagem='lamentacoes-ruinas',
         descricao='Sete dias para quem chora e espera o consolo de Deus.',
         dias=p(22, 71, 33, 40, 13, 7, 59)),
    dict(id='proposito-e-chamado', tipo='tema', nome='Propósito e chamado', imagem='isaias-templo',
         descricao='Sete dias sobre ouvir e responder ao chamado de Deus.',
         dias=p(1, 4, 38, 28, 21, 44, 53)),
    dict(id='perdao-e-recomeco', tipo='tema', nome='Perdão e recomeço', imagem='lucas-filho-prodigo',
         descricao='Sete dias sobre voltar para casa e recomeçar.',
         dias=p(31, 9, 57, 63, 36, 12, 0)),
    dict(id='primeiros-passos', tipo='trilha', nome='Primeiros passos', imagem='galatas-liberdade',
         descricao='Trinta dias para quem está começando a caminhar com Jesus.',
         detalhe='30 dias · para novos na fé', selo='Grátis',
         dias=p(32, 44, 36, 57, 34, 35, 51, 55, 7, 15, 42, 38, 58, 25, 26, 27, 30, 29, 28, 46,
                50, 45, 41, 53, 37, 48, 39, 54, 20, 59)),
    dict(id='jejum-de-daniel', tipo='trilha', nome='Jejum de Daniel', imagem='daniel-leoes',
         descricao='Vinte e um dias de oração e jejum acompanhando Daniel e os Salmos.',
         detalhe='21 dias · leitura e oração', selo='Grátis',
         dias=[dia_do_plano(327, 'Daniel 1', 'Firmes na Babilônia'),
               dia_do_plano(328, 'Daniel 2-3', 'O Deus que revela e livra'),
               dia_do_plano(329, 'Daniel 4-5', 'O Altíssimo reina'),
               dia_do_plano(330, 'Daniel 6', 'Oração na janela aberta'),
               dia_do_plano(331, 'Daniel 9', 'A oração de confissão'),
               dia_do_plano(332, 'Daniel 10', 'Desde o primeiro dia')]
              + p(9, 23, 27, 12, 50, 46, 56, 41, 18, 19, 24, 8, 11, 13, 6)),
    dict(id='herois-da-fe', tipo='trilha', nome='Heróis da fé', imagem='hebreus-corrida',
         descricao='Doze dias com homens e mulheres que creram em Deus antes de ver.',
         detalhe='12 dias · Hebreus 11', selo='Grátis',
         dias=p(52)
              + [dia_do_plano(3, 'Gênesis 7', 'Noé constrói pela fé'),
                 dia_do_plano(10, 'Gênesis 22', 'Abraão no monte'),
                 dia_de_passagem('p-0'), dia_de_passagem('p-1'),
                 dia_do_plano(88, 'Josué 2', 'Raabe esconde os espias'),
                 dia_do_plano(102, 'Juízes 7', 'Gideão e os trezentos'),
                 dia_do_plano(118, '1 Samuel 17', 'Davi diante do gigante'),
                 dia_de_passagem('p-5'),
                 dia_do_plano(330, 'Daniel 6', 'Daniel na cova dos leões'),
                 dia_de_passagem('p-6')]
              + p(53)),
    dict(id='mulheres-da-biblia', tipo='trilha', nome='Mulheres da Bíblia', imagem='rute-campo',
         descricao='Catorze dias com as mulheres que Deus usou, de Sara a Lídia.',
         detalhe='14 dias · de Rute a Maria', selo='Grátis',
         dias=[dia_do_plano(10, 'Gênesis 21', 'Sara ri da promessa'),
               dia_do_plano(24, 'Êxodo 2', 'A mãe de Moisés e Miriã'),
               dia_do_plano(88, 'Josué 2', 'Raabe'),
               dia_do_plano(101, 'Juízes 4', 'Débora'),
               dia_do_plano(109, 'Rute 1-2', 'Rute escolhe ficar'),
               dia_do_plano(110, 'Rute 3-4', 'O resgatador'),
               dia_do_plano(111, '1 Samuel 1', 'Ana ora em silêncio'),
               dia_do_plano(148, '2 Reis 4', 'A sunamita'),
               dia_do_plano(201, 'Ester 4-5', 'Ester: para um tempo como este'),
               dia_do_plano(63, 'Lucas 1', 'Maria: eis a serva do Senhor'),
               dia_do_plano(100, 'João 4', 'A samaritana'),
               dia_do_plano(76, 'Lucas 10', 'Marta e Maria'),
               dia_do_plano(124, 'João 20', 'Maria Madalena no túmulo vazio'),
               dia_do_plano(147, 'Atos 16', 'Lídia abre o coração')]),
]

forcar = '--forcar' in sys.argv
SAIDA.mkdir(parents=True, exist_ok=True)
for t in TRILHAS:
    arq = SAIDA / f"{t['id']}.json"
    if arq.exists() and not forcar:
        print('mantido', arq.name)
        continue
    dias = [{'dia': i + 1, **d, 'audio': None, 'status': 'publicado', 'revisar': True}
            for i, d in enumerate(t['dias'])]
    saida = {
        'id': t['id'], 'tipo': t['tipo'], 'nome': t['nome'], 'descricao': t['descricao'],
        'imagem': t['imagem'], **({'alt': t['alt']} if 'alt' in t else {}),
        'detalhe': t.get('detalhe') or f"7 dias · começa em {dias[0]['passagem']}",
        **({'selo': t['selo']} if 'selo' in t else {}),
        **({'inicio': t['inicio']} if 'inicio' in t else {}),
        'autor': 'Back to Base',
        'status': 'publicada',
        'observacao': 'Conteúdo montado a partir dos estudos do app. Revise cada dia e troque "revisar" para false.',
        'dias': dias,
    }
    arq.write_text(json.dumps(saida, ensure_ascii=False, indent=2) + '\n')
    print('gerado', arq.name, len(dias), 'dias')
