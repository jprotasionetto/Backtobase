# Prompt para o Claude Code: app "Back to Base"

Cole este texto inteiro no Claude Code, dentro de uma pasta vazia onde você descompactou este kit.

---

## Papel e objetivo

Você é um engenheiro sênior full-stack. Vamos transformar uma página que já funciona (está em `reference/pagina-atual.html`) num app completo, instalável e sincronizado entre aparelhos, para leitura da Bíblia inteira em 365 dias pelo plano "Dois Trilhos". O app se chama **Back to Base: a Bíblia em 1 ano** e segue a identidade visual da Base Church (minha igreja), descrita em `docs/`. Primeiro como PWA (web instalável). Depois, numa fase separada, como app nativo com Expo. A arquitetura deve deixar essa segunda fase barata: toda regra de negócio fica num pacote TypeScript puro, compartilhado.

Antes de escrever código: leia este arquivo inteiro, abra `reference/pagina-atual.html` para entender as telas e o comportamento atual, leia `prompts/estudo-sistema.md`, `docs/identidade-visual.md` e o formato dos arquivos em `data/`. Depois me apresente um plano curto (estrutura de pastas, esquema do banco, ordem de implementação) e espere meu OK.

## Arquivos do kit

- `data/blivre.json`: Bíblia Livre completa (66 livros, 1.189 capítulos). Chave = abreviação do livro (Gn, Êx, Sl, Mt...), valor = lista de capítulos, cada capítulo = lista de versículos (índice 0 é o versículo 1). Títulos de salmos vêm no início do versículo entre `〔 〕`. Licença CC BY 3.0 BR: o crédito é obrigatório (veja "Textos fixos").
- `data/plano.json`: os 365 dias. Cada item: `dia`, `data` (data prevista, ISO), `at` (texto do trilho 1), `t2` (texto do trilho 2), `chs` (lista "Livro.capítulo"), `acc` (capítulos acumulados).
- `data/livros.json`: livros do AT e NT com nome, número de capítulos e código USFM; `secoes` com os agrupamentos (Pentateuco, Históricos, etc.).
- `data/passagens.json`: 72 passagens do recurso "Passagem aleatória" (`id`, `t` título, `refs` [[rótulo, usfm]], `ens` ensino, `ap` aplicação, `set` true quando é conjunto por tema).
- `prompts/estudo-sistema.md`: prompt exato usado para gerar estudos com a API do Claude, regras de extras e pós-processamento.
- `docs/identidade-visual.md`: resumo aplicável da identidade visual (nome, voz, cores, tipografia, forma, telas). Fonte completa em `docs/guia-identidade-visual-base-church.pdf` (leia o PDF inteiro; em caso de conflito, o PDF manda).
- `docs/tokens/tokens.css` e `docs/tokens/tailwind-preset.js`: tokens prontos, transcritos do guia. Use como base do tema; não crie cores fora deles.
- `docs/marca/`: arquivos do logo, quando eu tiver (hoje está vazia).
- `migration/export-atual.json`: meu progresso e os estudos já gerados na página antiga, para importar.
- `reference/pagina-atual.html`: a página atual, referência funcional e visual. Não copie a arquitetura (é um arquivo único com dependências do claude.ai: `window.claude.use("db")` e `"sample"`), copie o comportamento.

## Stack

- Monorepo com pnpm workspaces + Turborepo.
  - `packages/core`: TypeScript puro, sem React, sem DOM, sem Supabase. Plano, livros, cálculo do dia atual, progresso, marcos, parsing de referências, montagem do prompt do estudo, formatação pt-BR. 100% testado com Vitest.
  - `packages/data`: os JSON do kit e um script que divide `blivre.json` em 66 arquivos (um por livro) para carregamento sob demanda.
  - `packages/api`: cliente Supabase tipado (tipos gerados), funções de leitura e escrita usadas pelo web e, depois, pelo mobile.
  - `apps/web`: Next.js (App Router) + TypeScript + Tailwind, PWA com Serwist (manifest, service worker, offline).
  - `apps/mobile`: NÃO criar agora. Deixe só a pasta reservada no README, com a nota de que será Expo + Expo Router reutilizando `core` e `api`.
- Supabase: Auth, Postgres com RLS, Edge Functions (Deno), pg_cron.
- Geração de estudos: API da Anthropic, chamada só no servidor (Edge Function). O ID do modelo vem de variável de ambiente `ANTHROPIC_MODEL` (use o Claude Sonnet mais recente disponível; não deixe fixo no código). Chave em `ANTHROPIC_API_KEY`, nunca no cliente.
- Deploy do web na Vercel.

