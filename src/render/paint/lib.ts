/**
 * Mal-Werkzeuge für Kulissen: Zufall aus Hash, Farben mischen, Iso-Projektion für Modelle in Metern,
 * Grundkörper (Quader, Zylinder, Kugel, Laubklumpen) mit Licht von oben links und der Pixel-Abschluss
 * (harte Kante, dunkle Kontur, weicher Schlagschatten) wie bei den Figuren.
 */

/** 32-Bit-Hash aus Ganzzahlen */
export function hash3(a: number, b: number, c = 0): number {
  let h = Math.imul(a | 0, 0x27d4eb2d) ^ Math.imul(b | 0, 0x165667b1) ^ Math.imul(c | 0, 0x9e3779b1);
  h = Math.imul(h ^ (h >>> 15), 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
  return (h ^ (h >>> 16)) >>> 0;
}
export const h01 = (a: number, b: number, c = 0): number => hash3(a, b, c) / 4294967296;
export function hashStr(s: string): number { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; }

/** kleiner Zufallsgenerator (mulberry32) */
export class R {
  constructor(private s: number) {}
  next(): number { let t = (this.s = (this.s + 0x6d2b79f5) | 0); t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }
  range(a: number, b: number): number { return a + (b - a) * this.next(); }
  int(a: number, b: number): number { return Math.floor(this.range(a, b + 1)); }
  pick<T>(xs: readonly T[]): T { return xs[Math.floor(this.next() * xs.length)]; }
  chance(p: number): boolean { return this.next() < p; }
}

// ---------- Farben ----------
export function rgb(hex: string): [number, number, number] {
  const h = hex.length === 4 ? '#' + hex[1] + hex[1] + hex[2] + hex[2] + hex[3] + hex[3] : hex;
  return [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
}
const hx = (n: number) => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, '0');
export const toHex = (r: number, g: number, b: number): string => '#' + hx(r) + hx(g) + hx(b);
export function mix(a: string, b: string, t: number): string {
  const A = rgb(a), B = rgb(b);
  return toHex(A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t, A[2] + (B[2] - A[2]) * t);
}
/** heller (k > 0) oder dunkler (k < 0) */
export function shade(c: string, k: number): string { return k >= 0 ? mix(c, '#fff4e0', k) : mix(c, '#06050a', -k); }
export function rgba(c: string, a: number): string { const [r, g, b] = rgb(c); return `rgba(${r},${g},${b},${a})`; }

// ---------- Projektion ----------
/** Pixel je Meter in der Höhe (z) und Breite */
export const ZP = 45.25 * 0.866;
export type Pt = [number, number];
/** Projektion für ein Modell: Ursprung (Bodenanker) bei (ax, ay), Maßstab s */
export class Iso {
  constructor(public ax: number, public ay: number, public s = 1) {}
  p(x: number, y: number, z = 0): Pt { const s = this.s; return [this.ax + (x - y) * 32 * s, this.ay + (x + y) * 16 * s - z * ZP * s]; }
}

// ---------- Grundkörper ----------
export function poly(g: CanvasRenderingContext2D, pts: Pt[], fill: string | CanvasGradient | CanvasPattern, stroke?: string, lw = 1): void {
  g.beginPath(); g.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]);
  g.closePath(); g.fillStyle = fill; g.fill();
  if (stroke) { g.strokeStyle = stroke; g.lineWidth = lw; g.stroke(); }
}
/** Quader (x0..x0+dx, y0..y0+dy, z0..z0+dz); Farben: oben, links (Seite +y, im Licht), rechts (Seite +x, im Schatten) */
export function box(g: CanvasRenderingContext2D, P: Iso, x0: number, y0: number, z0: number, dx: number, dy: number, dz: number, top: string, left: string, right: string, edge?: string): void {
  const x1 = x0 + dx, y1 = y0 + dy, z1 = z0 + dz;
  poly(g, [P.p(x0, y1, z0), P.p(x1, y1, z0), P.p(x1, y1, z1), P.p(x0, y1, z1)], left);
  poly(g, [P.p(x1, y0, z0), P.p(x1, y1, z0), P.p(x1, y1, z1), P.p(x1, y0, z1)], right);
  poly(g, [P.p(x0, y0, z1), P.p(x1, y0, z1), P.p(x1, y1, z1), P.p(x0, y1, z1)], top);
  if (edge) {
    g.strokeStyle = edge; g.lineWidth = 1; g.beginPath();
    const a = P.p(x1, y1, z0), b = P.p(x1, y1, z1); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]);
    const c = P.p(x0, y1, z1), d = P.p(x1, y0, z1); g.moveTo(c[0], c[1]); g.lineTo(b[0], b[1]); g.lineTo(d[0], d[1]);
    g.stroke();
  }
}
/** Quader mit Grundton: Flächen automatisch schattiert */
export function boxC(g: CanvasRenderingContext2D, P: Iso, x0: number, y0: number, z0: number, dx: number, dy: number, dz: number, c: string, edge = true): void {
  box(g, P, x0, y0, z0, dx, dy, dz, shade(c, 0.18), c, shade(c, -0.32), edge ? shade(c, 0.35) : undefined);
}
/** Senkrechter Zylinder (Mittelpunkt x,y), Radius unten/oben, mit seitlichem Verlauf */
export function cyl(g: CanvasRenderingContext2D, P: Iso, x: number, y: number, z0: number, h: number, r0: number, r1: number, c: string, top: string | null = null): void {
  const b = P.p(x, y, z0), t = P.p(x, y, z0 + h), s = P.s;
  const rx0 = r0 * 45.25 * s, ry0 = rx0 * 0.5, rx1 = r1 * 45.25 * s, ry1 = rx1 * 0.5;
  const gr = g.createLinearGradient(b[0] - rx0, 0, b[0] + rx0, 0);
  gr.addColorStop(0, shade(c, 0.05)); gr.addColorStop(0.3, shade(c, 0.22)); gr.addColorStop(0.75, shade(c, -0.25)); gr.addColorStop(1, shade(c, -0.45));
  g.beginPath();
  g.ellipse(b[0], b[1], rx0, ry0, 0, 0, Math.PI);
  g.lineTo(t[0] - rx1, t[1]);
  g.ellipse(t[0], t[1], rx1, ry1, 0, Math.PI, 0, true);
  g.closePath(); g.fillStyle = gr; g.fill();
  if (top !== null) { g.beginPath(); g.ellipse(t[0], t[1], rx1, ry1, 0, 0, Math.PI * 2); g.fillStyle = top; g.fill(); }
}
/** Kugel/Ellipsoid mit Licht oben links (Bildschirmkoordinaten) */
export function blob(g: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number, c: string, hi = 0.3, lo = -0.45): void {
  const gr = g.createRadialGradient(x - rx * 0.35, y - ry * 0.4, Math.max(1, Math.min(rx, ry) * 0.1), x, y, Math.max(rx, ry) * 1.05);
  gr.addColorStop(0, shade(c, hi)); gr.addColorStop(0.55, c); gr.addColorStop(1, shade(c, lo));
  g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); g.fillStyle = gr; g.fill();
}
/** Laubkrone aus Klumpen: Mittelpunkt (x,y) in Bildpunkten, Radius rx/ry */
export function foliage(g: CanvasRenderingContext2D, r: R, x: number, y: number, rx: number, ry: number, col: [string, string, string], n = 9, snow = false): void {
  // dunkle Grundmasse
  for (let i = 0; i < n; i++) {
    const a = r.next() * Math.PI * 2, d = Math.sqrt(r.next()) * 0.62;
    const cx = x + Math.cos(a) * rx * d, cy = y + Math.sin(a) * ry * d + ry * 0.12;
    const cr = (0.34 + r.next() * 0.22) * Math.min(rx, ry * 1.4);
    blob(g, cx, cy, cr * 1.1, cr, col[0], 0.05, -0.35);
  }
  // Mitteltöne, nach oben links verschoben
  for (let i = 0; i < n; i++) {
    const a = r.next() * Math.PI * 2, d = Math.sqrt(r.next()) * 0.55;
    const cx = x + Math.cos(a) * rx * d - rx * 0.06, cy = y + Math.sin(a) * ry * d - ry * 0.1;
    const cr = (0.26 + r.next() * 0.18) * Math.min(rx, ry * 1.4);
    blob(g, cx, cy, cr * 1.1, cr, col[1], 0.2, -0.25);
  }
  // Lichtkanten oben links
  for (let i = 0; i < Math.ceil(n * 0.8); i++) {
    const a = Math.PI * (1.05 + r.next() * 0.65), d = 0.35 + r.next() * 0.4;
    const cx = x + Math.cos(a) * rx * d, cy = y + Math.sin(a) * ry * d;
    const cr = (0.12 + r.next() * 0.12) * Math.min(rx, ry * 1.4);
    blob(g, cx, cy, cr * 1.15, cr, snow ? '#dfe7ee' : col[2], 0.25, -0.1);
  }
  // Blattstruktur: kleine Tupfen
  const leaves = Math.round(rx * ry * 0.05);
  for (let i = 0; i < leaves; i++) {
    const a = r.next() * Math.PI * 2, d = Math.sqrt(r.next()) * 0.85;
    const cx = x + Math.cos(a) * rx * d, cy = y + Math.sin(a) * ry * d;
    const lit = (cx - x) / rx + (cy - y) / ry < -0.2;
    g.fillStyle = lit ? rgba(snow && r.chance(0.5) ? '#f4f8fb' : col[2], 0.85) : rgba(shade(col[0], -0.3), 0.6);
    g.fillRect(Math.round(cx), Math.round(cy), r.chance(0.5) ? 2 : 1, 1);
  }
}
/** Flamme (heller Kern) */
export function flame(g: CanvasRenderingContext2D, x: number, y: number, h: number, w: number): void {
  const layer = (c: string, k: number, dy: number) => {
    g.beginPath(); g.moveTo(x - w * k, y);
    g.quadraticCurveTo(x - w * k * 1.1, y - h * k * 0.45 + dy, x, y - h * k);
    g.quadraticCurveTo(x + w * k * 1.1, y - h * k * 0.45 + dy, x + w * k, y);
    g.quadraticCurveTo(x, y + w * k * 0.4, x - w * k, y); g.fillStyle = c; g.fill();
  };
  layer('#b8320f', 1, 0); layer('#f07a1c', 0.78, 1); layer('#ffc84a', 0.55, 1); layer('#fff6c8', 0.3, 0);
}
/** Glimmender Punkt (Edelstein, Fenster, Rune) */
export function glow(g: CanvasRenderingContext2D, x: number, y: number, r: number, c: string): void {
  const gr = g.createRadialGradient(x, y, 0, x, y, r);
  gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.35, c); gr.addColorStop(1, rgba(c, 0));
  g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
}
export function line(g: CanvasRenderingContext2D, pts: Pt[], c: string, w = 1): void {
  g.beginPath(); g.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]);
  g.strokeStyle = c; g.lineWidth = w; g.lineCap = 'round'; g.lineJoin = 'round'; g.stroke();
}

