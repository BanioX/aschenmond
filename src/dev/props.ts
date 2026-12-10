/**
 * Entwickler-Vorschau der Kulissen:
 *  preview-props.html?map=town&z=2        Testkarte je Bauart (town, forest, marsh, cave, crypt, ruins, crater, arena, mountain, yard)
 *  preview-props.html?props=all&theme=forest   Tafel aller Requisiten eines Themas (theme=* : mehrere Themen)
 * Parameter: z (Zoom), cx/cy (Bildmitte in Weltfeldern), night=1 (grobe Nachtfärbung zum Prüfen).
 */
import { generate, PROP_INFO, type MapDef, type Layout } from '../core/gen';
import { paintGround } from '../render/paint/ground';
import { paintProp, propCacheSize } from '../render/paint/props';
import { paintDecal, type DecalKind } from '../render/paint/decals';
import { themeOf, THEME_IDS } from '../render/paint/themes';
import { Baker, DIR_SRC, type Look } from '../render/bake';

const q = new URLSearchParams(location.search);
const out = document.getElementById('out')!, info = document.getElementById('info')!;
const zoom = Number(q.get('z') ?? 1);

const HERO: Look = { t: 'human', skin: '#d7a98a', hair: '#3a2a22', torso: '#4b3b5c', legs: '#3a3330', boots: '#2b2220', belt: '#6b4a2a', cape: '#5a1f2a', pauldrons: '#8a8f99', gloves: '#4a3a30', weaponR: { kind: 'sword' }, shield: { kind: 'buckler', c: '#7a6a5a' } };

const LAYOUTS: Record<string, { layout: Layout; theme: string; w: number; h: number; extra?: Partial<MapDef> }> = {
  town: { layout: 'town', theme: 'town', w: 50, h: 44, extra: { props: [{ type: 'well', x: 25, y: 22 }, { type: 'stall', x: 21, y: 24 }, { type: 'forge', x: 30, y: 25 }, { type: 'anvil', x: 31.5, y: 27 }, { type: 'banner', x: 23, y: 27 }, { type: 'cart', x: 27, y: 30 }], clear: [[25, 25, 5]] } },
  forest: { layout: 'forest', theme: 'forest', w: 44, h: 44, extra: { props: [{ type: 'campfire', x: 22, y: 22 }, { type: 'tent', x: 25, y: 20 }, { type: 'signpost', x: 20, y: 25 }], clear: [[22, 22, 4]] } },
  marsh: { layout: 'marsh', theme: 'marsh', w: 44, h: 44, extra: { props: [{ type: 'boat', x: 18, y: 24 }, { type: 'gallows', x: 26, y: 20 }, { type: 'cage', x: 24, y: 26 }], clear: [[22, 22, 4]] } },
  cave: { layout: 'cave', theme: 'mine', w: 40, h: 40 },
  crypt: { layout: 'crypt', theme: 'abbey', w: 40, h: 40, extra: { props: [{ type: 'bell', x: 20, y: 18 }, { type: 'coffin', x: 17, y: 22 }, { type: 'bookshelf', x: 23, y: 22 }] } },
  ruins: { layout: 'ruins', theme: 'ruins', w: 44, h: 44, extra: { props: [{ type: 'portal', x: 22, y: 19 }, { type: 'statue', x: 18, y: 22 }], clear: [[22, 22, 4]] } },
  crater: { layout: 'crater', theme: 'scar', w: 44, h: 44, extra: { props: [{ type: 'moonshard', x: 22, y: 18 }], clear: [[22, 22, 4]] } },
  arena: { layout: 'arena', theme: 'throne', w: 34, h: 34, extra: { props: [{ type: 'throne', x: 17, y: 10 }] } },
  mountain: { layout: 'mountain', theme: 'snow', w: 44, h: 44, extra: { clear: [[22, 22, 4]] } },
  desert: { layout: 'ruins', theme: 'desert', w: 44, h: 44, extra: { clear: [[22, 22, 4]] } },
  yard: { layout: 'yard', theme: 'yard', w: 30, h: 30, extra: { props: [{ type: 'dummy', x: 12, y: 12 }, { type: 'dummy', x: 18, y: 12 }, { type: 'dummy', x: 15, y: 17 }, { type: 'chest', x: 10, y: 20, v: 1 }] } },
};

