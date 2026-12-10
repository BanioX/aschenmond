import { expect, test } from '@playwright/test';
import { boot, newGame, watchErrors } from './helpers';

test('Titel erscheint und ein neues Spiel startet im Übungshof', async ({ page }) => {
  const errs = watchErrors(page);
  await boot(page);
  await expect(page.locator('.title .btn.primary')).toBeVisible({ timeout: 30_000 });
  await expect(page.locator('.title')).toContainText(/Neues Spiel|Weiter/);
  await newGame(page);
  const map = await page.evaluate(() => (window as any).aschenmond.session.save.map);
  expect(map).toBe('grauhafen_yard');
  expect(errs).toEqual([]);
});

test('Englisch über die Sprache des Browsers', async ({ browser }) => {
  const ctx = await browser.newContext({ locale: 'en-US' });
  const page = await ctx.newPage();
  await boot(page);
  await expect(page.locator('.title .btn.primary')).toBeVisible({ timeout: 30_000 });
  await expect(page.locator('.title')).toContainText(/New Game|Continue/);
  await ctx.close();
});
