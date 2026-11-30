# Back to Base: a Bíblia em 1 ano

PWA para ler a Bíblia inteira em 365 dias pelo plano **Dois Trilhos** (Antigo Testamento todos os dias; Novo Testamento de segunda a sexta; Salmos no fim de semana), com um estudo imutável para cada leitura, sincronizado entre aparelhos. Identidade visual da Base Church (`docs/`).

**Regra principal:** o plano só avança quando o leitor marca a leitura. Cada usuário tem a própria data de início e o próprio calendário.

## Estrutura

```
apps/web/            Next.js 16 (App Router) + Tailwind 4 + Serwist (PWA)
apps/mobile/         reservado para a Fase 3: Expo + Expo Router reutilizando core e api
packages/core/       regras do plano em TypeScript puro (sem DOM/React/Supabase), testado com Vitest
packages/data/       JSON do kit (Bíblia Livre, plano, livros, passagens) + divisão da Bíblia por livro
packages/api/        cliente Supabase tipado e funções de leitura/escrita (web e, depois, mobile)
supabase/migrations/ esquema, RLS, RPCs
supabase/functions/  Edge Function gerar-estudo (Deno) com testes
supabase/tests/      testes SQL de RLS
scripts/importar.ts  importação dos dados da página antiga
```

## Rodar localmente

Pré-requisitos: Node 22, pnpm 10, Docker (para o Supabase local).

```bash
pnpm install
```

```bash
pnpm --filter @back-to-base/data build
```

```bash
npx supabase start
```

```bash
npx supabase status
```

Copie `.env.example` para `apps/web/.env.local` e preencha `NEXT_PUBLIC_SUPABASE_URL` e `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` com os valores do `supabase status`.

```bash
pnpm --filter @back-to-base/web dev
```

Abra http://localhost:3000. O e-mail do link mágico local aparece no Mailpit do Supabase (porta 54324).

Estudos localmente: crie `supabase/functions/.env` com `ANTHROPIC_API_KEY` e `ANTHROPIC_MODEL` e rode:

```bash
npx supabase functions serve gerar-estudo --env-file supabase/functions/.env
```

## Testes

```bash
pnpm test
```

```bash
pnpm lint && pnpm typecheck
```

```bash
psql "postgresql://postgres:postgres@127.0.0.1:54322/postgres" -f supabase/tests/rls.sql
```

Ponta a ponta (com o Supabase local rodando e o web compilado):

```bash
pnpm --filter @back-to-base/web build && pnpm --filter @back-to-base/web e2e
```

O teste de aceitação do `core` usa o `migration/export-atual.json` em 30/11/2026: D = 4 (Gn 8-9 · Sl 3-4), DC = 47, T = 14, "1,2%", faltam 1175, "fim de Gênesis em 21 leituras".

## Variáveis de ambiente

Todas estão em `.env.example`. Nenhum segredo vai para o repositório.

| Variável | Onde | Para quê |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Vercel | cliente do app (chave pública) |
| `NEXT_PUBLIC_SITE_URL` | Vercel | URL pública (metadados e retornos de login) |
| `NEXT_PUBLIC_MOSTRAR_MARCA_IGREJA` | Vercel | mostra "Uma iniciativa de leitura da Base Church" (só com autorização da liderança) |
| `ANTHROPIC_API_KEY` | Supabase secrets | geração de estudos, só no servidor |
| `ANTHROPIC_MODEL` | Supabase secrets | modelo do estudo (padrão sugerido: `claude-sonnet-5-5`); trocar aqui, nunca no código |
| `CORS_ORIGEM` | Supabase secrets | domínio do app em produção |
| `SUPABASE_AUTH_EXTERNAL_GOOGLE_*` | painel do Supabase | login com Google |
| `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` | só na sua máquina | script de importação |

## Deploy

**Supabase**
1. Crie o projeto e vincule: `npx supabase link --project-ref SEU_REF`.
2. Aplique as migrações: `npx supabase db push`.
3. Segredos da função: `npx supabase secrets set ANTHROPIC_API_KEY=... ANTHROPIC_MODEL=claude-sonnet-5-5 CORS_ORIGEM=https://seu-dominio`.
4. Publique a função: `npx supabase functions deploy gerar-estudo`.
5. Em Authentication: defina Site URL e a URL de retorno `https://seu-dominio/auth/callback`; ative Google com o cliente OAuth criado no Google Cloud.

**Vercel**
1. Importe o repositório; Root Directory `apps/web`; o build usa `next build --webpack` (já no `package.json`).
2. Antes do build, a Bíblia é dividida por livro: Build Command `cd ../.. && pnpm --filter @back-to-base/data build && pnpm --filter @back-to-base/web build`.
3. Configure as variáveis `NEXT_PUBLIC_*`.

## Importar os dados da página antiga

```bash
SUPABASE_URL=https://SEU_REF.supabase.co SUPABASE_SERVICE_ROLE_KEY=... pnpm importar seu@email.com
```

Grava os capítulos lidos, os estudos já gerados (texto preservado byte a byte, só se ainda não existirem) e `data_inicio = 2026-10-15`. Rodar duas vezes não duplica nada.

## Identidade visual

- Tokens: `docs/tokens/tokens.css` (CSS global) e `docs/tokens/tailwind-preset.js` (preset do Tailwind). Para trocar cores, fontes ou raios, edite esses dois arquivos; os componentes usam só tokens semânticos (`bg`, `surface`, `ink`, `accent`, `success`, `info`).
- Fontes via `next/font` (Outfit, Anton, Literata, Playfair Display), servidas pelo próprio app e disponíveis offline.
- Logo: `docs/marca/originais/` guarda os arquivos recebidos. O app usa `apps/web/public/marca/logo-b.png`, recortado do original sem alterar o desenho. **Pendente:** pedir à liderança o vetor (`logo-b.svg`) para ícones nítidos em 512 e 1024 px; os ícones atuais são gerados do PNG (`apps/web/public/icons/`).
- O uso da marca Base Church depende de autorização da liderança (`NEXT_PUBLIC_MOSTRAR_MARCA_IGREJA`).

## Fases

- **Fase 1 (esta):** monorepo, core, Supabase com RLS, estudos via Edge Function, PWA offline, landing, telas, importação.
- **Fase 2:** lembrete diário por Web Push (pg_cron a cada 15 min + função `lembrete`). No iPhone, push só funciona com o app instalado na tela de início (iOS 16.4 ou mais novo).
- **Fase 2b (opcional):** player de áudio; a Bíblia Livre não tem áudio gravado (propor opções e custos antes).
- **Fase 3:** `apps/mobile` com Expo + Expo Router, reutilizando `core` e `api` (o cliente aceita armazenamento de sessão injetável; o `gerarEstudo` aceita o `fetch` do `expo/fetch`). Publicação nas lojas com EAS Build.

## Créditos

Bíblia Livre (BLIVRE), Copyright Diego Santos, Mario Sérgio e Marco Teles, licença Creative Commons Atribuição 3.0 Brasil. Palavras entre colchetes foram acrescentadas pelos tradutores.