// ---------- Abschluss ----------
const OUT = [14, 9, 12];
/**
 * Bild aus der Arbeitsfläche ausschneiden: harte Alpha-Kante (Pixel-Look), 1 px dunkle Außenkontur,
 * darunter ein weicher Schlagschatten (shadow: Ellipse in Bildpunkten relativ zum Anker, nach unten rechts).
 */
export function finish(src: HTMLCanvasElement, ax: number, ay: number, shadow: { rx: number; ry: number; dx?: number; dy?: number; a?: number } | null, keepSoft = false): { c: HTMLCanvasElement; ox: number; oy: number } {
  const g = src.getContext('2d', { willReadFrequently: true })!;
  const W = src.width, H = src.height;
  const img = g.getImageData(0, 0, W, H), px = img.data;
  let x0 = W, y0 = H, x1 = -1, y1 = -1;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (px[(y * W + x) * 4 + 3] > 20) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  }
  if (shadow) {
    x0 = Math.min(x0, Math.floor(ax - shadow.rx + (shadow.dx ?? 0)) - 1); x1 = Math.max(x1, Math.ceil(ax + shadow.rx + (shadow.dx ?? 0)) + 1);
    y0 = Math.min(y0, Math.floor(ay - shadow.ry + (shadow.dy ?? 0)) - 1); y1 = Math.max(y1, Math.ceil(ay + shadow.ry + (shadow.dy ?? 0)) + 1);
  }
  x0 = Math.max(0, x0 - 1); y0 = Math.max(0, y0 - 1); x1 = Math.min(W - 1, x1 + 1); y1 = Math.min(H - 1, y1 + 1);
  if (x1 < x0) { const c = document.createElement('canvas'); c.width = c.height = 1; return { c, ox: 0, oy: 0 }; }
  const w = x1 - x0 + 1, h = y1 - y0 + 1;
  const sub = g.getImageData(x0, y0, w, h), d = sub.data;
  if (!keepSoft) {
    const solid = new Uint8Array(w * h);
    for (let i = 0; i < w * h; i++) { const a = d[i * 4 + 3]; if (a >= 110) { solid[i] = 1; d[i * 4 + 3] = 255; } else { d[i * 4 + 3] = 0; } }
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x;
      if (solid[i]) continue;
      if ((x > 0 && solid[i - 1]) || (x < w - 1 && solid[i + 1]) || (y > 0 && solid[i - w]) || (y < h - 1 && solid[i + w])) {
        d[i * 4] = OUT[0]; d[i * 4 + 1] = OUT[1]; d[i * 4 + 2] = OUT[2]; d[i * 4 + 3] = 255;
      }
    }
  }
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const cg = c.getContext('2d')!;
  cg.putImageData(sub, 0, 0);
  if (shadow) {
    cg.globalCompositeOperation = 'destination-over';
    const sx = ax - x0 + (shadow.dx ?? 0), sy = ay - y0 + (shadow.dy ?? 0);
    const gr = cg.createRadialGradient(sx, sy, 0, sx, sy, shadow.rx);
    const a = shadow.a ?? 0.4;
    gr.addColorStop(0, `rgba(8,6,10,${a})`); gr.addColorStop(0.6, `rgba(8,6,10,${a * 0.6})`); gr.addColorStop(1, 'rgba(8,6,10,0)');
    cg.save(); cg.translate(sx, sy); cg.scale(1, shadow.ry / shadow.rx); cg.translate(-sx, -sy);
    cg.fillStyle = gr; cg.beginPath(); cg.arc(sx, sy, shadow.rx, 0, Math.PI * 2); cg.fill(); cg.restore();
    cg.globalCompositeOperation = 'source-over';
  }
  return { c, ox: ax - x0, oy: ay - y0 };
}

