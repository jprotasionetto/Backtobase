import { readFileSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';

const sessao = () => readFileSync('e2e/.sessao.json', 'utf8');

async function entrar(page: Page) {
  await page.addInitScript((s) => {
    if (!localStorage.getItem('sb-127-auth-token')) localStorage.setItem('sb-127-auth-token', s);
  }, sessao());
}

async function semRolagemHorizontal(page: Page) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
}

test.describe.serial('fluxo do leitor', () => {
  test('landing em 360px, sem rolagem horizontal', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Bíblia inteira');
    await expect(page.getByRole('slider', { name: 'Os 365 dias do plano' })).toBeVisible();
    await semRolagemHorizontal(page);
  });

  test('sem login: primeiro acesso, marcar o dia em Hoje e ver o próximo', async ({ page }) => {
    await page.goto('/hoje');
    await page.waitForURL('**/boas-vindas');
    await page.fill('input[type=date]', '2026-10-15');
    await page.getByRole('button', { name: 'Começar no dia 1' }).click();
    await page.waitForURL('**/hoje');
    await expect(page.getByRole('heading', { name: 'Dia 1 de 365' })).toBeVisible();
    await semRolagemHorizontal(page);

    await page.getByRole('button', { name: 'Marcar como lido' }).click();
    await expect(page.getByText('Leitura de hoje feita.')).toBeVisible();
    await page.reload();
    await expect(page.getByRole('heading', { name: 'Dia 2 de 365' })).toBeVisible();
    expect(await page.evaluate(() => localStorage.getItem('bb-local'))).toContain('Gn.1');
  });

  test('abrir o leitor e destacar um versículo', async ({ page }) => {
    await entrar(page);
    await page.goto('/leitura?dia=1');
    const v = page.locator('[aria-label^="Versículo 1"]').first();
    await v.focus();
    await page.keyboard.press('Enter');
    await page.getByRole('button', { name: 'Destacar' }).click();
    await expect(page.locator('[aria-label="Versículo 1, destacado"]').first()).toBeVisible();
  });

  test('buscar "amou o mundo" e achar João 3.16', async ({ page }) => {
    await entrar(page);
    await page.goto('/biblia');
    await page.fill('#busca', 'amou o mundo');
    await page.press('#busca', 'Enter');
    await expect(page.getByText('João 3.16')).toBeVisible({ timeout: 30_000 });
  });

  test('sorteio e compartilhar gera imagem', async ({ page }) => {
    await entrar(page);
    await page.goto('/sorteio');
    await page.getByRole('button', { name: 'Sortear', exact: true }).click();
    await expect(page.getByRole('button', { name: 'Sortear outra' })).toBeVisible();
    const [download] = await Promise.all([
      page.waitForEvent('download'),
      page.getByRole('button', { name: 'Criar imagem para story' }).click(),
    ]);
    expect(download.suggestedFilename()).toMatch(/^back-to-base-p-\d+\.png$/);
  });

  test('tema escuro aplicado no html', async ({ page }) => {
    await entrar(page);
    await page.goto('/conta');
    await page.getByRole('button', { name: 'Escuro' }).click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    await page.reload();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  });
});