function bakeHero(): { c: HTMLCanvasElement; ox: number; oy: number } {
  const sheets = new Map<string, HTMLCanvasElement>(), frames = new Map<string, [string, number, number, number, number]>();
  const b = new Baker((k, c) => sheets.set(k, c), (s, n, x, y, w, h) => frames.set(n, [s, x, y, w, h]));
  const set = b.bake({ key: 'hero', look: HERO, anims: ['idle'] }); b.flush();
  const m = set.anims.idle.dirs[DIR_SRC[1][0]][0], [s, x, y, w, h] = frames.get(m.frame)!;
  const c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d')!.drawImage(sheets.get(s)!, x, y, w, h, 0, 0, w, h);
  return { c, ox: m.ox, oy: m.oy };
}

function showMap(name: string): void {
  const L = LAYOUTS[name] ?? LAYOUTS.forest;
  const cx = L.w / 2, cy = L.h / 2;
  const def: MapDef = {
    id: 'pv_' + name, name: [name, name], ch: 1, kind: 'wild', layout: L.layout, w: L.w, h: L.h, theme: L.theme, music: 'wild1', light: 'outdoor',
    spawns: { start: [cx, L.h - 4] }, exits: [{ x: cx, y: L.h - 3, to: 'x', spawn: 'start', label: 'x' }, { x: 4, y: cy, to: 'x', spawn: 'start', label: 'x' }],
    altars: [[cx + 3, cy + 3]], chests: [{ x: cx - 4, y: cy + 4, id: 'c1', loot: 'x' }], ...(L.extra ?? {}),
  };
  const map = generate(def);
  const th = themeOf(q.get('theme') ?? L.theme);
  // Bildbereich der ganzen Karte
  const minX = -map.h * 32 - 64, maxX = map.w * 32 + 64, minY = -260, maxY = (map.w + map.h) * 16 + 64;
  const W = Math.ceil((maxX - minX) / 512) * 512, H = Math.ceil((maxY - minY) / 512) * 512;
  const big = document.createElement('canvas'); big.width = W; big.height = H;
  const g = big.getContext('2d')!;
  g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
  const ox0 = Math.floor(minX / 512) * 512, oy0 = Math.floor(minY / 512) * 512;
  const chunk = document.createElement('canvas'); chunk.width = chunk.height = 512;
  const cg = chunk.getContext('2d')!;
  let tSum = 0, n = 0, tMax = 0;
  for (let y = 0; y < H; y += 512) for (let x = 0; x < W; x += 512) {
    cg.clearRect(0, 0, 512, 512);
    const t0 = performance.now();
    paintGround(cg, map, th, ox0 + x, oy0 + y, 512, 512);
    const dt = performance.now() - t0; tSum += dt; n++; tMax = Math.max(tMax, dt);
    g.drawImage(chunk, x, y);
  }
  // Requisiten tiefensortiert, plus Held am Start
  const t1 = performance.now();
  const items = map.props.map((p) => ({ x: p.x, y: p.y, art: paintProp(p.type, p.v, p.s, p.rot, th) }));
  const tp = performance.now() - t1;
  const hero = bakeHero();
  items.push({ x: cx, y: L.h - 6, art: hero });
  items.sort((a, b) => a.x + a.y - (b.x + b.y));
  for (const it of items) { const sx = (it.x - it.y) * 32 - ox0, sy = (it.x + it.y) * 16 - oy0; g.drawImage(it.art.c, Math.round(sx - it.art.ox), Math.round(sy - it.art.oy)); }
  if (q.get('night')) { g.globalCompositeOperation = 'multiply'; g.fillStyle = th.night; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'source-over'; }
  // Ausschnitt anzeigen
  const vw = innerWidth, vh = innerHeight;
  const fx = Number(q.get('cx') ?? cx), fy = Number(q.get('cy') ?? cy);
  const sx = (fx - fy) * 32 - ox0, sy = (fx + fy) * 16 - oy0;
  const view = document.createElement('canvas'); view.width = vw; view.height = vh;
  const vg = view.getContext('2d')!; vg.imageSmoothingEnabled = false;
  vg.fillStyle = '#000'; vg.fillRect(0, 0, vw, vh);
  vg.drawImage(big, sx - vw / 2 / zoom, sy - vh / 2 / zoom, vw / zoom, vh / zoom, 0, 0, vw, vh);
  out.appendChild(view);
  info.textContent = `${name} (${th.id}) ${map.w}×${map.h}, Boden: ${n} Chunks, Ø ${(tSum / n).toFixed(1)} ms, max ${tMax.toFixed(1)} ms; Requisiten ${map.props.length} in ${tp.toFixed(0)} ms, Cache ${propCacheSize()}`;
}

