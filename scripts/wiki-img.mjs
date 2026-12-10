/**
 * Bilder für das Wiki aus dem Spiel selbst: wiki/img/*.png (gemeinsam für Deutsch und Englisch).
 *
 *   npm run wiki:img
 *
 * - Figuren (Gegner, Begleiter, Beschwörungen, Personen, Gestalten, Held), Symbole aus dem Atlas und
 *   Story-Bilder: auf einem eigenen Vite-Dev-Server (Port ab 5181), der die Spielmodule direkt lädt.
 * - Eine Aufnahme je Karte: eigener Build in einen temporären Ordner und `vite preview` auf Port 4180.
 * Beide Server startet und beendet das Skript selbst. Playwright und Chromium müssen vorhanden sein.
 */
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { existsSync, mkdirSync, mkdtempSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import net from 'node:net';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(join(root, 'package.json'));
const { chromium } = require('playwright');
const VITE = join(root, 'node_modules/vite/bin/vite.js');
const OUT = join(root, 'wiki/img');
const PREVIEW_PORT = 4180;
const LAUNCH = { args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] };
/** Story-Bilder ohne Spoiler (Enden und Nachspiele bleiben draußen) */
const STORY = ['ch1_moon', 'ch1_ashfall', 'ch2_title', 'ch3_title'];
/** Atlas-Bilder, die das Wiki zeigt */
const ATLAS = [/^ic_/, /^cat_/, /^el_/, /^form_/, /^sum_/, /^ammo_/, /^sh_/, /^st_/, /^ui_moon_/, /^logo$/, /^app_icon$/];

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const procs = [];
const tmpDirs = [];
let stopping = false;

function free(port) {
  return new Promise((res) => {
    const s = net.createServer().once('error', () => res(false)).once('listening', () => s.close(() => res(true)));
    s.listen(port, '127.0.0.1');
  });
}
async function waitHttp(url, ms = 60000) {
  const t0 = Date.now();
  while (Date.now() - t0 < ms) {
    try { const r = await fetch(url); if (r.ok) return; } catch { /* noch nicht da */ }
    await sleep(300);
  }
  throw new Error('Server antwortet nicht: ' + url);
}
function start(args, label) {
  const p = spawn(process.execPath, [VITE, ...args], { cwd: root, stdio: ['ignore', 'pipe', 'pipe'], detached: true });
  let log = '';
  p.stdout.on('data', (d) => { log += d; });
  p.stderr.on('data', (d) => { log += d; });
  p.on('exit', (code) => { if (code && !stopping) console.error(`${label} beendet (${code}):\n${log.slice(-2000)}`); });
  procs.push(p);
  return p;
}
function stopAll() {
  stopping = true;
  for (const p of procs) { try { process.kill(-p.pid, 'SIGTERM'); } catch { /* schon weg */ } }
  for (const d of tmpDirs) rmSync(d, { recursive: true, force: true });
}
process.on('SIGINT', () => { stopAll(); process.exit(130); });

const saveDataUrl = (name, url) => writeFileSync(join(OUT, name + '.png'), Buffer.from(url.split(',')[1], 'base64'));

// ================================================================================================
// Figuren, Symbole, Story-Bilder (Dev-Server)

async function devImages(browser) {
  let port = 5181;
  while (!(await free(port))) port++;
  start(['--port', String(port), '--strictPort'], 'Dev-Server');
  const base = `http://localhost:${port}`;
  await waitHttp(base + '/preview.html');
  const page = await browser.newPage();
  page.on('pageerror', (e) => console.error('Seitenfehler:', e.message));
  await page.goto(base + '/preview.html?k=hero');
  await page.waitForLoadState('networkidle');

  // Figuren
  const figures = await page.evaluate(async () => {
    const { renderStill } = await import('/src/render/bake.ts');
    const { FOES } = await import('/src/data/foes.ts');
    const { NPCS } = await import('/src/data/story/index.ts');
    const { FORMS } = await import('/src/data/arsenal.ts');
    const { heroLook } = await import('/src/play/look.ts');
    const { fresh } = await import('/src/core/save.ts');
    const list = [];
    for (const [id, f] of Object.entries(FOES)) list.push(['foe_' + id, f.look]);
    for (const [id, n] of Object.entries(NPCS)) if (n.look) list.push(['npc_' + id, n.look]);
    for (const [id, f] of Object.entries(FORMS)) if (f.look) list.push(['shape_' + id, f.look]);
    list.push(['hero', heroLook(fresh('normal'))]);
    const S = 700, LIMIT = 380, PAD = 4;
    const bbox = (c) => {
      const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
      let x0 = c.width, y0 = c.height, x1 = -1, y1 = -1;
      for (let y = 0; y < c.height; y++) for (let x = 0; x < c.width; x++) if (d[(y * c.width + x) * 4 + 3]) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
      return x1 < 0 ? null : { x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 };
    };
    const draw = (look, scale) => { const c = document.createElement('canvas'); c.width = S; c.height = S; renderStill(look, 'idle', 0.1, 1, scale, c); return c; };
    const out = [];
    for (const [name, look] of list) {
      try {
        const b1 = bbox(draw(look, 1));
        if (!b1) { out.push([name, null]); continue; }
        // so groß wie möglich (höchstens ×3, Bild etwa 300 px hoch), ohne die Arbeitsfläche des Bäckers zu sprengen
        const scale = Math.max(1, Math.min(3, Math.floor(Math.min(300 / b1.h, 360 / b1.w, LIMIT / b1.h, LIMIT / b1.w))));
        const c = draw(look, scale), b = bbox(c);
        const o = document.createElement('canvas'); o.width = b.w + PAD * 2; o.height = b.h + PAD * 2;
        const g = o.getContext('2d'); g.imageSmoothingEnabled = false;
        g.drawImage(c, b.x, b.y, b.w, b.h, PAD, PAD, b.w, b.h);
        out.push([name, o.toDataURL('image/png')]);
      } catch (e) { out.push([name, null, String(e)]); }
    }
    return out;
  });
  let n = 0;
  for (const [name, url, err] of figures) {
    if (url) { saveDataUrl(name, url); n++; } else console.warn(`Keine Figur für ${name}${err ? ': ' + err : ''}`);
  }
  console.log(`Figuren: ${n}`);

  // Symbole aus dem Atlas (doppelt so groß, ohne Glättung)
  const icons = await page.evaluate(async (pats) => {
    const res = await fetch('/assets/atlas.json');
    const json = await res.json();
    const img = new Image(); img.src = '/assets/atlas.png'; await img.decode();
    const re = pats.map((s) => new RegExp(s));
    const out = [];
    for (const [name, f] of Object.entries(json.frames)) {
      if (!re.some((r) => r.test(name))) continue;
      const { x, y, w, h } = f.frame;
      const c = document.createElement('canvas'); c.width = w * 2; c.height = h * 2;
      const g = c.getContext('2d'); g.imageSmoothingEnabled = false;
      g.drawImage(img, x, y, w, h, 0, 0, w * 2, h * 2);
      out.push([name, c.toDataURL('image/png')]);
    }
    return out;
  }, ATLAS.map((r) => r.source));
  for (const [name, url] of icons) saveDataUrl(name, url);
  console.log(`Symbole: ${icons.length}`);

  // Story-Bilder
  const story = await page.evaluate(async (ids) => {
    const { paintStory, STORY_IMAGE_IDS } = await import('/src/art/story.ts');
    return ids.filter((id) => STORY_IMAGE_IDS.includes(id)).map((id) => {
      const c = document.createElement('canvas'); c.width = 640; c.height = 360;
      paintStory(id, c);
      return [id, c.toDataURL('image/png')];
    });
  }, STORY);
  for (const [id, url] of story) saveDataUrl('story_' + id, url);
  console.log(`Story-Bilder: ${story.length}`);
  const maps = await page.evaluate(async () => Object.keys((await import('/src/data/story/index.ts')).MAPS));
  await page.close();
  return maps;
}

