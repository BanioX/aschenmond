/**
 * Voxel-Figuren (Sprite Stacking): Jedes Bild einer Figur wird aus den Teilen des Skeletts (src/art/rig.ts)
 * in ein Voxelgitter gerastert und dann je Richtung von schräg oben gezeichnet: Licht von oben links,
 * Umgebungsverdeckung, kühles Mondlicht als Randlicht, harte Farbstufen, Kanten zwischen Teilen,
 * dunkle Außenkontur und ein Schein um leuchtende Teile (Augen, Runen, Glut).
 */
import type { Drawable, V3 } from '../art/rig';

/** Kantenlänge eines Voxels in Welteinheiten (ein Mensch von 1,8 ist 32 Voxel hoch) */
export const VOX = 1 / 18;

const F_GLOW = 1, F_METAL = 2, F_SKIN = 4;

export interface VoxGrid {
  x0: number; y0: number; z0: number; nx: number; ny: number; nz: number; v: number;
  /** Farbe als 0xRRGGBB, 0 = leer (echtes Schwarz wird zu 0x010101) */
  col: Uint32Array;
  flag: Uint8Array;
}

const rgbCache = new Map<string, number>();
function rgb(hex: string): number {
  let c = rgbCache.get(hex);
  if (c === undefined) {
    let h = hex.replace('#', '');
    if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    c = parseInt(h.slice(0, 6), 16) || 0x010101;
    rgbCache.set(hex, c);
  }
  return c;
}
/** Metall: entsättigt und eher hell/mittel (Rüstung, Klingen) */
function metalish(c: number): boolean {
  const r = c >> 16, g = (c >> 8) & 255, b = c & 255;
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b);
  return mx - mn < 30 && mx > 120;
}

/** Teile eines Bilds in ein Gitter rastern */
export function voxelize(parts: Drawable[], v = VOX): VoxGrid {
  let x0 = 1e9, y0 = 1e9, z0 = 1e9, x1 = -1e9, y1 = -1e9, z1 = -1e9;
  const ext = (p: V3, r: number, rz = r) => {
    x0 = Math.min(x0, p[0] - r); x1 = Math.max(x1, p[0] + r);
    y0 = Math.min(y0, p[1] - r); y1 = Math.max(y1, p[1] + r);
    z0 = Math.min(z0, p[2] - rz); z1 = Math.max(z1, p[2] + rz);
  };
  for (const d of parts) {
    if (d.k === 'ball') ext(d.p, d.r, d.r * Math.max(1, d.sy ?? 1));
    else if (d.k === 'dot') ext(d.p, Math.max(d.r, v));
    else if (d.k === 'cap') { ext(d.a, d.ra); ext(d.b, d.rb); }
    else if (d.k === 'box') { const e: V3 = [Math.abs(d.ax[0]) + Math.abs(d.ay[0]) + Math.abs(d.az[0]), Math.abs(d.ax[1]) + Math.abs(d.ay[1]) + Math.abs(d.az[1]), Math.abs(d.ax[2]) + Math.abs(d.ay[2]) + Math.abs(d.az[2])]; ext([d.o[0] - e[0], d.o[1] - e[1], d.o[2] - e[2]], v); ext([d.o[0] + e[0], d.o[1] + e[1], d.o[2] + e[2]], v); }
    else for (const p of d.pts) ext(p, v);
  }
  if (x0 > x1) { x0 = y0 = z0 = 0; x1 = y1 = z1 = v; }
  x0 -= v * 2; y0 -= v * 2; z0 -= v * 2; x1 += v * 2; y1 += v * 2; z1 += v * 2;
  const nx = Math.ceil((x1 - x0) / v), ny = Math.ceil((y1 - y0) / v), nz = Math.ceil((z1 - z0) / v);
  const g: VoxGrid = { x0, y0, z0, nx, ny, nz, v, col: new Uint32Array(nx * ny * nz), flag: new Uint8Array(nx * ny * nz) };
  for (const d of parts) rasterPart(g, d);
  return g;
}

