# Back to Base: a Bíblia em 1 ano

PWA (Next.js + Supabase) do plano "Dois Trilhos", com o app nativo (Expo) previsto para depois.
README completo em construção ao fim da Fase 1.

- `packages/core`: regras do plano em TypeScript puro (sem DOM, sem React, sem Supabase), reaproveitável no app nativo.
- `packages/data`: JSON do kit; `pnpm --filter @back-to-base/data build` divide a Bíblia por livro.
- `apps/mobile`: reservado para a Fase 3 (Expo + Expo Router reutilizando `core` e `api`).

Calendário individual: cada usuário tem a própria `data_inicio`; o plano só avança quando ele marca a leitura.
