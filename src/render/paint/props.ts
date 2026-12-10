/**
 * Requisiten malen: Bäume, Felsen, Häuser, Mauern, Klippen, Lichtquellen, Möbel, Ruinen, Kristalle …
 * Jedes Teil wird in Metern um seinen Bodenanker gebaut (Iso-Projektion), mit Licht von oben links
 * gemalt und wie die Figuren mit harter Kante und dunkler Kontur abgeschlossen. Ergebnisse werden
 * gecacht (type|v|s|rot|theme).
 */
import type { Theme } from './themes';
import { R, Iso, box, boxC, cyl, blob, flame, glow, poly, line, shade, mix, rgba, finish, hashStr, bricks, leafCrown, texturize, type Pt } from './lib';

export interface PropArt { c: HTMLCanvasElement; ox: number; oy: number; }

type Shadow = { rx: number; ry: number; dx?: number; dy?: number; a?: number } | null;
type Painter = (g: CanvasRenderingContext2D, P: Iso, r: R, th: Theme, v: number, rot: number) => Shadow;

/** Große Teile brauchen eine größere Arbeitsfläche */
const BIG = new Set(['house', 'citywall', 'portal', 'moonshard', 'throne', 'bell', 'tent', 'gallows', 'spire']);
const scratches = new Map<number, HTMLCanvasElement>();
const cache = new Map<string, PropArt>();
export const propCacheSize = (): number => cache.size;

