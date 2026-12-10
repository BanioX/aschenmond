/**
 * Boden malen: Bodenarten weich ineinander (verzerrte, geglättete Übergänge statt Rauten), Flecken in
 * drei Tönen, feines Korn, dann Einzelheiten je Feld (Gras, Kiesel, Pflaster, Fugen, Planken, Pfützen,
 * Asche, Schnee, Kristalle, Wasserglanz, Sterne im Nichts) und Kanten zu Wasser/Abgrund.
 * Alles hängt nur an Weltkoordinaten und der Karten-ID: Chunks passen nahtlos aneinander.
 */
import { Ter, type GameMap } from '../../core/map';
import type { Theme } from './themes';
import { h01, hash3, hashStr, rgb, rgba, shade, mix } from './lib';

// ---------- Wertrauschen ----------
const NS = 256;
const NOISE = (() => { const a = new Float32Array(NS * NS); let s = 0x9e3779b9; for (let i = 0; i < a.length; i++) { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; a[i] = ((s >>> 0) / 4294967296) * 2 - 1; } return a; })();
function vn(x: number, y: number): number {
  const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi;
  const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
  const x0 = xi & 255, y0 = yi & 255, x1 = (xi + 1) & 255, y1 = (yi + 1) & 255;
  const a = NOISE[(y0 << 8) | x0], b = NOISE[(y0 << 8) | x1], c = NOISE[(y1 << 8) | x0], d = NOISE[(y1 << 8) | x1];
  return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy;
}

// ---------- Farb-Tabellen je Thema ----------
const LUTN = 24;
const lutCache = new Map<string, Uint8Array[]>();
function luts(theme: Theme): Uint8Array[] {
  let l = lutCache.get(theme.id);
  if (l) return l;
  l = [];
  for (let t = 0; t <= Ter.Void; t++) {
    const [d, m, hi] = theme.ground[t] ?? theme.ground[Ter.Grass];
    const D = rgb(d), M = rgb(m), H = rgb(hi), a = new Uint8Array(LUTN * 3);
    for (let i = 0; i < LUTN; i++) {
      const v = i / (LUTN - 1);
      const [A, B, k] = v < 0.5 ? [D, M, v * 2] : [M, H, (v - 0.5) * 2];
      for (let c = 0; c < 3; c++) a[i * 3 + c] = A[c] + (B[c] - A[c]) * k;
    }
    l.push(a);
  }
  lutCache.set(theme.id, l);
  return l;
}

/** Welt → Iso-Pixel */
const isoX = (x: number, y: number) => (x - y) * 32;
const isoY = (x: number, y: number) => (x + y) * 16;

/** Feines Korn (wird als Muster gekachelt) */
let grain: HTMLCanvasElement | null = null;
function grainCanvas(): HTMLCanvasElement {
  if (grain) return grain;
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d')!, img = g.createImageData(128, 128), d = img.data;
  for (let i = 0; i < 128 * 128; i++) {
    const r = h01(i, 7, 3);
    if (r < 0.18) { d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = 0; d[i * 4 + 3] = 18 + r * 90; }
    else if (r > 0.9) { d[i * 4] = 255; d[i * 4 + 1] = 245; d[i * 4 + 2] = 225; d[i * 4 + 3] = 10 + (r - 0.9) * 140; }
  }
  g.putImageData(img, 0, 0);
  return (grain = c);
}

let tmp: HTMLCanvasElement | null = null;
const varCache = new WeakMap<GameMap, Float32Array>();
/** Themen mit Pflasterstraßen (sonst ist Stein gewachsener Fels) */
const COBBLE = new Set(['town', 'fortress', 'yard', 'monastery', 'coast']);
/** Themen mit großen Steinplatten */
const FLAGS = new Set(['ruins', 'throne', 'tower']);
const rigidCache = new WeakMap<GameMap, Uint8Array>();