## Regra principal do plano (não negociável)

A leitura só avança quando o usuário marca a anterior. O calendário não empurra o plano.

- `D` (dia atual do leitor) = o primeiro dia do `plano.json`, em ordem, em que algum capítulo de `chs` não está marcado. Dias posteriores que ele já marcou não contam. Se todos estiverem completos, o plano terminou (tela de celebração com sugestão de próxima volta: plano cronológico ou M'Cheyne).
- `DC` (dia do calendário) = dias entre 15/10/2026 e hoje, mais 1, no fuso America/Araguaina (UTC-3). Antes do início, mostrar quando o plano começa.
- Mensagem de ritmo: se DC > D, "Pelo calendário hoje seria o dia DC. Sem pressa: o plano segue de onde você parou." Se não, "Você está em dia com o calendário."
- Progresso: T = capítulos marcados; percentual = T / 1189 x 100 com uma casa e vírgula decimal ("1,2%"); barra dividida em AT e NT; livros concluídos de 66; AT x/929; NT x/260.
- Marcos (próximo marco = o primeiro com dia >= D, e quantas leituras faltam contando o dia atual): 24 fim de Gênesis; 55 fim de Levítico; 87 fim do Pentateuco; 125 fim dos Evangelhos; 163 fim de Atos; 175 metade da Bíblia; 204 fim dos livros históricos; 247 fim dos poéticos; 332 fim dos profetas maiores; 364 fim do Novo Testamento; 365 Bíblia completa.
- O plano começa em 15/10/2026 para mim, mas guarde `data_inicio` no perfil, para que outros usuários possam começar em qualquer data (as datas previstas passam a ser `data_inicio + dia - 1`).

Teste de aceitação obrigatório em `core`: com o progresso de `migration/export-atual.json` (Gn 1-7, 25, 26; Mt 1, 2, 8; Sl 1, 2), em 30/11/2026, o resultado deve ser D = 4 (Gn 8-9 · Sl 3-4), DC = 47, T = 14, percentual "1,2%", faltam 1175, próximo marco "fim de Gênesis em 21 leituras".

## Estudo do dia (imutável)

- Cada dia do plano tem um estudo, gerado uma vez e guardado. Enquanto o dia não for marcado, o leitor vê sempre o mesmo texto. Nunca regenerar automaticamente.
- Estudos do plano e das passagens são do conteúdo, não do usuário: guarde em tabelas globais compartilhadas (um estudo por dia do plano, um por passagem), legíveis por qualquer usuário autenticado e graváveis só pela Edge Function (service role).
- Edge Function `gerar-estudo` (`{tipo: "dia" | "passagem", id}`):
  1. Se já existe, devolve.
  2. Reserva com INSERT de linha `status = 'gerando'` (chave única), para que duas abas não gerem ao mesmo tempo. Se a reserva falhar, aguarda e lê.
  3. Monta o texto bíblico a partir do `blivre.json` (capítulos inteiros do dia, ou os versículos exatos da passagem), monta o prompt com `core` (mesmo texto de `prompts/estudo-sistema.md`, incluindo os extras: livro difícil, primeiro dia de um livro com vídeo do BibleProject, revisão da semana aos domingos).
  4. Chama a API com streaming e repassa o stream ao cliente (SSE) para o texto aparecer enquanto é escrito.
  5. Pós-processa (sem travessão, sem markdown), salva com `status = 'pronto'`, `modelo`, `criado_em`, `origem = 'app'`.
  6. Limite de uso por usuário (por exemplo 10 gerações por dia) e tratamento de erro com mensagens em português.
- Na tela, o estudo aparece logo abaixo do texto bíblico do dia, com o crédito "Escrito a partir do texto da Bíblia Livre, na voz de um pesquisador sênior e pastor com vinte anos de ministério. Fica guardado e não muda até você marcar a leitura."
- Botão "Preparar o estudo deste dia" quando ainda não existe; gerar automaticamente quando o usuário abre o dia atual.

## Banco (Supabase)

Proponha o esquema final no plano, partindo disto:

- `perfis` (id = auth.users.id, nome, data_inicio date default '2026-10-15', fuso text default 'America/Araguaina', hora_lembrete time default '05:24', lembrete_ativo bool, criado_em).
- `capitulos_lidos` (user_id, livro text, capitulo int, lido_em timestamptz; PK user_id+livro+capitulo). Uma linha por capítulo marcado. Desmarcar apaga a linha.
- `estudos_plano` (dia int PK 1..365, leitura text, texto text, status, modelo, origem, criado_em).
- `estudos_passagem` (id text PK "p-0".."p-71", titulo, refs text[], texto, status, modelo, criado_em).
- `passagens_vistas` (user_id, passagem_id, visto_em) para o sorteio sem repetição.
- `anotacoes` (user_id, dia int, texto, atualizado_em; PK user_id+dia).
- `grifos` (user_id, livro, capitulo, versiculo, cor text check in ('laranja','teal','petroleo'), criado_em; PK user_id+livro+capitulo+versiculo).
- `perfis` também guarda `tema` ('claro','escuro','auto') e `fonte_leitura` (16 a 24).
- `push_inscricoes` (user_id, endpoint, chaves, criado_em) para a Fase 2.
- RLS em todas: cada usuário lê e escreve só o que é dele; estudos com leitura para autenticados e escrita só via service role.
- Uma view ou RPC `resumo_progresso(user_id)` que devolve T, por livro, AT, NT.

## Telas

Mantenha todo o comportamento da página atual, reorganizado nas telas do guia (seção H do PDF). Navegação inferior no celular (Início, Leitura, Mapa, Sorteio, Bíblia) e lateral no desktop; Conta pelo avatar.

1. Início
   - Topo com gradiente palco nos dois modos: sobrelinha "BACK TO BASE · DIA D DE 365", número do dia gigante em Anton, tagline "Todo dia, de volta à base." em Playfair itálico.
   - Cartão "Leitura de hoje": referência ("Gn 8-9 · Sl 3-4"), meta (n capítulos, data prevista), botão "Começar" (laranja, texto escuro).
   - Anel de progresso do ano em laranja (percentual, T de 1.189 capítulos, livros concluídos de 66, AT x/929, NT x/260), mensagem de ritmo no tom do guia, próximo marco.
   - Sequência de dias em teal (dias seguidos com leitura marcada; se quebrar, sem culpa: "Perdeu um dia? Sem culpa. Volta pra casa e segue a trilha.").
   - Atalhos: Mapa, Sorteio, Bíblia completa.
   - Navegação entre dias do plano (‹ Atual ›) para ver outros dias sem mudar o dia atual.
2. Leitura do dia
   - Cabeçalho fixo com livro e capítulo e a sigla BLIVRE; abas Leitura, Estudo, Anotações.
   - Leitura: todos os capítulos do dia em sequência (com âncoras por capítulo), texto em coluna única, nota sobre colchetes dos tradutores, botão "Marcar como lida" no fim.
   - Estudo: o estudo imutável do dia em cartão Creme Cartão, com as seções numeradas destacadas por sobrelinhas (CONTEXTO, O QUE O TEXTO DIZ, APLICAÇÃO, PARA PENSAR, ORAÇÃO...). Faça isso só na apresentação: o texto salvo continua o original.
   - Anotações: texto livre do usuário por dia (tabela `anotacoes`), salvo automaticamente.
   - Grifos: tocar e segurar um versículo permite grifar em laranja, teal ou petróleo (20% de opacidade) e copiar com referência e sigla. Tabela `grifos`.
   - Ao marcar: halo por 1,5s, a frase "Leitura de hoje feita. O céu celebra cada passo, família." e o dia seguinte passa a ser o atual. Ao completar um marco ou livro, celebração curta.
3. Mapa dos 66 livros
   - Grade por seção, cada livro um bloco com a abreviação em Anton caixa alta (GN, EX, LV) e o nome embaixo; não iniciado = só borda, em andamento = anel laranja parcial, concluído = teal com check. Contador "23 DE 66 LIVROS" em Anton. Filtros em pílula (Todos, Em andamento, Não iniciados, Concluídos).
   - Toque abre o livro: grade de capítulos (toque marca ou desmarca), destaque dos capítulos do dia, "Abrir texto", "Marcar livro inteiro", "Desmarcar livro".
4. Sorteio
   - Tela escura de palco (sempre escura). Cartão central que gira ao tocar "Sortear". Filtro Todas / Uma passagem / Conjunto por tema. Sem repetir até ver todas da categoria (no banco).
   - Resultado: título, versículo principal em Literata itálico 22px entre aspas curvas grandes, referência em Outfit 600 em linha própria com o livro por extenso e "BLIVRE", "Em resumo", "Para hoje", estudo completo (gerado e guardado como o do dia), ações "Ler capítulo" e "Compartilhar".
   - Compartilhar gera uma imagem 9:16 (1080x1920) no padrão do guia: fundo escuro (palco), versículo centralizado, referência, logo no rodapé e "Back to Base" pequeno. Usar Web Share API com fallback de download.
5. Bíblia completa: lista de livros (lateral no desktop, seletor no celular), grade de capítulos com lidos destacados, "Ir para" por referência ("Jo 3.16", "Sl 23", "1 Coríntios 13"), busca de texto sem acentos com destaque (até 60 resultados e contagem total, busca num Web Worker), anterior/próximo entre livros, "Marcar capítulo como lido", lembrar a última posição.
6. Conta: nome, data de início, horário do lembrete, tema (Claro, Escuro, Automático), tamanho da fonte de leitura, exportar meus dados em JSON, sair, página Sobre.
7. Login: link mágico por e-mail e Google, com a assinatura Back to Base. Primeiro acesso: escolher data de início (padrão hoje; para mim, 15/10/2026) e horário do lembrete.

Estados obrigatórios em toda tela: carregando, vazio, erro com tentar de novo, offline. Sincronização otimista: marcar capítulo atualiza a tela na hora e grava em segundo plano; se falhar, avisa e reverte. Escuta em tempo real (Supabase Realtime) para refletir marcações feitas em outro aparelho.

## Design (identidade Back to Base)

- Importe `docs/tokens/tokens.css` como CSS global e use `docs/tokens/tailwind-preset.js` como preset do Tailwind. Nenhuma cor, fonte, raio ou sombra solta nos componentes: tudo pelos tokens semânticos (`bg`, `surface`, `ink`, `accent`, `success`, `info`...).
- Fontes Outfit, Anton, Literata e Playfair Display via `next/font/google` (sem link externo em runtime, para funcionar offline); ajuste `tokens.css` para usar as variáveis do next/font.
- Modo claro é o padrão; Escuro e Automático escolhíveis em Conta (atributo `data-theme` no `<html>`, salvo no perfil, sem piscar ao carregar).
- Siga as regras de uso da seção G do PDF, principalmente:
  - Laranja Base só em ação principal, progresso e marcação do dia (no máximo 10% da tela). Botão laranja sempre com texto Noite Base, nunca branco.
  - Texto laranja no claro usa Laranja Profundo; no escuro, Laranja Claro.
  - Teal = concluído. Petróleo (claro) / azul céu (escuro) = informação e foco.
  - Literata em todo texto bíblico e estudo, alinhado à esquerda, até 66ch. Anton só em números e cabeçalhos curtos em caixa alta.
  - Halo iridescente só em celebrações (dia concluído 1,5s, livro, marco, ano). Gradiente "palco" no topo da página inicial.
  - Raio 12px em cartões, pílula em filtros e tags. Toque mínimo 44px. Animações de 150 a 250ms com `prefers-reduced-motion`.
- Mobile first: 360px sem rolagem horizontal, margem lateral de 16px, safe areas do iPhone.
- Leitor: Literata 19px por padrão, controle de tamanho de 16 a 24px (salvo no perfil), entrelinha 1.7, número do versículo em Outfit 12px cinza, títulos de salmos em itálico.
- Acessibilidade: contraste AA (a tabela de contraste está no PDF), foco visível, `aria-pressed` nos capítulos, rótulos em português.
- Logo: se houver arquivos em `docs/marca/`, use-os sem alterar (nunca redesenhar, esticar, girar ou recolorir o B). Se a pasta estiver vazia, use um placeholder neutro claramente marcado (componente `<LogoPlaceholder>` com um TODO), gere ícones provisórios a partir dele e me avise no README. Não tente desenhar o monograma da igreja.
- Manifest: nome "Back to Base", nome curto "Back to Base", `theme_color` #0E0C10, `background_color` #F7F2E9.

## Textos fixos e conteúdo

- Todo texto da interface em português do Brasil, no tom do guia: família, caloroso, frases curtas, no máximo um emoji, nunca cobrança. Não use o caractere travessão em nenhum texto da interface nem nos estudos.
- Sigla BLIVRE visível em toda passagem bíblica exibida ou compartilhada.
- O app é de estudo bíblico pessoal: não mencionar profissão, trabalho ou carreira do usuário em nenhum texto.
- Rodapé do leitor e da Bíblia completa: "Bíblia Livre (BLIVRE), Copyright Diego Santos, Mario Sérgio e Marco Teles, licença Creative Commons Atribuição 3.0 Brasil. Palavras entre colchetes foram acrescentadas pelos tradutores."
- Página "Sobre" com o crédito da Bíblia Livre, a explicação do plano Dois Trilhos (AT todos os dias, NT de segunda a sexta, Salmos no fim de semana) e a menção "Uma iniciativa de leitura da Base Church" (só depois de autorizado pela liderança; deixe atrás de uma flag `NEXT_PUBLIC_MOSTRAR_MARCA_IGREJA`).

## Migração

Script `pnpm importar` (Node, usando service role) que lê `migration/export-atual.json` e, para o e-mail que eu informar:
- grava cada capítulo de `progresso.lidos` em `capitulos_lidos`;
- grava os estudos existentes (`estudos` em `estudos_plano` pelo número do dia; `sorteios` em `estudos_passagem` pelo id) só se ainda não existirem, preservando o texto exatamente;
- define `data_inicio = 2026-10-15`.
Idempotente: rodar duas vezes não duplica nada.

## Fases

Fase 1 (agora): monorepo, `core` com testes, Supabase (migrações SQL versionadas em `supabase/migrations`, RLS, seed), web com as 4 telas, login, estudos via Edge Function, PWA instalável com o texto bíblico disponível offline (service worker guarda os arquivos por livro conforme são abertos, com opção "Baixar a Bíblia inteira para ler offline"), importação dos meus dados, deploy.

Fase 2 (depois do meu OK): lembrete diário. pg_cron a cada 15 minutos chama a Edge Function `lembrete`, que para cada usuário com `hora_lembrete` no intervalo envia Web Push (VAPID) com: título "Dia D de 365", corpo com a referência da leitura e, se ele ainda não marcou o dia anterior, uma linha no tom do guia, sem cobrança (por exemplo "Perdeu um dia? Sem culpa. A leitura de hoje continua te esperando.") Toque abre o app no dia atual. A função também pré-gera o estudo do dia D se ainda não existir. Explique no README que no iPhone o push só funciona com o app instalado na tela de início (iOS 16.4 ou mais novo).

Fase 2b (opcional, só com meu OK): player de áudio previsto no guia (mini player fixo e tela cheia sempre escura, título do capítulo em Anton, barra e play em laranja, voltar e avançar 15s, velocidade 0,75 a 2x, timer, versículo atual destacado). A Bíblia Livre não tem áudio gravado: proponha opções (voz sintética gerada e cacheada por capítulo, ou outra fonte com licença compatível) com custo estimado antes de implementar.

Fase 3 (futura, não fazer agora): `apps/mobile` com Expo + Expo Router, reaproveitando `core` e `api`; notificações com expo-notifications. Mantenha nomes, tipos e funções de `core` independentes de plataforma para isso funcionar sem refatoração.

## Qualidade

- TypeScript estrito, ESLint, Prettier.
- Vitest em `core` (cálculo de D, DC, marcos, percentual, expansão de referências "Gn 50; Êx 1-2", parsing de "Jo 3.16" e "1 Coríntios 13", montagem dos extras do prompt) e testes da Edge Function com a API simulada.
- Playwright: login simulado, marcar um dia e ver o próximo (com a celebração), abrir leitor, grifar um versículo, compartilhar do sorteio, buscar "amou o mundo" e achar João 3.16, sorteio, tema escuro, layout em 360px.
- Lighthouse PWA e acessibilidade acima de 90.
- `.env.example` com todas as variáveis; nenhum segredo no repositório.
- README em português: como rodar local (Supabase CLI), variáveis, deploy na Vercel e no Supabase, como importar os dados, como trocar a identidade visual.

## Forma de trabalhar

- Trabalhe em etapas pequenas, com commits claros. Ao fim de cada etapa, rode testes e lint, e me mostre o que mudou e como testar.
- Quando houver uma decisão que muda o produto (não detalhe técnico), pergunte antes.
- Não invente versões de bibliotecas: consulte as versões estáveis atuais ao instalar.
- Ao final da Fase 1, me entregue uma lista de verificação do que testar no celular.
