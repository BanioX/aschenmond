import type { Page } from '@playwright/test';

/** Sammelt Fehler der Seite, damit jeder Test am Ende prüfen kann, dass keiner auftrat. */
export function watchErrors(page: Page): string[] {
  const errs: string[] = [];
  page.on('pageerror', (e) => errs.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  return errs;
}

/** Lädt das Spiel und wartet auf window.aschenmond. */
export async function boot(page: Page, query = ''): Promise<void> {
  await page.goto('/' + query, { waitUntil: 'load' });
  await page.waitForFunction(() => (window as any).aschenmond, null, { timeout: 45_000 });
}

/** Neues Spiel in einem Platz, Szenen überspringen, bis gespielt wird. */
export async function newGame(page: Page, slot = 1, map?: string): Promise<void> {
  await page.evaluate(async (slot) => { await (window as any).aschenmond.newGame(slot, 'normal'); }, slot);
  await playing(page);
  if (map) {
    await page.evaluate(async (m) => { await (window as any).aschenmond.session.enter(m); }, map);
    await playing(page);
  }
}

/** Wartet, bis das Spiel läuft; Szenen werden übersprungen. */
export async function playing(page: Page): Promise<void> {
  await page.waitForFunction(() => {
    const a = (window as any).aschenmond;
    if (a.scenes?.open) a.scenes.skip();
    return a.session?.mode === 'play';
  }, null, { timeout: 45_000, polling: 250 });
}