function setV(g: VoxGrid, i: number, j: number, k: number, c: number, f: number): void {
  if (i < 0 || j < 0 || k < 0 || i >= g.nx || j >= g.ny || k >= g.nz) return;
  const n = (k * g.ny + j) * g.nx + i;
  g.col[n] = c; g.flag[n] = f;
}

function rasterPart(g: VoxGrid, d: Drawable): void {
  const v = g.v;
  const c = rgb(d.c);
  const f = (d.glow ? F_GLOW : 0) | (metalish(c) ? F_METAL : 0) | (d.k === 'ball' && !d.glow && skinish(c) ? F_SKIN : 0);
  const lo = (p: number, o: number) => Math.floor((p - o) / v);
  const ctr = (i: number, o: number) => o + (i + 0.5) * v;
  if (d.k === 'ball' || d.k === 'dot') {
    const r = d.k === 'dot' ? Math.max(d.r * 0.7, v * 0.55) : d.r;
    const rz = d.k === 'ball' ? r * (d.sy ?? 1) : r;
    const tol = d.k === 'dot' ? v * 0.2 : v * 0.3;
    for (let k = lo(d.p[2] - rz - v, g.z0); k <= lo(d.p[2] + rz + v, g.z0); k++)
      for (let j = lo(d.p[1] - r - v, g.y0); j <= lo(d.p[1] + r + v, g.y0); j++)
        for (let i = lo(d.p[0] - r - v, g.x0); i <= lo(d.p[0] + r + v, g.x0); i++) {
          const dx = (ctr(i, g.x0) - d.p[0]) / (r + tol), dy = (ctr(j, g.y0) - d.p[1]) / (r + tol), dz = (ctr(k, g.z0) - d.p[2]) / (rz + tol);
          if (dx * dx + dy * dy + dz * dz <= 1) setV(g, i, j, k, c, f);
        }
    return;
  }
  if (d.k === 'cap') {
    const a = d.a, b = d.b;
    const ab: V3 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
    const L2 = ab[0] * ab[0] + ab[1] * ab[1] + ab[2] * ab[2] || 1e-9;
    const R = Math.max(d.ra, d.rb) + v;
    const tol = v * 0.3;
    for (let k = lo(Math.min(a[2], b[2]) - R, g.z0); k <= lo(Math.max(a[2], b[2]) + R, g.z0); k++)
      for (let j = lo(Math.min(a[1], b[1]) - R, g.y0); j <= lo(Math.max(a[1], b[1]) + R, g.y0); j++)
        for (let i = lo(Math.min(a[0], b[0]) - R, g.x0); i <= lo(Math.max(a[0], b[0]) + R, g.x0); i++) {
          const px = ctr(i, g.x0) - a[0], py = ctr(j, g.y0) - a[1], pz = ctr(k, g.z0) - a[2];
          const t0 = (px * ab[0] + py * ab[1] + pz * ab[2]) / L2;
          if (d.flat && (t0 < 0 || t0 > 1)) continue;
          const t = Math.max(0, Math.min(1, t0));
          const qx = px - ab[0] * t, qy = py - ab[1] * t, qz = pz - ab[2] * t;
          const r = Math.max(v * 0.6, d.ra + (d.rb - d.ra) * t) + tol;
          if (qx * qx + qy * qy + qz * qz <= r * r) setV(g, i, j, k, c, f);
        }
    return;
  }
  if (d.k === 'box') {
    const o = d.o, A = [d.ax, d.ay, d.az];
    const L2 = A.map((a) => a[0] * a[0] + a[1] * a[1] + a[2] * a[2] || 1e-12);
    const tol = L2.map((l2) => 1 + (v * 0.45) / Math.sqrt(l2));
    const e = [0, 1, 2].map((q) => Math.abs(d.ax[q]) + Math.abs(d.ay[q]) + Math.abs(d.az[q]) + v);
    for (let k = lo(o[2] - e[2], g.z0); k <= lo(o[2] + e[2], g.z0); k++)
      for (let j = lo(o[1] - e[1], g.y0); j <= lo(o[1] + e[1], g.y0); j++)
        for (let i = lo(o[0] - e[0], g.x0); i <= lo(o[0] + e[0], g.x0); i++) {
          const dx = ctr(i, g.x0) - o[0], dy = ctr(j, g.y0) - o[1], dz = ctr(k, g.z0) - o[2];
          let ok = true;
          for (let q = 0; q < 3 && ok; q++) { const a = A[q]; if (Math.abs((dx * a[0] + dy * a[1] + dz * a[2]) / L2[q]) > tol[q]) ok = false; }
          if (ok) setV(g, i, j, k, c, f);
        }
    return;
  }
  // Fläche: dünne Platte (zwei Voxel dick, damit schräge Flächen keine Löcher haben)
  const P: V3[] = d.pts;
  if (P.length < 3) return;
  const A = P[0];
  const u0: V3 = [P[1][0] - A[0], P[1][1] - A[1], P[1][2] - A[2]];
  let n: V3 = [0, 0, 0];
  for (let q = 2; q < P.length && Math.hypot(...n) < 1e-6; q++) {
    const w0: V3 = [P[q][0] - A[0], P[q][1] - A[1], P[q][2] - A[2]];
    n = [u0[1] * w0[2] - u0[2] * w0[1], u0[2] * w0[0] - u0[0] * w0[2], u0[0] * w0[1] - u0[1] * w0[0]];
  }
  const nl = Math.hypot(...n); if (nl < 1e-9) return;
  n = [n[0] / nl, n[1] / nl, n[2] / nl];
  const ul = Math.hypot(...u0) || 1;
  const U: V3 = [u0[0] / ul, u0[1] / ul, u0[2] / ul];
  const W: V3 = [n[1] * U[2] - n[2] * U[1], n[2] * U[0] - n[0] * U[2], n[0] * U[1] - n[1] * U[0]];
  const poly2 = P.map((p) => { const dx = p[0] - A[0], dy = p[1] - A[1], dz = p[2] - A[2]; return [dx * U[0] + dy * U[1] + dz * U[2], dx * W[0] + dy * W[1] + dz * W[2]] as [number, number]; });
  let bx0 = 1e9, by0 = 1e9, bz0 = 1e9, bx1 = -1e9, by1 = -1e9, bz1 = -1e9;
  for (const p of P) { bx0 = Math.min(bx0, p[0]); bx1 = Math.max(bx1, p[0]); by0 = Math.min(by0, p[1]); by1 = Math.max(by1, p[1]); bz0 = Math.min(bz0, p[2]); bz1 = Math.max(bz1, p[2]); }
  const th = v * 0.8;
  for (let k = lo(bz0 - v, g.z0); k <= lo(bz1 + v, g.z0); k++)
    for (let j = lo(by0 - v, g.y0); j <= lo(by1 + v, g.y0); j++)
      for (let i = lo(bx0 - v, g.x0); i <= lo(bx1 + v, g.x0); i++) {
        const dx = ctr(i, g.x0) - A[0], dy = ctr(j, g.y0) - A[1], dz = ctr(k, g.z0) - A[2];
        const dist = dx * n[0] + dy * n[1] + dz * n[2];
        if (Math.abs(dist) > th) continue;
        const px = dx * U[0] + dy * U[1] + dz * U[2], py = dx * W[0] + dy * W[1] + dz * W[2];
        if (inPoly(poly2, px, py, v * 0.35)) setV(g, i, j, k, c, f);
      }
}
function skinish(c: number): boolean {
  const r = c >> 16, g = (c >> 8) & 255, b = c & 255;
  return r > g && g > b && r - b > 40 && r > 120;
}
function inPoly(p: [number, number][], x: number, y: number, grow: number): boolean {
  let inside = false;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    const [xi, yi] = p[i], [xj, yj] = p[j];
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi || 1e-9) + xi) inside = !inside;
  }
  if (inside || grow <= 0) return inside;
  // knapp außerhalb: Abstand zur nächsten Kante
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    const [ax, ay] = p[j], [bx, by] = p[i];
    const ex = bx - ax, ey = by - ay, L2 = ex * ex + ey * ey || 1e-9;
    const t = Math.max(0, Math.min(1, ((x - ax) * ex + (y - ay) * ey) / L2));
    if (Math.hypot(x - ax - ex * t, y - ay - ey * t) <= grow) return true;
  }
  return false;
}