export function paintGround(g: CanvasRenderingContext2D, map: GameMap, theme: Theme, ox: number, oy: number, w: number, h: number): void {
  const seed = hashStr(map.id) % 997;
  const L = luts(theme);
  const W = map.w, Hm = map.h;
  const terAt = (i: number, j: number): number => map.terrain[(j < 0 ? 0 : j >= Hm ? Hm - 1 : j) * W + (i < 0 ? 0 : i >= W ? W - 1 : i)];
  let tv = varCache.get(map);
  if (!tv) { tv = new Float32Array(W * Hm); for (let j = 0; j < Hm; j++) for (let i = 0; i < W; i++) tv[j * W + i] = (h01(i, j, seed) - 0.5) * 0.08; varCache.set(map, tv); }
  const tvar = tv;
  /** verzerrte Weltposition → Feld, dessen Boden dort sichtbar ist */
  // Nahe am Nichts (Abgrund) bleiben die Kanten gerade, damit die Felskante passt
  let rg = rigidCache.get(map);
  if (!rg) {
    rg = new Uint8Array(W * Hm);
    for (let j = 0; j < Hm; j++) for (let i = 0; i < W; i++) {
      let v = 0;
      for (let dj = -1; dj <= 1 && !v; dj++) for (let di = -1; di <= 1; di++) { const ii = i + di, jj = j + dj; if (ii >= 0 && jj >= 0 && ii < W && jj < Hm && map.terrain[jj * W + ii] === Ter.Void) { v = 1; break; } }
      rg[j * W + i] = v;
    }
    rigidCache.set(map, rg);
  }
  const rig = rg;
  const amp = (wx: number, wy: number) => { const i = Math.floor(wx), j = Math.floor(wy); return i >= 0 && j >= 0 && i < W && j < Hm && rig[j * W + i] ? 0.04 : 0.42; };
  const warpX = (wx: number, wy: number) => wx + vn(wx * 0.8 + seed, wy * 0.8) * amp(wx, wy);
  const warpY = (wx: number, wy: number) => wy + vn(wx * 0.8 + 61, wy * 0.8 + seed) * amp(wx, wy);
  const domAt = (wx: number, wy: number) => terAt(Math.floor(warpX(wx, wy)), Math.floor(warpY(wx, wy)));

  // ---- 1. Grundfläche in halber Auflösung, weich hochskaliert ----
  const M = 4, W2 = (w >> 1) + M, H2 = (h >> 1) + M;
  if (!tmp) tmp = document.createElement('canvas');
  if (tmp.width < W2 || tmp.height < H2) { tmp.width = Math.max(tmp.width, W2); tmp.height = Math.max(tmp.height, H2); }
  const tg = tmp.getContext('2d')!;
  const img = tg.createImageData(W2, H2), d = img.data;
  const sm = (t: number) => (t <= 0.22 ? 0 : t >= 0.78 ? 1 : ((t - 0.22) / 0.56) * ((t - 0.22) / 0.56) * (3 - 2 * ((t - 0.22) / 0.56)));
  for (let py = 0; py < H2; py++) {
    const sy = oy - M + py * 2 + 1;
    for (let px = 0; px < W2; px++) {
      const sx = ox - M + px * 2 + 1;
      const wx = sx / 64 + sy / 32, wy = sy / 32 - sx / 64;
      const fx = warpX(wx, wy) - 0.5, fy = warpY(wx, wy) - 0.5;
      const i0 = Math.floor(fx), j0 = Math.floor(fy), tx = sm(fx - i0), ty = sm(fy - j0);
      const macro = vn(wx * 0.16 + 300, wy * 0.16), meso = vn(wx * 0.75 + 13, wy * 0.75 + 5 + seed), fine = vn(wx * 2.6, wy * 2.6 + 40);
      let r = 0, gg = 0, b = 0;
      for (let k = 0; k < 4; k++) {
        const ii = i0 + (k & 1), jj = j0 + (k >> 1);
        const wgt = ((k & 1) ? tx : 1 - tx) * ((k >> 1) ? ty : 1 - ty);
        if (wgt <= 0) continue;
        const ti = (jj < 0 ? 0 : jj >= Hm ? Hm - 1 : jj) * W + (ii < 0 ? 0 : ii >= W ? W - 1 : ii);
        const t = map.terrain[ti];
        let v = 0.5 + macro * 0.24 + meso * 0.17 + fine * 0.07 + tvar[ti];
        if (t === Ter.Water) v = 0.42 + macro * 0.18 + fine * 0.05;
        else if (t === Ter.Void) v = 0.3 + fine * 0.25 + meso * 0.2;
        else if (t === Ter.Snow) v = 0.62 + macro * 0.2 + meso * 0.12;
        const li = v <= 0 ? 0 : v >= 1 ? LUTN - 1 : (v * (LUTN - 1)) | 0;
        const lut = L[t];
        r += lut[li * 3] * wgt; gg += lut[li * 3 + 1] * wgt; b += lut[li * 3 + 2] * wgt;
      }
      const o = (py * W2 + px) * 4;
      d[o] = r; d[o + 1] = gg; d[o + 2] = b; d[o + 3] = 255;
    }
  }
  tg.putImageData(img, 0, 0);
  g.save();
  g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
  g.drawImage(tmp, 0, 0, W2, H2, -M, -M, W2 * 2, H2 * 2);
  g.imageSmoothingEnabled = false;
  // ---- 2. Korn ----
  const pat = g.createPattern(grainCanvas(), 'repeat')!;
  g.translate(-(((ox % 128) + 128) % 128), -(((oy % 128) + 128) % 128));
  g.fillStyle = pat; g.fillRect(0, 0, w + 128, h + 128);
  g.restore();

  // ---- 3. Einzelheiten je Feld ----
  // Feldbereich, der den Ausschnitt (mit Rand) überdeckt
  const corners = [[ox - 80, oy - 80], [ox + w + 80, oy - 80], [ox - 80, oy + h + 80], [ox + w + 80, oy + h + 80]];
  let iMin = 1e9, iMax = -1e9, jMin = 1e9, jMax = -1e9;
  for (const [sx, sy] of corners) { const wx = sx / 64 + sy / 32, wy = sy / 32 - sx / 64; iMin = Math.min(iMin, wx); iMax = Math.max(iMax, wx); jMin = Math.min(jMin, wy); jMax = Math.max(jMax, wy); }
  iMin = Math.max(-1, Math.floor(iMin)); jMin = Math.max(-1, Math.floor(jMin)); iMax = Math.min(W, Math.ceil(iMax)); jMax = Math.min(Hm, Math.ceil(jMax));
  const X = (wx: number, wy: number) => isoX(wx, wy) - ox, Y = (wx: number, wy: number) => isoY(wx, wy) - oy;
  const gr = theme.ground;
  const dark = (t: number, a: number) => rgba(shade(gr[t][0], -0.35), a);
  const light = (t: number, a: number) => rgba(shade(gr[t][2], 0.12), a);
  const bladeSets = new Map<string, { base: Path2D; mid: Path2D; tip: Path2D }>();
  const blades = (fol: [string, string, string]) => { let b = bladeSets.get(fol[1]); if (!b) { b = { base: new Path2D(), mid: new Path2D(), tip: new Path2D() }; bladeSets.set(fol[1], b); } return b; };
  const folOf = new Map<string, [string, string, string]>();
  folOf.set(gr[Ter.Grass][1], gr[Ter.Grass]); folOf.set(gr[Ter.Moss][1], gr[Ter.Moss]);
  const cob = { sh: new Path2D(), body: [new Path2D(), new Path2D(), new Path2D(), new Path2D()], hi: new Path2D(), seam: new Path2D(), glow: new Path2D() };
  g.save();
  for (let j = jMin; j <= jMax; j++) for (let i = iMin; i <= iMax; i++) {
    if (i < 0 || j < 0 || i >= W || j >= Hm) continue;
    const cx = X(i + 0.5, j + 0.5), cy = Y(i + 0.5, j + 0.5);
    if (cx < -70 || cx > w + 70 || cy < -50 || cy > h + 70) continue;
    const t = map.terrain[j * W + i];
    let hs = hash3(i, j, seed + 17);
    const rnd = () => { hs = Math.imul(hs ^ (hs >>> 15), 0x2c1b3c6d) + 0x297a2d39 | 0; return ((hs >>> 0) % 10000) / 10000; };
    const spot = (fn: (x: number, y: number) => void, n: number, pad = 0.08) => {
      for (let k = 0; k < n; k++) { const u = i + pad + rnd() * (1 - 2 * pad), v = j + pad + rnd() * (1 - 2 * pad); if (domAt(u, v) === t) fn(X(u, v), Y(u, v)); }
    };
    switch (t) {
      case Ter.Grass: case Ter.Moss: {
        const fol = t === Ter.Moss ? gr[Ter.Moss] : gr[Ter.Grass];
        const bl = blades(fol);
        spot((x, y) => { // Grasbüschel (gebündelt, am Ende gezeichnet)
          const hgt = 2 + rnd() * 4;
          bl.base.rect(x - 2, y, 5, 1);
          bl.mid.moveTo(x - 1.5, y); bl.mid.lineTo(x - 2.5, y - hgt * 0.8); bl.mid.moveTo(x, y); bl.mid.lineTo(x, y - hgt); bl.mid.moveTo(x + 1.5, y); bl.mid.lineTo(x + 2.8, y - hgt * 0.7);
          bl.tip.rect(x - 1, y - hgt, 1, 1); bl.tip.rect(x - 3, y - hgt * 0.8, 1, 1);
        }, t === Ter.Moss ? 2 : 4);
        if (rnd() < 0.12) spot((x, y) => { g.fillStyle = rnd() < 0.5 ? '#d8c86a' : '#cfd2e8'; g.fillRect(x, y - 1, 1, 1); g.fillRect(x + 2, y, 1, 1); g.fillRect(x - 1, y + 1, 1, 1); }, 2);
        if (rnd() < 0.25) spot((x, y) => { g.fillStyle = dark(t, 0.25); g.beginPath(); g.ellipse(x, y, 5 + rnd() * 6, 2.5 + rnd() * 2, 0, 0, 6.3); g.fill(); }, 1);
        break;
      }
      case Ter.Path: case Ter.Mud: {
        spot((x, y) => { const r = 1 + rnd() * 1.6; g.fillStyle = dark(t, t === Ter.Mud ? 0.3 : 0.5); g.beginPath(); g.ellipse(x + 0.5, y + 0.6, r + 0.5, r * 0.6 + 0.3, 0, 0, 6.3); g.fill(); g.fillStyle = light(t, 0.85); g.beginPath(); g.ellipse(x, y, r, r * 0.6, 0, 0, 6.3); g.fill(); }, t === Ter.Path ? 3 : 1);
        if (t === Ter.Mud && rnd() < 0.12) spot((x, y) => { // Pfütze: unregelmäßig, spiegelt den Himmel
          const rx = 7 + rnd() * 9, ry = rx * 0.42;
          g.fillStyle = rgba(shade(gr[Ter.Mud][0], -0.2), 0.7);
          g.beginPath(); g.ellipse(x, y + 1, rx + 1.5, ry + 1, 0, 0, 6.3); g.ellipse(x + rx * 0.6, y - ry * 0.2, rx * 0.55, ry * 0.7, 0, 0, 6.3); g.fill();
          g.fillStyle = rgba(mix(gr[Ter.Water][1], theme.fog, 0.35), 0.9);
          g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 6.3); g.ellipse(x + rx * 0.6, y - ry * 0.3, rx * 0.5, ry * 0.6, 0, 0, 6.3); g.fill();
          g.fillStyle = rgba(theme.fog, 0.35); g.fillRect(x - rx * 0.5, y - ry * 0.3, rx * 0.6, 1); g.fillRect(x - rx * 0.1, y + ry * 0.2, rx * 0.4, 1);
        }, 1, 0.3);
        if (t === Ter.Path && rnd() < 0.2) spot((x, y) => { g.strokeStyle = dark(t, 0.35); g.lineWidth = 1; g.beginPath(); g.moveTo(x - 8, y - 2); g.lineTo(x + 8, y + 2); g.stroke(); }, 1, 0.3);
        break;
      }
      case Ter.Stone: {
        if (COBBLE.has(theme.id)) { // Pflaster (gebündelt nach Tönen)
          for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) {
            const u = i + (a + 0.5 + (rnd() - 0.5) * 0.22) / 3, v = j + (b + 0.5 + (rnd() - 0.5) * 0.22) / 3;
            if (domAt(u, v) !== t) continue;
            const x = X(u, v), y = Y(u, v), k = Math.min(3, (rnd() * 4) | 0), sz = 0.8 + rnd() * 0.3;
            cob.sh.moveTo(x + 0.5 + 9.5 * sz, y + 1); cob.sh.ellipse(x + 0.5, y + 1, 9.5 * sz, 5 * sz, 0, 0, 6.3);
            cob.body[k].moveTo(x + 8.6 * sz, y); cob.body[k].ellipse(x, y, 8.6 * sz, 4.4 * sz, 0, 0, 6.3);
            cob.hi.moveTo(x - 1.5 + 4.5 * sz, y - 1.2); cob.hi.ellipse(x - 1.5, y - 1.2, 4.5 * sz, 1.8 * sz, 0, 0, 6.3);
          }
        } else if (FLAGS.has(theme.id)) { // große Platten mit (leuchtenden) Fugen
          const glowSeam = theme.id === 'throne' || theme.id === 'tower';
          const seg = (a: [number, number], b: [number, number]) => {
            cob.seam.moveTo(X(a[0], a[1]), Y(a[0], a[1])); cob.seam.lineTo(X(b[0], b[1]), Y(b[0], b[1]));
            if (glowSeam) { cob.glow.moveTo(X(a[0], a[1]), Y(a[0], a[1]) + 1); cob.glow.lineTo(X(b[0], b[1]), Y(b[0], b[1]) + 1); }
          };
          if (terAt(i, j - 1) === t && (i + j) % 2 === 0) seg([i, j], [i + 1, j]);
          if (terAt(i - 1, j) === t && (i * 3 + j) % 3 !== 0) seg([i, j], [i, j + 1]);
          if (rnd() < 0.2) { const x = cx + (rnd() - 0.5) * 20, y = cy + (rnd() - 0.5) * 8; cob.seam.moveTo(x, y); cob.seam.lineTo(x + 6, y + 2); cob.seam.lineTo(x + 9, y + 1); }
          if (rnd() < 0.4) spot((px, py) => { g.fillStyle = light(t, 0.18); g.beginPath(); g.ellipse(px, py, 8, 3, 0, 0, 6.3); g.fill(); }, 1, 0.25);
        } else { // gewachsener Fels: Platten mit Rissen und Flechten
          const cs = 'rgba(10,8,8,0.45)';
          g.strokeStyle = cs; g.lineWidth = 1; g.beginPath();
          const x0 = X(i + rnd(), j + 0.1), y0 = Y(i + rnd(), j + 0.1);
          g.moveTo(x0, y0); let x = x0, y = y0;
          for (let k = 0; k < 4; k++) { x += (rnd() - 0.5) * 18; y += 3 + rnd() * 5; if (domAt((x + ox) / 64 + (y + oy) / 32, (y + oy) / 32 - (x + ox) / 64) !== t) break; g.lineTo(x, y); }
          g.stroke();
          spot((px, py) => { g.fillStyle = light(t, 0.25); g.beginPath(); g.ellipse(px, py, 6 + rnd() * 6, 2 + rnd() * 2, 0, 0, 6.3); g.fill(); }, 1, 0.2);
          if (theme.id !== 'snow' && theme.id !== 'desert' && rnd() < 0.35) spot((px, py) => { g.fillStyle = rgba(mix(gr[Ter.Moss][1], '#9a9a60', 0.3), 0.6); g.fillRect(px, py, 2, 1); g.fillRect(px + 2, py + 1, 1, 1); g.fillRect(px - 1, py + 1, 2, 1); }, 2);
        }
        break;
      }
      case Ter.Floor: { // Bodenplatten mit Fugen
        const nb = (di: number, dj: number) => terAt(i + di, j + dj) === Ter.Floor;
        const split = rnd();
        const seg = (a: [number, number], b: [number, number]) => {
          g.strokeStyle = 'rgba(8,6,6,0.55)'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(X(a[0], a[1]), Y(a[0], a[1])); g.lineTo(X(b[0], b[1]), Y(b[0], b[1])); g.stroke();
          g.strokeStyle = light(t, 0.16); g.lineWidth = 1; g.beginPath(); g.moveTo(X(a[0], a[1]), Y(a[0], a[1]) + 1.3); g.lineTo(X(b[0], b[1]), Y(b[0], b[1]) + 1.3); g.stroke();
        };
        if (nb(0, -1)) seg([i, j], [i + 1, j]);
        if (nb(-1, 0)) seg([i, j], [i, j + 1]);
        if (split < 0.3) seg([i + 0.5, j], [i + 0.5, j + 1]); else if (split < 0.55) seg([i, j + 0.5], [i + 1, j + 0.5]);
        if (rnd() < 0.18) { const x = cx + (rnd() - 0.5) * 20, y = cy + (rnd() - 0.5) * 8; g.strokeStyle = 'rgba(10,8,8,0.5)'; g.lineWidth = 1; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 5, y + 2); g.lineTo(x + 7, y + 1); g.lineTo(x + 11, y + 4); g.stroke(); }
        if (rnd() < 0.15) { g.fillStyle = 'rgba(10,12,8,0.25)'; g.beginPath(); g.ellipse(cx + (rnd() - 0.5) * 16, cy + (rnd() - 0.5) * 6, 7, 3, 0, 0, 6.3); g.fill(); }
        break;
      }
      case Ter.Wood: { // Planken entlang x
        for (let k = 1; k < 4; k++) { const v = j + k / 4; g.strokeStyle = 'rgba(15,8,4,0.6)'; g.lineWidth = 1; g.beginPath(); g.moveTo(X(i, v), Y(i, v)); g.lineTo(X(i + 1, v), Y(i + 1, v)); g.stroke(); }
        g.strokeStyle = 'rgba(15,8,4,0.7)'; g.beginPath(); g.moveTo(X(i, j), Y(i, j)); g.lineTo(X(i, j + 1), Y(i, j + 1)); g.stroke();
        for (let k = 0; k < 4; k++) { const v = j + (k + 0.5) / 4; g.fillStyle = 'rgba(20,14,10,0.8)'; g.fillRect(X(i + 0.12, v), Y(i + 0.12, v), 1, 1); g.fillStyle = light(t, 0.12); g.fillRect(X(i + 0.5, v) - 6, Y(i + 0.5, v) - 1, 10, 1); }
        break;
      }
      case Ter.Water: {
        spot((x, y) => { const l = 4 + rnd() * 8; g.fillStyle = rgba(shade(gr[t][2], 0.3), 0.35 + rnd() * 0.3); g.fillRect(x - l / 2, y, l, 1); }, 3, 0.15);
        if (rnd() < 0.3) spot((x, y) => { g.fillStyle = rgba(theme.fog, 0.12); g.fillRect(x - 14, y, 28, 2); g.fillRect(x - 8, y + 3, 18, 1); }, 1, 0.3);
        if (rnd() < 0.08) spot((x, y) => { g.strokeStyle = rgba(gr[t][2], 0.3); g.lineWidth = 1; g.beginPath(); g.ellipse(x, y, 6, 3, 0, 0, 6.3); g.stroke(); }, 1, 0.3);
        break;
      }
      case Ter.Snow: {
        spot((x, y) => { g.fillStyle = 'rgba(255,255,255,0.9)'; g.fillRect(x, y, 1, 1); }, 3);
        if (rnd() < 0.35) spot((x, y) => { g.strokeStyle = 'rgba(90,110,150,0.28)'; g.lineWidth = 1.5; g.beginPath(); g.ellipse(x, y, 7, 3, 0, 0.2, Math.PI - 0.2); g.stroke(); }, 1, 0.2);
        break;
      }
      case Ter.Ash: {
        spot((x, y) => { g.fillStyle = light(t, 0.55); g.fillRect(x, y, rnd() < 0.5 ? 2 : 1, 1); }, 5);
        if (rnd() < 0.05) spot((x, y) => { g.fillStyle = '#ff7a2a'; g.fillRect(x, y, 1, 1); g.fillStyle = 'rgba(255,150,60,0.35)'; g.fillRect(x - 1, y, 3, 1); }, 1);
        if (rnd() < 0.18) spot((x, y) => { g.strokeStyle = dark(t, 0.5); g.lineWidth = 1; g.beginPath(); g.moveTo(x - 6, y - 1); g.lineTo(x - 1, y + 1); g.lineTo(x + 3, y); g.lineTo(x + 8, y + 3); g.stroke(); }, 1, 0.25);
        break;
      }
      case Ter.Crystal: {
        spot((x, y) => {
          const hh = 3 + rnd() * 6, ww = 2 + rnd() * 2;
          g.fillStyle = gr[t][1]; g.beginPath(); g.moveTo(x - ww, y); g.lineTo(x, y - hh); g.lineTo(x + ww, y); g.closePath(); g.fill();
          g.fillStyle = gr[t][2]; g.beginPath(); g.moveTo(x - ww, y); g.lineTo(x, y - hh); g.lineTo(x - 0.3, y); g.closePath(); g.fill();
          g.fillStyle = '#ffffff'; g.fillRect(x - 1, y - hh + 1, 1, 1);
        }, 2);
        break;
      }
      case Ter.Void: {
        spot((x, y) => { const r = rnd(); g.fillStyle = r < 0.15 ? '#b8c8ff' : r < 0.25 ? '#e0b8ff' : 'rgba(255,255,255,0.7)'; g.fillRect(x, y, 1, 1); if (r < 0.05) { g.fillStyle = 'rgba(200,210,255,0.35)'; g.fillRect(x - 1, y, 3, 1); g.fillRect(x, y - 1, 1, 3); } }, 2, 0.02);
        break;
      }
    }
    // Kanten: Land über Abgrund (Nichts) bekommt eine Felswand, Ufer einen hellen Saum
    if (t !== Ter.Void) {
      const below = [[1, 0], [0, 1]] as const;
      for (const [di, dj] of below) {
        const nt = (i + di < W && j + dj < Hm) ? map.terrain[(j + dj) * W + i + di] : t;
        if (nt === Ter.Void) {
          // Kante zwischen den beiden unteren Ecken der Raute
          const a = di ? [i + 1, j] : [i, j + 1], b = [i + 1, j + 1];
          const ax = X(a[0], a[1]), ay = Y(a[0], a[1]), bx = X(b[0], b[1]), by = Y(b[0], b[1]);
          const lg = g.createLinearGradient(0, Math.min(ay, by), 0, Math.max(ay, by) + 26);
          lg.addColorStop(0, shade(theme.stone[1], -0.15)); lg.addColorStop(0.5, shade(theme.stone[0], -0.3)); lg.addColorStop(1, 'rgba(3,3,8,0)');
          g.fillStyle = lg; g.beginPath(); g.moveTo(ax, ay); g.lineTo(bx, by); g.lineTo(bx, by + 24 + (hash3(i, j, 3) % 6)); g.lineTo(ax, ay + 20 + (hash3(i, j, 4) % 8)); g.closePath(); g.fill();
          g.strokeStyle = rgba(theme.stone[2], 0.4); g.lineWidth = 1; g.beginPath(); g.moveTo(ax, ay); g.lineTo(bx, by); g.stroke();
        }
      }
    }
  }
  {
    const st = gr[Ter.Stone];
    g.fillStyle = dark(Ter.Stone, 0.45); g.fill(cob.sh);
    const tones = [mix(st[1], st[0], 0.5), st[1], mix(st[1], st[2], 0.3), mix(st[1], st[2], 0.6)];
    for (let k = 0; k < 4; k++) { g.fillStyle = tones[k]; g.fill(cob.body[k]); }
    g.fillStyle = light(Ter.Stone, 0.22); g.fill(cob.hi);
    g.strokeStyle = 'rgba(8,6,10,0.55)'; g.lineWidth = 1.2; g.stroke(cob.seam);
    g.strokeStyle = rgba(theme.accent, 0.35); g.lineWidth = 1; g.stroke(cob.glow);
  }
  for (const [k, b] of bladeSets) {
    const fol = folOf.get(k)!;
    g.fillStyle = rgba(shade(fol[0], -0.2), 0.8); g.fill(b.base);
    g.strokeStyle = rgba(fol[1], 0.95); g.lineWidth = 1; g.stroke(b.mid);
    g.fillStyle = rgba(shade(fol[2], 0.15), 0.9); g.fill(b.tip);
  }
  // ---- 4. Schlagschatten am Fuß höherer Nachbarn (Klippen fallen nach vorn ab) ----
  if (map.level.some((v) => v > 0)) {
    const lvA = (i: number, j: number) => (i >= 0 && j >= 0 && i < W && j < Hm ? map.level[j * W + i] : 0);
    const sh = new Path2D(), sh2 = new Path2D();
    const band = (p: Path2D, a: [number, number], b: [number, number], nx: number, ny: number) => { p.moveTo(X(a[0], a[1]), Y(a[0], a[1])); p.lineTo(X(b[0], b[1]), Y(b[0], b[1])); p.lineTo(X(b[0] + nx, b[1] + ny), Y(b[0] + nx, b[1] + ny)); p.lineTo(X(a[0] + nx, a[1] + ny), Y(a[0] + nx, a[1] + ny)); p.closePath(); };
    for (let j = Math.max(0, jMin); j <= Math.min(Hm - 1, jMax); j++) for (let i = Math.max(0, iMin); i <= Math.min(W - 1, iMax); i++) {
      const t = j * W + i;
      if (map.stair[t]) continue;
      const L0 = map.level[t];
      const dx = lvA(i - 1, j) - L0, dy = lvA(i, j - 1) - L0;
      if (dx > 0 && !map.stair[t - 1]) { const d = Math.min(0.55, 0.3 + 0.1 * dx); band(sh, [i, j], [i, j + 1], d, 0); band(sh2, [i, j], [i, j + 1], d * 0.45, 0); }
      if (dy > 0 && !map.stair[t - W]) { const d = Math.min(0.55, 0.3 + 0.1 * dy); band(sh, [i, j], [i + 1, j], 0, d); band(sh2, [i, j], [i + 1, j], 0, d * 0.45); }
    }
    g.fillStyle = 'rgba(8,6,12,0.16)'; g.fill(sh);
    g.fillStyle = 'rgba(8,6,12,0.2)'; g.fill(sh2);
  }
  g.restore();
}
