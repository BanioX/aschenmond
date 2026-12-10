import { expect, test } from '@playwright/test';
import { boot, newGame, playing, watchErrors } from './helpers';

test('Rasten speichert, nach dem Neuladen geht es weiter', async ({ page }) => {
  const errs = watchErrors(page);
  await boot(page);
  await newGame(page, 1, 'grauhafen');
  await page.evaluate(() => { const s = (window as any).aschenmond.session; s.save.gold = 1234; s.run({ rest: true }); });
  await page.waitForTimeout(1200);
  await page.reload({ waitUntil: 'load' });
  await page.waitForFunction(() => (window as any).aschenmond, null, { timeout: 45_000 });
  await expect(page.locator('.title .btn.primary')).toContainText(/Weiter/, { timeout: 30_000 });
  await page.locator('.title .btn.primary').click();
  await playing(page);
  const st = await page.evaluate(() => { const s = (window as any).aschenmond.session.save; return { gold: s.gold, map: s.map }; });
  expect(st).toEqual({ gold: 1234, map: 'grauhafen' });
  expect(errs).toEqual([]);
});

test('Lasttest mit 80 Gegnern läuft ohne Fehler und speichert nichts', async ({ page }) => {
  const errs = watchErrors(page);
  await boot(page, '?stress');
  await page.waitForFunction(() => (window as any).aschenmond.session?.world?.actors.length > 80, null, { timeout: 60_000 });
  await page.waitForTimeout(4000);
  const n = await page.evaluate(() => (window as any).aschenmond.session.world.actors.filter((a: any) => a.kind === 'foe').length);
  expect(n).toBeGreaterThanOrEqual(40);
  const keys = await page.evaluate(() => Object.keys(localStorage).filter((k) => k.includes('slot')));
  expect(keys).toEqual([]);
  expect(errs).toEqual([]);
});