// -------------------------------------------------------------------------------------------------
// Zeichnen

const L3: V3 = (() => { const a: V3 = [-0.55, 0.3, 0.8]; const l = Math.hypot(...a); return [a[0] / l, a[1] / l, a[2] / l]; })();
const VIEW: V3 = [0, 0.866, 0.5];
const RIM = [150, 178, 255];
const OUT = [16, 10, 14];

/** Normalen (aus der Belegung der Nachbarn) und Verdeckung je Voxel, einmal je Bild */
interface Prep { idx: Int32Array; n: Float32Array; ao: Float32Array; cnt: number; }
export function prep(g: VoxGrid): Prep {
  const { nx, ny, nz, col } = g;
  const at = (i: number, j: number, k: number) => (i < 0 || j < 0 || k < 0 || i >= nx || j >= ny || k >= nz ? 0 : col[(k * ny + j) * nx + i] ? 1 : 0);
  const list: number[] = [];
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const n = (k * ny + j) * nx + i;
    if (!col[n]) continue;
    if (at(i - 1, j, k) && at(i + 1, j, k) && at(i, j - 1, k) && at(i, j + 1, k) && at(i, j, k - 1) && at(i, j, k + 1)) continue;
    list.push(n);
  }
  const cnt = list.length;
  const idx = new Int32Array(list), nrm = new Float32Array(cnt * 3), ao = new Float32Array(cnt);
  for (let q = 0; q < cnt; q++) {
    const n = idx[q], i = n % nx, j = Math.floor(n / nx) % ny, k = Math.floor(n / (nx * ny));
    let sx = 0, sy = 0, sz = 0, occ = 0;
    for (let dk = -1; dk <= 1; dk++) for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
      if (!di && !dj && !dk) continue;
      if (at(i + di, j + dj, k + dk)) { sx -= di; sy -= dj; sz -= dk; occ++; }
    }
    // weiter Ring für glattere Normalen
    for (const [di, dj, dk] of RING2) if (at(i + di, j + dj, k + dk)) { sx -= di * 0.5; sy -= dj * 0.5; sz -= dk * 0.5; }
    const l = Math.hypot(sx, sy, sz);
    if (l < 1e-6) { nrm[q * 3 + 2] = 1; } else { nrm[q * 3] = sx / l; nrm[q * 3 + 1] = sy / l; nrm[q * 3 + 2] = sz / l; }
    ao[q] = 1 - Math.max(0, occ - 9) / 17 * 0.42;
  }
  return { idx, n: nrm, ao, cnt };
}
const RING2: [number, number, number][] = [];
for (let k = -2; k <= 2; k++) for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) if (Math.max(Math.abs(i), Math.abs(j), Math.abs(k)) === 2) RING2.push([i, j, k]);

