/**
 * Entwickler-Vorschau der Story-Bilder:
 *   preview-story.html                 alle Bilder im Raster (480×270) mit Zeit je Bild, dazu Ersatzbild und Titel
 *   preview-story.html?id=ch1_moon&w=960   nur ein Bild in anderer Größe
 *   preview-story.html?title=1         nur der animierte Titelhintergrund (960×540) mit Zeit je Bild
 *   preview-story.html?warm=1          jedes Bild vorher einmal unsichtbar malen (Zeit ohne Aufwärmen)
 * Ergebnis für Skripte: window.__story = { done, times: { id: ms }, titleMs }
 */
import { STORY_IMAGE_IDS, paintStory, paintTitle } from '../art/story';

const q = new URLSearchParams(location.search);
const grid = document.getElementById('grid')!, info = document.getElementById('info')!;
const W = Number(q.get('w') ?? 480), H = Math.round((W * 9) / 16);
const res: { done: boolean; times: Record<string, number>; titleMs: number } = { done: false, times: {}, titleMs: 0 };
(window as unknown as { __story: typeof res }).__story = res;

function cell(id: string, w: number, h: number): { c: HTMLCanvasElement; cap: HTMLElement } {
  const fig = document.createElement('figure'), c = document.createElement('canvas'), cap = document.createElement('figcaption');
  c.width = w; c.height = h; c.id = 'c_' + id; fig.id = 'f_' + id;
  fig.append(c, cap); grid.appendChild(fig);
  return { c, cap };
}

function titleLoop(): void {
  const { c, cap } = cell('title', 960, 540);
  let n = 0, sum = 0, max = 0;
  const t0 = performance.now();
  const frame = (): void => {
    const a = performance.now();
    paintTitle(c, (a - t0) / 1000);
    const d = performance.now() - a;
    if (n > 0) { sum += d; max = Math.max(max, d); }
    n++;
    if (n > 1) { res.titleMs = sum / (n - 1); cap.innerHTML = `<b>Titel</b> – erstes Bild ${first.toFixed(1)} ms, danach Ø ${(sum / (n - 1)).toFixed(2)} ms, max ${max.toFixed(2)} ms`; }
    requestAnimationFrame(frame);
  };
  const a0 = performance.now(); paintTitle(c, 0); const first = performance.now() - a0; n = 1;
  requestAnimationFrame(frame);
}

async function run(): Promise<void> {
  const only = q.get('id');
  if (q.get('title')) { titleLoop(); res.done = true; return; }
  const ids = only ? only.split(',') : [...STORY_IMAGE_IDS, 'unbekannt_ersatz'];
  let total = 0, worst = 0;
  for (const id of ids) {
    const { c, cap } = cell(id, W, H);
    if (q.get('warm')) { const t = document.createElement('canvas'); t.width = W; t.height = H; paintStory(id, t); }
    const a = performance.now();
    paintStory(id, c);
    const d = performance.now() - a;
    res.times[id] = d; total += d; worst = Math.max(worst, d);
    cap.innerHTML = `<b>${id}</b> – ${d.toFixed(1)} ms`;
    await new Promise((r) => setTimeout(r, 0));
  }
  info.textContent = `${ids.length} Bilder, Ø ${(total / ids.length).toFixed(1)} ms, max ${worst.toFixed(1)} ms`;
  if (!only) titleLoop();
  res.done = true;
}
void run();