// ================================================================================================
// Karten (eigener Build, Vorschau auf Port 4180)

async function mapImages(browser, ids) {
  if (!(await free(PREVIEW_PORT))) throw new Error(`Port ${PREVIEW_PORT} ist belegt.`);
  const dist = mkdtempSync(join(tmpdir(), 'aschenmond-wiki-'));
  tmpDirs.push(dist);
  console.log('Baue das Spiel für die Kartenbilder …');
  await new Promise((res, rej) => {
    const p = spawn(process.execPath, [VITE, 'build', '--outDir', dist, '--emptyOutDir', '--logLevel', 'warn'], { cwd: root, stdio: 'inherit' });
    p.on('exit', (code) => (code ? rej(new Error('vite build fehlgeschlagen')) : res()));
  });
  start(['preview', '--outDir', dist, '--port', String(PREVIEW_PORT), '--strictPort'], 'Vorschau');
  const base = `http://localhost:${PREVIEW_PORT}`;
  await waitHttp(base + '/');

  const ctx = await browser.newContext({ viewport: { width: 640, height: 360 }, locale: 'de-DE' });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => console.error('Seitenfehler:', e.message));
  await page.goto(base + '/');
  await page.waitForFunction(() => window.aschenmond && document.querySelector('#splash') === null, null, { timeout: 90000 });
  await page.evaluate(() => window.aschenmond.newGame(0, 'normal'));
  let n = 0;
  for (const id of ids) {
    const ok = await page.evaluate(async (id) => {
      const a = window.aschenmond;
      const skip = () => { if (a.scenes.open) a.scenes.skip(); if (a.dialog.open) a.dialog.end(); };
      skip();
      a.session.clock.time = 720 * 10 + 360; // Mittag
      try { await a.session.enter(id); } catch { return false; }
      for (let i = 0; i < 150 && (a.session.mode !== 'play' || a.scenes.open || a.dialog.open); i++) { skip(); await new Promise((r) => setTimeout(r, 100)); }
      a.hud.show(false); a.touch.show(false);
      document.querySelectorAll('.area-title, .toast, #toasts').forEach((e) => { e.style.display = 'none'; });
      await new Promise((r) => setTimeout(r, 2500));
      return a.session.mode === 'play';
    }, id);
    if (!ok) { console.warn(`Karte ${id}: kein Spielbild`); continue; }
    await page.screenshot({ path: join(OUT, `map_${id}.png`) });
    n++;
  }
  console.log(`Karten: ${n} von ${ids.length}`);
  await ctx.close();
}
// ================================================================================================

mkdirSync(OUT, { recursive: true });
for (const f of readdirSync(OUT)) if (f.endsWith('.png')) rmSync(join(OUT, f));
const browser = await chromium.launch(LAUNCH);
try {
  const maps = await devImages(browser);
  await mapImages(browser, maps);
} finally {
  await browser.close();
  stopAll();
}
const files = readdirSync(OUT).filter((f) => f.endsWith('.png'));
const bytes = files.reduce((a, f) => a + statSync(join(OUT, f)).size, 0);
console.log(`wiki/img: ${files.length} Bilder, ${(bytes / 1024 / 1024).toFixed(1)} MB. Danach: npm run wiki`);
if (!existsSync(join(root, 'wiki'))) console.log('Hinweis: wiki/ fehlt noch – npm run wiki erzeugt die Seiten.');