export function paintProp(type: string, v: number, s: number, rot: number, theme: Theme): PropArt {
  s = Math.round(s * 10) / 10 || 1;
  const key = `${type}|${v}|${s}|${rot}|${theme.id}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const big = BIG.has(type) || s > 1.35;
  const SW = big ? 768 : 340, SH = big ? 768 : 400, AX = SW / 2, AY = big ? 520 : 310;
  let scratch = scratches.get(SW);
  if (!scratch) { scratch = document.createElement('canvas'); scratch.width = SW; scratch.height = SH; scratches.set(SW, scratch); }
  const g = scratch.getContext('2d', { willReadFrequently: true })!;
  g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, SW, SH);
  g.imageSmoothingEnabled = true; g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
  const P = new Iso(AX, AY, s);
  const r = new R(hashStr(key));
  const fn = PAINTERS[type] ?? PAINTERS.rock;
  const sh = fn(g, P, r, theme, v | 0, rot | 0);
  if (!FLAT.has(type)) texturize(g, SW, SH, AY, type === 'house' || type === 'citywall' ? 0 : 14 * s);
  const soft = SOFT.has(type);
  const out = finish(scratch, AX, AY, sh ? { ...sh, rx: sh.rx * s, ry: sh.ry * s, dx: (sh.dx ?? 0) * s, dy: (sh.dy ?? 0) * s } : null, soft);
  const art: PropArt = { c: out.c, ox: out.ox, oy: out.oy };
  cache.set(key, art);
  return art;
}
/** flache Bodendekore ohne Abdunklung */
const FLAT = new Set(['rubble', 'debris', 'stones', 'bones', 'flowers', 'mushroom', 'stairs', 'bridge', 'candles', 'moonshard', 'crystal', 'shard', 'portal']);
/** Teile, die weiche Ränder behalten (flache Bodendekore) */
const SOFT = new Set<string>([]);

// ------------------------------------------------------------------------------------------------
// Hilfen
const isSnow = (th: Theme) => th.id === 'snow';
const mossy = (th: Theme) => ['forest', 'marsh', 'abbey', 'coast', 'ruins', 'yard'].includes(th.id);

/** Punkt auf einer senkrechten Fläche: Seite y = const (links sichtbar) oder x = const (rechts sichtbar) */
function onY(P: Iso, y: number, x0: number, x1: number, z0: number, z1: number) { return (u: number, w: number): Pt => P.p(x0 + (x1 - x0) * u, y, z0 + (z1 - z0) * w); }
function onX(P: Iso, x: number, y0: number, y1: number, z0: number, z1: number) { return (u: number, w: number): Pt => P.p(x, y0 + (y1 - y0) * u, z0 + (z1 - z0) * w); }
type FaceFn = (u: number, w: number) => Pt;
function faceLines(g: CanvasRenderingContext2D, f: FaceFn, c: string, rows: number, cols: number, r: R, w = 1): void {
  g.strokeStyle = c; g.lineWidth = w; g.beginPath();
  for (let i = 1; i < rows; i++) { const a = f(0, i / rows), b = f(1, i / rows); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); }
  for (let i = 0; i < rows; i++) {
    const off = (i % 2) * 0.5 / cols;
    for (let k = 0; k <= cols; k++) {
      const u = k / cols + off + (r.next() - 0.5) * 0.04; if (u <= 0.01 || u >= 0.99) continue;
      const a = f(u, i / rows), b = f(u, (i + 1) / rows); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]);
    }
  }
  g.stroke();
}
/** Moos/Schnee/Asche oben auf einer Fläche: Tupfen auf Bildpunkten */
function dust(g: CanvasRenderingContext2D, r: R, cx: number, cy: number, rx: number, ry: number, c: string, n: number): void {
  for (let i = 0; i < n; i++) {
    const a = r.next() * Math.PI * 2, d = Math.sqrt(r.next());
    blob(g, cx + Math.cos(a) * rx * d, cy + Math.sin(a) * ry * d, 2 + r.next() * 3, 1.2 + r.next() * 2, c, 0.2, -0.15);
  }
}
function rockShape(g: CanvasRenderingContext2D, r: R, cx: number, cy: number, rw: number, rh: number, th: Theme, base?: string): void {
  const c = base ?? th.stone[1];
  const n = 9, pts: Pt[] = [];
  for (let i = 0; i < n; i++) {
    const a = Math.PI + (i / (n - 1)) * Math.PI; // obere Hälfte
    const k = 0.78 + r.next() * 0.3;
    pts.push([cx + Math.cos(a) * rw * k, cy + Math.sin(a) * rh * k]);
  }
  pts.push([cx + rw * 0.95, cy + rh * 0.15], [cx + rw * 0.4, cy + rh * 0.3], [cx - rw * 0.4, cy + rh * 0.28], [cx - rw * 0.95, cy + rh * 0.12]);
  poly(g, pts, shade(c, -0.25));
  // Facetten: helle Oberseite links, dunkle rechte Seite
  const top: Pt[] = pts.slice(0, 6).map(([x, y]) => [x + (cx - x) * 0.12, y + (cy - y) * 0.12 - 1]);
  top.push([cx + rw * 0.05, cy - rh * 0.05], [cx - rw * 0.5, cy + rh * 0.02]);
  poly(g, top, mix(c, th.stone[2], 0.45));
  const right: Pt[] = [pts[6], pts[7], pts[8], pts[9], [cx + rw * 0.4, cy + rh * 0.3], [cx + rw * 0.1, cy + rh * 0.05]];
  poly(g, right, shade(c, -0.45));
  // Risse
  g.strokeStyle = rgba(shade(c, -0.6), 0.7); g.lineWidth = 1; g.beginPath();
  for (let i = 0; i < 3; i++) { const x = cx + (r.next() - 0.5) * rw, y = cy - r.next() * rh * 0.7; g.moveTo(x, y); g.lineTo(x + (r.next() - 0.3) * 6, y + 4 + r.next() * 5); }
  g.stroke();
}

// ------------------------------------------------------------------------------------------------
const PAINTERS: Record<string, Painter> = {
  // ---------- Natur ----------
  tree(g, P, r, th, v) {
    const base = P.p(0, 0, 0), s = P.s;
    const hgt = 1.05 + v * 0.1;
    const bark = th.wood[1];
    // Wurzelansatz
    for (let i = 0; i < 5; i++) { const a = -2.6 + i * 0.75 + r.next() * 0.3; line(g, [[base[0], base[1] - 5 * s], [base[0] + Math.cos(a) * 11 * s, base[1] + Math.sin(a) * 4 * s + 2]], shade(bark, -0.25 + (i < 2 ? 0.15 : 0)), 3.5 * s); }
    cyl(g, P, 0, 0, 0, hgt, 0.17, 0.12, bark);
    // Rinde
    const b0 = P.p(0, 0, 0), b1 = P.p(0, 0, hgt);
    for (let i = 0; i < 5; i++) { const x = (r.next() - 0.5) * 14 * s; line(g, [[b0[0] + x, b0[1] - 3 - r.next() * 8], [b1[0] + x * 0.7, b1[1] + 4 + r.next() * 10]], rgba(shade(bark, x > 0 ? -0.55 : -0.35), 0.7), 1); }
    // Äste in die Krone
    const t = P.p(0, 0, hgt);
    line(g, [[t[0], t[1] + 4], [t[0] - 10 * s, t[1] - 16 * s], [t[0] - 18 * s, t[1] - 26 * s]], shade(bark, -0.1), 4 * s);
    line(g, [[t[0], t[1] + 2], [t[0] + 12 * s, t[1] - 14 * s], [t[0] + 20 * s, t[1] - 20 * s]], shade(bark, -0.35), 3.5 * s);
    line(g, [[t[0], t[1]], [t[0] + 2 * s, t[1] - 24 * s]], shade(bark, -0.2), 3 * s);
    // Krone aus Klumpen
    const c = P.p(0, 0, hgt + 1.25 + v * 0.08);
    const R0 = (46 + v * 4) * s;
    const clumps: { x: number; y: number; r: number }[] = [];
    const n = 7 + v;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + r.next() * 0.5;
      const d = 0.55 + r.next() * 0.2;
      clumps.push({ x: c[0] + Math.cos(a) * R0 * d, y: c[1] + Math.sin(a) * R0 * d * 0.75 + 4 * s, r: R0 * (0.38 + r.next() * 0.14) });
    }
    clumps.push({ x: c[0] - 6 * s, y: c[1] - R0 * 0.35, r: R0 * 0.48 }, { x: c[0] + 4 * s, y: c[1] + 4, r: R0 * 0.55 });
    clumps.sort((a, b) => a.y - b.y);
    leafCrown(g, r, clumps, th.foliage, isSnow(th));
    return { rx: 50, ry: 22, dx: 16, dy: 6 };
  },
  pine(g, P, r, th, v) {
    const s = P.s;
    cyl(g, P, 0, 0, 0, 0.8, 0.14, 0.1, shade(th.wood[0], -0.1));
    const layers = 6 + (v % 2);
    const top = P.p(0, 0, 4.0 + v * 0.2), bot = P.p(0, 0, 0.55);
    const snow = isSnow(th);
    for (let i = 0; i < layers; i++) {
      const k = i / (layers - 1);
      const y = top[1] + (bot[1] - top[1]) * (0.12 + k * 0.88);
      const wdt = (9 + k * 36) * s, hgt = (20 + k * 12) * s;
      const cx = top[0] + (r.next() - 0.5) * 2;
      // gezackte Unterkante
      const pts: Pt[] = [[cx, y - hgt]];
      const teeth = 5 + Math.round(k * 4);
      for (let q = 0; q <= teeth; q++) { const u = q / teeth; const x = cx + wdt - u * wdt * 2; pts.push([x, y + (q % 2 ? -3 * s : 2 * s) + Math.sin(u * Math.PI) * 5 * s]); }
      poly(g, pts, shade(th.foliage[0], -0.15));
      // Nadel-Striche: links hell, rechts dunkel
      for (let q = 0; q < wdt * 2.2; q++) {
        const u = r.next() * 2 - 1, vv = r.next();
        const x = cx + u * wdt * (0.15 + vv * 0.85), yy = y - hgt * (1 - vv) + Math.sin((u * 0.5 + 0.5) * Math.PI) * 4 * s * vv;
        const l = -u * 0.8 + (1 - vv) * 0.5 + (r.next() - 0.5) * 0.6;
        g.strokeStyle = snow && l > 0.6 && r.next() < 0.6 ? '#e4ecf2' : l > 0.7 ? th.foliage[2] : l > 0 ? th.foliage[1] : th.foliage[0];
        g.lineWidth = 1.3; g.beginPath(); g.moveTo(x, yy); g.lineTo(x + (u < 0 ? -3 : 3) * s, yy + 3 * s); g.stroke();
      }
      if (snow) { g.fillStyle = '#dfe7ee'; g.beginPath(); g.moveTo(cx, y - hgt); g.lineTo(cx - wdt * 0.6, y - hgt * 0.35); g.lineTo(cx + wdt * 0.25, y - hgt * 0.5); g.closePath(); g.fill(); }
    }
    return { rx: 36, ry: 15, dx: 14, dy: 5 };
  },
  deadtree(g, P, r, th, v) {
    const s = P.s;
    const c = th.id === 'desert' || th.id === 'scar' ? '#4a443e' : shade(th.wood[0], -0.15);
    cyl(g, P, 0, 0, 0, 1.4 + v * 0.2, 0.18, 0.1, c);
    const branch = (x: number, y: number, a: number, len: number, w: number, d: number): void => {
      const x2 = x + Math.cos(a) * len, y2 = y + Math.sin(a) * len;
      line(g, [[x, y], [x + Math.cos(a) * len * 0.5 + (r.next() - 0.5) * 4, y + Math.sin(a) * len * 0.5], [x2, y2]], c, w);
      line(g, [[x - 0.6, y - 0.6], [x2 - 0.6, y2 - 0.6]], shade(c, 0.25), Math.max(1, w * 0.35));
      if (d > 0) { branch(x2, y2, a - 0.4 - r.next() * 0.3, len * 0.7, w * 0.65, d - 1); branch(x2, y2, a + 0.35 + r.next() * 0.3, len * 0.65, w * 0.6, d - 1); }
    };
    const t = P.p(0, 0, 1.4 + v * 0.2);
    branch(t[0], t[1] + 2, -Math.PI / 2 - 0.5, 22 * s, 5 * s, 2);
    branch(t[0], t[1] + 2, -Math.PI / 2 + 0.45, 20 * s, 4.5 * s, 2);
    branch(t[0], t[1] + 10, -0.3, 14 * s, 3 * s, 1);
    if (isSnow(th)) dust(g, r, t[0], t[1] - 10, 20, 10, '#e2e8ee', 6);
    return { rx: 30, ry: 12, dx: 12, dy: 4, a: 0.3 };
  },
  willow(g, P, r, th) {
    const s = P.s;
    cyl(g, P, 0, 0, 0, 1.2, 0.25, 0.18, shade(th.wood[1], -0.1));
    const c = P.p(0, 0, 2.4);
    const clumps = [];
    for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; clumps.push({ x: c[0] + Math.cos(a) * 34 * s, y: c[1] + Math.sin(a) * 16 * s, r: (18 + r.next() * 8) * s }); }
    clumps.push({ x: c[0], y: c[1] - 8 * s, r: 26 * s });
    clumps.sort((a, b) => a.y - b.y);
    leafCrown(g, r, clumps, th.foliage, false, 0.8);
    for (let i = 0; i < 70; i++) {
      const x = c[0] + (r.next() - 0.5) * 108 * s, y0 = c[1] + (r.next() - 0.2) * 22 * s, len = (22 + r.next() * 40) * s;
      const lit = x < c[0] - 12;
      line(g, [[x, y0], [x + (r.next() - 0.5) * 4, y0 + len * 0.6], [x + (r.next() - 0.5) * 6, y0 + len]], lit ? (r.next() < 0.5 ? th.foliage[2] : th.foliage[1]) : th.foliage[r.next() < 0.6 ? 0 : 1], 1.3 * s);
    }
    return { rx: 54, ry: 22, dx: 12, dy: 5 };
  },
  rock(g, P, r, th, v) {
    const b = P.p(0, 0, 0), s = P.s;
    rockShape(g, r, b[0], b[1] - 4 * s, (18 + v * 3) * s, (16 + v * 3) * s, th);
    if (isSnow(th)) dust(g, r, b[0] - 4, b[1] - 18 * s, 12 * s, 5 * s, '#e4eaf0', 8);
    else if (mossy(th)) dust(g, r, b[0] - 4, b[1] - 16 * s, 10 * s, 5 * s, th.foliage[1], 6);
    return { rx: 22, ry: 9, dx: 6, dy: 3 };
  },
  boulder(g, P, r, th, v) {
    const b = P.p(0, 0, 0), s = P.s;
    rockShape(g, r, b[0] + 10 * s, b[1] - 4 * s, 22 * s, 20 * s, th);
    rockShape(g, r, b[0] - 8 * s, b[1] - 8 * s, (30 + v * 3) * s, (34 + v * 3) * s, th);
    if (isSnow(th)) dust(g, r, b[0] - 10, b[1] - 38 * s, 18 * s, 7 * s, '#e4eaf0', 12);
    else if (mossy(th)) dust(g, r, b[0] - 12, b[1] - 34 * s, 16 * s, 8 * s, th.foliage[1], 10);
    return { rx: 40, ry: 16, dx: 8, dy: 4 };
  },
  bush(g, P, r, th, v) {
    const b = P.p(0, 0, 0), s = P.s;
    const clumps = [];
    for (let i = 0; i < 5; i++) clumps.push({ x: b[0] + (r.next() - 0.5) * 26 * s, y: b[1] - (8 + r.next() * 8) * s, r: (8 + r.next() * 5) * s });
    clumps.sort((a, c) => a.y - c.y);
    leafCrown(g, r, clumps, th.foliage, isSnow(th));
    if (v === 2) { g.fillStyle = '#8a1f2a'; for (let i = 0; i < 7; i++) g.fillRect(Math.round(b[0] + (r.next() - 0.5) * 26 * s), Math.round(b[1] - 12 * s + (r.next() - 0.5) * 14 * s), 2, 2); }
    return { rx: 22, ry: 8, dx: 4, dy: 2 };
  },
  reeds(g, P, r, th) {
    const b = P.p(0, 0, 0), s = P.s;
    for (let i = 0; i < 18; i++) {
      const x = b[0] + (r.next() - 0.5) * 30 * s, y = b[1] + (r.next() - 0.5) * 10 * s, hh = (18 + r.next() * 22) * s, lean = (r.next() - 0.5) * 8;
      line(g, [[x, y], [x + lean * 0.5, y - hh * 0.6], [x + lean, y - hh]], r.next() < 0.4 ? th.foliage[2] : mix(th.foliage[1], '#8a7a40', 0.4), 1.3);
      if (r.next() < 0.3) { g.fillStyle = '#4a2e1a'; g.fillRect(Math.round(x + lean) - 1, Math.round(y - hh) - 2, 3, 6); }
    }
    return { rx: 16, ry: 6, a: 0.25 };
  },
  mushroom(g, P, r, _th, v) {
    const b = P.p(0, 0, 0), s = P.s;
    const glowing = v % 2 === 1;
    for (let i = 0; i < 3 + v; i++) {
      const x = b[0] + (r.next() - 0.5) * 20 * s, y = b[1] + (r.next() - 0.5) * 8 * s, hh = (4 + r.next() * 6) * s;
      line(g, [[x, y], [x, y - hh]], '#d6ccb4', 2 * s);
      blob(g, x, y - hh, (4 + r.next() * 3) * s, 2.5 * s, glowing ? '#4fd8b8' : '#8a3a2a', 0.4, -0.3);
      if (glowing) { g.fillStyle = '#e0fff4'; g.fillRect(Math.round(x - 1), Math.round(y - hh - 1), 1, 1); }
      else { g.fillStyle = '#e8dcc0'; g.fillRect(Math.round(x - 2), Math.round(y - hh - 1), 1, 1); }
    }
    return null;
  },
  flowers(g, P, r, th) {
    const b = P.p(0, 0, 0), s = P.s;
    const cols = ['#c8b860', '#d8d8f0', '#9a6ab8', '#b84a4a'];
    for (let i = 0; i < 12; i++) {
      const x = b[0] + (r.next() - 0.5) * 26 * s, y = b[1] + (r.next() - 0.5) * 10 * s, hh = 3 + r.next() * 5;
      line(g, [[x, y], [x, y - hh]], th.foliage[1], 1);
      g.fillStyle = r.pick(cols); g.fillRect(Math.round(x) - 1, Math.round(y - hh) - 1, 2, 2);
    }
    return null;
  },
  stones(g, P, r, th) {
    const b = P.p(0, 0, 0), s = P.s;
    for (let i = 0; i < 5; i++) { const x = b[0] + (r.next() - 0.5) * 24 * s, y = b[1] + (r.next() - 0.5) * 9 * s; blob(g, x, y, (2 + r.next() * 3) * s, (1.5 + r.next() * 2) * s, th.stone[1], 0.35, -0.4); }
    return null;
  },
  bones(g, P, r) {
    const b = P.p(0, 0, 0), s = P.s;
    for (let i = 0; i < 4; i++) {
      const x = b[0] + (r.next() - 0.5) * 22 * s, y = b[1] + (r.next() - 0.5) * 8 * s, a = r.next() * Math.PI, l = (5 + r.next() * 5) * s;
      line(g, [[x - Math.cos(a) * l, y - Math.sin(a) * l * 0.5], [x + Math.cos(a) * l, y + Math.sin(a) * l * 0.5]], '#cfc6ae', 2 * s);
    }
    if (r.next() < 0.7) { const x = b[0] + 4 * s, y = b[1] - 3 * s; blob(g, x, y, 4.5 * s, 4 * s, '#d8cfb6', 0.3, -0.3); g.fillStyle = '#2a2320'; g.fillRect(Math.round(x - 2.5 * s), Math.round(y - 0.5), 2, 2); g.fillRect(Math.round(x + 0.5 * s), Math.round(y - 0.5), 2, 2); }
    return null;
  },
  rubble(g, P, r, th, v) {
    // Geröll: Fächer kantiger Steine, große unten, feine Splitter am Rand
    const b = P.p(0, 0, 0), s = P.s;
    const base = th.id === 'desert' ? mix(th.stone[1], th.ground[7][1], 0.4) : th.stone[1];
    const n = 14 + v * 3;
    const pts: { x: number; y: number; w: number; h: number }[] = [];
    for (let i = 0; i < n; i++) {
      const a = r.next() * Math.PI * 2, d = Math.sqrt(r.next());
      const w = (1.5 + r.next() * (d < 0.5 ? 4.5 : 2.5)) * s;
      pts.push({ x: b[0] + Math.cos(a) * d * 26 * s, y: b[1] + Math.sin(a) * d * 10 * s, w, h: w * (0.55 + r.next() * 0.3) });
    }
    pts.sort((p, q) => p.y - q.y);
    for (const q of pts) {
      const tone = shade(base, (r.next() - 0.5) * 0.3);
      g.fillStyle = rgba(shade(base, -0.7), 0.55); g.fillRect(Math.round(q.x - q.w * 0.5 + 1), Math.round(q.y), Math.max(1, Math.round(q.w)), 1);
      poly(g, [[q.x - q.w * 0.5, q.y], [q.x - q.w * 0.3, q.y - q.h], [q.x + q.w * 0.4, q.y - q.h * 0.85], [q.x + q.w * 0.55, q.y - q.h * 0.1], [q.x + q.w * 0.1, q.y + q.h * 0.3]], shade(tone, -0.2));
      poly(g, [[q.x - q.w * 0.5, q.y], [q.x - q.w * 0.3, q.y - q.h], [q.x + q.w * 0.4, q.y - q.h * 0.85], [q.x, q.y - q.h * 0.35]], shade(tone, 0.12));
    }
    if (isSnow(th)) dust(g, r, b[0], b[1] - 2, 18 * s, 6 * s, '#e4eaf0', 5);
    else if (mossy(th) && r.next() < 0.6) dust(g, r, b[0] - 4, b[1], 14 * s, 5 * s, th.foliage[1], 3);
    return null;
  },
  debris(g, P, r, th) {
    // Bruchstücke: schräg liegende, an den Kanten abgeschlagene Mauersteine, Splitter und Staub
    const b = P.p(0, 0, 0), s = P.s;
    const c = shade(mix(th.stone[1], th.stone[0], 0.25), -0.05);
    dust(g, r, b[0], b[1], 20 * s, 7 * s, shade(c, -0.2), 8);
    const k = 3 + r.int(0, 2);
    const ps: { x: number; y: number; w: number; h: number; t: number }[] = [];
    for (let i = 0; i < k; i++) ps.push({ x: b[0] + (r.next() - 0.5) * 30 * s, y: b[1] + (r.next() - 0.5) * 11 * s, w: (4 + r.next() * 5) * s, h: (2.5 + r.next() * 3) * s, t: (r.next() - 0.5) * 0.7 });
    ps.sort((p, q) => p.y - q.y);
    for (const q of ps) {
      const tone = shade(c, (r.next() - 0.5) * 0.25), tl = q.t * q.w;
      g.fillStyle = 'rgba(6,5,10,0.35)'; g.fillRect(Math.round(q.x - q.w), Math.round(q.y + 1), Math.round(q.w * 2), 1);
      // Front (dunkel), Deckel (hell), abgeschlagene Ecke
      poly(g, [[q.x - q.w, q.y - tl * 0.3], [q.x + q.w * 0.7, q.y + tl * 0.3], [q.x + q.w * 0.7, q.y + tl * 0.3 - q.h], [q.x - q.w, q.y - tl * 0.3 - q.h]], shade(tone, -0.32));
      poly(g, [[q.x - q.w, q.y - tl * 0.3 - q.h], [q.x + q.w * 0.7, q.y + tl * 0.3 - q.h], [q.x + q.w, q.y + tl * 0.3 - q.h - q.w * 0.35], [q.x - q.w * 0.55, q.y - tl * 0.3 - q.h - q.w * 0.45]], shade(tone, 0.1));
      poly(g, [[q.x + q.w * 0.7, q.y + tl * 0.3], [q.x + q.w, q.y + tl * 0.3 - q.w * 0.3], [q.x + q.w, q.y + tl * 0.3 - q.h - q.w * 0.35], [q.x + q.w * 0.7, q.y + tl * 0.3 - q.h]], shade(tone, -0.5));
      g.fillStyle = rgba(shade(tone, -0.7), 0.8); g.fillRect(Math.round(q.x - q.w * 0.2), Math.round(q.y - q.h * 0.6), 1, Math.max(1, Math.round(q.h * 0.5)));
    }
    for (let i = 0; i < 7; i++) { const x = b[0] + (r.next() - 0.5) * 34 * s, y = b[1] + (r.next() - 0.5) * 13 * s; g.fillStyle = rgba(shade(c, r.next() < 0.5 ? -0.4 : 0.15), 0.85); g.fillRect(Math.round(x), Math.round(y), r.next() < 0.4 ? 2 : 1, 1); }
    if (isSnow(th)) dust(g, r, b[0], b[1] - 3, 16 * s, 5 * s, '#e4eaf0', 4);
    return null;
  },
  collapsed(g, P, r, th, v) {
    // eingestürzte Mauer: Haufen aus Blöcken, oben ein schräger Rest, Geröll drumherum
    const c = th.stone[1], s = P.s;
    const b = P.p(0, 0, 0);
    for (let i = 0; i < 10; i++) { const a = r.next() * 6.28, d = 0.5 + r.next() * 0.5; blob(g, b[0] + Math.cos(a) * 28 * d * s, b[1] + Math.sin(a) * 11 * d * s, 3 + r.next() * 3, 2 + r.next() * 1.5, shade(c, -0.1), 0.25, -0.4); }
    const blocks: [number, number, number, number][] = [];
    for (let i = 0; i < 7; i++) blocks.push([(r.next() - 0.5) * 0.9, (r.next() - 0.5) * 0.7, i < 4 ? 0 : 0.18 + r.next() * 0.1, 0.24 + r.next() * 0.12]);
    blocks.sort((p, q) => p[0] + p[1] + p[2] * 3 - (q[0] + q[1] + q[2] * 3));
    for (const [x, y, z, w] of blocks) boxC(g, P, x - w / 2, y - w / 2, z, w, w * 0.75, w * 0.6, shade(c, (r.next() - 0.5) * 0.25));
    // stehen gebliebener Mauerrest
    if (v % 2 === 0) { boxC(g, P, -0.45, 0.1, 0, 0.3, 0.25, 0.6 + r.next() * 0.3, c); boxC(g, P, -0.15, 0.1, 0, 0.25, 0.25, 0.35, shade(c, -0.05)); }
    if (mossy(th)) dust(g, r, b[0], b[1] - 8 * s, 18 * s, 6 * s, th.foliage[1], 6);
    else if (isSnow(th)) dust(g, r, b[0], b[1] - 10 * s, 18 * s, 6 * s, '#e4eaf0', 8);
    return { rx: 34, ry: 13, dx: 6, dy: 3 };
  },
  shard(g, P, r, _th) {
    const b = P.p(0, 0, 0), s = P.s;
    for (let i = 0; i < 2; i++) {
      const x = b[0] + (i - 0.5) * 10 * s, hh = (10 + r.next() * 10) * s, w = 4 * s;
      poly(g, [[x - w, b[1]], [x - 1, b[1] - hh], [x + w, b[1]]], '#8fa6d8');
      poly(g, [[x - w, b[1]], [x - 1, b[1] - hh], [x, b[1]]], '#d8e6ff');
    }
    return { rx: 12, ry: 5, a: 0.25 };
  },
  crystal(g, P, _r, th) {
    const b = P.p(0, 0, 0), s = P.s;
    const base = th.id === 'mine' ? '#c8c4ba' : th.ground[10]?.[1] ?? '#6a86c0';
    const lit = th.id === 'mine' ? '#fbf8f0' : '#e6f0ff';
    const spikes = [[-12, 26, -0.35], [0, 44, 0.05], [12, 30, 0.35], [-4, 20, -0.1], [8, 18, 0.6]];
    for (const [dx, hh, lean] of spikes) {
      const x = b[0] + dx * s, y = b[1] + 2, H = hh * s, w = 6 * s;
      const tip: Pt = [x + lean * H * 0.4, y - H];
      poly(g, [[x - w, y], tip, [x + w, y], [x, y + 3]], shade(base, -0.3));
      poly(g, [[x - w, y], tip, [x - 1, y + 2]], mix(base, lit, 0.4));
      line(g, [[x - w * 0.4, y - 2], [tip[0] - 1, tip[1] + 3]], lit, 1);
    }
    glow(g, b[0], b[1] - 18 * s, 6 * s, lit);
    return { rx: 22, ry: 9, a: 0.3 };
  },
  spire(g, P, r, th) {
    const b = P.p(0, 0, 0), s = P.s;
    const c = th.id === 'scar' || th.id === 'throne' ? '#2a2838' : th.stone[0];
    const H = (90 + r.next() * 30) * s;
    const pts: Pt[] = [[b[0] - 18 * s, b[1]], [b[0] - 10 * s, b[1] - H * 0.5], [b[0] - 4 * s, b[1] - H], [b[0] + 6 * s, b[1] - H * 0.6], [b[0] + 16 * s, b[1]], [b[0], b[1] + 6 * s]];
    poly(g, pts, shade(c, -0.2));
    poly(g, [pts[0], pts[1], pts[2], [b[0] - 2 * s, b[1] - H * 0.4], [b[0], b[1] + 6 * s]], mix(c, th.stone[2], 0.3));
    line(g, [[b[0] - 6 * s, b[1] - H * 0.7], [b[0] - 1 * s, b[1] - H * 0.3], [b[0] - 4 * s, b[1] - 10]], rgba(th.accent, 0.8), 1.5);
    return { rx: 26, ry: 10, dx: 10, dy: 3 };
  },
  stalagmite(g, P, r, th, v) {
    const b = P.p(0, 0, 0), s = P.s;
    const H = (40 + v * 10 + r.next() * 15) * s, w = 13 * s;
    poly(g, [[b[0] - w, b[1]], [b[0] - 2, b[1] - H], [b[0] + w, b[1]], [b[0], b[1] + 4 * s]], shade(th.stone[1], -0.2));
    poly(g, [[b[0] - w, b[1]], [b[0] - 2, b[1] - H], [b[0] - 1, b[1] + 3 * s]], th.stone[2]);
    for (let i = 0; i < 4; i++) { const y = b[1] - H * (0.2 + i * 0.18); line(g, [[b[0] - w * (0.8 - i * 0.18), y], [b[0] + w * (0.5 - i * 0.12), y + 2]], rgba(shade(th.stone[0], -0.3), 0.6), 1); }
    return { rx: 16, ry: 7, a: 0.3 };
  },

  // ---------- Stein und Bauwerk ----------
  cliff(g, P, r, th, v) {
    const hgt = 1.25 + ((v * 37) % 7) / 10 + r.next() * 0.25;
    const c = th.stone[1];
    const bare = ['mine', 'tower', 'abbey', 'throne', 'monastery', 'fortress'].includes(th.id);
    const top = isSnow(th) ? '#d6dee6' : th.id === 'desert' || th.id === 'scar' ? th.ground[7][1] : bare ? shade(c, -0.05) : mix(th.foliage[1], th.stone[1], 0.3);
    // leicht unregelmäßiger Block: Oberkante versetzt
    const j = () => (r.next() - 0.5) * 0.14;
    const T = [P.p(-0.5, -0.5, hgt + j()), P.p(0.5, -0.5, hgt + j()), P.p(0.5, 0.5, hgt + j()), P.p(-0.5, 0.5, hgt + j())];
    const B = [P.p(-0.5, -0.5, 0), P.p(0.5, -0.5, 0), P.p(0.5, 0.5, 0), P.p(-0.5, 0.5, 0)];
    // linke Seite (+y) und rechte Seite (+x) mit Verlauf nach unten dunkler
    const grad = (a: Pt, b: Pt, col: string) => { const gr = g.createLinearGradient(0, a[1], 0, b[1]); gr.addColorStop(0, shade(col, 0.08)); gr.addColorStop(1, shade(col, -0.35)); return gr; };
    poly(g, [B[3], B[2], T[2], T[3]], grad(T[3], B[3], shade(c, -0.02)));
    poly(g, [B[1], B[2], T[2], T[1]], grad(T[1], B[2], shade(c, -0.38)));
    // Gesteinsschichten und Brocken
    const fl = (u: number, w: number): Pt => { const a = B[3], b = B[2], tt = T[3], t2 = T[2]; const lo: Pt = [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u], hi: Pt = [tt[0] + (t2[0] - tt[0]) * u, tt[1] + (t2[1] - tt[1]) * u]; return [lo[0] + (hi[0] - lo[0]) * w, lo[1] + (hi[1] - lo[1]) * w]; };
    const fr = (u: number, w: number): Pt => { const a = B[1], b = B[2], tt = T[1], t2 = T[2]; const lo: Pt = [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u], hi: Pt = [tt[0] + (t2[0] - tt[0]) * u, tt[1] + (t2[1] - tt[1]) * u]; return [lo[0] + (hi[0] - lo[0]) * w, lo[1] + (hi[1] - lo[1]) * w]; };
    for (const [f, dk] of [[fl, 0], [fr, -0.35]] as [(u: number, w: number) => Pt, number][]) {
      for (let i = 0; i < 6; i++) {
        const u = r.next() * 0.8 + 0.1, w = r.next() * 0.8 + 0.1, ru = 0.12 + r.next() * 0.12, rw = 0.1 + r.next() * 0.1;
        const pts: Pt[] = [f(u - ru, w - rw), f(u + ru * 0.6, w - rw * 1.2), f(u + ru, w + rw * 0.3), f(u + ru * 0.2, w + rw), f(u - ru * 0.8, w + rw * 0.6)];
        poly(g, pts, shade(c, dk + (r.next() - 0.5) * 0.18));
        line(g, [pts[4], pts[0], pts[1]], rgba(shade(c, dk + 0.3), 0.6), 1);
        line(g, [pts[1], pts[2], pts[3]], rgba(shade(c, dk - 0.45), 0.7), 1);
      }
      g.strokeStyle = rgba(shade(c, dk - 0.5), 0.6); g.lineWidth = 1; g.beginPath();
      for (let i = 0; i < 3; i++) { const w = 0.25 + i * 0.25 + (r.next() - 0.5) * 0.08; const a = f(0, w), b = f(1, w + (r.next() - 0.5) * 0.1); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); }
      g.stroke();
    }
    // Oberseite mit Bewuchs, Kanten-Überhang
    poly(g, T, top);
    const tc: Pt = [(T[0][0] + T[2][0]) / 2, (T[0][1] + T[2][1]) / 2];
    dust(g, r, tc[0], tc[1], 22 * P.s, 10 * P.s, shade(top, 0.1), 9);
    dust(g, r, tc[0], tc[1], 22 * P.s, 10 * P.s, shade(top, -0.15), 5);
    if (!isSnow(th) && !bare && th.id !== 'desert' && th.id !== 'scar') {
      for (let i = 0; i < 10; i++) { const u = r.next(); const p = i % 2 ? fl(u, 1) : fr(u, 1); line(g, [p, [p[0] + (r.next() - 0.5) * 2, p[1] + 4 + r.next() * 9]], i % 3 ? th.foliage[1] : th.foliage[0], 1.3); }
    } else if (isSnow(th)) {
      for (let i = 0; i < 8; i++) { const u = r.next(); const p = i % 2 ? fl(u, 1) : fr(u, 1); blob(g, p[0], p[1] + 2, 4, 2.5, '#e2e9ef', 0.2, -0.2); }
    }
    line(g, [T[3], T[2], T[1]], rgba(shade(top, 0.35), 0.5), 1);
    return null;
  },
  wall(g, P, r, th) {
    const hgt = 1.6, c = shade(th.stone[1], -0.05);
    // Mauerkrone und Flächen aus einzelnen Steinen
    poly(g, [P.p(-0.5, -0.5, hgt), P.p(0.5, -0.5, hgt), P.p(0.5, 0.5, hgt), P.p(-0.5, 0.5, hgt)], shade(c, -0.18));
    bricks(g, onY(P, 0.5, -0.5, 0.5, 0, hgt), 5, 2, c, r, 0);
    bricks(g, onX(P, 0.5, -0.5, 0.5, 0, hgt), 5, 2, c, r, -0.38);
    const tp = P.p(0, 0, hgt); dust(g, r, tp[0], tp[1], 20, 8, shade(c, -0.28), 6);
    if (mossy(th) && r.next() < 0.6) { const f = onY(P, 0.5, -0.5, 0.5, 0, hgt); for (let i = 0; i < 8; i++) { const p = f(r.next(), r.next() * 0.35); blob(g, p[0], p[1], 2 + r.next() * 3, 1.5 + r.next(), th.foliage[r.next() < 0.5 ? 0 : 1], 0.2, -0.2); } }
    return null;
  },
  citywall(g, P, r, th, v, rot) {
    const hgt = 2.8, c = th.stone[1];
    const [x0, y0, dx, dy] = rot ? [-0.45, -0.5, 0.9, 2.02] : [-0.5, -0.45, 2.02, 0.9];
    poly(g, [P.p(x0, y0, hgt), P.p(x0 + dx, y0, hgt), P.p(x0 + dx, y0 + dy, hgt), P.p(x0, y0 + dy, hgt)], shade(c, -0.1));
    bricks(g, onY(P, y0 + dy, x0, x0 + dx, 0, hgt), 8, rot ? 1 : 4, c, r, 0);
    bricks(g, onX(P, x0 + dx, y0, y0 + dy, 0, hgt), 8, rot ? 4 : 1, c, r, -0.36);
    // Zinnen
    const n = 3;
    for (let i = 0; i < n; i++) {
      const k = i / n;
      if (rot) boxC(g, P, x0, y0 + k * dy + 0.05, hgt, dx, dy / n * 0.55, 0.45, c);
      else boxC(g, P, x0 + k * dx + 0.05, y0, hgt, dx / n * 0.55, dy, 0.45, c);
    }
    if (v === 1) { const f = rot ? onX(P, x0 + dx, y0, y0 + dy, 0, hgt) : onY(P, y0 + dy, x0, x0 + dx, 0, hgt); const p = f(0.5, 0.55); poly(g, [[p[0] - 4, p[1] + 8], [p[0] - 4, p[1] - 6], [p[0] + 4, p[1] - 8], [p[0] + 4, p[1] + 6]], '#1a1210'); }
    const f = rot ? onX(P, x0 + dx, y0, y0 + dy, 0, hgt) : onY(P, y0 + dy, x0, x0 + dx, 0, hgt);
    for (let i = 0; i < 4; i++) { const p = f(r.next(), r.next() * 0.25); blob(g, p[0], p[1], 3, 2, shade(c, -0.45), 0.1, -0.1); }
    return null;
  },
  fence(g, P, r, th, _v, rot) {
    const c = th.wood[1];
    const post = (x: number, y: number) => boxC(g, P, x - 0.06, y - 0.06, 0, 0.12, 0.12, 0.9, shade(c, -0.1));
    const a = rot ? [0, -0.5] : [-0.5, 0], b = rot ? [0, 0.5] : [0.5, 0];
    post(a[0], a[1]);
    for (const z of [0.35, 0.7]) {
      const p0 = P.p(a[0], a[1], z), p1 = P.p(b[0], b[1], z);
      line(g, [p0, p1], shade(c, -0.25), 4 * P.s); line(g, [[p0[0], p0[1] - 1], [p1[0], p1[1] - 1]], shade(c, 0.15), 1.5 * P.s);
    }
    if (r.next() < 0.35) { const p = P.p((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 0.5); line(g, [[p[0], p[1] - 8], [p[0] + 2, p[1] + 10]], shade(c, -0.1), 2); }
    return null;
  },
  pillar(g, P, r, th, v) {
    const c = th.stone[1], broken = v % 2 === 1, hgt = broken ? 1.3 + r.next() * 0.5 : 2.6;
    boxC(g, P, -0.38, -0.38, 0, 0.76, 0.76, 0.25, shade(c, -0.1));
    cyl(g, P, 0, 0, 0.25, hgt - 0.25, 0.27, 0.24, c, shade(c, 0.2));
    // Kanneluren
    const b = P.p(0, 0, 0.25), t = P.p(0, 0, hgt), s = P.s;
    for (let i = -2; i <= 2; i++) line(g, [[b[0] + i * 4.5 * s, b[1] - 2], [t[0] + i * 4 * s, t[1] + 2]], rgba(shade(c, i > 0 ? -0.5 : -0.2), 0.5), 1);
    if (!broken) boxC(g, P, -0.36, -0.36, hgt, 0.72, 0.72, 0.22, c);
    else { const tp = P.p(0, 0, hgt); poly(g, [[tp[0] - 11 * s, tp[1]], [tp[0] - 4 * s, tp[1] - 6 * s], [tp[0] + 3, tp[1] - 2], [tp[0] + 11 * s, tp[1] - 5 * s], [tp[0] + 11 * s, tp[1] + 2]], shade(c, 0.15)); }
    if (mossy(th)) { const f = (w: number) => P.p(-0.2, 0.2, w); for (let i = 0; i < 6; i++) { const p = f(r.next() * hgt * 0.8); blob(g, p[0] + (r.next() - 0.5) * 8, p[1], 3, 2, th.foliage[1], 0.2, -0.2); } }
    return { rx: 22, ry: 9, dx: 10, dy: 3 };
  },
  ruinwall(g, P, r, th, v) {
    const c = th.stone[1], along = v % 2 === 0;
    const [x0, y0, dx, dy] = along ? [-0.9, -0.25, 1.8, 0.5] : [-0.25, -0.9, 0.5, 1.8];
    const n = 6;
    for (let i = 0; i < n; i++) {
      const hh = 0.4 + Math.abs(Math.sin(i * 1.7 + v)) * 1.4 + r.next() * 0.3;
      if (along) boxC(g, P, x0 + (i / n) * dx, y0, 0, dx / n + 0.01, dy, hh, c, false);
      else boxC(g, P, x0, y0 + (i / n) * dy, 0, dx, dy / n + 0.01, hh, c, false);
    }
    const f = along ? onY(P, y0 + dy, x0, x0 + dx, 0, 1.2) : onX(P, x0 + dx, y0, y0 + dy, 0, 1.2);
    faceLines(g, f, rgba(shade(c, -0.6), 0.5), 3, 4, r);
    if (mossy(th)) for (let i = 0; i < 10; i++) { const p = f(r.next(), r.next() * 0.5); blob(g, p[0], p[1], 3 + r.next() * 3, 2, th.foliage[r.next() < 0.5 ? 1 : 0], 0.25, -0.2); }
    for (let i = 0; i < 3; i++) { const p = P.p((r.next() - 0.5) * 2, (r.next() + 0.3), 0); blob(g, p[0], p[1], 5, 3, shade(c, -0.1), 0.3, -0.4); }
    return { rx: 44, ry: 18, dx: 10, dy: 4, a: 0.3 };
  },
  statue(g, P, r, th, v) {
    const c = mix(th.stone[1], th.stone[2], 0.3), s = P.s;
    boxC(g, P, -0.45, -0.45, 0, 0.9, 0.9, 0.55, shade(c, -0.15));
    boxC(g, P, -0.36, -0.36, 0.55, 0.72, 0.72, 0.12, c);
    // Gestalt in Robe mit Kapuze
    cyl(g, P, 0, 0, 0.67, 1.3, 0.3, 0.16, c);
    const hd = P.p(0, 0, 2.15);
    blob(g, hd[0], hd[1], 9 * s, 10 * s, c, 0.3, -0.4);
    poly(g, [[hd[0] - 10 * s, hd[1] + 4], [hd[0], hd[1] - 12 * s], [hd[0] + 10 * s, hd[1] + 4], [hd[0] + 4, hd[1] + 10]], shade(c, -0.1));
    poly(g, [[hd[0] - 5 * s, hd[1] - 1], [hd[0] + 5 * s, hd[1] - 1], [hd[0] + 4 * s, hd[1] + 7 * s], [hd[0] - 4 * s, hd[1] + 7 * s]], shade(c, -0.6));
    // Arme/Schwert vor dem Körper
    const ch = P.p(0, 0.2, 1.5);
    if (v % 2 === 0) { line(g, [[ch[0], ch[1] - 18 * s], [ch[0], ch[1] + 22 * s]], shade(c, 0.15), 3 * s); line(g, [[ch[0] - 7 * s, ch[1] - 10 * s], [ch[0] + 7 * s, ch[1] - 10 * s]], shade(c, 0.1), 3 * s); }
    else { blob(g, ch[0], ch[1] - 6 * s, 8 * s, 8 * s, '#c8d8f0', 0.5, -0.2); }
    if (mossy(th)) dust(g, r, hd[0] - 3, hd[1] + 18, 10, 18, th.foliage[1], 6);
    return { rx: 28, ry: 11, dx: 12, dy: 4 };
  },
  gravestone(g, P, _r, th, v) {
    const c = th.stone[1], s = P.s;
    if (v === 3) { const b = P.p(0, 0, 0); line(g, [[b[0], b[1]], [b[0], b[1] - 34 * s]], shade(c, -0.1), 5 * s); line(g, [[b[0] - 10 * s, b[1] - 24 * s], [b[0] + 10 * s, b[1] - 24 * s]], shade(c, -0.1), 5 * s); line(g, [[b[0] - 1, b[1]], [b[0] - 1, b[1] - 34 * s]], shade(c, 0.25), 1.5); }
    else {
      boxC(g, P, -0.25, -0.06, 0, 0.5, 0.12, 0.65, c);
      const t = P.p(0, 0.06, 0.65); blob(g, t[0], t[1] + 1, 11 * s, 6 * s, c, 0.2, -0.3);
      line(g, [[t[0] - 4, t[1] + 10], [t[0] + 2, t[1] + 13]], rgba(shade(c, -0.6), 0.8), 1);
    }
    const b = P.p(0, 0.4, 0); blob(g, b[0], b[1], 14 * s, 5 * s, mix(th.ground[3][1], th.foliage[0], 0.4), 0.1, -0.2);
    return { rx: 16, ry: 6, dx: 6, dy: 2 };
  },
  altar(g, P, _r, _th) {
    const c = '#9ea2ae', s = P.s;
    boxC(g, P, -0.8, -0.8, 0, 1.6, 1.6, 0.18, shade(c, -0.25));
    boxC(g, P, -0.6, -0.6, 0.18, 1.2, 1.2, 0.18, shade(c, -0.12));
    boxC(g, P, -0.4, -0.35, 0.36, 0.8, 0.7, 0.62, c);
    // Mondsichel
    const m = P.p(0, 0, 1.55);
    g.save(); g.beginPath(); g.arc(m[0], m[1], 15 * s, 0, Math.PI * 2); g.arc(m[0] + 6 * s, m[1] - 3 * s, 12 * s, 0, Math.PI * 2, true); g.closePath();
    const gr = g.createLinearGradient(m[0] - 15 * s, m[1] - 15 * s, m[0] + 10, m[1] + 15);
    gr.addColorStop(0, '#f2f6ff'); gr.addColorStop(1, '#8a9ab8'); g.fillStyle = gr; g.fill(); g.restore();
    line(g, [P.p(0, 0, 0.98), [m[0], m[1] + 14 * s]], shade(c, -0.1), 4 * s);
    glow(g, m[0] - 6 * s, m[1] + 2, 7 * s, '#9fc4ff');
    // Rune auf der Vorderseite
    const f = onY(P, 0.35, -0.4, 0.4, 0.36, 0.98);
    line(g, [f(0.35, 0.25), f(0.5, 0.8), f(0.65, 0.25)], '#a8d0ff', 1.5);
    line(g, [f(0.42, 0.5), f(0.58, 0.5)], '#a8d0ff', 1.5);
    return { rx: 40, ry: 16, dx: 6, dy: 3, a: 0.3 };
  },
  waystone(g, P, r, th) {
    const c = shade(th.stone[1], -0.05), s = P.s;
    const b = P.p(0, 0, 0), H = 62 * s;
    const pts: Pt[] = [[b[0] - 11 * s, b[1]], [b[0] - 12 * s, b[1] - H * 0.7], [b[0] - 5 * s, b[1] - H], [b[0] + 7 * s, b[1] - H * 0.92], [b[0] + 11 * s, b[1] - H * 0.4], [b[0] + 10 * s, b[1] + 2], [b[0], b[1] + 5 * s]];
    poly(g, pts, shade(c, -0.35));
    poly(g, [pts[0], pts[1], pts[2], [b[0] - 1, b[1] - H * 0.95], [b[0] - 1, b[1] + 4]], c);
    // leuchtende Runen
    for (let i = 0; i < 4; i++) {
      const y = b[1] - H * (0.22 + i * 0.17), x = b[0] - 6 * s;
      line(g, [[x - 2, y], [x + 1, y - 4], [x + 3, y + 1]], '#bfe0ff', 1.5);
      g.fillStyle = 'rgba(160,200,255,0.35)'; g.fillRect(x - 3, y - 5, 8, 7);
    }
    for (let i = 0; i < 5; i++) { const a = r.next() * 6.28; blob(g, b[0] + Math.cos(a) * 20 * s, b[1] + Math.sin(a) * 8 * s, 4, 2.5, th.stone[0], 0.3, -0.3); }
    return { rx: 22, ry: 9, dx: 8, dy: 3 };
  },
  stairs(g, P, _r, th) {
    const c = th.stone[1], s = P.s;
    // Öffnung im Boden mit Stufen nach unten
    const hole: Pt[] = [P.p(-0.7, -0.7), P.p(0.7, -0.7), P.p(0.7, 0.7), P.p(-0.7, 0.7)];
    poly(g, hole, '#07060a');
    for (let i = 0; i < 5; i++) {
      const k = i / 5, z = -0.15 - k * 0.5;
      const y0 = -0.7 + k * 1.4 * 0.75;
      g.save(); g.beginPath(); g.moveTo(hole[0][0], hole[0][1]); for (const p of hole) g.lineTo(p[0], p[1]); g.closePath(); g.clip();
      box(g, P, -0.55, y0, z - 0.1, 1.1, 0.28, 0.1, mix(shade(c, 0.1), '#0a0810', k * 0.7), mix(c, '#0a0810', k * 0.8), mix(shade(c, -0.3), '#0a0810', k * 0.8));
      g.restore();
    }
    // Rahmen
    boxC(g, P, -0.8, -0.8, 0, 1.6, 0.12, 0.12, shade(c, -0.1));
    boxC(g, P, -0.8, -0.7, 0, 0.12, 1.5, 0.12, shade(c, -0.1));
    boxC(g, P, 0.68, -0.7, 0, 0.12, 1.5, 0.12, shade(c, -0.1));
    const m = P.p(0, 0.3, -0.4); glow(g, m[0], m[1], 14 * s, '#7fa6e0');
    return null;
  },

  // ---------- Licht ----------
  torch(g, P, _r, th) {
    const s = P.s;
    cyl(g, P, 0, 0, 0, 1.35, 0.05, 0.045, th.wood[0]);
    cyl(g, P, 0, 0, 1.3, 0.18, 0.08, 0.1, '#3a3532', '#2a2220');
    const f = P.p(0, 0, 1.5); flame(g, f[0], f[1] + 2, 18 * s, 6 * s);
    return { rx: 8, ry: 4, a: 0.3 };
  },
  brazier(g, P, _r, _th) {
    const s = P.s;
    for (const a of [0, 2.1, 4.2]) { const p = P.p(Math.cos(a) * 0.25, Math.sin(a) * 0.25, 0); const t = P.p(0, 0, 0.65); line(g, [p, t], '#2c2826', 2.5 * s); }
    cyl(g, P, 0, 0, 0.6, 0.28, 0.2, 0.34, '#3e3632');
    const t = P.p(0, 0, 0.88);
    g.fillStyle = '#ff7a20'; g.beginPath(); g.ellipse(t[0], t[1], 14 * s, 6.5 * s, 0, 0, 6.3); g.fill();
    g.fillStyle = '#ffd070'; g.beginPath(); g.ellipse(t[0], t[1], 8 * s, 3.5 * s, 0, 0, 6.3); g.fill();
    flame(g, t[0] - 4 * s, t[1] + 2, 20 * s, 6 * s); flame(g, t[0] + 5 * s, t[1] + 2, 15 * s, 5 * s); flame(g, t[0], t[1] + 3, 26 * s, 7 * s);
    return { rx: 16, ry: 7, a: 0.3 };
  },
  lamp(g, P, _r, _th) {
    const s = P.s;
    cyl(g, P, 0, 0, 0, 0.2, 0.12, 0.08, '#2a2624');
    cyl(g, P, 0, 0, 0.2, 1.7, 0.045, 0.04, '#2e2a28');
    const a = P.p(0, 0, 1.9), b = P.p(0.35, 0, 1.9);
    line(g, [a, b], '#2e2a28', 2.5 * s);
    const l = P.p(0.35, 0, 1.68);
    poly(g, [[l[0] - 6 * s, l[1] - 9 * s], [l[0] + 6 * s, l[1] - 9 * s], [l[0] + 5 * s, l[1] + 6 * s], [l[0] - 5 * s, l[1] + 6 * s]], '#ffcf6a');
    poly(g, [[l[0] - 2 * s, l[1] - 7 * s], [l[0] + 2 * s, l[1] - 7 * s], [l[0] + 2 * s, l[1] + 4 * s], [l[0] - 2 * s, l[1] + 4 * s]], '#fff4d0');
    line(g, [[l[0] - 6 * s, l[1] - 9 * s], [l[0] + 6 * s, l[1] - 9 * s]], '#2a2420', 2);
    poly(g, [[l[0] - 8 * s, l[1] - 9 * s], [l[0], l[1] - 15 * s], [l[0] + 8 * s, l[1] - 9 * s]], '#2a2420');
    line(g, [[l[0] - 5 * s, l[1] + 6 * s], [l[0] + 5 * s, l[1] + 6 * s]], '#2a2420', 2);
    return { rx: 10, ry: 4, a: 0.3 };
  },
  campfire(g, P, _r, th) {
    const s = P.s;
    for (let i = 0; i < 9; i++) { const a = (i / 9) * Math.PI * 2; const p = P.p(Math.cos(a) * 0.42, Math.sin(a) * 0.42, 0); blob(g, p[0], p[1], 5 * s, 3.5 * s, th.stone[1], 0.3, -0.4); }
    const c = P.p(0, 0, 0);
    g.fillStyle = '#2a1a10'; g.beginPath(); g.ellipse(c[0], c[1], 14 * s, 6 * s, 0, 0, 6.3); g.fill();
    line(g, [[c[0] - 12 * s, c[1] + 2], [c[0] + 10 * s, c[1] - 4]], th.wood[0], 4 * s);
    line(g, [[c[0] + 12 * s, c[1] + 3], [c[0] - 9 * s, c[1] - 4]], th.wood[1], 4 * s);
    g.fillStyle = '#ff8a2a'; g.beginPath(); g.ellipse(c[0], c[1] - 1, 8 * s, 3 * s, 0, 0, 6.3); g.fill();
    flame(g, c[0] - 3 * s, c[1], 20 * s, 6 * s); flame(g, c[0] + 4 * s, c[1] + 1, 16 * s, 5 * s); flame(g, c[0], c[1] + 1, 26 * s, 7 * s);
    return null;
  },
  candles(g, P, r) {
    const b = P.p(0, 0, 0), s = P.s;
    for (let i = 0; i < 5; i++) {
      const x = b[0] + (r.next() - 0.5) * 18 * s, y = b[1] + (r.next() - 0.5) * 7 * s, hh = (5 + r.next() * 9) * s;
      blob(g, x, y, 3 * s, 1.5 * s, '#c8bea0', 0.2, -0.3);
      g.fillStyle = '#e8e0c8'; g.fillRect(Math.round(x - 1.5 * s), Math.round(y - hh), Math.max(2, Math.round(3 * s)), Math.round(hh));
      g.fillStyle = '#b8ac90'; g.fillRect(Math.round(x + 0.5 * s), Math.round(y - hh), 1, Math.round(hh));
      flame(g, x, y - hh, 6 * s, 2 * s);
    }
    return null;
  },
  forge(g, P, r, _th) {
    const c = '#5a3a2c', s = P.s;
    box(g, P, -0.8, -0.6, 0, 1.6, 1.2, 0.9, shade(c, -0.1), c, shade(c, -0.35));
    faceLines(g, onY(P, 0.6, -0.8, 0.8, 0, 0.9), 'rgba(20,10,6,0.6)', 4, 5, r);
    faceLines(g, onX(P, 0.8, -0.6, 0.6, 0, 0.9), 'rgba(20,10,6,0.7)', 4, 4, r);
    // Glutbett
    const t = [P.p(-0.6, -0.4, 0.9), P.p(0.6, -0.4, 0.9), P.p(0.6, 0.4, 0.9), P.p(-0.6, 0.4, 0.9)];
    poly(g, t, '#3a1808');
    for (let i = 0; i < 20; i++) { const p = P.p((r.next() - 0.5) * 1.1, (r.next() - 0.5) * 0.7, 0.9); g.fillStyle = r.pick(['#ff6a1a', '#ffb040', '#ffe080', '#c83a10']); g.fillRect(Math.round(p[0]), Math.round(p[1]), 2, 2); }
    // Esse
    boxC(g, P, -0.7, -0.6, 0.9, 0.6, 0.5, 1.6, shade(c, -0.15));
    const m = P.p(-0.1, 0.6, 0.45); g.fillStyle = '#ff8a30'; g.beginPath(); g.ellipse(m[0], m[1], 9 * s, 6 * s, 0, Math.PI, 0); g.fill();
    glow(g, m[0], m[1] - 2, 6 * s, '#ffd080');
    flame(g, P.p(0.2, 0, 0.9)[0], P.p(0.2, 0, 0.9)[1], 18 * s, 6 * s);
    return { rx: 44, ry: 18, dx: 8, dy: 4 };
  },
  portal(g, P, _r, th) {
    const c = th.stone[1], s = P.s;
    boxC(g, P, -1.2, -0.2, 0, 0.4, 0.4, 2.4, c); boxC(g, P, 0.8, -0.2, 0, 0.4, 0.4, 2.4, c);
    const a = P.p(-1.0, 0, 2.4), b = P.p(1.0, 0, 2.4), m = P.p(0, 0, 3.0);
    line(g, [a, [a[0] + 10, a[1] - 20 * s], m, [b[0] - 10, b[1] - 20 * s], b], shade(c, 0.05), 12 * s);
    line(g, [a, [a[0] + 10, a[1] - 20 * s], m, [b[0] - 10, b[1] - 20 * s], b], shade(c, 0.3), 2);
    // Wirbel
    const cc = P.p(0, 0, 1.3);
    const gr = g.createRadialGradient(cc[0], cc[1], 2, cc[0], cc[1], 48 * s);
    gr.addColorStop(0, '#f8e8ff'); gr.addColorStop(0.3, '#b070f0'); gr.addColorStop(0.75, '#4a1a80'); gr.addColorStop(1, '#1a0830');
    g.fillStyle = gr; g.beginPath(); g.ellipse(cc[0], cc[1], 34 * s, 52 * s, -0.46, 0, 6.3); g.fill();
    for (let i = 0; i < 4; i++) { g.strokeStyle = rgba('#e0c0ff', 0.6); g.lineWidth = 1.5; g.beginPath(); g.ellipse(cc[0], cc[1], (8 + i * 7) * s, (14 + i * 10) * s, -0.46 + i * 0.4, i, i + 3.5); g.stroke(); }
    return { rx: 60, ry: 20, a: 0.3 };
  },
  moonshard(g, P, r, _th) {
    const s = P.s, b = P.p(0, 0, 0);
    const H = 130 * s;
    const pts: Pt[] = [[b[0] - 34 * s, b[1]], [b[0] - 22 * s, b[1] - H * 0.6], [b[0] - 6 * s, b[1] - H], [b[0] + 18 * s, b[1] - H * 0.7], [b[0] + 32 * s, b[1] - 6], [b[0], b[1] + 12 * s]];
    poly(g, pts, '#6a7cb0');
    poly(g, [pts[0], pts[1], pts[2], [b[0] - 2, b[1] - H * 0.4], [b[0], b[1] + 12 * s]], '#c8d6ff');
    poly(g, [pts[2], [b[0] - 2, b[1] - H * 0.4], pts[3]], '#e8f0ff');
    for (let i = 0; i < 6; i++) line(g, [[b[0] + (r.next() - 0.5) * 30 * s, b[1] - r.next() * H * 0.8], [b[0] + (r.next() - 0.5) * 30 * s, b[1] - r.next() * H * 0.8]], rgba('#ffffff', 0.5), 1);
    glow(g, b[0] - 4 * s, b[1] - H * 0.5, 22 * s, '#d0e0ff');
    for (let i = 0; i < 6; i++) { const a = r.next() * 6.28; const x = b[0] + Math.cos(a) * 44 * s, y = b[1] + Math.sin(a) * 16 * s; poly(g, [[x - 5, y], [x, y - 14 * s], [x + 5, y]], '#a8b8e8'); }
    return { rx: 60, ry: 24, dx: 10, dy: 4 };
  },

  // ---------- Stadt und Möbel ----------
  house(g, P, r, th, v, rot) {
    const fw = Math.max(2, Math.floor(rot / 10) || 4), fd = Math.max(2, rot % 10 || 3);
    const x0 = -fw / 2, y0 = -fd / 2, x1 = fw / 2, y1 = fd / 2;
    const stoneC = th.stone[1];
    const plaster = th.id === 'snow' || th.id === 'monastery' ? '#b8ae9a' : th.id === 'fortress' ? '#9a9890' : th.id === 'desert' ? '#a08a6c' : mix('#a89a80', th.stone[2], 0.2);
    const beam = shade(th.wood[0], -0.2);
    const roofC = v === 0 ? '#4a3a36' : v === 1 ? '#5a2e26' : v === 2 ? '#3a4048' : '#4c4436';
    const base = 1.1, upper = 2.5, overhang = 0.25;
    // Erdgeschoss aus Stein
    bricks(g, onY(P, y1, x0, x1, 0, base), 4, fw * 2, stoneC, r, 0);
    bricks(g, onX(P, x1, y0, y1, 0, base), 4, fd * 2, stoneC, r, -0.35);
    // Obergeschoss: Fachwerk
    box(g, P, x0, y0, base, fw, fd, upper - base, plaster, plaster, shade(plaster, -0.32));
    const timber = (f: FaceFn, n: number, dark: number) => {
      const c = shade(beam, dark);
      line(g, [f(0, 0), f(1, 0)], c, 3 * P.s); line(g, [f(0, 1), f(1, 1)], c, 3 * P.s);
      for (let i = 0; i <= n; i++) line(g, [f(i / n, 0), f(i / n, 1)], c, 2.5 * P.s);
      for (let i = 0; i < n; i++) if ((i + v) % 2 === 0) line(g, [f(i / n, 0), f((i + 1) / n, 1)], c, 2 * P.s); else line(g, [f((i + 1) / n, 0), f(i / n, 1)], c, 2 * P.s);
    };
    const fl = onY(P, y1, x0, x1, base, upper), fr = onX(P, x1, y0, y1, base, upper);
    timber(fl, fw, 0); timber(fr, fd, -0.3);
    // Fenster mit warmem Licht
    const win = (f: FaceFn, u: number, w0: number, lit: boolean, dark: boolean) => {
      const a = f(u - 0.07, w0), b = f(u + 0.07, w0), c = f(u + 0.07, w0 + 0.42), d = f(u - 0.07, w0 + 0.42);
      poly(g, [a, b, c, d], lit ? '#ffc864' : '#1c1818');
      if (lit) poly(g, [f(u - 0.035, w0 + 0.08), f(u + 0.035, w0 + 0.08), f(u + 0.035, w0 + 0.34), f(u - 0.035, w0 + 0.34)], '#fff0c0');
      line(g, [f(u, w0), f(u, w0 + 0.42)], dark ? '#1a120c' : '#2a1c12', 1.5);
      line(g, [f(u - 0.07, w0 + 0.21), f(u + 0.07, w0 + 0.21)], '#2a1c12', 1.5);
      line(g, [a, b], '#2a1c12', 2);
    };
    for (let i = 0; i < fw; i++) if ((i + v) % 2 === 1 || fw <= 2) win(fl, (i + 0.5) / fw, 0.28, r.next() < 0.7, false);
    for (let i = 0; i < fd; i++) if ((i + v) % 2 === 0) win(fr, (i + 0.5) / fd, 0.28, r.next() < 0.5, true);
    // Tür (links sichtbare Seite)
    const gf = onY(P, y1, x0, x1, 0, base);
    const du = fw > 2 ? (Math.floor(fw / 2) + 0.5) / fw - (v % 2) * 0.2 : 0.5;
    poly(g, [gf(du - 0.09, 0), gf(du + 0.09, 0), gf(du + 0.09, 0.85), gf(du, 0.95), gf(du - 0.09, 0.85)], shade(th.wood[1], -0.1));
    line(g, [gf(du, 0), gf(du, 0.92)], shade(th.wood[0], -0.4), 1);
    g.fillStyle = '#d8b060'; const kn = gf(du + 0.05, 0.45); g.fillRect(Math.round(kn[0]), Math.round(kn[1]), 2, 2);
    // Laterne neben der Tür
    const lan = gf(du + 0.17, 0.75); glow(g, lan[0], lan[1], 5, '#ffb050'); g.fillStyle = '#fff0c0'; g.fillRect(Math.round(lan[0] - 1), Math.round(lan[1] - 2), 2, 4);
    // Dach (First entlang der längeren Seite)
    const along = fw >= fd, ridgeH = upper + (along ? fd : fw) * 0.5;
    const RC = roofC, top = upper;
    const ox0 = x0 - overhang, ox1 = x1 + overhang, oy0 = y0 - overhang, oy1 = y1 + overhang;
    const roofTex = (pts: Pt[], c: string, u0: Pt, u1: Pt, v0: Pt, v1: Pt, rows: number) => {
      poly(g, pts, c);
      g.save(); g.beginPath(); g.moveTo(pts[0][0], pts[0][1]); for (const p of pts) g.lineTo(p[0], p[1]); g.closePath(); g.clip();
      g.strokeStyle = rgba(shade(c, -0.5), 0.6); g.lineWidth = 1; g.beginPath();
      for (let i = 1; i < rows; i++) { const k = i / rows; g.moveTo(u0[0] + (v0[0] - u0[0]) * k, u0[1] + (v0[1] - u0[1]) * k); g.lineTo(u1[0] + (v1[0] - u1[0]) * k, u1[1] + (v1[1] - u1[1]) * k); }
      g.stroke();
      g.strokeStyle = rgba(shade(c, 0.25), 0.35); g.beginPath();
      for (let i = 1; i < rows; i++) { const k = i / rows + 0.012; g.moveTo(u0[0] + (v0[0] - u0[0]) * k, u0[1] + (v0[1] - u0[1]) * k + 1); g.lineTo(u1[0] + (v1[0] - u1[0]) * k, u1[1] + (v1[1] - u1[1]) * k + 1); }
      g.stroke(); g.restore();
    };
    if (along) {
      const rA = P.p(ox0, 0, ridgeH), rB = P.p(ox1, 0, ridgeH);
      // hintere Dachfläche
      roofTex([P.p(ox0, oy0, top), P.p(ox1, oy0, top), rB, rA], shade(RC, -0.15), rA, rB, P.p(ox0, oy0, top), P.p(ox1, oy0, top), fd * 3);
      // Giebel rechts (x1)
      poly(g, [P.p(x1, y0, top), P.p(x1, y1, top), P.p(x1, 0, ridgeH - 0.1)], shade(plaster, -0.32));
      line(g, [P.p(x1, y0, top), P.p(x1, 0, ridgeH - 0.1), P.p(x1, y1, top)], beam, 2.5);
      line(g, [P.p(x1, 0, top), P.p(x1, 0, ridgeH - 0.1)], beam, 2);
      // vordere Dachfläche
      roofTex([rA, rB, P.p(ox1, oy1, top - 0.1), P.p(ox0, oy1, top - 0.1)], RC, rA, rB, P.p(ox0, oy1, top), P.p(ox1, oy1, top), fd * 3);
      line(g, [rA, rB], shade(RC, 0.3), 2);
      line(g, [P.p(ox0, oy1, top - 0.1), P.p(ox1, oy1, top - 0.1)], shade(RC, -0.5), 2);
    } else {
      const rA = P.p(0, oy0, ridgeH), rB = P.p(0, oy1, ridgeH);
      roofTex([P.p(ox0, oy0, top), P.p(ox0, oy1, top), rB, rA], shade(RC, 0.05), rA, rB, P.p(ox0, oy0, top), P.p(ox0, oy1, top), fw * 3);
      poly(g, [P.p(x0, y1, top), P.p(x1, y1, top), P.p(0, y1, ridgeH - 0.1)], plaster);
      line(g, [P.p(x0, y1, top), P.p(0, y1, ridgeH - 0.1), P.p(x1, y1, top)], beam, 2.5);
      line(g, [P.p(0, y1, top), P.p(0, y1, ridgeH - 0.1)], beam, 2);
      roofTex([rA, rB, P.p(ox1, oy1, top - 0.1), P.p(ox1, oy0, top - 0.1)], shade(RC, -0.25), rA, rB, P.p(ox1, oy0, top), P.p(ox1, oy1, top), fw * 3);
      line(g, [rA, rB], shade(RC, 0.25), 2);
      line(g, [P.p(ox1, oy0, top - 0.1), P.p(ox1, oy1, top - 0.1)], shade(RC, -0.5), 2);
    }
    if (isSnow(th)) { const m = P.p(0, 0, ridgeH - 0.3); dust(g, r, m[0], m[1], fw * 14, fd * 6, '#e4eaf0', fw * fd * 3); }
    // Schornstein
    // Schornstein: steht auf der hinteren Dachfläche, überragt den First wenig
    const cx = along ? x0 + fw * 0.25 : -fw * 0.22, cy = along ? -fd * 0.22 : y0 + fd * 0.3;
    const half = (along ? fd : fw) / 2 + overhang, off = Math.abs(along ? cy : cx);
    const zRoof = ridgeH - (ridgeH - top) * (off / half);
    boxC(g, P, cx - 0.18, cy - 0.18, zRoof - 0.1, 0.36, 0.36, ridgeH + 0.45 - zRoof, shade(stoneC, -0.05));
    boxC(g, P, cx - 0.22, cy - 0.22, ridgeH + 0.35, 0.44, 0.44, 0.1, shade(stoneC, -0.2));
    return { rx: (fw + fd) * 18, ry: (fw + fd) * 8, dx: 20, dy: 8, a: 0.35 };
  },
  well(g, P, r, th) {
    const c = th.stone[1], s = P.s;
    cyl(g, P, 0, 0, 0, 0.7, 0.62, 0.62, c, null);
    const t = P.p(0, 0, 0.7);
    g.fillStyle = shade(c, 0.2); g.beginPath(); g.ellipse(t[0], t[1], 28 * s, 14 * s, 0, 0, 6.3); g.fill();
    g.fillStyle = '#080a0c'; g.beginPath(); g.ellipse(t[0], t[1], 21 * s, 10.5 * s, 0, 0, 6.3); g.fill();
    faceLines(g, (u, w) => { const a = Math.PI * (0.05 + u * 0.9); return P.p(Math.cos(a) * 0.62, Math.sin(a) * 0.62, w * 0.7); }, rgba(shade(c, -0.6), 0.5), 3, 5, r);
    // Pfosten und Dach
    boxC(g, P, -0.62, -0.08, 0.7, 0.12, 0.16, 1.2, th.wood[1]); boxC(g, P, 0.5, -0.08, 0.7, 0.12, 0.16, 1.2, th.wood[1]);
    line(g, [P.p(-0.55, 0, 1.6), P.p(0.55, 0, 1.6)], th.wood[0], 3 * s);
    poly(g, [P.p(-0.85, -0.5, 1.85), P.p(0.85, -0.5, 1.85), P.p(0.85, 0, 2.3), P.p(-0.85, 0, 2.3)], shade('#4a3a36', -0.2));
    poly(g, [P.p(-0.85, 0, 2.3), P.p(0.85, 0, 2.3), P.p(0.85, 0.5, 1.85), P.p(-0.85, 0.5, 1.85)], '#4a3a36');
    const bk = P.p(0, 0, 1.25); line(g, [P.p(0, 0, 1.6), [bk[0], bk[1] - 6]], '#8a7a60', 1); boxC(g, P, -0.1, -0.1, 1.15, 0.2, 0.2, 0.18, th.wood[1]);
    return { rx: 34, ry: 14, dx: 8, dy: 3 };
  },
  stall(g, P, r, th, v) {
    const s = P.s, w = th.wood[1];
    boxC(g, P, -0.9, -0.5, 0, 1.8, 1.0, 0.85, w);
    for (const [x, y] of [[-0.9, -0.5], [0.8, -0.5], [-0.9, 0.4], [0.8, 0.4]]) boxC(g, P, x, y, 0.85, 0.1, 0.1, 1.15, shade(w, -0.2));
    // Waren
    const goods = ['#c8a040', '#8a3a2a', '#5a7a3a', '#c86a30', '#d8d0b0'];
    for (let i = 0; i < 9; i++) { const p = P.p(-0.7 + (i % 3) * 0.6 + r.next() * 0.1, -0.3 + Math.floor(i / 3) * 0.3, 0.85); blob(g, p[0], p[1] - 3, 6 * s, 4 * s, r.pick(goods), 0.35, -0.3); }
    // Stoffdach gestreift
    const cols = v % 2 ? ['#7a2a26', '#c8b8a0'] : ['#2a4a6a', '#c8b8a0'];
    for (let i = 0; i < 6; i++) {
      const xa = -1.05 + i * 0.35, xb = xa + 0.35;
      poly(g, [P.p(xa, -0.65, 2.1), P.p(xb, -0.65, 2.1), P.p(xb, 0.65, 1.8), P.p(xa, 0.65, 1.8)], cols[i % 2]);
      poly(g, [P.p(xa, 0.65, 1.8), P.p(xb, 0.65, 1.8), P.p(xb, 0.65, 1.62), P.p(xa + 0.17, 0.65, 1.7), P.p(xa, 0.65, 1.62)], shade(cols[i % 2], -0.2));
    }
    return { rx: 44, ry: 18, dx: 10, dy: 4 };
  },
  cart(g, P, r, th) {
    const w = th.wood[1], s = P.s;
    const wheel = (x: number, y: number) => { const c = P.p(x, y, 0.38); g.strokeStyle = shade(w, -0.4); g.lineWidth = 3 * s; g.beginPath(); g.ellipse(c[0], c[1], 9 * s, 17 * s, -0.5, 0, 6.3); g.stroke(); line(g, [[c[0] - 5 * s, c[1] - 10 * s], [c[0] + 5 * s, c[1] + 10 * s]], shade(w, -0.3), 1.5); line(g, [[c[0] + 3 * s, c[1] - 12 * s], [c[0] - 3 * s, c[1] + 12 * s]], shade(w, -0.3), 1.5); };
    wheel(-0.4, -0.55);
    box(g, P, -0.8, -0.5, 0.35, 1.6, 1.0, 0.55, shade(w, -0.05), w, shade(w, -0.35), shade(w, 0.2));
    faceLines(g, onY(P, 0.5, -0.8, 0.8, 0.35, 0.9), 'rgba(20,10,4,0.5)', 3, 1, r);
    wheel(-0.4, 0.55);
    line(g, [P.p(0.8, 0, 0.45), P.p(1.7, 0, 0.3)], shade(w, -0.2), 3 * s);
    for (let i = 0; i < 4; i++) { const p = P.p(-0.4 + i * 0.25, -0.1 + (i % 2) * 0.3, 0.9); blob(g, p[0], p[1] - 4, 9 * s, 6 * s, i % 2 ? '#8a7a50' : '#6a5a3a', 0.3, -0.3); }
    return { rx: 46, ry: 18, dx: 8, dy: 4 };
  },
  tent(g, P, _r, th, v) {
    const c = v % 2 ? '#6a5a48' : '#5a4a3a', s = P.s;
    const a = P.p(-1.0, -0.9, 0), b = P.p(1.0, -0.9, 0), cc = P.p(1.0, 0.9, 0), d = P.p(-1.0, 0.9, 0), ra = P.p(-1.1, 0, 1.7), rb = P.p(1.1, 0, 1.7);
    poly(g, [a, b, rb, ra], shade(c, -0.15));
    poly(g, [P.p(1.0, -0.9, 0), P.p(1.0, 0.9, 0), rb], shade(c, -0.4));
    poly(g, [ra, rb, cc, d], c);
    poly(g, [P.p(1.0, -0.35, 0), P.p(1.0, 0.35, 0), P.p(1.0, 0, 1.2)], '#140e0a');
    for (let i = 1; i < 5; i++) { const k = i / 5; line(g, [[ra[0] + (rb[0] - ra[0]) * k, ra[1] + (rb[1] - ra[1]) * k], [d[0] + (cc[0] - d[0]) * k, d[1] + (cc[1] - d[1]) * k]], rgba(shade(c, -0.4), 0.5), 1); }
    line(g, [ra, rb], shade(c, 0.3), 2); line(g, [rb, [rb[0] + 4, rb[1] - 8 * s]], th.wood[0], 2);
    return { rx: 52, ry: 20, dx: 10, dy: 4 };
  },
  barrel(g, P, _r, th) {
    const w = th.wood[1];
    cyl(g, P, 0, 0, 0, 0.75, 0.28, 0.28, w, shade(w, 0.1));
    for (const z of [0.12, 0.62]) { const p = P.p(0, 0, z); g.strokeStyle = '#2a2624'; g.lineWidth = 2 * P.s; g.beginPath(); g.ellipse(p[0], p[1], 12.7 * P.s, 6.3 * P.s, 0, 0, Math.PI); g.stroke(); }
    const t = P.p(0, 0, 0.75); g.strokeStyle = shade(w, -0.4); g.lineWidth = 1; g.beginPath(); g.ellipse(t[0], t[1], 10 * P.s, 5 * P.s, 0, 0, 6.3); g.stroke();
    return { rx: 14, ry: 6, dx: 4, dy: 2 };
  },
  crate(g, P, _r, th, v) {
    const w = shade(th.wood[1], 0.05), sz = 0.6 - (v % 2) * 0.1;
    box(g, P, -sz / 2, -sz / 2, 0, sz, sz, sz, shade(w, 0.12), w, shade(w, -0.3), shade(w, 0.3));
    for (const f of [onY(P, sz / 2, -sz / 2, sz / 2, 0, sz), onX(P, sz / 2, -sz / 2, sz / 2, 0, sz)]) {
      line(g, [f(0, 0), f(1, 1)], shade(w, -0.4), 2); line(g, [f(0, 0.5), f(1, 0.5)], shade(w, -0.45), 1);
    }
    if (v === 2) boxC(g, P, -0.2, -0.2, sz, 0.4, 0.4, 0.4, w);
    return { rx: 18, ry: 7, dx: 4, dy: 2 };
  },
  coffin(g, P, _r, th, v) {
    const w = shade(th.wood[0], -0.1);
    box(g, P, -0.85, -0.3, 0, 1.7, 0.6, 0.35, shade(w, 0.12), w, shade(w, -0.3), shade(w, 0.2));
    const f = (u: number, vv: number): Pt => P.p(-0.85 + 1.7 * u, -0.3 + 0.6 * vv, 0.35);
    line(g, [f(0.55, 0.2), f(0.85, 0.2)], '#8a7a5a', 2); line(g, [f(0.7, 0.05), f(0.7, 0.35)], '#8a7a5a', 2);
    if (v === 1) { const p = P.p(0.2, 0.4, 0); poly(g, [p, [p[0] + 30, p[1] - 6], [p[0] + 34, p[1] - 2], [p[0] + 4, p[1] + 4]], shade(w, -0.2)); }
    return { rx: 36, ry: 12, dx: 4, dy: 3 };
  },
  urn(g, P, _r, th, v) {
    const c = v % 2 ? '#6a5a4a' : '#4a5258', s = P.s, b = P.p(0, 0, 0);
    blob(g, b[0], b[1] - 12 * s, 10 * s, 11 * s, c, 0.35, -0.45);
    poly(g, [[b[0] - 5 * s, b[1] - 22 * s], [b[0] + 5 * s, b[1] - 22 * s], [b[0] + 7 * s, b[1] - 27 * s], [b[0] - 7 * s, b[1] - 27 * s]], shade(c, -0.1));
    line(g, [[b[0] - 9 * s, b[1] - 13 * s], [b[0] + 9 * s, b[1] - 13 * s]], rgba(th.accent, 0.7), 1.5);
    return { rx: 10, ry: 4, dx: 3, dy: 1 };
  },
  banner(g, P, _r, th, v) {
    const s = P.s;
    cyl(g, P, 0, 0, 0, 2.6, 0.05, 0.04, th.wood[0]);
    const t = P.p(0, 0, 2.5); line(g, [[t[0] - 2, t[1]], [t[0] + 20 * s, t[1] + 10 * s]], th.wood[0], 2.5);
    const c = v % 2 ? th.accent : '#2a3a5a';
    const pts: Pt[] = [[t[0] + 1, t[1] + 2], [t[0] + 20 * s, t[1] + 12 * s], [t[0] + 20 * s, t[1] + 58 * s], [t[0] + 11 * s, t[1] + 50 * s], [t[0] + 1, t[1] + 50 * s]];
    poly(g, pts, c);
    poly(g, [[t[0] + 1, t[1] + 2], [t[0] + 8 * s, t[1] + 6 * s], [t[0] + 8 * s, t[1] + 50 * s], [t[0] + 1, t[1] + 50 * s]], shade(c, 0.15));
    // Wappen: Mondsichel
    const m: Pt = [t[0] + 11 * s, t[1] + 28 * s];
    g.fillStyle = '#d8d0b8'; g.beginPath(); g.arc(m[0], m[1], 6 * s, 0, 6.3); g.arc(m[0] + 3 * s, m[1] - 1, 5 * s, 0, 6.3, true); g.fill();
    return { rx: 12, ry: 5, dx: 14, dy: 4, a: 0.25 };
  },
  dummy(g, P, r, th) {
    const s = P.s, straw = '#b8a060';
    cyl(g, P, 0, 0, 0, 1.75, 0.06, 0.05, th.wood[1]);
    const ch = P.p(0, 0, 1.2);
    line(g, [[ch[0] - 20 * s, ch[1] + 4], [ch[0] + 20 * s, ch[1] - 4]], th.wood[0], 4 * s);
    blob(g, ch[0], ch[1] + 4 * s, 13 * s, 18 * s, '#8a7a5a', 0.25, -0.35);
    for (let i = 0; i < 3; i++) line(g, [[ch[0] - 12 * s, ch[1] - 6 * s + i * 9 * s], [ch[0] + 12 * s, ch[1] - 6 * s + i * 9 * s + 2]], '#5a4a30', 1.5);
    for (let i = 0; i < 8; i++) { const x = ch[0] + (r.next() - 0.5) * 20 * s, y = ch[1] + 20 * s; line(g, [[x, y], [x + (r.next() - 0.5) * 4, y + 5 + r.next() * 4]], straw, 1); }
    const hd = P.p(0, 0, 1.8); blob(g, hd[0], hd[1], 9 * s, 9 * s, '#a89470', 0.3, -0.3);
    line(g, [[hd[0] - 4, hd[1] - 1], [hd[0] - 1, hd[1] + 1]], '#3a2a1a', 1.5); line(g, [[hd[0] + 2, hd[1] - 1], [hd[0] + 5, hd[1] + 1]], '#3a2a1a', 1.5);
    line(g, [[hd[0] - 9, hd[1] - 4], [hd[0] + 9, hd[1] - 6]], th.accent, 2);
    return { rx: 16, ry: 7, dx: 6, dy: 2 };
  },
  chest(g, P, r, th, v) {
    const w = shade(th.wood[1], -0.05), iron = '#3c3836';
    box(g, P, -0.42, -0.28, 0, 0.84, 0.56, 0.42, shade(w, 0.1), w, shade(w, -0.32), shade(w, 0.25));
    const fl = onY(P, 0.28, -0.42, 0.42, 0, 0.42), fr = onX(P, 0.42, -0.28, 0.28, 0, 0.42);
    for (const u of [0.15, 0.85]) line(g, [fl(u, 0), fl(u, 1)], iron, 2.5);
    for (const u of [0.2, 0.8]) line(g, [fr(u, 0), fr(u, 1)], shade(iron, -0.3), 2.5);
    if (v === 1) {
      // offen: Deckel nach hinten, Gold glänzt
      poly(g, [P.p(-0.42, -0.28, 0.42), P.p(0.42, -0.28, 0.42), P.p(0.42, -0.42, 0.85), P.p(-0.42, -0.42, 0.85)], shade(w, -0.2));
      poly(g, [P.p(-0.38, -0.24, 0.42), P.p(0.38, -0.24, 0.42), P.p(0.38, 0.24, 0.42), P.p(-0.38, 0.24, 0.42)], '#1a120a');
      for (let i = 0; i < 6; i++) { const p = P.p((r.next() - 0.5) * 0.6, (r.next() - 0.5) * 0.4, 0.4); g.fillStyle = r.pick(['#e8c060', '#c89a30', '#fff0a0']); g.fillRect(Math.round(p[0]), Math.round(p[1]), 2, 2); }
    } else {
      // gewölbter Deckel
      const a = P.p(-0.42, 0.28, 0.42), b = P.p(0.42, 0.28, 0.42), c = P.p(0.42, -0.28, 0.42), d = P.p(-0.42, -0.28, 0.42), m = P.s * 6;
      poly(g, [a, [a[0], a[1] - m], [d[0], d[1] - m], d, c, [c[0], c[1] - m], [b[0], b[1] - m], b], shade(w, 0.18));
      poly(g, [a, b, [b[0], b[1] - m], [a[0], a[1] - m]], shade(w, 0.05));
      poly(g, [b, c, [c[0], c[1] - m], [b[0], b[1] - m]], shade(w, -0.25));
      const lk = fl(0.5, 0.75); g.fillStyle = '#c8a040'; g.fillRect(Math.round(lk[0] - 2), Math.round(lk[1] - 2), 4, 5);
    }
    return { rx: 22, ry: 9, dx: 4, dy: 2 };
  },
  bookshelf(g, P, r, th) {
    const w = shade(th.wood[0], 0.05);
    box(g, P, -0.6, -0.2, 0, 1.2, 0.4, 1.9, shade(w, 0.1), w, shade(w, -0.35), shade(w, 0.2));
    const f = onY(P, 0.2, -0.6, 0.6, 0, 1.9);
    for (let row = 0; row < 4; row++) {
      const w0 = 0.06 + row * 0.235, w1 = w0 + 0.19;
      poly(g, [f(0.05, w0), f(0.95, w0), f(0.95, w1), f(0.05, w1)], '#140c08');
      let u = 0.07;
      while (u < 0.92) { const bw = 0.04 + r.next() * 0.04, bh = 0.13 + r.next() * 0.05; poly(g, [f(u, w0), f(u + bw, w0), f(u + bw, w0 + bh), f(u, w0 + bh)], r.pick(['#6a2a22', '#2a3a5a', '#3a5a32', '#7a6030', '#4a3a5a'])); u += bw + 0.008; }
    }
    return { rx: 30, ry: 10, dx: 6, dy: 3 };
  },
  table(g, P, _r, th) {
    const w = th.wood[1];
    for (const [x, y] of [[-0.6, -0.35], [0.5, -0.35], [-0.6, 0.27], [0.5, 0.27]]) boxC(g, P, x, y, 0, 0.08, 0.08, 0.72, shade(w, -0.2));
    box(g, P, -0.7, -0.42, 0.72, 1.4, 0.84, 0.08, shade(w, 0.15), w, shade(w, -0.3), shade(w, 0.25));
    const c = P.p(-0.2, 0, 0.8); blob(g, c[0], c[1] - 3, 5, 4, '#8a8a90', 0.4, -0.3);
    const b = P.p(0.3, -0.1, 0.8); poly(g, [[b[0] - 8, b[1]], [b[0] + 6, b[1] - 3], [b[0] + 10, b[1]], [b[0] - 4, b[1] + 3]], '#d8ccb0');
    flame(g, P.p(0.45, 0.2, 0.95)[0], P.p(0.45, 0.2, 0.95)[1], 6, 2); cyl(g, P, 0.45, 0.2, 0.8, 0.15, 0.03, 0.03, '#e8e0c8');
    return { rx: 34, ry: 13, dx: 4, dy: 3 };
  },
  anvil(g, P, _r, th) {
    cyl(g, P, 0, 0, 0, 0.5, 0.3, 0.27, th.wood[0], shade(th.wood[1], 0.1));
    const iron = '#3a3a40';
    boxC(g, P, -0.14, -0.1, 0.5, 0.28, 0.2, 0.18, iron);
    box(g, P, -0.38, -0.14, 0.68, 0.76, 0.28, 0.14, '#6a6a74', iron, shade(iron, -0.3), '#8a8a94');
    const tip = P.p(0.38, 0, 0.75); poly(g, [P.p(0.38, -0.12, 0.82), [tip[0] + 14 * P.s, tip[1] + 2], P.p(0.38, 0.12, 0.7)], shade(iron, -0.1));
    const h = P.p(-0.1, 0.05, 0.84); line(g, [h, [h[0] + 14, h[1] - 10]], th.wood[1], 2.5); boxC(g, P, -0.15, 0, 0.82, 0.12, 0.1, 0.08, '#5a5a62');
    return { rx: 20, ry: 8, dx: 4, dy: 2 };
  },
  bell(g, P, r, th) {
    const w = shade(th.wood[0], -0.1), s = P.s;
    boxC(g, P, -1.0, -0.12, 0, 0.24, 0.24, 2.8, w); boxC(g, P, 0.76, -0.12, 0, 0.24, 0.24, 2.8, w);
    box(g, P, -1.1, -0.15, 2.8, 2.2, 0.3, 0.25, shade(w, 0.1), w, shade(w, -0.3));
    line(g, [P.p(-1.0, 0, 0.3), P.p(-0.4, 0, 1.0)], w, 3); line(g, [P.p(1.0, 0, 0.3), P.p(0.4, 0, 1.0)], w, 3);
    // Glocke (Bronze mit Grünspan)
    const top = P.p(0, 0, 2.7), bot = P.p(0, 0, 1.3);
    const br = '#7a6a3a', gr = g.createLinearGradient(bot[0] - 30 * s, 0, bot[0] + 30 * s, 0);
    gr.addColorStop(0, '#5a6a50'); gr.addColorStop(0.3, '#b09a5a'); gr.addColorStop(0.7, br); gr.addColorStop(1, '#2a2418');
    g.beginPath(); g.moveTo(top[0] - 10 * s, top[1]);
    g.bezierCurveTo(top[0] - 16 * s, top[1] + 20 * s, bot[0] - 18 * s, bot[1] - 18 * s, bot[0] - 30 * s, bot[1]);
    g.ellipse(bot[0], bot[1], 30 * s, 10 * s, 0, Math.PI, 0, true);
    g.bezierCurveTo(bot[0] + 18 * s, bot[1] - 18 * s, top[0] + 16 * s, top[1] + 20 * s, top[0] + 10 * s, top[1]);
    g.closePath(); g.fillStyle = gr; g.fill();
    g.fillStyle = '#1a140c'; g.beginPath(); g.ellipse(bot[0], bot[1], 26 * s, 7 * s, 0, 0, Math.PI); g.fill();
    line(g, [[bot[0] - 24 * s, bot[1] - 12 * s], [bot[0] + 24 * s, bot[1] - 12 * s]], rgba('#3a5040', 0.8), 2);
    for (let i = 0; i < 6; i++) { g.fillStyle = rgba('#5a8a6a', 0.7); g.fillRect(Math.round(bot[0] + (r.next() - 0.5) * 40 * s), Math.round(bot[1] - r.next() * 40 * s), 3, 2); }
    return { rx: 50, ry: 18, dx: 10, dy: 4 };
  },
  throne(g, P, _r, th) {
    const c = th.id === 'throne' || th.id === 'tower' ? '#6a78a8' : th.stone[1], s = P.s;
    boxC(g, P, -1.0, -1.0, 0, 2.0, 2.0, 0.3, shade(c, -0.25));
    boxC(g, P, -0.7, -0.6, 0.3, 1.4, 1.2, 0.5, shade(c, -0.1));
    boxC(g, P, -0.7, -0.7, 0.8, 1.4, 0.3, 2.6, c);
    boxC(g, P, -0.75, -0.5, 0.8, 0.2, 1.0, 0.55, c); boxC(g, P, 0.55, -0.5, 0.8, 0.2, 1.0, 0.55, c);
    const t = P.p(0, -0.55, 3.4);
    for (const dx of [-16, 0, 16]) poly(g, [[t[0] + dx * s - 6 * s, t[1] + 4], [t[0] + dx * s, t[1] - (dx === 0 ? 30 : 18) * s], [t[0] + dx * s + 6 * s, t[1] + 4]], shade(c, 0.25));
    glow(g, t[0], t[1] - 8 * s, 8 * s, '#c8d8ff');
    return { rx: 50, ry: 20, dx: 10, dy: 4 };
  },
  cage(g, P, _r, _th) {
    const iron = '#2e2c2e', s = P.s;
    const ring = (z: number) => { const p = P.p(0, 0, z); g.strokeStyle = '#4a464a'; g.lineWidth = 2 * s; g.beginPath(); g.ellipse(p[0], p[1], 24 * s, 12 * s, 0, 0, 6.3); g.stroke(); };
    ring(0.05);
    for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; if (Math.sin(a) < -0.2) continue; line(g, [P.p(Math.cos(a) * 0.53, Math.sin(a) * 0.53, 0.05), P.p(Math.cos(a) * 0.53, Math.sin(a) * 0.53, 1.9)], i % 3 ? iron : '#4a464a', 2 * s); }
    const b = P.p(0.1, 0.1, 0); for (let i = 0; i < 3; i++) blob(g, b[0] + (i - 1) * 8, b[1] - 3, 4, 2, '#cfc6ae', 0.3, -0.3);
    for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; if (Math.sin(a) >= -0.2) continue; line(g, [P.p(Math.cos(a) * 0.53, Math.sin(a) * 0.53, 0.05), P.p(Math.cos(a) * 0.53, Math.sin(a) * 0.53, 1.9)], iron, 2 * s); }
    ring(1.9); const t = P.p(0, 0, 1.9); poly(g, [[t[0] - 24 * s, t[1]], [t[0], t[1] - 22 * s], [t[0] + 24 * s, t[1]]], '#3a363a');
    return { rx: 28, ry: 12, dx: 6, dy: 2 };
  },
  gallows(g, P, _r, th) {
    const w = shade(th.wood[0], -0.1), s = P.s;
    boxC(g, P, -0.9, -0.6, 0, 1.8, 1.2, 0.4, shade(w, 0.05));
    boxC(g, P, -0.75, -0.1, 0.4, 0.18, 0.18, 2.4, w);
    box(g, P, -0.75, -0.1, 2.8, 1.4, 0.18, 0.16, shade(w, 0.1), w, shade(w, -0.3));
    line(g, [P.p(-0.6, -0.01, 2.4), P.p(-0.2, -0.01, 2.8)], w, 3);
    const k = P.p(0.5, 0, 2.8); line(g, [k, [k[0], k[1] + 34 * s]], '#a89470', 1.5);
    g.strokeStyle = '#a89470'; g.lineWidth = 1.5; g.beginPath(); g.ellipse(k[0], k[1] + 40 * s, 4 * s, 6 * s, 0, 0, 6.3); g.stroke();
    return { rx: 40, ry: 16, dx: 10, dy: 4 };
  },
  signpost(g, P, _r, th) {
    const w = th.wood[1], s = P.s;
    cyl(g, P, 0, 0, 0, 1.7, 0.06, 0.05, shade(w, -0.1));
    const sign = (z: number, dir: number, len: number) => {
      const t = P.p(0, 0, z);
      const pts: Pt[] = [[t[0], t[1] - 5 * s], [t[0] + dir * len * s, t[1] - 5 * s + dir * 3], [t[0] + dir * (len + 6) * s, t[1] + dir * 3], [t[0] + dir * len * s, t[1] + 5 * s + dir * 3], [t[0], t[1] + 5 * s]];
      poly(g, pts, dir > 0 ? shade(w, 0.05) : shade(w, 0.2));
      line(g, [[t[0] + dir * 4 * s, t[1]], [t[0] + dir * (len - 4) * s, t[1] + dir * 2]], shade(w, -0.5), 1);
    };
    sign(1.5, 1, 22); sign(1.2, -1, 18); sign(0.95, 1, 16);
    return { rx: 10, ry: 4, dx: 6, dy: 2 };
  },
  bridge(g, P, _r, th, _v, rot) {
    const w = th.wood[1];
    const n = 6;
    for (let i = 0; i < n; i++) {
      const k = -1 + (i / n) * 2;
      if (rot) box(g, P, -0.6, k, 0.05, 1.2, 2 / n - 0.03, 0.08, i % 2 ? shade(w, 0.12) : shade(w, 0.02), w, shade(w, -0.3));
      else box(g, P, k, -0.6, 0.05, 2 / n - 0.03, 1.2, 0.08, i % 2 ? shade(w, 0.12) : shade(w, 0.02), w, shade(w, -0.3));
    }
    for (const sd of [-0.6, 0.6]) { if (rot) line(g, [P.p(sd, -1, 0.6), P.p(sd, 1, 0.6)], shade(w, -0.2), 2.5); else line(g, [P.p(-1, sd, 0.6), P.p(1, sd, 0.6)], shade(w, -0.2), 2.5); }
    for (const a of [-1, 0, 1]) for (const sd of [-0.6, 0.6]) line(g, [rot ? P.p(sd, a * 0.95, 0) : P.p(a * 0.95, sd, 0), rot ? P.p(sd, a * 0.95, 0.65) : P.p(a * 0.95, sd, 0.65)], shade(w, -0.3), 2.5);
    return null;
  },
  boat(g, P, _r, th) {
    const w = th.wood[1], s = P.s;
    const hull = (z: number, k: number): Pt[] => [P.p(-1.2 * k, 0, z), P.p(-0.6 * k, 0.45 * k, z), P.p(0.6 * k, 0.45 * k, z), P.p(1.3 * k, 0, z + 0.1), P.p(0.6 * k, -0.45 * k, z), P.p(-0.6 * k, -0.45 * k, z)];
    poly(g, [...hull(0.0, 0.75).slice(0, 4), ...hull(0.5, 1).slice(0, 4).reverse()], shade(w, -0.1));
    poly(g, hull(0.5, 1), shade(w, 0.15));
    poly(g, hull(0.45, 0.85), '#1e140c');
    for (const x of [-0.4, 0.3]) box(g, P, x, -0.4, 0.3, 0.15, 0.8, 0.06, shade(w, 0.2), w, shade(w, -0.3));
    line(g, [P.p(-0.2, -0.3, 0.45), P.p(0.9, -0.9, 0.2)], shade(w, 0.1), 2 * s);
    return { rx: 50, ry: 16, a: 0.3 };
  },
};