/** Mauerwerk auf einer Fläche: jeder Stein einzeln mit eigener Tönung, dunkle Fugen, Lichtkante oben */
export function bricks(g: CanvasRenderingContext2D, f: (u: number, w: number) => Pt, rows: number, cols: number, base: string, r: R, dark = 0, mortar = 0.05): void {
  poly(g, [f(0, 0), f(1, 0), f(1, 1), f(0, 1)], shade(base, -0.55 + dark * 0.2));
  for (let i = 0; i < rows; i++) {
    const w0 = i / rows, w1 = (i + 1) / rows, off = (i % 2) * 0.5;
    for (let k = -1; k <= cols; k++) {
      let u0 = (k + off) / cols, u1 = (k + 1 + off) / cols;
      if (u1 <= 0 || u0 >= 1) continue;
      u0 = Math.max(0, u0); u1 = Math.min(1, u1);
      const mu = mortar / cols * 2, mw = mortar / rows * 2;
      const c = shade(base, dark + (r.next() - 0.5) * 0.22 - (1 - w0) * 0.06 * 0);
      const a = f(u0 + mu, w0 + mw), b = f(u1 - mu, w0 + mw), cc = f(u1 - mu, w1 - mw), d = f(u0 + mu, w1 - mw);
      poly(g, [a, b, cc, d], c);
      line(g, [d, cc], rgba(shade(c, 0.35), 0.55), 1);
      if (r.next() < 0.15) { const p = f(u0 + (u1 - u0) * r.next(), w0 + (w1 - w0) * 0.5); g.fillStyle = rgba(shade(c, -0.5), 0.7); g.fillRect(Math.round(p[0]), Math.round(p[1]), 2, 1); }
    }
  }
}

