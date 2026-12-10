import { expect, test } from '@playwright/test';
import { boot, newGame, watchErrors } from './helpers';

test('Gesten mit Maus lösen Aktionen in allen acht Feldern aus', async ({ page }) => {
  const errs = watchErrors(page);
  await boot(page);
  await newGame(page, 2);
  const fields: [string, boolean][] = [['1', false], ['1', true], ['2', false], ['2', true], ['3', false], ['3', true], ['4', false], ['4', true]];
  for (const [k, shift] of fields) {
    if (shift) await page.keyboard.down('Shift');
    await page.keyboard.press('Digit' + k);
    if (shift) await page.keyboard.up('Shift');
    await page.waitForTimeout(150);
    // Tippen (linke Maus) und Wischen nach oben (rechte Maus)
    await page.mouse.move(700, 300); await page.mouse.down(); await page.waitForTimeout(50); await page.mouse.up();
    await page.waitForTimeout(600);
    await page.mouse.move(640, 400); await page.mouse.down({ button: 'right' }); await page.mouse.move(640, 320, { steps: 4 }); await page.mouse.up({ button: 'right' });
    await page.waitForTimeout(700);
    await page.evaluate(() => { const h = (window as any).aschenmond.session.world.hero; h.mp = 999; h.sta = 999; });
  }
  const used: string[] = await page.evaluate(() => Object.keys((window as any).aschenmond.session.hero.used ?? {}));
  const prefixes = new Set(used.map((u) => u.split('_')[0]));
  expect(prefixes.size).toBeGreaterThanOrEqual(6);
  expect(errs).toEqual([]);
});

test('Ringmenü öffnet mit Tab und schließt mit Escape', async ({ page }) => {
  await boot(page);
  await newGame(page, 2);
  await page.keyboard.press('Tab');
  await expect.poll(() => page.evaluate(() => (window as any).aschenmond.ring.isOpen)).toBe(true);
  await page.keyboard.press('Escape');
  await expect.poll(() => page.evaluate(() => (window as any).aschenmond.ring.isOpen)).toBe(false);
});

test('Pause-Menü und Einstellungen', async ({ page }) => {
  await boot(page);
  await newGame(page, 2);
  await page.keyboard.press('Escape');
  await expect(page.locator('.menu-list')).toBeVisible();
  await page.locator('.menu-list .btn', { hasText: 'Einstellungen' }).click();
  await expect(page.locator('.tabs')).toContainText('Gesten');
});
