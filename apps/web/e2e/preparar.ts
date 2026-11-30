import { execSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';

/** Cria um usuário de teste novo (login simulado) e guarda a sessão para injetar no navegador. */
export default async function preparar() {
  const st = JSON.parse(
    execSync('npx -y supabase@3.4.0 status -o json', { cwd: '../..' }).toString(),
  ) as Record<string, string>;
  const api = st.API_URL ?? 'http://127.0.0.1:54321';
  const email = `e2e-${Date.now()}@teste.local`;
  const senha = 'senha-e2e-123456';
  const admin = {
    apikey: st.SECRET_KEY ?? '',
    Authorization: `Bearer ${st.SECRET_KEY}`,
    'content-type': 'application/json',
  };
  await fetch(`${api}/auth/v1/admin/users`, {
    method: 'POST',
    headers: admin,
    body: JSON.stringify({
      email,
      password: senha,
      email_confirm: true,
      user_metadata: { full_name: 'Teste E2E' },
    }),
  });
  const r = await fetch(`${api}/auth/v1/token?grant_type=password`, {
    method: 'POST',
    headers: { apikey: st.PUBLISHABLE_KEY ?? '', 'content-type': 'application/json' },
    body: JSON.stringify({ email, password: senha }),
  });
  writeFileSync('e2e/.sessao.json', await r.text());
}