/** Laubkrone aus vielen kleinen Blatt-Tupfen (gemalter Look): Klumpen-Mittelpunkte in Bildpunkten */
export function leafCrown(g: CanvasRenderingContext2D, r: R, clumps: { x: number; y: number; r: number }[], col: [string, string, string], snow = false, density = 1): void {
  if (!clumps.length) return;
  let cx = 0, cy = 0, minY = 1e9, maxY = -1e9;
  for (const c of clumps) { cx += c.x; cy += c.y; minY = Math.min(minY, c.y - c.r); maxY = Math.max(maxY, c.y + c.r); }
  cx /= clumps.length; cy /= clumps.length;
  const tones = [shade(col[0], -0.35), col[0], mix(col[0], col[1], 0.5), col[1], mix(col[1], col[2], 0.55), col[2], shade(col[2], 0.25)];
  // Grundmasse
  for (const c of clumps) { g.fillStyle = tones[0]; g.beginPath(); g.ellipse(c.x, c.y, c.r * 1.02, c.r * 0.92, 0, 0, Math.PI * 2); g.fill(); }
  // Blatt-Tupfen
  let total = 0; for (const c of clumps) total += c.r * c.r;
  const n = Math.round(total * 0.16 * density);
  for (let i = 0; i < n; i++) {
    let pick = r.next() * total, c = clumps[0];
    for (const cl of clumps) { pick -= cl.r * cl.r; if (pick <= 0) { c = cl; break; } }
    const a = r.next() * Math.PI * 2, d = Math.sqrt(r.next()) * c.r * 0.95;
    const x = c.x + Math.cos(a) * d, y = c.y + Math.sin(a) * d * 0.92;
    // Licht: Lage im Klumpen + Lage in der Krone + Höhe
    const lx = (x - c.x) / c.r, ly = (y - c.y) / c.r, gx = (x - cx) / 60, gy = (y - cy) / 60;
    let l = -(lx * 0.55 + ly * 0.8) * 0.55 - (gx * 0.4 + gy * 0.7) * 0.5 + (1 - (y - minY) / (maxY - minY + 1)) * 0.35 + (r.next() - 0.5) * 0.45;
    l = 2.6 + l * 3.2;
    const ti = Math.max(0, Math.min(tones.length - 1, Math.round(l)));
    const s = 1.6 + r.next() * 2.6;
    g.fillStyle = snow && ti >= 4 && r.next() < 0.6 ? (r.next() < 0.5 ? '#e8eef3' : '#c8d4de') : tones[ti];
    g.beginPath(); g.ellipse(x, y, s * 1.25, s * 0.85, r.next() * 3, 0, Math.PI * 2); g.fill();
  }
  // Lücken im Schatten
  for (let i = 0; i < clumps.length; i++) {
    const c = clumps[i];
    if (r.next() < 0.5) { g.fillStyle = rgba(shade(col[0], -0.6), 0.85); g.beginPath(); g.ellipse(c.x + c.r * 0.35, c.y + c.r * 0.4, 2 + r.next() * 3, 1.5 + r.next() * 2, 0, 0, Math.PI * 2); g.fill(); }
  }
}