export interface VoxImage { img: ImageData; ox: number; oy: number; }

/**
 * Gitter in Richtung phi zeichnen. P = Pixel je Welteinheit. Ergebnis: zugeschnittenes Bild,
 * Bodenpunkt (Ursprung) im Bild bei ox/oy.
 */
export function renderVox(g: VoxGrid, pr: Prep, phi: number, P: number): VoxImage {
  const cs = Math.cos(phi), sn = Math.sin(phi);
  const { nx, ny, v } = g;
  const s = Math.max(2, Math.round(v * P + 1.4));
  // Ausdehnung im Bild
  let minX = 1e9, maxX = -1e9, minY = 1e9, maxY = -1e9;
  const N = pr.cnt;
  const sxA = new Float32Array(N), syA = new Float32Array(N), dA = new Float32Array(N);
  for (let q = 0; q < N; q++) {
    const n = pr.idx[q], i = n % nx, j = Math.floor(n / nx) % ny, k = Math.floor(n / (nx * ny));
    const x = g.x0 + (i + 0.5) * v, y = g.y0 + (j + 0.5) * v, z = g.z0 + (k + 0.5) * v;
    const gx = x * cs - y * sn, gy = x * sn + y * cs;
    const X = gx * P, Y = (gy * 0.5 - z * 0.866) * P;
    sxA[q] = X; syA[q] = Y; dA[q] = gy * 0.866 + z * 0.5;
    if (X < minX) minX = X; if (X > maxX) maxX = X; if (Y < minY) minY = Y; if (Y > maxY) maxY = Y;
  }
  if (N === 0) { minX = maxX = minY = maxY = 0; }
  const pad = s + 4;
  const ox = Math.ceil(-minX + pad), oy = Math.ceil(-minY + pad);
  const W = Math.ceil(maxX - minX) + pad * 2 + 1, H = Math.ceil(maxY - minY) + pad * 2 + 1;
  const zb = new Float32Array(W * H).fill(-1e9);
  const px = new Uint8ClampedArray(W * H * 4);
  const glow: number[] = [];
  const half = s / 2;
  for (let q = 0; q < N; q++) {
    const n = pr.idx[q];
    const nxv = pr.n[q * 3], nyv = pr.n[q * 3 + 1], nzv = pr.n[q * 3 + 2];
    const gnx = nxv * cs - nyv * sn, gny = nxv * sn + nyv * cs;
    const facing = gny * VIEW[1] + nzv * VIEW[2];
    const c = g.col[n], fl = g.flag[n];
    let r = c >> 16, gg = (c >> 8) & 255, b = c & 255;
    {
      // Sättigung +30 %, sehr dunkle Töne etwas anheben (liest sich auf dunklem Boden)
      const l = (r * 0.3 + gg * 0.59 + b * 0.11);
      r = l + (r - l) * 1.3; gg = l + (gg - l) * 1.3; b = l + (b - l) * 1.3;
      const lift = Math.max(0, 74 - l) * 0.72;
      r += lift * 0.95; gg += lift; b += lift * 1.25;
    }
    if (fl & F_GLOW) {
      r = Math.min(255, r * 1.15 + 30); gg = Math.min(255, gg * 1.15 + 30); b = Math.min(255, b * 1.15 + 30);
    } else {
      const lam = Math.max(0, gnx * L3[0] + gny * L3[1] + nzv * L3[2]);
      // harte Stufen statt weichem Verlauf: liest sich als Pixelkunst
      let k = 0.3 + lam * 1.0;
      k = Math.round(k * 5) / 5;
      if (nzv > 0.75) k += 0.14;
      k *= pr.ao[q];
      let rim = Math.max(0, 1 - Math.max(0, facing) * 1.6);
      rim = rim * rim * 0.5 * (gnx > 0.15 || gny < -0.2 ? 1 : 0.45);
      let spec = 0;
      if (fl & F_METAL) {
        // Glanz: Halbvektor aus Licht und Blick
        const hx = L3[0] + VIEW[0], hy = L3[1] + VIEW[1], hz = L3[2] + VIEW[2], hl = Math.hypot(hx, hy, hz);
        const nh = Math.max(0, (gnx * hx + gny * hy + nzv * hz) / hl);
        spec = nh > 0.94 ? 0.5 : nh > 0.82 ? 0.18 : 0;
        k *= 0.92;
      }
      if (fl & F_SKIN) k = Math.max(k, 0.62);
      r = r * k + RIM[0] * rim + 255 * spec; gg = gg * k + RIM[1] * rim + 240 * spec; b = b * k + RIM[2] * rim + 220 * spec;
    }
    const X0 = Math.round(sxA[q] + ox - half), Y0 = Math.round(syA[q] + oy - half), d = dA[q];
    for (let yy = 0; yy < s; yy++) {
      const row = (Y0 + yy) * W;
      for (let xx = 0; xx < s; xx++) {
        const p = row + X0 + xx;
        if (d <= zb[p]) continue;
        zb[p] = d;
        px[p * 4] = r; px[p * 4 + 1] = gg; px[p * 4 + 2] = b; px[p * 4 + 3] = fl & F_GLOW ? 254 : 255;
      }
    }
    if (fl & F_GLOW) glow.push(Math.round(sxA[q] + ox), Math.round(syA[q] + oy), r, gg, b);
  }
  // Kanten zwischen Teilen: deutlicher Tiefensprung → hinteres Pixel dunkler
  const jump = v * 4.5;
  for (let y = 0; y < H - 1; y++) for (let x = 0; x < W - 1; x++) {
    const p = y * W + x;
    if (px[p * 4 + 3] === 0) continue;
    const dn = zb[p + W], dr = zb[p + 1];
    if ((px[(p + W) * 4 + 3] && dn - zb[p] > jump) || (px[(p + 1) * 4 + 3] && dr - zb[p] > jump)) {
      // dieses Pixel liegt hinter dem Nachbarn: nicht ändern, den Nachbarn markieren wäre falsch herum
    }
    if ((px[(p + W) * 4 + 3] && zb[p] - dn > jump) || (px[(p + 1) * 4 + 3] && zb[p] - dr > jump)) {
      const q = px[(p + W) * 4 + 3] && zb[p] - dn > jump ? p + W : p + 1;
      if (px[q * 4 + 3] !== 254) { px[q * 4] *= 0.55; px[q * 4 + 1] *= 0.55; px[q * 4 + 2] *= 0.6; }
    }
  }
  // Löcher zwischen Voxeln füllen (sonst würde die Kontur sie dunkel färben)
  for (let pass = 0; pass < 2; pass++) for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) {
    const p = y * W + x;
    if (px[p * 4 + 3]) continue;
    let src = -1;
    if (px[(p - 1) * 4 + 3] && px[(p + 1) * 4 + 3]) src = zb[p - 1] > zb[p + 1] ? p - 1 : p + 1;
    else if (px[(p - W) * 4 + 3] && px[(p + W) * 4 + 3]) src = zb[p - W] > zb[p + W] ? p - W : p + W;
    if (src < 0) continue;
    px[p * 4] = px[src * 4]; px[p * 4 + 1] = px[src * 4 + 1]; px[p * 4 + 2] = px[src * 4 + 2]; px[p * 4 + 3] = px[src * 4 + 3]; zb[p] = zb[src];
  }
  // Außenkontur
  const solid = new Uint8Array(W * H);
  for (let p = 0; p < W * H; p++) solid[p] = px[p * 4 + 3] ? 1 : 0;
  for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) {
    const p = y * W + x;
    if (solid[p]) continue;
    if (solid[p - 1] || solid[p + 1] || solid[p - W] || solid[p + W]) { px[p * 4] = OUT[0]; px[p * 4 + 1] = OUT[1]; px[p * 4 + 2] = OUT[2]; px[p * 4 + 3] = 255; }
  }
  // Schein um Leuchtendes (halbdurchsichtig außerhalb der Figur)
  for (let q = 0; q < glow.length; q += 5) {
    const gx0 = glow[q], gy0 = glow[q + 1], R = s + 1;
    for (let yy = -R; yy <= R; yy++) for (let xx = -R; xx <= R; xx++) {
      const x = gx0 + xx, y = gy0 + yy;
      if (x < 0 || y < 0 || x >= W || y >= H) continue;
      const dd = Math.hypot(xx, yy) / R;
      if (dd > 1) continue;
      const p = y * W + x, a = (1 - dd) * 0.45;
      if (px[p * 4 + 3] === 254) continue;
      if (px[p * 4 + 3] === 0) {
        px[p * 4] = glow[q + 2]; px[p * 4 + 1] = glow[q + 3]; px[p * 4 + 2] = glow[q + 4]; px[p * 4 + 3] = Math.max(px[p * 4 + 3], Math.round(a * 150));
      } else {
        px[p * 4] += (glow[q + 2] - px[p * 4]) * a * 0.5; px[p * 4 + 1] += (glow[q + 3] - px[p * 4 + 1]) * a * 0.5; px[p * 4 + 2] += (glow[q + 4] - px[p * 4 + 2]) * a * 0.5;
      }
    }
  }
  for (let p = 0; p < W * H; p++) if (px[p * 4 + 3] === 254) px[p * 4 + 3] = 255;
  return { img: new ImageData(px, W, H), ox, oy };
}
