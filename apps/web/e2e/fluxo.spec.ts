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
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Gênesis');
    await expect(page.getByRole('slider', { name: 'Os 365 dias do plano' })).toBeVisible();
    await semRolagemHorizontal(page);
  });

  test('primeiro acesso, marcar o dia (com celebração) e ver o próximo', async ({ page }) => {
    await entrar(page);
    await page.goto('/inicio');
    await page.waitForURL('**/boas-vindas');
    await page.fill('input[type=date]', '2026-10-15');
    await page.getByRole('button', { name: 'Começar no dia 1' }).click();
    await page.waitForURL('**/inicio');
    await expect(page.getByText('Back to Base · Dia 1 de 365')).toBeVisible();
    await semRolagemHorizontal(page);

    await page.getByRole('link', { name: 'Começar' }).click();
    await page.waitForSelector('[data-capitulo]');
    await page.getByRole('button', { name: 'Marcar como lida' }).click();
    await expect(page.getByText('Leitura de hoje feita.')).toBeVisible();
    await page.goto('/inicio');
    await expect(page.getByText('Back to Base · Dia 2 de 365')).toBeVisible();
  });

  test('abrir o leitor e grifar um versículo', async ({ page }) => {
    await entrar(page);
    await page.goto('/leitura?dia=1');
    const v = page.locator('[aria-label^="Versículo 1"]').first();
    await v.focus();
    await page.keyboard.press('Enter');
    await page.getByRole('button', { name: 'Grifar em Claro' }).click();
    await expect(page.locator('[aria-label="Versículo 1, grifado em Claro"]').first()).toBeVisible();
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
    await expect(page.locator('figure blockquote')).toBeVisible();
    const [download] = await Promise.all([
      page.waitForEvent('download'),
      page.getByRole('button', { name: 'Compartilhar' }).click(),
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