/** Gemalte Oberfläche: feines Korn und Bodennähe-Abdunklung (nur auf schon Gemaltem) */
let grainPat: HTMLCanvasElement | null = null;
export function texturize(g: CanvasRenderingContext2D, W: number, H: number, ay: number, aoH = 16): void {
  if (!grainPat) {
    grainPat = document.createElement('canvas'); grainPat.width = grainPat.height = 64;
    const pg = grainPat.getContext('2d')!, img = pg.createImageData(64, 64), d = img.data;
    let s = 12345;
    for (let i = 0; i < 64 * 64; i++) {
      s = (Math.imul(s, 1103515245) + 12345) | 0; const v = ((s >>> 8) & 0xffff) / 65536;
      if (v < 0.2) { d[i * 4 + 3] = 22 + v * 150; }
      else if (v > 0.9) { d[i * 4] = 255; d[i * 4 + 1] = 240; d[i * 4 + 2] = 215; d[i * 4 + 3] = 8 + (v - 0.9) * 160; }
    }
    pg.putImageData(img, 0, 0);
  }
  g.save();
  g.globalCompositeOperation = 'source-atop';
  g.fillStyle = g.createPattern(grainPat, 'repeat')!; g.fillRect(0, 0, W, H);
  if (aoH <= 0) { g.restore(); return; }
  const gr = g.createLinearGradient(0, ay - aoH, 0, ay + 6);
  gr.addColorStop(0, 'rgba(6,4,8,0)'); gr.addColorStop(1, 'rgba(6,4,8,0.38)');
  g.fillStyle = gr; g.fillRect(0, ay - aoH, W, aoH + 30);
  g.restore();
}