function showProps(): void {
  const all = ['house', 'citywall', 'wall', 'cliff', 'fence', 'waystone', 'stairs', 'chest', ...Object.keys(PROP_INFO)];
  const themes = (q.get('theme') ?? 'forest') === '*' ? ['town', 'snow', 'desert', 'throne'] : [q.get('theme') ?? 'forest'];
  const cols = 10, cw = 150, ch = 190;
  for (const tn of themes) {
    const th = themeOf(tn);
    const rows = Math.ceil(all.length / cols);
    const c = document.createElement('canvas'); c.width = cols * cw; c.height = rows * ch + 20;
    const g = c.getContext('2d')!;
    g.fillStyle = th.ground[0][1]; g.fillRect(0, 0, c.width, c.height);
    g.fillStyle = '#fff'; g.font = '12px sans-serif'; g.fillText(th.id, 4, 14);
    all.forEach((type, i) => {
      const x = (i % cols) * cw + cw / 2, y = Math.floor(i / cols) * ch + ch - 22 + 20;
      const rot = type === 'house' ? 43 : 0, s = type === 'house' ? 0.45 : 1;
      const v = Number(q.get('v') ?? 0);
      const a = paintProp(type, v, s, rot, th);
      g.strokeStyle = 'rgba(0,0,0,0.25)'; g.beginPath(); g.moveTo(x - 32, y); g.lineTo(x, y - 16); g.lineTo(x + 32, y); g.lineTo(x, y + 16); g.closePath(); g.stroke();
      g.drawImage(a.c, Math.round(x - a.ox), Math.round(y - a.oy));
      g.fillStyle = '#eee'; g.fillText(type, x - cw / 2 + 4, y + 20);
    });
    // Bodenzeichen
    const dk: DecalKind[] = ['blood', 'scorch', 'frost', 'rune', 'crack', 'leaves'];
    const d = document.createElement('canvas'); d.width = 6 * 110; d.height = 60; const dg = d.getContext('2d')!; dg.fillStyle = th.ground[0][1]; dg.fillRect(0, 0, d.width, 60);
    dk.forEach((k, i) => dg.drawImage(paintDecal(k), i * 110 + 6, 6));
    const wrap = document.createElement('div'); wrap.style.zoom = String(zoom); wrap.appendChild(c); wrap.appendChild(d); out.appendChild(wrap);
  }
  info.textContent = `Requisiten: ${all.length}, Themen verfügbar: ${THEME_IDS.join(', ')}`;
}

if (q.get('props')) showProps(); else showMap(q.get('map') ?? 'forest');
(window as unknown as { done: boolean }).done = true;
