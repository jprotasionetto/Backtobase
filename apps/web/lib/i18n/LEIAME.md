# Idiomas do app (português e inglês)

O Back to Base funciona em dois idiomas: **português (`pt`, o padrão)** e **inglês (`en`)**.
O idioma **não muda as rotas** (não existe `/en/...`): é uma preferência guardada no aparelho,
como o tema. A pessoa escolhe no seletor **PT | EN** do topo de todas as páginas.

Este arquivo explica como a base funciona e como traduzir as telas que ainda estão só em
português. Regras que valem sempre:

- O texto em português **não muda** quando uma tela é traduzida: ele só sai do JSX e vai para o
  dicionário, igual, letra por letra.
- "Back to Base" não se traduz.
- Nenhum travessão em texto, código ou comentário (há um teste para os dicionários).
- Inglês natural de app cristão, não tradução palavra por palavra.

## Como funciona

| Arquivo        | O que faz                                                                                                             |
| -------------- | --------------------------------------------------------------------------------------------------------------------- |
| `idiomas.ts`   | Os idiomas, a chave `bb-idioma` do `localStorage`, `idiomaAtual()`, `definirIdioma()` e o script que roda no `<head>` |
| `traduzir.ts`  | `traduzir()`, interpolação `{variavel}`, plural simples e `definirArea()`                                             |
| `provedor.tsx` | `ProvedorIdioma` (no layout raiz), o hook `useIdioma()`, o componente `<T />` e `tradutor()`                          |
| `formatos.ts`  | Datas e números no idioma atual                                                                                       |
| `livros.ts`    | Nomes dos livros, grupos, título e tema de cada livro                                                                 |
| `dicionarios/` | Um arquivo por área, cada um com `{ pt: {...}, en: {...} }`                                                           |
| `i18n.test.ts` | Testes do `t()`, da interpolação, dos dicionários e da contagem da WEB                                                |

**Qual idioma vale.** Se a pessoa já escolheu, vale o que está em `localStorage['bb-idioma']`.
Na primeira visita vale o navegador: inglês só se `navigator.language` começar com `en`;
qualquer outro caso, português.

**Sem piscar e sem erro de hidratação.** As páginas são geradas em português (várias são
estáticas). No navegador o React também começa em português e, logo depois de montar, troca
para o idioma do aparelho (`useSyncExternalStore`). Para ninguém ver o texto no idioma errado,
o script do `<head>` marca o `<html>` com `data-idioma-pendente` quando o aparelho está em
inglês, o CSS (`globals.css`) esconde o `<body>` enquanto a marca existir, e o provedor tira a
marca assim que os textos em inglês estão na tela. Se o JavaScript não carregar, a marca sai
sozinha em 2,5 s e a página aparece em português. Quem usa português não passa por nada disso.

## Usar numa tela

Componente cliente (quase todo o app):

```tsx
'use client';
import { useIdioma } from '@/lib/i18n';

export function Exemplo({ dias }: { dias: number }) {
  const { idioma, t, definirIdioma } = useIdioma();
  return (
    <section aria-label={t('exemplo.rotulo')}>
      <h2>{t('exemplo.titulo')}</h2>
      <p>{t('exemplo.diasSeguidos', { n: dias })}</p>
      <button type="button" onClick={() => definirIdioma(idioma === 'pt' ? 'en' : 'pt')}>
        {t('exemplo.trocar')}
      </button>
    </section>
  );
}
```

Componente de servidor (página estática com `metadata`): use `<T c="area.chave" />` para os
textos. Se a página precisa de tradução em atributos (`alt`, `aria-label`) ou tem muito
texto, mova o corpo para um componente cliente e deixe o `page.tsx` só com `metadata` e
`dynamic` (foi o que fizemos com a landing: `app/page.tsx` e `components/landing/Abertura.tsx`).

Fora do React (funções de `lib/`): `tradutor(idiomaAtual())('area.chave')`.

### Interpolação e plural

- Variáveis entre chaves: `'Link enviado para {email}.'` e `t('acesso.linkEnviado', { email })`.
  Os dois idiomas precisam usar as mesmas variáveis (há um teste).
- Plural simples: duas formas separadas por `" | "`, escolhidas pela variável `n`
  (`n === 1` usa a primeira): `'{n} capítulo | {n} capítulos'` e `t('comum.capitulos', { n })`.
  Sem a variável `n` o texto fica como está.
- Frase com link ou negrito no meio: quebre em duas chaves (o antes e o depois) em vez de
  colocar HTML no dicionário.

### Datas, números e livros

```ts
import {
  dataExtenso,
  dataCurta,
  formatarData,
  numero,
  percentualNoIdioma,
  useIdioma,
} from '@/lib/i18n';
const { idioma, locale } = useIdioma();
dataExtenso('2026-10-15', idioma); // "15 de outubro de 2026" | "October 15, 2026"
dataCurta('2026-10-18', idioma); // "18/10" | "10/18"
numero(1189, idioma); // "1.189" | "1,189"
new Intl.DateTimeFormat(locale, { weekday: 'long' }); // para os outros formatos
```

Nunca escreva `'pt-BR'` direto num `Intl.DateTimeFormat` ou `toLocaleString` de tela traduzida.

Livros da Bíblia: a chave interna continua sendo a abreviação em português (`Gn`, `Êx`), usada
no progresso, nos destaques e nas anotações. Só o que aparece na tela muda:

```ts
import {
  nomeDoLivro,
  abDoLivro,
  leituraNoIdioma,
  nomeDoGrupo,
  tituloDoLivro,
  temaDoLivro,
} from '@/lib/i18n';
nomeDoLivro('Gn', idioma); // "Gênesis" | "Genesis"
abDoLivro('Gn', idioma); // "Gn" | "Gen"
leituraNoIdioma('Gn 1-2; Mt 1', idioma); // "Gn 1-2; Mt 1" | "Gen 1-2; Matt 1"
rotuloReferencia(ref, true, idioma); // "João 3.16" | "John 3:16" (do @back-to-base/core)
```

Os nomes em inglês ficam em `packages/core/src/livros-en.ts`; o leitor de referências
(`parseReferencia`) aceita português e inglês ("Jo 3.16", "John 3:16", "1 Cor 13"). Uma forma em
inglês nunca toma o lugar de uma em português ("Jn" continua sendo Jonas).

### Texto bíblico

`carregarLivro(ab, idioma)` de `lib/biblia.ts` devolve o texto do idioma: Bíblia Livre em
`/biblia/` e World English Bible em `/biblia-en/` (gerada por `pnpm import:web`, com a mesma
numeração de capítulos e versículos). Dentro de um `useEffect`, passe o `idioma` do
`useIdioma()` e coloque-o nas dependências, para o texto trocar quando a pessoa muda o idioma.
O áudio (voz do aparelho) continua em português.

### Conteúdo que só existe em português

Estudos, devocionais, jornadas, dicionário, enciclopédia e publicações de pastores não são
traduzidos. Mostre o conteúdo em português com o aviso:

```tsx
import { AvisoSoPortugues } from '@/components/app/AvisoSoPortugues';
<AvisoSoPortugues className="mb-3" />
<div lang="pt-BR">{conteudo}</div>
```

O aviso só aparece em inglês. As telas que ainda estão inteiras em português recebem o aviso
no topo pelo layout do app, pela lista `ROTAS_SO_EM_PORTUGUES` (no mesmo arquivo do aviso).

## Como traduzir uma tela

1. Escolha a área (veja a lista abaixo) ou crie uma.
2. Para cada texto visível da tela (inclusive `aria-label`, `alt`, `placeholder`, `title`,
   avisos do `useAviso()` e mensagens de erro), crie uma chave em `pt` com o texto **exatamente
   como está hoje** e a tradução em `en`.
3. Troque o texto no JSX por `t('area.chave')`. Cuidado com variáveis chamadas `t` em
   `.map((t) => ...)`: renomeie a variável do `map`.
4. Listas declaradas fora do componente (`const ITENS = [...]`) não enxergam o `t`: guarde a
   **chave** (`rotulo: 'area.chave'` com o tipo `Chave`) ou transforme em função
   (`const itens = (t: Tradutor) => [...]`).
5. Troque datas, números e nomes de livros pelos helpers acima.
6. Se a tela não depende de conteúdo em português, tire o prefixo dela de
   `ROTAS_SO_EM_PORTUGUES`.
7. Rode `npx tsc --noEmit`, `pnpm lint` e `pnpm test` em `apps/web`, e abra a tela nos dois
   idiomas em 360 px e 1366 px. Em português nada pode mudar.

## Como adicionar uma área

1. Crie `dicionarios/minha-area.ts` (nome do arquivo e da constante em português, minúsculas):

```ts
import { definirArea } from '../traduzir';

/** Para que serve esta área (tela ou conjunto de telas). */
export const minhaArea = definirArea({
  pt: { titulo: 'Meu título', dias: '{n} dia | {n} dias' },
  en: { titulo: 'My title', dias: '{n} day | {n} days' },
});
```

2. Inclua em `dicionarios/index.ts` (o `import` e a linha no objeto `DICIONARIOS`).

O TypeScript acusa chave que falta (ou sobra) em `en`, e `t('minhaArea.naoExiste')` não compila.

## Convenções de nomes

- **Área**: uma por tela ou grupo de telas, com o nome da tela em português: `hoje`, `biblia`,
  `leitura`, `progresso`, `passagem`, `conta`, `acesso`, `landing`, `pastores`, `avulsas`,
  `navegacao`, `institucional`, `artes` (texto alternativo das fotos de topo). Textos usados em
  várias telas vão em `comum`.
- **Chave**: `camelCase`, em português, sem acento, dizendo o que o texto é e não onde fica:
  `marcarComoLido`, `erroAbrirTexto`, `diasSeguidos`. Sem pontos dentro da chave.
- Prefixos úteis: `erro...` (mensagens de erro), `sufixo...` (pedaço que se junta a um
  `aria-label`, já com a vírgula), `...Texto` (parágrafo que acompanha um título), `...Alt`.
- Antes de criar, procure em `comum` e na área vizinha: `comum.fechar`, `comum.salvar`,
  `comum.marcarComoLido`, `comum.capitulo`, `comum.antigoTestamento` já existem.
- Variáveis: nomes curtos em português (`{n}`, `{dia}`, `{livro}`, `{data}`, `{ref}`).

## O que já está em inglês e o que falta

Em inglês: navegação e barra de baixo, landing, Para pastores, entrar, boas-vindas, Hoje,
Leitura do dia, Bíblia completa e leitor, Salmo do dia, Provérbio do dia, Progresso, Passagem
do dia, Conta, privacidade, termos, créditos, offline, estados de carregando e erro, rodapé.

Em português nesta entrega (com o seletor no topo e o aviso em inglês): Eu (destaques, diário,
memorizar), Jornadas, Minha igreja, Estúdio do pastor, Explorar e Seguindo, perfil público do
pastor (`/pr`), cadastro de pastor, Assinar e Assinatura, Administração, Ferramentas (busca,
dicionário, enciclopédia, calculadora, imagem), Oração guiada, Sobre. Também ficaram em
português: os títulos das páginas (`metadata`), os textos alternativos das pinturas
(`lib/arte.ts`) e o áudio (a voz lê em português).
