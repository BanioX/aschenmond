// Dauertest: spielt eine Stunde (oder SOAK_MIN Minuten) mit zufälligen Gesten, wechselt alle zwei Minuten die Karte
// und misst nach erzwungener Speicherbereinigung den JS-Speicher. Braucht die Vorschau (npm run preview, Port 4176).
// Ergebnis: docs/SOAK.md
import { chromium } from 'playwright';
import { writeFileSync } from 'node:fs';

const MIN = Number(process.env.SOAK_MIN ?? 60);
const BASE = process.env.SOAK_URL ?? 'http://localhost:4176/';
const MAPS = ['sturmklippen', 'fluesterwald', 'weidenmoor', 'grauhafen', 'salzminen', 'frostpass', 'narbe', 'aschenwueste'];
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--js-flags=--expose-gc'] });
const p = await (await b.newContext({ locale: 'de-DE', viewport: { width: 1280, height: 720 } })).newPage();
const errs = [];
p.on('pageerror', (e) => errs.push(e.message));
p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
await p.goto(BASE, { waitUntil: 'load' });
await p.waitForFunction(() => window.aschenmond, null, { timeout: 60000 });
await p.evaluate(async () => { await window.aschenmond.newGame(3, 'story'); });
const playing = () => p.waitForFunction(() => { const a = window.aschenmond; if (a.scenes?.open) a.scenes.skip(); if (a.menuOpen) document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', code: 'Escape' })); return a.session?.mode === 'play'; }, null, { timeout: 60000, polling: 300 });
await playing();
const rows = [];
const t0 = Date.now();
let mi = 0, nextMap = 0;
const sample = async () => {
  const s = await p.evaluate(() => {
    window.gc?.();
    const a = window.aschenmond, w = a.session?.world;
    return { heap: Math.round(performance.memory.usedJSHeapSize / 1048576), actors: w?.actors.length ?? 0, nodes: document.getElementsByTagName('*').length, tex: Object.keys(a.scene?.textures?.list ?? {}).length };
  });
  rows.push({ min: Math.round((Date.now() - t0) / 6000) / 10, ...s, map: MAPS[(mi - 1 + MAPS.length) % MAPS.length] });
  console.log(JSON.stringify(rows[rows.length - 1]));
};
while (Date.now() - t0 < MIN * 60000) {
  if (Date.now() >= nextMap) {
    const m = MAPS[mi++ % MAPS.length];
    await p.evaluate(async (m) => { await window.aschenmond.session.enter(m); }, m).catch((e) => errs.push('enter ' + m + ': ' + e.message));
    await playing().catch(() => undefined);
    nextMap = Date.now() + 120000;
    await sample();
  }
  // Zufällige Eingaben: Feld wählen, laufen, tippen, wischen, halten
  const k = String(1 + Math.floor(Math.random() * 4));
  if (Math.random() < 0.3) await p.keyboard.down('Shift');
  await p.keyboard.press('Digit' + k);
  await p.keyboard.up('Shift');
  const dir = ['KeyW', 'KeyA', 'KeyS', 'KeyD'][Math.floor(Math.random() * 4)];
  await p.keyboard.down(dir);
  await p.mouse.move(640 + (Math.random() - 0.5) * 300, 360 + (Math.random() - 0.5) * 200);
  const r = Math.random();
  if (r < 0.4) { await p.mouse.down(); await p.waitForTimeout(50); await p.mouse.up(); }
  else if (r < 0.8) { await p.mouse.down({ button: 'right' }); await p.mouse.move(640 + (Math.random() - 0.5) * 200, 360 + (Math.random() - 0.5) * 200, { steps: 3 }); await p.mouse.up({ button: 'right' }); }
  else { await p.mouse.down(); await p.waitForTimeout(400); await p.mouse.up(); }
  await p.waitForTimeout(400);
  await p.keyboard.up(dir);
  await p.evaluate(() => { const a = window.aschenmond; if (a.scenes?.open) a.scenes.skip(); const h = a.session?.world?.hero; if (h) { h.hp = Math.max(h.hp, 50); h.mp = 999; h.sta = 999; } if (a.session && a.session.mode !== 'play' && a.session.mode !== 'ring') { document.querySelector('#ui .btn.primary, #ui .back')?.click(); } }).catch(() => undefined);
}
await sample();
await b.close();
const first = rows[Math.min(2, rows.length - 1)], last = rows[rows.length - 1];
const md = `# Dauertest

Erzeugt von \`node scripts/soak.mjs\` (${MIN} Minuten, Software-WebGL, zufällige Gesten, Kartenwechsel alle zwei Minuten).
Speicher nach erzwungener Bereinigung (\`gc()\`).

| Minute | Karte | JS-Speicher (MB) | Figuren | DOM-Knoten | Texturen |
|---:|---|---:|---:|---:|---:|
${rows.map((r) => `| ${r.min} | ${r.map} | ${r.heap} | ${r.actors} | ${r.nodes} | ${r.tex} |`).join('\n')}

- Speicher ab der dritten Messung: ${first.heap} MB → ${last.heap} MB (${last.heap - first.heap >= 0 ? '+' : ''}${last.heap - first.heap} MB)
- Texturen: ${first.tex} → ${last.tex}, DOM-Knoten: ${first.nodes} → ${last.nodes}
- Fehler der Seite: ${errs.length ? errs.length + '\n\n```\n' + [...new Set(errs)].slice(0, 20).join('\n') + '\n```' : 'keine'}
`;
writeFileSync(new URL('../docs/SOAK.md', import.meta.url), md);
console.log(md);
