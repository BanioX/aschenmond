/**
 * Gemalte Kapitel- und Zwischenszenenbilder (Story-Bilder) und der Hintergrund des Titelbildschirms.
 *
 * Alles entsteht in Code: Verläufe, geschichtete Silhouetten (Berge, Dächer, Türme, Bäume), Pinselstriche und
 * Rauschen (deterministisch, Seed aus der Bild-ID, kein Math.random), Partikel (Asche, Schnee, Funken), Glühen mit
 * 'lighter', Vignette und Körnung. Gemalt wird in niedriger Auflösung (rund 240 Pixel breit); danach verwischt ein
 * Pinsel-Durchgang flache Flächen, geordnetes Dithering setzt die Farbstufen, und das Bild wird ohne Glättung
 * hochskaliert: gemalte Pixel-Kunst. Alle Maße sind relativ zu Breite und Höhe, jede 16:9-Größe funktioniert.
 */

type G = CanvasRenderingContext2D;
/** Malzustand: Kontext, Größe (interne Pixel), Einheit u (Maßstab: 1 bei 240 px Breite), Zufall */
interface S { g: G; w: number; h: number; u: number; r: () => number; }
type Paint = (s: S) => void;

const TAU = Math.PI * 2;
/** Interne Malbreite der Story-Bilder (Pixel-Look) */
const STORY_W = 480;
/** Interne Malbreite des Titelbildes */
const TITLE_W = 320;

// ───────────────────────────── Grundlagen ─────────────────────────────

function hash(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
function rng(seed: number): () => number {
  let a = seed >>> 0 || 1;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rr = (s: S, a: number, b: number): number => a + (b - a) * s.r();

const rgbCache = new Map<string, [number, number, number]>();
function rgb(c: string): [number, number, number] {
  let v = rgbCache.get(c);
  if (!v) { const n = parseInt(c.slice(1, 7), 16); v = [(n >> 16) & 255, (n >> 8) & 255, n & 255]; rgbCache.set(c, v); }
  return v;
}
function rgba(c: string, a: number): string {
  const [r, g, b] = rgb(c);
  return `rgba(${r},${g},${b},${Math.max(0, Math.min(1, a)).toFixed(3)})`;
}
function mix(a: string, b: string, t: number): string {
  const x = rgb(a), y = rgb(b);
  const f = (i: number): string => Math.round(x[i] + (y[i] - x[i]) * t).toString(16).padStart(2, '0');
  return `#${f(0)}${f(1)}${f(2)}`;
}

/** Glatte 1D-Wertrauschfunktion (0..1) */
function noise(r: () => number): (x: number) => number {
  const t = new Float32Array(256);
  for (let i = 0; i < 256; i++) t[i] = r();
  return (x) => { const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f); const a = t[i & 255]; return a + (t[(i + 1) & 255] - a) * u; };
}
function fbm(n: (x: number) => number, x: number, oct = 4): number {
  let v = 0, a = 0.5, f = 1, s = 0;
  for (let i = 0; i < oct; i++) { v += n(x * f + i * 17.31) * a; s += a; a *= 0.5; f *= 2.03; }
  return v / s;
}
/** Glatte 2D-Wertrauschfunktion (0..1) auf einem 64er-Gitter */
function noise2(r: () => number): (x: number, y: number) => number {
  const t = new Float32Array(64 * 64);
  for (let i = 0; i < t.length; i++) t[i] = r();
  return (x, y) => {
    const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy);
    const a = t[(yi & 63) * 64 + (xi & 63)], b = t[(yi & 63) * 64 + ((xi + 1) & 63)], c = t[((yi + 1) & 63) * 64 + (xi & 63)], d = t[((yi + 1) & 63) * 64 + ((xi + 1) & 63)];
    return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
  };
}
/** Höcker 0..1 um c mit Breite wd (für Landschaftsformen) */
const bump = (t: number, c: number, wd: number): number => { const d = (t - c) / wd; return Math.abs(d) >= 1 ? 0 : (1 - d * d) * (1 - d * d); };

// ───────────────────────────── Malwerkzeuge ─────────────────────────────

function vgrad(s: S, y0: number, y1: number, stops: [number, string][]): CanvasGradient {
  const gr = s.g.createLinearGradient(0, y0, 0, y1);
  for (const [o, c] of stops) gr.addColorStop(o, c);
  return gr;
}
/** Himmel: senkrechter Verlauf über das ganze Bild (oder bis y1) */
function sky(s: S, stops: [number, string][], y1 = 1): void {
  s.g.fillStyle = vgrad(s, 0, s.h * y1, stops);
  s.g.fillRect(0, 0, s.w, s.h * y1);
}
function rect(s: S, x: number, y: number, w: number, h: number, c: string | CanvasGradient): void { s.g.fillStyle = c; s.g.fillRect(x, y, w, h); }
function poly(s: S, pts: number[], c: string | CanvasGradient): void {
  const g = s.g; g.fillStyle = c; g.beginPath(); g.moveTo(pts[0], pts[1]);
  for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]);
  g.closePath(); g.fill();
}
function line(s: S, c: string, lw: number, ...pts: number[]): void {
  const g = s.g; g.strokeStyle = c; g.lineWidth = lw; g.lineCap = 'round'; g.beginPath(); g.moveTo(pts[0], pts[1]);
  for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]);
  g.stroke();
}
/** Weicher Fleck (elliptischer radialer Verlauf) */
function blob(s: S, x: number, y: number, rx: number, ry: number, col: string, a: number, op: GlobalCompositeOperation = 'source-over'): void {
  if (rx < 0.4 || ry < 0.4 || a <= 0.002) return;
  const g = s.g;
  g.save(); g.globalCompositeOperation = op; g.translate(x, y); g.scale(rx, ry);
  const gr = g.createRadialGradient(0, 0, 0, 0, 0, 1);
  gr.addColorStop(0, rgba(col, a)); gr.addColorStop(0.3, rgba(col, a * 0.62)); gr.addColorStop(0.65, rgba(col, a * 0.2)); gr.addColorStop(1, rgba(col, 0));
  g.fillStyle = gr; g.fillRect(-1, -1, 2, 2); g.restore();
}
/** Leuchten (additiv) */
function glow(s: S, x: number, y: number, r: number, col: string, a: number, sy = 1): void { blob(s, x, y, r, r * sy, col, a, 'lighter'); }
function vignette(s: S, a = 0.7, cx = 0.5, cy = 0.5): void {
  const { g, w, h } = s;
  const gr = g.createRadialGradient(cx * w, cy * h, Math.min(w, h) * 0.3, cx * w, cy * h, Math.max(w, h) * 0.72);
  gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(0.6, `rgba(4,2,8,${(a * 0.35).toFixed(3)})`); gr.addColorStop(1, `rgba(3,2,6,${a.toFixed(3)})`);
  g.fillStyle = gr; g.fillRect(0, 0, w, h);
}

function stars(s: S, n: number, y1 = 0.6, a = 1, col = '#dfe6ff'): void {
  const { g, w, h, r } = s;
  for (let i = 0; i < n; i++) {
    const x = Math.floor(r() * w), y = Math.floor(Math.pow(r(), 1.3) * h * y1), b = Math.pow(r(), 3);
    g.fillStyle = rgba(col, (0.2 + 0.8 * b) * a); g.fillRect(x, y, 1, 1);
    if (b > 0.8) { g.fillStyle = rgba(col, 0.3 * a); g.fillRect(x - 1, y, 3, 1); g.fillRect(x, y - 1, 1, 3); }
  }
}

/** Wolkenbänder aus weichen Flecken; die Oberkanten fangen Licht von (lx, ly) */
function clouds(s: S, y0: number, y1: number, col: string, a: number, n: number, lit?: string, lx = 0.5): void {
  const { w, h } = s;
  for (let i = 0; i < n; i++) {
    const cx = rr(s, -0.1, 1.1) * w, cy = rr(s, y0, y1) * h, m = 4 + Math.floor(s.r() * 6);
    for (let k = 0; k < m; k++) {
      const x = cx + rr(s, -0.1, 0.1) * w, y = cy + rr(s, -0.02, 0.02) * h, rx = rr(s, 0.05, 0.13) * w, ry = rr(s, 0.015, 0.04) * h;
      blob(s, x, y, rx, ry, col, a);
      if (lit) { const near = 1 - Math.min(1, Math.abs(x / w - lx) * 1.6); blob(s, x + (lx * w - x) * 0.04, y - ry * 0.55, rx * 0.8, ry * 0.45, lit, a * 0.22 * (0.3 + near), 'lighter'); }
    }
  }
}
/** Nebelband um y (Anteil der Höhe) */
function fog(s: S, y: number, hh: number, col: string, a: number, n = 16): void {
  const { g, w, h } = s;
  g.fillStyle = vgrad(s, (y - hh) * h, (y + hh) * h, [[0, rgba(col, 0)], [0.5, rgba(col, a * 0.55)], [1, rgba(col, 0)]]);
  g.fillRect(0, (y - hh) * h, w, hh * 2 * h);
  for (let i = 0; i < n; i++) blob(s, rr(s, -0.1, 1.1) * w, (y + rr(s, -0.6, 0.6) * hh) * h, rr(s, 0.08, 0.22) * w, rr(s, 0.4, 1) * hh * h, col, a * rr(s, 0.25, 0.6));
}

/** Fallende Asche (oder Schnee): kleine Flocken, einige größer mit kurzer Spur */
function ash(s: S, n: number, col = '#b8b2ae', a = 0.8, y0 = 0, y1 = 1, wind = 0.4): void {
  const { g, w, h, u, r } = s; const p = Math.max(1, Math.round(u));
  for (let i = 0; i < n; i++) {
    const x = Math.floor(r() * w), y = Math.floor((y0 + r() * (y1 - y0)) * h), big = r() < 0.14, al = a * (0.25 + r() * 0.75);
    g.fillStyle = rgba(col, al); g.fillRect(x, y, big ? 2 * p : p, big && r() < 0.5 ? 2 * p : p);
    if (big) { g.fillStyle = rgba(col, al * 0.35); g.fillRect(Math.floor(x - wind * 3 * p), y - 2 * p, p, p); }
  }
}
/** Funken / Lichtstaub (additiv) in einer Ellipse um (x, y) */
function sparks(s: S, n: number, x: number, y: number, sx: number, sy: number, col = '#ffb050', a = 0.9): void {
  const { g, r } = s;
  g.save(); g.globalCompositeOperation = 'lighter';
  for (let i = 0; i < n; i++) {
    const an = r() * TAU, d = Math.sqrt(r()), px = Math.floor(x + Math.cos(an) * d * sx), py = Math.floor(y + Math.sin(an) * d * sy);
    g.fillStyle = rgba(col, a * (0.3 + 0.7 * r())); g.fillRect(px, py, 1, 1);
  }
  g.restore();
}
/** Lichtstrahlen (additiv) von (x, y) in Richtung ang */
function rays(s: S, x: number, y: number, ang: number, spread: number, len: number, n: number, col: string, a: number): void {
  const g = s.g;
  g.save(); g.globalCompositeOperation = 'lighter';
  for (let i = 0; i < n; i++) {
    const a0 = ang + (s.r() - 0.5) * spread, wd = rr(s, 0.008, 0.04), L = len * rr(s, 0.55, 1);
    const gr = g.createLinearGradient(x, y, x + Math.cos(a0) * L, y + Math.sin(a0) * L);
    gr.addColorStop(0, rgba(col, a * rr(s, 0.4, 1))); gr.addColorStop(1, rgba(col, 0));
    g.fillStyle = gr; g.beginPath(); g.moveTo(x, y);
    g.lineTo(x + Math.cos(a0 - wd) * L, y + Math.sin(a0 - wd) * L); g.lineTo(x + Math.cos(a0 + wd) * L, y + Math.sin(a0 + wd) * L); g.fill();
  }
  g.restore();
}
/** Fackel / Flamme mit warmem Lichthof */
function flame(s: S, x: number, y: number, sz: number, hot = '#ffd27a', warm = '#ff8a2a', reach = 1): void {
  const { u } = s;
  glow(s, x, y, sz * 16 * u * reach, warm, 0.22);
  glow(s, x, y, sz * 5 * u, hot, 0.5);
  poly(s, [x - sz * u, y + sz * u, x, y - sz * 3 * u, x + sz * u, y + sz * u], rgba(warm, 0.95));
  poly(s, [x - sz * 0.5 * u, y + sz * u, x, y - sz * 1.6 * u, x + sz * 0.5 * u, y + sz * u], rgba(hot, 1));
}
/** Kleines warmes Fenster/Licht mit Lichthof */
function lamp(s: S, x: number, y: number, col = '#ffc864', a = 1, r = 4): void {
  const { u } = s; const p = Math.max(1, Math.round(u));
  glow(s, x, y, r * u, col, 0.28 * a);
  s.g.fillStyle = rgba(col, a); s.g.fillRect(Math.floor(x), Math.floor(y), p, p);
}

// ───────────────────────────── Mond ─────────────────────────────

interface MoonOpt {
  tone?: 'grey' | 'silver' | 'dead' | 'pale'; cracks?: number; halo?: number; core?: string; ash?: number; shade?: number; seed?: number; dim?: number;
}
/** Selume: Scheibe mit Meeren, Kratern, Schatten, Rissen von einem Einschlag aus, Lichthof und Ascheschleier */
function moon(s: S, x: number, y: number, R: number, o: MoonOpt = {}): void {
  const { g, u } = s;
  const r = rng(o.seed ?? 77);
  const tone = o.tone ?? 'grey';
  const [cl, cm, cd, halo] =
    tone === 'silver' ? ['#f6f8ff', '#cdd4e8', '#7a84a6', '#a8bce8']
      : tone === 'dead' ? ['#aaa6a2', '#7c7876', '#3c383c', '#7c849c']
        : tone === 'pale' ? ['#eee8de', '#c6c0b8', '#8a8688', '#e0d8d0']
          : ['#cfcac2', '#9a958f', '#4e4a52', '#8fa4cc'];
  const ha = o.halo ?? 1;
  glow(s, x, y, R * 4.2, halo, 0.12 * ha);
  glow(s, x, y, R * 2, halo, 0.18 * ha);
  // Ascheschleier unter dem Mond (Virga)
  if (o.ash) {
    g.save(); g.globalCompositeOperation = 'screen';
    for (let i = 0; i < 30 * o.ash; i++) {
      const sx = x + (r() - 0.5) * R * 2.2, L = R * (1.5 + r() * 3.5), wd = Math.max(1, u * (0.5 + r() * 1.5));
      const gr = g.createLinearGradient(0, y, 0, y + L);
      gr.addColorStop(0, 'rgba(150,146,150,0)'); gr.addColorStop(0.3, `rgba(150,146,150,${(0.03 + r() * 0.05).toFixed(3)})`); gr.addColorStop(1, 'rgba(150,146,150,0)');
      g.fillStyle = gr; g.beginPath(); g.moveTo(sx, y); g.lineTo(sx + wd, y); g.lineTo(sx + wd + L * 0.12, y + L); g.lineTo(sx + L * 0.12, y + L); g.fill();
    }
    g.restore();
  }
  // Scheibe
  const gr = g.createRadialGradient(x - R * 0.35, y - R * 0.35, R * 0.05, x - R * 0.1, y - R * 0.1, R * 1.15);
  gr.addColorStop(0, cl); gr.addColorStop(0.6, cm); gr.addColorStop(1, cd);
  g.fillStyle = gr; g.beginPath(); g.arc(x, y, R, 0, TAU); g.fill();
  g.save(); g.beginPath(); g.arc(x, y, R, 0, TAU); g.clip();
  // Fleckige Oberfläche und Meere
  for (let i = 0; i < 46; i++) {
    const a = r() * TAU, d = Math.sqrt(r()) * R, rad = R * (0.04 + r() * 0.12);
    blob(s, x + Math.cos(a) * d, y + Math.sin(a) * d, rad, rad * (0.7 + r() * 0.5), r() < 0.6 ? cd : cl, 0.12 + r() * 0.16);
  }
  for (let i = 0; i < 6; i++) {
    const a = r() * TAU, d = r() * R * 0.7;
    blob(s, x + Math.cos(a) * d, y + Math.sin(a) * d, R * (0.2 + r() * 0.3), R * (0.14 + r() * 0.22), cd, 0.3 + r() * 0.2);
  }
  // Krater
  const nc = Math.max(5, Math.floor((R / u) * 0.45));
  for (let i = 0; i < nc; i++) {
    const a = r() * TAU, d = Math.sqrt(r()) * R * 0.9, cx = x + Math.cos(a) * d, cy = y + Math.sin(a) * d, cr = Math.max(0.9 * u, R * (0.025 + r() * r() * 0.12));
    g.fillStyle = rgba(cd, 0.38); g.beginPath(); g.arc(cx, cy, cr, 0, TAU); g.fill();
    g.strokeStyle = rgba(cl, 0.4); g.lineWidth = Math.max(0.6, u * 0.6); g.beginPath(); g.arc(cx, cy, cr, 0.1, 1.8); g.stroke();
  }
  if (o.dim) { g.fillStyle = `rgba(24,22,34,${o.dim.toFixed(3)})`; g.fillRect(x - R, y - R, R * 2, R * 2); }
  // Randverdunkelung und Schatten (rechts unten)
  const lg = g.createRadialGradient(x, y, R * 0.6, x, y, R);
  lg.addColorStop(0, 'rgba(10,10,20,0)'); lg.addColorStop(1, 'rgba(10,10,20,0.35)');
  g.fillStyle = lg; g.fillRect(x - R, y - R, R * 2, R * 2);
  const sg = g.createLinearGradient(x - R * 0.2, y - R * 0.2, x + R, y + R);
  sg.addColorStop(0, 'rgba(8,8,18,0)'); sg.addColorStop(1, `rgba(8,8,18,${(o.shade ?? 0.55).toFixed(3)})`);
  g.fillStyle = sg; g.fillRect(x - R, y - R, R * 2, R * 2);
  // Risse: gezackte Sprünge, die vom Rand quer über die Scheibe laufen, mit kurzen Abzweigen und Licht im Spalt
  const nk = o.cracks ?? 0, core = o.core ?? '#cfdcff';
  for (let k = 0; k < nk; k++) {
    const a0 = r() * TAU, across = a0 + Math.PI + (r() - 0.5) * 1.4;
    let px = x + Math.cos(a0) * R * 1.02, py = y + Math.sin(a0) * R * 1.02;
    const len = R * (1.2 + r() * 0.7), steps = Math.max(5, Math.floor(len / (R * 0.09)));
    const pts: number[] = [px, py];
    let dir = across;
    for (let i = 0; i < steps; i++) { dir = across + (r() - 0.5) * 1.1; const L = len / steps * (0.6 + r() * 0.8); px += Math.cos(dir) * L; py += Math.sin(dir) * L; pts.push(px, py); }
    const ca = Math.min(1, R / (22 * u));
    line(s, rgba('#141018', 0.8 * ca), Math.max(1, u * 0.9), ...pts);
    g.save(); g.globalCompositeOperation = 'lighter';
    line(s, rgba(core, 0.3 * ca), Math.max(0.5, u * 0.45), ...pts.map((v, i) => v + (i % 2 ? 0.6 : 0.6) * u));
    g.restore();
    for (let b2 = 0; b2 < 2; b2++) {
      if (r() < 0.35) continue;
      const j = 2 * (1 + Math.floor(r() * (pts.length / 2 - 2)));
      let bx = pts[j], by = pts[j + 1], bd = dir + (r() < 0.5 ? 1 : -1) * (0.7 + r() * 0.7); const bp = [bx, by];
      for (let i = 0; i < 2 + Math.floor(r() * 3); i++) { bd += (r() - 0.5) * 0.8; bx += Math.cos(bd) * R * 0.07; by += Math.sin(bd) * R * 0.07; bp.push(bx, by); }
      line(s, rgba('#141018', 0.5), Math.max(0.7, u * 0.6), ...bp);
    }
  }
  g.restore();
  // Lichtkante
  g.strokeStyle = rgba(cl, 0.5); g.lineWidth = Math.max(1, u); g.beginPath(); g.arc(x, y, R - u * 0.5, Math.PI * 0.85, Math.PI * 1.65); g.stroke();
}

/** Ketten aus Licht als geneigte Ellipsen um (x, y): hinten schwach, vorn hell mit Gliedern */
function chains(s: S, x: number, y: number, R: number, col: string, a: number, n = 3, tilt = 0.35): void {
  const g = s.g, p = Math.max(1, s.u);
  for (let k = 0; k < n; k++) {
    const rot = (k - (n - 1) / 2) * tilt + 0.1, rx = R * (1.3 + k * 0.1), ry = R * (0.28 + k * 0.06);
    g.save(); g.globalCompositeOperation = 'lighter'; g.translate(x, y); g.rotate(rot);
    // hinten (vom Mond verdeckt)
    g.strokeStyle = rgba(col, a * 0.25); g.lineWidth = p; g.beginPath(); g.ellipse(0, 0, rx, ry, 0, Math.PI, TAU); g.stroke();
    // vorn: Lichthof, Strang, Glieder
    g.strokeStyle = rgba(col, a * 0.18); g.lineWidth = p * 4; g.beginPath(); g.ellipse(0, 0, rx, ry, 0, 0, Math.PI); g.stroke();
    g.strokeStyle = rgba(col, a * 0.85); g.lineWidth = p * 1.4; g.setLineDash([p * 3, p * 1.5]); g.beginPath(); g.ellipse(0, 0, rx, ry, 0, 0, Math.PI); g.stroke();
    g.setLineDash([]); g.strokeStyle = rgba('#ffffff', a * 0.5); g.lineWidth = p * 0.5; g.beginPath(); g.ellipse(0, 0, rx, ry, 0, 0.3, Math.PI - 0.3); g.stroke();
    g.restore();
  }
  glow(s, x, y, R * 1.7, col, 0.08 * a);
}

// ───────────────────────────── Landschaft ─────────────────────────────

interface Ridge {
  y: number; amp: number; freq?: number; oct?: number; sharp?: boolean;
  top: string; bot?: string; rim?: string; rimA?: number; lx?: number;
  snow?: number; snowCol?: string; tex?: number; shape?: (t: number) => number;
}
/** Bergkette/Hügel als gefüllte Silhouette mit Randlicht, Schneekappen und Pinselstrichen. Gibt die Höhen je Spalte zurück. */
function ridge(s: S, o: Ridge): Float32Array {
  const { g, w, h, u } = s;
  const n = noise(s.r), fr = o.freq ?? 4, off = s.r() * 100;
  const hs = new Float32Array(w + 2);
  let mn = h;
  for (let x = 0; x <= w + 1; x++) {
    const t = x / w;
    let v = fbm(n, t * fr + off, o.oct ?? 5);
    if (o.sharp) v = 1 - Math.abs(v * 2 - 1);
    hs[x] = (o.y - v * o.amp - (o.shape ? o.shape(t) : 0)) * h;
    mn = Math.min(mn, hs[x]);
  }
  g.beginPath(); g.moveTo(-1, h + 1);
  for (let x = 0; x <= w + 1; x++) g.lineTo(x, hs[x]);
  g.lineTo(w + 2, h + 1); g.closePath();
  g.fillStyle = vgrad(s, mn, h, [[0, o.top], [1, o.bot ?? o.top]]); g.fill();
  const lx = (o.lx ?? 0.5) * w;
  if (o.tex) {
    g.save(); g.clip();
    const cnt = Math.floor(o.tex * w);
    for (let i = 0; i < cnt; i++) {
      const x = Math.floor(s.r() * w), top = hs[x], y = top + Math.pow(s.r(), 1.5) * (h - top) * 0.8;
      const d = hs[Math.min(w, x + 2)] - hs[Math.max(0, x - 2)], ang = Math.PI / 2 + Math.max(-0.9, Math.min(0.9, -d * 0.25)) + (s.r() - 0.5) * 0.4;
      const L = rr(s, 2, 7) * u;
      const lit = (lx > x ? d > 0 : d < 0) && s.r() < 0.6;
      line(s, lit && o.rim ? rgba(o.rim, 0.1) : 'rgba(0,0,0,0.16)', Math.max(1, u * 0.8), x, y, x + Math.cos(ang) * L, y + Math.sin(ang) * L);
    }
    g.restore();
  }
  if (o.snow !== undefined) {
    const sy = o.snow * h, sc = o.snowCol ?? '#c8ccd8', n2 = noise(s.r);
    const sLit = [rgba(sc, 0.92), rgba(sc, 0.62), rgba(sc, 0.28)], sDim = [rgba(sc, 0.5), rgba(sc, 0.32), rgba(sc, 0.14)];
    for (let x = 0; x <= w; x++) {
      if (hs[x] >= sy) continue;
      const d = hs[x + 2] - hs[Math.max(0, x - 2)], lit = lx > x ? d > 0 : d < 0;
      const depth = (sy - hs[x]) * (0.45 + 0.55 * n2(x * 0.09)) * (0.8 + 0.4 * n2(x * 0.6 + 40));
      const k = lit ? 1 : 0.5;
      g.fillStyle = lit ? sLit[0] : sDim[0]; g.fillRect(x, hs[x], 1, depth * 0.45);
      g.fillStyle = lit ? sLit[1] : sDim[1]; g.fillRect(x, hs[x] + depth * 0.45, 1, depth * 0.3);
      g.fillStyle = lit ? sLit[2] : sDim[2]; g.fillRect(x, hs[x] + depth * 0.75, 1, depth * 0.25 * k + depth * 0.1);
    }
  }
  if (o.rim) {
    const ra = o.rimA ?? 0.5;
    for (let x = 1; x < w; x++) {
      const d = hs[x + 1] - hs[x - 1], lit = lx > x ? d > 0 : d < 0;
      const k = (lit ? Math.min(1, Math.abs(d) * 0.35 / u + 0.25) : 0.12) * ra;
      g.fillStyle = rgba(o.rim, k); g.fillRect(x, Math.floor(hs[x]), 1, Math.max(1, Math.round(u * (lit ? 1 + k * 2 : 1))));
    }
  }
  return hs;
}
/** Basis-Funktion aus Höhen einer ridge() (für Häuser und Bäume darauf) */
const onRidge = (s: S, hs: Float32Array, dy = 0) => (t: number): number => hs[Math.max(0, Math.min(s.w, Math.floor(t * s.w)))] / s.h + dy;

interface Sea { top: string; bot: string; glint?: string; gx?: number; gw?: number; ga?: number; }
/** Meer ab Horizont y mit Wellenstrichen und Mondglanz */
function sea(s: S, y: number, o: Sea): void {
  const { g, w, h, u, r } = s;
  const y0 = y * h;
  g.fillStyle = vgrad(s, y0, h, [[0, o.top], [1, o.bot]]); g.fillRect(0, y0, w, h - y0);
  let yy = y0 + 1;
  while (yy < h) {
    const dep = (yy - y0) / (h - y0), step = Math.max(1, Math.round(u * (1 + dep * 3)));
    for (let i = 0; i < 3 + dep * 6; i++) {
      const x = r() * w, L = (2 + r() * 10) * u * (0.4 + dep * 1.4);
      g.fillStyle = r() < 0.5 ? 'rgba(0,0,0,0.25)' : rgba('#8a94b0', 0.06 + dep * 0.04); g.fillRect(x, yy, L, Math.max(1, Math.round(u * 0.7)));
    }
    if (o.glint) {
      const cx = (o.gx ?? 0.5) * w, spread = (o.gw ?? 0.06) * w * (0.4 + dep * 1.6);
      g.save(); g.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 3; i++) {
        const gx = cx + (r() + r() + r() - 1.5) * spread, L = (1 + r() * 6) * u * (0.4 + dep);
        g.fillStyle = rgba(o.glint, (o.ga ?? 0.55) * (1 - Math.abs(gx - cx) / (spread * 1.6)) * (0.4 + r() * 0.6)); g.fillRect(gx - L / 2, yy, L, Math.max(1, Math.round(u * 0.7)));
      }
      g.restore();
    }
    yy += step;
  }
}

interface Town {
  x0: number; x1: number; base: number | ((t: number) => number); hMin: number; hMax: number; wMin?: number; wMax?: number;
  col: string; roof?: string; rim?: string; lx?: number; win?: number; warm?: string; tower?: number; steep?: number; smoke?: string; snow?: string;
}
/** Häuserzeile: dunkle Fassaden, Dachflächen mit Licht- und Schattenseite, Türme, warme Fenster, Rauch */
function town(s: S, o: Town): void {
  const { w, h, u } = s;
  const lights: number[] = [];
  let x = o.x0 * w;
  const lx = (o.lx ?? 0.5) * w, roofC = o.roof ?? mix(o.col, '#000000', 0.4), roofLit = o.rim ? mix(roofC, o.rim, 0.13) : mix(roofC, '#ffffff', 0.05);
  while (x < o.x1 * w) {
    const t = x / w, by = (typeof o.base === 'number' ? o.base : o.base(t)) * h + rr(s, -1, 1.5) * u;
    const isT = s.r() < (o.tower ?? 0.08);
    const bw = Math.max(3 * u, rr(s, o.wMin ?? 6, o.wMax ?? 12) * u * (isT ? 0.6 : 1));
    const bh = R2(s, o) * h * (isT ? rr(s, 1.8, 2.6) : rr(s, 0.8, 1.1));
    const side = lx > x + bw / 2 ? 1 : -1;
    const fc = mix(o.col, '#000000', rr(s, 0, 0.3));
    const by2 = Math.max(by, (typeof o.base === 'number' ? o.base : o.base((x + bw) / w)) * h) + 2 * u;
    rect(s, x, by - bh, bw, by2 - by + bh, fc);
    const rh = bw * (o.steep ?? rr(s, 0.35, 0.6)) * (isT ? 1.8 : 1), ax = x + bw / 2, ay = by - bh - rh;
    if (isT && s.r() < 0.45) { for (let m = 0; m < bw; m += 2 * u) rect(s, x + m, by - bh - 2 * u, u, 2 * u, fc); }
    else {
      // Dach: Schattenfläche, dann Lichtfläche zur Lichtquelle
      poly(s, [x - u, by - bh + u, ax, ay, x + bw + u, by - bh + u], roofC);
      poly(s, side > 0 ? [ax, ay, x + bw + u, by - bh + u, ax, by - bh + u] : [ax, ay, x - u, by - bh + u, ax, by - bh + u], roofLit);
      if (o.snow) poly(s, side > 0 ? [ax, ay, x + bw + u, by - bh + u, ax + bw * 0.15, by - bh + u] : [ax, ay, x - u, by - bh + u, ax - bw * 0.15, by - bh + u], rgba(o.snow, 0.8));
      if (o.rim) line(s, rgba(o.rim, 0.28), Math.max(0.7, u * 0.5), ax, ay, side > 0 ? x + bw + u : x - u, by - bh + u);
    }
    if (o.rim) rect(s, side > 0 ? x + bw - Math.max(1, u) : x, by - bh, Math.max(1, u), bh * 0.6, rgba(o.rim, 0.22));
    if (!isT && s.r() < 0.3) { const cx = x + bw * rr(s, 0.2, 0.7); rect(s, cx, by - bh - rh * 0.8, 1.5 * u, rh * 0.6, roofC); if (o.smoke) for (let k = 0; k < 4; k++) blob(s, cx + k * 2 * u, by - bh - rh - k * 4 * u, (2 + k) * u, (1.5 + k * 0.6) * u, o.smoke, 0.18 - k * 0.03); }
    // Fenster
    if (o.win) for (let wy = by - bh + 2 * u; wy < by - 1.5 * u; wy += 3.5 * u) for (let wx = x + 1.5 * u; wx < x + bw - 1.5 * u; wx += 3 * u) if (s.r() < o.win) lights.push(wx, wy);
    x += bw * rr(s, 0.55, 1.05);
  }
  const warm = o.warm ?? '#ffc060';
  for (let i = 0; i < lights.length; i += 2) lamp(s, lights[i], lights[i + 1], warm, rr(s, 0.6, 1), rr(s, 2, 5));
}
const R2 = (s: S, o: Town): number => rr(s, o.hMin, o.hMax);

/** Nadelbäume als gezackte Silhouetten */
function pines(s: S, x0: number, x1: number, base: number | ((t: number) => number), hMin: number, hMax: number, col: string, dens = 1, rim?: string, snow?: string): void {
  const { w, h, u } = s;
  let x = x0 * w;
  while (x < x1 * w) {
    const t = x / w, by = (typeof base === 'number' ? base : base(t)) * h + rr(s, 0, 2) * u, th = rr(s, hMin, hMax) * h, tw = th * rr(s, 0.3, 0.42);
    const pts: number[] = [x, by - th], n = 5 + Math.floor(th / (5 * u));
    for (let i = 1; i <= n; i++) { const yy = by - th + (th * 0.92 * i) / n; pts.push(x + (tw / 2) * (i / n), yy, x + (tw / 2) * (i / n) * 0.45, yy); }
    pts.push(x + u * 0.6, by, x - u * 0.6, by);
    for (let i = n; i >= 1; i--) { const yy = by - th + (th * 0.92 * i) / n; pts.push(x - (tw / 2) * (i / n) * 0.45, yy, x - (tw / 2) * (i / n), yy); }
    if (rim) poly(s, pts.map((v, i) => (i % 2 ? v - u * 0.7 : v + u * 0.6)), rgba(rim, 0.5));
    poly(s, pts, col);
    if (snow) for (let i = 1; i <= n; i += 1) { const yy = by - th + (th * 0.92 * i) / n; rect(s, x - (tw / 2) * (i / n) * 0.8, yy - u, (tw * i) / n * 0.7, Math.max(1, u), rgba(snow, 0.55)); }
    x += rr(s, 2, 7) * u / dens;
  }
}
/** Kahler Baum (rekursive Äste) */
function deadTree(s: S, x: number, y: number, len: number, ang: number, lw: number, col: string, depth = 6): void {
  const x2 = x + Math.cos(ang) * len, y2 = y + Math.sin(ang) * len;
  line(s, col, Math.max(0.7, lw), x, y, x2, y2);
  if (depth <= 0 || len < 1.2 * s.u) return;
  const k = 2 + (s.r() < 0.35 ? 1 : 0);
  for (let i = 0; i < k; i++) deadTree(s, x2, y2, len * rr(s, 0.6, 0.8), ang + rr(s, -0.75, 0.75), lw * 0.68, col, depth - 1);
}
/** Grabsteine (Kreuz oder rund) mit Aschekappe */
function grave(s: S, x: number, y: number, sz: number, col: string, ashCol: string, cross: boolean): void {
  const { u } = s;
  if (cross) { rect(s, x - sz * 0.12, y - sz, sz * 0.24, sz, col); rect(s, x - sz * 0.4, y - sz * 0.72, sz * 0.8, sz * 0.2, col); rect(s, x - sz * 0.4, y - sz * 0.74, sz * 0.8, Math.max(1, u), ashCol); }
  else { s.g.fillStyle = col; s.g.beginPath(); s.g.moveTo(x - sz * 0.35, y); s.g.lineTo(x - sz * 0.35, y - sz * 0.6); s.g.arc(x, y - sz * 0.6, sz * 0.35, Math.PI, 0); s.g.lineTo(x + sz * 0.35, y); s.g.fill(); s.g.strokeStyle = ashCol; s.g.lineWidth = Math.max(1, u); s.g.beginPath(); s.g.arc(x, y - sz * 0.6, sz * 0.35, Math.PI * 1.1, Math.PI * 1.9); s.g.stroke(); }
}

// ───────────────────────────── Bauten und Dinge ─────────────────────────────

/** Mauer mit Zinnen, senkrechter Verlauf hell (Mondseite) → dunkel */
function wall(s: S, x0: number, x1: number, top: number, base: number, col: string, dark: string, merlon = 3): void {
  const { u } = s;
  rect(s, x0, top, x1 - x0, base - top, vgrad(s, top, base, [[0, col], [1, dark]]));
  for (let x = x0; x < x1; x += merlon * 2 * u) rect(s, x, top - merlon * u, merlon * u, merlon * u, col);
  // Steinfugen
  for (let y = top + 3 * u; y < base; y += 3 * u) for (let x = x0 + ((y / u) % 2) * 2 * u; x < x1; x += rr(s, 4, 8) * u) rect(s, x, y, rr(s, 2, 5) * u, Math.max(1, u * 0.5), 'rgba(0,0,0,0.12)');
}
/** Mauerwerk: versetzte Steinfugen und hellere/dunklere Steine in einem Rechteck */
function bricks(s: S, x: number, y: number, bw: number, bh: number, sw: number, sh: number, a = 0.25): void {
  for (let yy = y, row = 0; yy < y + bh; yy += sh, row++) {
    rect(s, x, yy, bw, Math.max(1, s.u * 0.5), `rgba(30,20,20,${a.toFixed(3)})`);
    for (let xx = x + (row % 2) * sw * 0.5; xx < x + bw; xx += sw) {
      rect(s, xx, yy, Math.max(1, s.u * 0.5), sh, `rgba(30,20,20,${(a * 0.8).toFixed(3)})`);
      if (s.r() < 0.25) rect(s, xx + s.u, yy + s.u, sw - 2 * s.u, sh - 1.5 * s.u, s.r() < 0.5 ? `rgba(255,240,220,${(a * 0.4).toFixed(3)})` : `rgba(20,10,10,${(a * 0.4).toFixed(3)})`);
    }
  }
}
/** Runder Turm: zylindrischer Verlauf, Zinnen oder Kegeldach */
function roundTower(s: S, x: number, base: number, tw: number, th: number, lit: string, dark: string, roof: 'cone' | 'crenel' | 'none' = 'crenel', lx = 1): void {
  const g = s.g, { u } = s;
  const gr = g.createLinearGradient(x - tw / 2, 0, x + tw / 2, 0);
  gr.addColorStop(0, lx > 0 ? dark : lit); gr.addColorStop(0.5, mix(lit, dark, 0.35)); gr.addColorStop(1, lx > 0 ? lit : dark);
  g.fillStyle = gr; g.fillRect(x - tw / 2, base - th, tw, th);
  if (roof === 'cone') poly(s, [x - tw / 2 - u, base - th, x, base - th - tw * 1.3, x + tw / 2 + u, base - th], dark);
  else if (roof === 'crenel') { g.fillStyle = gr; g.fillRect(x - tw / 2 - u, base - th - u, tw + 2 * u, 2 * u); for (let m = -tw / 2 - u; m < tw / 2 + u; m += 3 * u) g.fillRect(m + x, base - th - 3 * u, 1.5 * u, 2 * u); }
  for (let y = base - th + 5 * u; y < base - 4 * u; y += 7 * u) rect(s, x - u * 0.5, y, Math.max(1, u), 2 * u, 'rgba(0,0,0,0.6)');
}
/** Bogen (für Ruinen und Säulengänge) */
function arch(s: S, x: number, base: number, aw: number, ah: number, thick: number, col: string): void {
  const g = s.g;
  g.fillStyle = col; g.beginPath();
  g.moveTo(x - aw / 2 - thick, base); g.lineTo(x - aw / 2 - thick, base - ah); g.arc(x, base - ah, aw / 2 + thick, Math.PI, 0); g.lineTo(x + aw / 2 + thick, base);
  g.lineTo(x + aw / 2, base); g.lineTo(x + aw / 2, base - ah); g.arc(x, base - ah, aw / 2, 0, Math.PI, true); g.lineTo(x - aw / 2, base); g.closePath(); g.fill();
}
/** Säule, optional abgebrochen */
function column(s: S, x: number, base: number, cw: number, ch: number, col: string, broken: boolean, rim?: string): void {
  const { u } = s;
  if (broken) { const pts = [x - cw / 2, base, x - cw / 2, base - ch]; for (let i = 1; i < 5; i++) pts.push(x - cw / 2 + (cw * i) / 5, base - ch + rr(s, -3, 3) * u); pts.push(x + cw / 2, base - ch * rr(s, 0.8, 1), x + cw / 2, base); poly(s, pts, col); }
  else { rect(s, x - cw / 2, base - ch, cw, ch, col); rect(s, x - cw * 0.75, base - ch - 2 * u, cw * 1.5, 2 * u, col); rect(s, x - cw * 0.7, base - 2 * u, cw * 1.4, 2 * u, col); }
  if (rim) rect(s, x - cw / 2, base - ch, Math.max(1, u), ch, rgba(rim, 0.35));
}
/** Glocke (x, y = Mitte), sz = Höhe, ang = Neigung */
function bellShape(s: S, x: number, y: number, sz: number, ang: number, light: string, dark: string): void {
  const g = s.g;
  g.save(); g.translate(x, y); g.rotate(ang); g.scale(sz, sz);
  const gr = g.createLinearGradient(-0.5, 0, 0.5, 0);
  gr.addColorStop(0, dark); gr.addColorStop(0.28, light); gr.addColorStop(0.45, mix(light, dark, 0.3)); gr.addColorStop(1, dark);
  g.fillStyle = gr; g.beginPath();
  g.moveTo(-0.2, -0.48); g.quadraticCurveTo(-0.22, -0.62, 0, -0.63); g.quadraticCurveTo(0.22, -0.62, 0.2, -0.48);
  g.bezierCurveTo(0.27, -0.2, 0.28, 0.02, 0.46, 0.2); g.lineTo(-0.46, 0.2); g.bezierCurveTo(-0.28, 0.02, -0.27, -0.2, -0.2, -0.48); g.fill();
  g.fillStyle = dark; g.fillRect(-0.06, -0.74, 0.12, 0.12);
  g.fillStyle = '#05080a'; g.beginPath(); g.ellipse(0, 0.2, 0.46, 0.07, 0, 0, TAU); g.fill();
  g.strokeStyle = rgba(light, 0.5); g.lineWidth = 0.025; g.beginPath(); g.moveTo(-0.24, -0.3); g.lineTo(0.24, -0.3); g.moveTo(-0.33, 0.06); g.lineTo(0.33, 0.06); g.stroke();
  g.restore();
}
/** Thron aus Mondglas mit hoher Lehne und Zacken: dunkles Glas mit Spiegelungen und leuchtenden Kanten */
function throne(s: S, x: number, base: number, hh: number, col: string, edge: string): void {
  const g = s.g;
  const half = [0, -1.14, 0.07, -0.9, 0.15, -1.02, 0.2, -0.78, 0.29, -0.88, 0.31, -0.42, 0.45, -0.4, 0.47, -0.3, 0.42, -0.28, 0.44, 0];
  const pts: number[] = [];
  for (let i = 0; i < half.length; i += 2) pts.push(x + half[i] * hh, base + half[i + 1] * hh);
  for (let i = half.length - 2; i >= 0; i -= 2) pts.push(x - half[i] * hh, base + half[i + 1] * hh);
  const path = (): void => { g.beginPath(); g.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]); g.closePath(); };
  glow(s, x, base - hh * 0.6, hh * 0.9, edge, 0.12);
  path(); g.fillStyle = vgrad(s, base - hh * 1.15, base, [[0, mix(col, edge, 0.25)], [0.5, col], [1, mix(col, '#000000', 0.4)]]); g.fill();
  g.save(); path(); g.clip(); g.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 7; i++) { const sx = x + rr(s, -0.45, 0.45) * hh; poly(s, [sx, base - hh * 1.2, sx + hh * 0.06, base - hh * 1.2, sx - hh * 0.25, base, sx - hh * 0.31, base], rgba(edge, rr(s, 0.04, 0.12))); }
  rect(s, x - hh * 0.3, base - hh * 0.42, hh * 0.6, hh * 0.04, rgba(edge, 0.3));
  g.restore();
  g.save(); g.globalCompositeOperation = 'lighter'; path(); g.strokeStyle = rgba(edge, 0.45); g.lineWidth = Math.max(1, s.u * 0.8); g.stroke(); g.restore();
}
/** Steg aus Glas/Licht in Perspektive */
function walkway(s: S, bx: number, by: number, bw: number, vx: number, vy: number, vw: number, col: string, a: number): void {
  const g = s.g;
  g.save(); g.globalCompositeOperation = 'lighter';
  const gr = g.createLinearGradient(0, by, 0, vy); gr.addColorStop(0, rgba(col, a * 0.35)); gr.addColorStop(1, rgba(col, a));
  g.fillStyle = gr; g.beginPath(); g.moveTo(bx - bw / 2, by); g.lineTo(vx - vw / 2, vy); g.lineTo(vx + vw / 2, vy); g.lineTo(bx + bw / 2, by); g.fill();
  g.strokeStyle = rgba(col, Math.min(1, a * 2)); g.lineWidth = Math.max(1, s.u);
  g.beginPath(); g.moveTo(bx - bw / 2, by); g.lineTo(vx - vw / 2, vy); g.moveTo(bx + bw / 2, by); g.lineTo(vx + vw / 2, vy); g.stroke();
  for (let i = 1; i < 16; i++) {
    const t = i / (i + 2.2), y = by + (vy - by) * t, half = (bw + (vw - bw) * t) / 2, x = bx + (vx - bx) * t;
    g.strokeStyle = rgba(col, a * 0.5); g.lineWidth = Math.max(0.6, s.u * 0.6); g.beginPath(); g.moveTo(x - half, y); g.lineTo(x + half, y); g.stroke();
  }
  g.restore();
}
function tent(s: S, x: number, base: number, tw: number, th: number, col: string, rim: string, warm: string | null): void {
  const { u } = s;
  poly(s, [x - tw / 2, base, x, base - th, x + tw / 2, base], col);
  poly(s, [x, base - th, x + tw / 2, base, x + tw * 0.32, base], rgba(rim, 0.25));
  line(s, col, Math.max(1, u * 0.6), x, base - th, x, base - th - 2 * u);
  if (warm) { poly(s, [x - tw * 0.1, base, x, base - th * 0.55, x + tw * 0.1, base], warm); glow(s, x, base - th * 0.2, tw * 0.9, warm, 0.25); }
}
function boat(s: S, x: number, y: number, sz: number, col: string, lantern: boolean, sitters = 1, upward = false): void {
  poly(s, [x - sz * 0.5, y - sz * 0.12, x + sz * 0.55, y - sz * 0.14, x + sz * 0.38, y + sz * 0.04, x - sz * 0.38, y + sz * 0.04], col);
  line(s, col, Math.max(1, s.u * 0.8), x - sz * 0.1, y - sz * 0.12, x - sz * 0.1, y - sz * 0.8);
  for (let i = 0; i < sitters; i++) figure(s, { x: x + sz * (0.15 + i * 0.18), y: y - sz * 0.1, h: sz * 0.5, col, pose: 'sit', cape: -1, face: upward ? 1 : -1, hood: i === 0 });
  if (lantern) { glow(s, x + sz * 0.48, y - sz * 0.3, sz * 0.9, '#ffb050', 0.3); rect(s, x + sz * 0.46, y - sz * 0.32, Math.max(1, s.u), Math.max(1, s.u), '#ffd890'); }
}
function horse(s: S, x: number, y: number, sz: number, col: string, face = 1): void {
  const g = s.g;
  g.save(); g.translate(x, y); g.scale(sz * face, sz); g.fillStyle = col; g.strokeStyle = col; g.lineCap = 'round';
  g.beginPath(); g.ellipse(0, -0.58, 0.42, 0.16, 0, 0, TAU); g.fill();
  g.beginPath(); g.moveTo(0.28, -0.68); g.lineTo(0.42, -0.98); g.lineTo(0.52, -1.0); g.lineTo(0.68, -0.8); g.lineTo(0.62, -0.74); g.lineTo(0.5, -0.82); g.lineTo(0.44, -0.58); g.closePath(); g.fill();
  g.lineWidth = 0.07;
  for (const [lx, dx] of [[-0.3, -0.05], [-0.2, 0.04], [0.26, 0.06], [0.34, -0.03]] as const) { g.beginPath(); g.moveTo(lx, -0.5); g.lineTo(lx + dx, 0); g.stroke(); }
  g.lineWidth = 0.06; g.beginPath(); g.moveTo(-0.4, -0.64); g.quadraticCurveTo(-0.56, -0.5, -0.52, -0.26); g.stroke();
  g.restore();
}
function raven(s: S, x: number, y: number, sz: number, col: string, flap: number): void {
  const f = flap;
  poly(s, [x - sz, y - sz * f, x - sz * 0.4, y - sz * 0.25 * f - sz * 0.1, x, y + sz * 0.05, x + sz * 0.4, y - sz * 0.25 * f - sz * 0.1, x + sz, y - sz * f, x + sz * 0.3, y + sz * 0.18, x, y + sz * 0.3, x - sz * 0.3, y + sz * 0.18], col);
}

/** Der Eisenhirte: gebeugter Riese in verschweißter Rüstung mit Hirtenhaken (x = Mitte, base = Füße, H = Höhe) */
function giant(s: S, x: number, base: number, H: number, col: string, cold: string, warm: string): void {
  const { g, u } = s;
  const shape = (c: string, ox: number, oy: number, cloak: boolean): void => {
    g.save(); g.translate(x + ox, base + oy); g.scale(H, H); g.fillStyle = c;
    const P = (pts: number[]): void => { g.beginPath(); g.moveTo(pts[0], -pts[1]); for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i], -pts[i + 1]); g.closePath(); g.fill(); };
    const E = (cx: number, cy: number, rx: number, ry: number, rot = 0): void => { g.beginPath(); g.ellipse(cx, -cy, rx, ry, rot, 0, TAU); g.fill(); };
    if (cloak) P([-0.26, 0.84, 0.22, 0.84, 0.24, 0.5, 0.2, 0.3, 0.12, 0.34, 0.04, 0.26, -0.06, 0.33, -0.14, 0.25, -0.22, 0.32, -0.28, 0.5]);
    P([-0.16, 0, -0.04, 0, -0.05, 0.12, -0.06, 0.38, -0.15, 0.38, -0.15, 0.12]);
    P([0.04, 0, 0.17, 0, 0.16, 0.12, 0.15, 0.38, 0.05, 0.38, 0.05, 0.12]);
    P([-0.22, 0.3, -0.17, 0.26, -0.1, 0.3, -0.03, 0.25, 0.04, 0.3, 0.11, 0.26, 0.18, 0.3, 0.23, 0.27, 0.21, 0.5, -0.21, 0.5]);
    g.beginPath(); g.moveTo(-0.2, -0.48); g.quadraticCurveTo(-0.3, -0.66, -0.24, -0.84); g.lineTo(0.24, -0.84); g.quadraticCurveTo(0.3, -0.66, 0.2, -0.48); g.closePath(); g.fill();
    E(-0.25, 0.82, 0.15, 0.11, -0.2); E(0.25, 0.82, 0.15, 0.11, 0.2); E(-0.27, 0.76, 0.13, 0.08, -0.3); E(0.27, 0.76, 0.13, 0.08, 0.3);
    P([-0.33, 0.9, -0.29, 1.0, -0.25, 0.9]); P([0.25, 0.9, 0.29, 1.0, 0.33, 0.9]);
    // Helm tief zwischen den Schultern
    g.beginPath(); g.moveTo(-0.08, -0.78); g.lineTo(-0.085, -0.9); g.quadraticCurveTo(0, -1.0, 0.085, -0.9); g.lineTo(0.08, -0.78); g.closePath(); g.fill();
    // linker Arm hängt, rechter hält den Haken
    P([-0.37, 0.76, -0.27, 0.74, -0.27, 0.5, -0.29, 0.36, -0.39, 0.36, -0.38, 0.52]);
    E(-0.335, 0.33, 0.06, 0.05);
    P([0.27, 0.74, 0.37, 0.76, 0.38, 0.6, 0.36, 0.52, 0.27, 0.54, 0.28, 0.62]);
    E(0.33, 0.52, 0.06, 0.05);
    g.restore();
  };
  const o = Math.max(1, u);
  shape(rgba(cold, 0.8), o * 0.8, -o * 1.2, true); shape(rgba(warm, 0.35), -o, o * 0.5, true);
  shape(col, 0.6, 0.6, true); shape(col, 0, 0, true);
  // Haken
  const hx = x + 0.34 * H, ht = base - 1.5 * H;
  line(s, rgba(cold, 0.55), Math.max(1, u * 0.8), hx + u, base, hx + u, ht);
  line(s, col, Math.max(2, H * 0.035), hx, base, hx, ht);
  g.strokeStyle = rgba(cold, 0.55); g.lineWidth = Math.max(1, u * 0.8); g.beginPath(); g.arc(hx + H * 0.08, ht, H * 0.08 + u, Math.PI, Math.PI * 1.95); g.stroke();
  g.strokeStyle = col; g.lineWidth = Math.max(1.5, H * 0.025); g.beginPath(); g.arc(hx + H * 0.08, ht, H * 0.08, Math.PI, Math.PI * 2.1); g.stroke();
  // Platten, Nähte, Nieten
  const X = (v: number): number => x + v * H, Y = (v: number): number => base - v * H;
  for (const [a, b2, c2, d] of [[-0.2, 0.62, 0.2, 0.62], [-0.18, 0.72, 0.18, 0.72], [-0.02, 0.5, 0.0, 0.84], [-0.13, 0.2, -0.06, 0.2], [0.06, 0.2, 0.15, 0.2]] as const) line(s, rgba(cold, 0.2), Math.max(0.7, u * 0.5), X(a), Y(b2), X(c2), Y(d));
  for (let i = 0; i < 8; i++) rect(s, X(-0.18 + i * 0.05), Y(0.6), Math.max(1, u * 0.6), Math.max(1, u * 0.6), rgba(cold, 0.35));
  glow(s, X(0), Y(0.88), H * 0.07, '#c8e0ff', 0.55); rect(s, X(-0.045), Y(0.885), H * 0.09, Math.max(1, u * 0.7), '#e0ecff');
  // Herdenglocken und Ketten am Gürtel
  for (let i = 0; i < 5; i++) { const cx = X(-0.18 + i * 0.09), cy = Y(0.47), L = rr(s, 3, 9) * u; line(s, rgba('#4a4448', 0.9), Math.max(0.7, u * 0.6), cx, cy, cx, cy + L); bellShape(s, cx, cy + L + 2 * u, 4 * u, rr(s, -0.2, 0.2), '#6a5a40', '#1a1410'); }
}

// ───────────────────────────── Figuren ─────────────────────────────

type Pose = 'stand' | 'walk' | 'raise' | 'reach' | 'kneel' | 'bow' | 'sit' | 'lie' | 'draw' | 'open';
type Prop = 'sword' | 'staff' | 'bow' | 'hammer' | 'spear' | 'crook' | 'broom' | 'lantern' | 'torch' | 'letter' | 'bag' | 'bucket';
interface Fig {
  x: number; y: number; h: number;
  col?: string; rim?: string; lx?: number;
  pose?: Pose; face?: number; cape?: number; hood?: boolean; robe?: boolean; wide?: number; bulk?: boolean; shield?: boolean; hair?: boolean;
  prop?: Prop; mask?: boolean; lit?: string; veil?: string; eyes?: string; greyArm?: string; helm?: boolean;
}
interface FigPts { hx: number; hy: number; px: number; py: number; }

/** Umriss der Figur in Einheiten (Füße bei 0, Kopf bei -1, Blick nach +x) */
function figShape(g: G, f: Fig, rimPass = false): FigPts {
  const pose = f.pose ?? 'stand';
  const P = (pts: number[]): void => { g.beginPath(); g.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]); g.closePath(); g.fill(); };
  const C = (x: number, y: number, r: number): void => { g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); };
  const L = (lw: number, ...pts: number[]): void => { if (rimPass) return; g.lineWidth = lw; g.beginPath(); g.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]); g.stroke(); };
  const out: FigPts = { hx: 0.01, hy: -0.9, px: NaN, py: NaN };
  if (pose === 'lie') {
    g.beginPath(); g.ellipse(0, -0.09, 0.42, 0.1, 0, 0, TAU); g.fill(); C(0.47, -0.13, 0.075);
    g.beginPath(); g.ellipse(-0.22, -0.15, 0.13, 0.08, 0, 0, TAU); g.fill();
    out.hx = 0.47; out.hy = -0.13; return out;
  }
  const low = pose === 'kneel' || pose === 'sit';
  let hx = 0.01, hy = -0.9, sh = -0.8;
  if (low) { hy = -0.64; hx = pose === 'kneel' ? 0.07 : 0.01; sh = -0.55; }
  if (pose === 'bow') { hy = -0.79; hx = 0.1; sh = -0.76; }
  const wy = low ? -0.28 : -0.45, cp = f.cape ?? 0.3;
  // Beine
  if (pose === 'walk') { P([-0.07, -0.47, 0.0, -0.47, -0.1, 0, -0.17, 0]); P([0.0, -0.47, 0.07, -0.47, 0.18, 0, 0.11, 0]); }
  else if (pose === 'kneel') { P([-0.08, -0.3, 0.06, -0.32, 0.2, -0.28, 0.21, -0.2, 0.05, -0.2]); P([0.14, -0.27, 0.22, -0.27, 0.21, 0, 0.13, 0]); P([-0.1, -0.3, -0.01, -0.28, -0.1, -0.05, -0.3, 0, -0.32, -0.06]); }
  else if (pose === 'sit') { P([-0.08, -0.32, 0.26, -0.32, 0.26, -0.22, -0.08, -0.22]); P([0.18, -0.3, 0.26, -0.3, 0.27, 0, 0.19, 0]); }
  else { P([-0.08, -0.47, -0.01, -0.47, -0.035, 0, -0.095, 0]); P([0.01, -0.47, 0.08, -0.47, 0.09, 0, 0.03, 0]); }
  // Umhang
  if (cp > -1) {
    const hem = low ? 0 : -0.05;
    g.beginPath(); g.moveTo(-0.11, sh - 0.02);
    g.bezierCurveTo(-0.2 - cp * 0.15, sh + 0.2, -0.2 - cp * 0.35, -0.3, -0.18 - cp * 0.5, hem);
    g.lineTo(-0.12 - cp * 0.38, hem - 0.05); g.lineTo(-0.07 - cp * 0.25, hem + 0.02); g.lineTo(-0.01 - cp * 0.12, hem - 0.04); g.lineTo(0.06, hem - 0.06); g.lineTo(0.1, sh);
    g.closePath(); g.fill();
  }
  if (f.robe) P([-0.12, sh, 0.12, sh, 0.2, 0, -0.22, 0]);
  // Rumpf
  P([-0.12, sh, 0.12, sh, 0.09, wy, -0.09, wy]);
  if (f.bulk) { C(-0.12, sh + 0.02, 0.09); C(0.12, sh + 0.02, 0.09); P([-0.13, wy + 0.02, 0.13, wy + 0.02, 0.15, wy + 0.12, -0.15, wy + 0.12]); }
  // Kopf
  C(hx, hy, 0.072);
  if (f.helm) { P([hx - 0.085, hy - 0.07, hx - 0.06, hy - 0.11, hx + 0.06, hy - 0.11, hx + 0.085, hy - 0.07, hx + 0.09, hy + 0.08, hx - 0.09, hy + 0.08]); P([hx - 0.01, hy - 0.11, hx + 0.01, hy - 0.11, hx, hy - 0.18]); }
  if (f.hood) { g.beginPath(); g.moveTo(hx - 0.095, hy + 0.08); g.quadraticCurveTo(hx - 0.12, hy - 0.08, hx - 0.06, hy - 0.14); g.quadraticCurveTo(hx + 0.08, hy - 0.11, hx + 0.095, hy + 0.06); g.closePath(); g.fill(); }
  if (f.hair) P([hx - 0.07, hy - 0.05, hx + 0.03, hy - 0.08, hx - 0.02, hy + 0.24, hx - 0.13, hy + 0.22]);
  // Arme und Gegenstand
  const aw = 0.055;
  let ax = 0.17, ay = sh + 0.3;
  if (pose === 'raise') { L(aw, -0.1, sh + 0.02, -0.2, sh - 0.16, -0.25, sh - 0.33); L(aw, 0.1, sh + 0.02, 0.2, sh - 0.16, 0.25, sh - 0.33); ax = 0.25; ay = sh - 0.33; }
  else if (pose === 'open') { L(aw, -0.08, sh + 0.03, -0.14, sh + 0.2, -0.05, sh + 0.26); L(aw, 0.08, sh + 0.03, 0.15, sh + 0.2, 0.22, sh + 0.2); ax = 0.2; ay = sh + 0.16; }
  else if (pose === 'reach') { L(aw, 0.08, sh + 0.03, 0.24, sh + 0.08, 0.36, sh + 0.06); L(aw, -0.06, sh + 0.04, 0.12, sh + 0.14, 0.26, sh + 0.16); ax = 0.36; ay = sh + 0.06; }
  else if (pose === 'draw') { L(aw, 0.08, sh + 0.03, 0.24, sh + 0.02, 0.4, sh + 0.0); L(aw, 0.0, sh + 0.05, 0.12, sh + 0.06, 0.06, sh + 0.04); ax = 0.4; ay = sh; }
  else if (pose === 'bow') { L(aw, 0.08, sh + 0.04, 0.13, sh + 0.24, 0.16, sh + 0.4); }
  else if (f.prop === 'letter') { L(aw, 0.08, sh + 0.04, 0.15, sh + 0.17, 0.22, sh + 0.13); ax = 0.23; ay = sh + 0.11; }
  else L(aw, 0.1, sh + 0.03, 0.15, sh + 0.2, ax, ay);
  const lw = 0.032;
  switch (f.prop) {
    case 'sword': L(lw, ax, ay, ax + 0.05, -0.02); L(lw, ax - 0.06, ay + 0.07, ax + 0.06, ay + 0.06); break;
    case 'staff': if (pose === 'raise') { L(lw, ax, ay + 0.5, ax, ay - 0.22); out.px = ax; out.py = ay - 0.24; } else { L(lw, ax + 0.02, 0, ax + 0.02, sh - 0.42); out.px = ax + 0.02; out.py = sh - 0.44; } break;
    case 'spear': L(0.025, ax + 0.02, 0, ax + 0.02, sh - 0.5); if (!rimPass) P([ax - 0.01, sh - 0.5, ax + 0.02, sh - 0.62, ax + 0.05, sh - 0.5]); break;
    case 'bow': if (rimPass) break; g.lineWidth = 0.03; g.beginPath(); g.arc(ax - 0.22, ay, 0.34, -1.05, 1.05); g.stroke(); { const a = 1.05; L(0.01, ax - 0.22 + Math.cos(-a) * 0.34, ay + Math.sin(-a) * 0.34, pose === 'draw' ? 0.06 : ax - 0.06, ay, ax - 0.22 + Math.cos(a) * 0.34, ay + Math.sin(a) * 0.34); } break;
    case 'hammer': L(0.04, ax, ay, -0.06, sh - 0.25); if (!rimPass) P([-0.15, sh - 0.3, 0.03, sh - 0.3, 0.03, sh - 0.18, -0.15, sh - 0.18]); break;
    case 'crook': if (rimPass) break; L(0.045, ax + 0.06, 0, ax + 0.06, sh - 0.68); g.lineWidth = 0.045; g.beginPath(); g.arc(ax + 0.15, sh - 0.68, 0.09, Math.PI, Math.PI * 2.1); g.stroke(); break;
    case 'broom': L(0.03, ax - 0.12, ay - 0.25, ax + 0.12, -0.05); if (!rimPass) P([ax + 0.05, -0.08, ax + 0.18, -0.08, ax + 0.26, 0, ax + 0.02, 0]); break;
    case 'lantern': L(0.015, ax, ay, ax, ay + 0.06); if (!rimPass) P([ax - 0.035, ay + 0.06, ax + 0.035, ay + 0.06, ax + 0.03, ay + 0.14, ax - 0.03, ay + 0.14]); out.px = ax; out.py = ay + 0.1; break;
    case 'torch': L(0.035, ax, ay + 0.06, ax + 0.04, ay - 0.3); out.px = ax + 0.04; out.py = ay - 0.34; break;
    case 'letter': out.px = ax; out.py = ay; break;
    case 'bag': P([-0.16, -0.5, -0.02, -0.5, -0.02, -0.32, -0.16, -0.34]); L(0.02, -0.1, sh, 0.08, -0.5); break;
    case 'bucket': if (!rimPass) P([ax - 0.06, ay, ax + 0.06, ay, ax + 0.05, ay + 0.12, ax - 0.05, ay + 0.12]); break;
    default: break;
  }
  if (f.shield) P([0.06, sh + 0.04, 0.3, sh + 0.04, 0.29, sh + 0.46, 0.18, sh + 0.56, 0.07, sh + 0.46]);
  if (pose === 'raise' || pose === 'open' || pose === 'reach') { out.px = isNaN(out.px) ? ax : out.px; out.py = isNaN(out.py) ? ay : out.py; }
  out.hx = hx; out.hy = hy;
  return out;
}
/** Silhouette mit Randlicht, Maske, Augen, Schleier und Licht am Gegenstand */
function figure(s: S, f: Fig): void {
  const g = s.g, sx = f.h * (f.wide ?? 1) * (f.face ?? 1);
  const draw = (fill: string, ox: number, oy: number, rim = false): FigPts => {
    g.save(); g.translate(f.x + ox, f.y + oy); g.scale(sx, f.h); g.fillStyle = fill; g.strokeStyle = fill; g.lineCap = 'round'; g.lineJoin = 'round';
    const p = figShape(g, f, rim); g.restore(); return p;
  };
  if (f.veil) {
    const hx = f.x + 0.01 * sx, hy = f.y - 0.95 * f.h;
    g.save(); g.globalCompositeOperation = 'lighter';
    const gr = g.createLinearGradient(0, hy, 0, f.y); gr.addColorStop(0, rgba(f.veil, 0.5)); gr.addColorStop(1, rgba(f.veil, 0.08));
    g.fillStyle = gr; g.beginPath(); g.moveTo(hx, hy - f.h * 0.06); g.quadraticCurveTo(hx - f.h * 0.5, f.y - f.h * 0.3, hx - f.h * 0.55, f.y); g.lineTo(hx + f.h * 0.55, f.y); g.quadraticCurveTo(hx + f.h * 0.5, f.y - f.h * 0.3, hx, hy - f.h * 0.06); g.fill();
    g.restore();
    glow(s, hx, f.y - f.h * 0.5, f.h * 0.7, f.veil, 0.18, 1.3);
  }
  const lx = f.lx ?? 1, col = f.col ?? '#0b0a0f';
  if (f.rim) { const o = Math.max(1, s.u); g.save(); g.globalAlpha = 0.8; draw(f.rim, lx * o, 0, true); g.globalAlpha = 0.45; draw(f.rim, lx * o * 0.5, -o, true); g.restore(); }
  // Körper mehrfach leicht versetzt: deckt die weichen Kanten ab, damit das Randlicht nur auf der Lichtseite bleibt
  draw(col, -lx * 0.6, 0.6); draw(col, -lx * 0.6, 0);
  const p = draw(col, 0, 0);
  const X = (ux: number): number => f.x + ux * sx, Y = (uy: number): number => f.y + uy * f.h;
  if (f.greyArm) { g.save(); g.translate(f.x, f.y); g.scale(sx, f.h); g.strokeStyle = f.greyArm; g.lineCap = 'round'; g.lineWidth = 0.045; g.beginPath(); g.moveTo(0.1, -0.77); g.lineTo(0.24, -0.78); g.lineTo(0.4, -0.8); g.stroke(); g.restore(); }
  if (f.mask) {
    const mx = X(p.hx + 0.02), my = Y(p.hy);
    glow(s, mx, my, f.h * 0.14, '#b8ccff', 0.35);
    g.fillStyle = '#d6e0f4'; g.beginPath(); g.ellipse(mx, my, Math.max(1, f.h * 0.05), Math.max(1, f.h * 0.065), 0, 0, TAU); g.fill();
    line(s, '#2a2838', Math.max(0.7, s.u * 0.6), mx - f.h * 0.01, my - f.h * 0.06, mx + f.h * 0.01, my - f.h * 0.01, mx - f.h * 0.005, my + f.h * 0.05);
    rect(s, mx - f.h * 0.03, my - f.h * 0.015, Math.max(1, f.h * 0.018), Math.max(1, f.h * 0.012), '#1a1828');
    rect(s, mx + f.h * 0.012, my - f.h * 0.015, Math.max(1, f.h * 0.018), Math.max(1, f.h * 0.012), '#1a1828');
  }
  if (f.eyes) { const ex = X(p.hx + 0.04), ey = Y(p.hy); glow(s, ex, ey, f.h * 0.06, f.eyes, 0.6); rect(s, ex - f.h * 0.03, ey, Math.max(1, f.h * 0.06), Math.max(1, s.u * 0.7), f.eyes); }
  if (!isNaN(p.px)) {
    const lx = X(p.px), ly = Y(p.py);
    const col = f.lit ?? (f.prop === 'lantern' || f.prop === 'torch' ? '#ffa040' : f.prop === 'letter' ? '#ffe2a8' : '#bfe0ff');
    if (f.prop === 'torch') flame(s, lx, ly, Math.max(0.6, f.h / (40 * s.u)), '#ffd27a', col);
    else if (f.lit || f.prop === 'lantern' || f.prop === 'letter' || f.prop === 'staff') {
      glow(s, lx, ly, f.h * 0.5, col, 0.3); glow(s, lx, ly, f.h * 0.12, '#ffffff', 0.4);
      rect(s, Math.floor(lx), Math.floor(ly), Math.max(1, s.u), Math.max(1, s.u), '#fff6e0');
    }
  }
}

// ───────────────────────────── Nachbearbeitung ─────────────────────────────

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
interface Finish { smear?: number; grain?: number; levels?: number; alpha?: boolean; tex?: number; }
/**
 * Pinselstruktur (gewellte Streifen), Pinselstriche (Farbe des Startpunkts kurz verwischt, Kanten bleiben),
 * Körnung und geordnetes Dithering auf feste Farbstufen.
 */
function finish(s: S, o: Finish = {}): void {
  const { g, w, h, r } = s;
  const im = g.getImageData(0, 0, w, h), d = im.data;
  const n1 = noise(r), n2 = noise(r), off = r() * 50, nn = noise2(r);
  const tex = o.tex ?? 0.2, sc = 240 / w;
  // Pinselflecken: anisotropes Rauschen (breite, flache Tupfer), leicht farbig verschoben
  if (tex > 0) for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const j = (y * w + x) * 4;
    if (o.alpha && d[j + 3] === 0) continue;
    const X = x * sc, Y = y * sc;
    const v = nn(X * 0.09, Y * 0.3) * 0.6 + nn(X * 0.25 + 17, Y * 0.7 + 5) * 0.4 - 0.5;
    const k = 1 + v * tex;
    d[j] *= k; d[j + 1] *= k; d[j + 2] *= 1 + v * tex * 1.25;
  }
  const cnt = Math.floor(w * h * (o.smear ?? 0.42));
  for (let i = 0; i < cnt; i++) {
    const x0 = Math.floor(r() * w), y0 = Math.floor(r() * h), i0 = (y0 * w + x0) * 4;
    if (o.alpha && d[i0 + 3] < 250) continue;
    const cr = d[i0], cg = d[i0 + 1], cb = d[i0 + 2];
    const an = (n1((x0 * 0.05 + y0 * 0.08) * sc + off) - 0.5) * 2.4 + (n2((y0 * 0.04 - x0 * 0.02) * sc) - 0.5) * 1.2;
    const dx = Math.cos(an), dy = Math.sin(an) * 0.7, len = 3 + Math.floor(r() * 7);
    for (let k = 1; k <= len; k++) {
      const x = Math.round(x0 + dx * k), y = Math.round(y0 + dy * k);
      if (x < 0 || y < 0 || x >= w || y >= h) break;
      const j = (y * w + x) * 4;
      if (Math.abs(d[j] - cr) + Math.abs(d[j + 1] - cg) + Math.abs(d[j + 2] - cb) > 80) break;
      const t = 0.6 * (1 - k / (len + 1));
      d[j] += (cr - d[j]) * t; d[j + 1] += (cg - d[j + 1]) * t; d[j + 2] += (cb - d[j + 2]) * t;
    }
  }
  const lv = o.levels ?? 22, st = 255 / (lv - 1), gr = o.grain ?? 8, inv = 1 / st;
  // Körnung aus einer Tafel (64×64), Dithering nach Bayer 4×4
  const grain = new Float32Array(4096);
  for (let i = 0; i < 4096; i++) grain[i] = (r() - 0.5) * gr;
  const bay = new Float32Array(16);
  for (let i = 0; i < 16; i++) bay[i] = (BAYER[i] / 16 - 0.47) * st;
  for (let y = 0; y < h; y++) {
    const gy = (y & 63) << 6, by = (y & 3) << 2;
    for (let x = 0; x < w; x++) {
      const j = (y * w + x) << 2;
      if (o.alpha && d[j + 3] === 0) continue;
      const b = bay[by + (x & 3)], nz = grain[gy + (x & 63)];
      d[j] = Math.round((d[j] + b + nz) * inv) * st;
      d[j + 1] = Math.round((d[j + 1] + b + nz) * inv) * st;
      d[j + 2] = Math.round((d[j + 2] + b + nz * 1.1) * inv) * st;
    }
  }
  g.putImageData(im, 0, 0);
}

// ───────────────────────────── Bausteine für Szenen ─────────────────────────────

const NIGHT: [number, string][] = [[0, '#06050b'], [0.45, '#131322'], [0.78, '#272534'], [1, '#34303a']];
const C = {
  moonRim: '#9aa8c8', ink: '#0b0a0f', ink2: '#121018', warm: '#ffb050', win: '#ffc464', ash: '#b4aeaa', cold: '#8ea2c8', ember: '#ff7a2a',
};

/** Grauhafen von ferne: Küste, Meer mit Mondglanz, Stadt auf der Klippe, Leuchtturm */
function harbour(s: S, mx: number, o: { sea?: Sea; townX?: number; lighthouse?: boolean; boats?: number; silver?: boolean } = {}): Float32Array {
  const { w, h, u } = s;
  ridge(s, { y: 0.6, amp: 0.07, freq: 3, top: '#23222e', bot: '#1b1a24', rim: C.moonRim, lx: mx, rimA: 0.25 });
  fog(s, 0.6, 0.035, '#454a5c', 0.35, 10);
  sea(s, 0.62, o.sea ?? { top: '#1a1c28', bot: '#06070b', glint: o.silver ? '#e8eeff' : '#c2cae0', gx: mx, gw: 0.07 });
  const tx = o.townX ?? 0.56;
  const hs = ridge(s, { y: 0.76, amp: 0.04, freq: 2, top: '#121016', bot: '#08070a', rim: C.moonRim, lx: mx, rimA: 0.45, tex: 1, shape: (t) => (t < tx ? -1 : 0.05 + Math.min(1, (t - tx) * 14) * 0.08 + (t - tx) * 0.22) });
  town(s, { x0: tx + 0.05, x1: 1.02, base: onRidge(s, hs, -0.04), hMin: 0.03, hMax: 0.05, wMin: 5, wMax: 9, col: '#17151d', roof: '#0c0b10', rim: C.moonRim, lx: mx, win: 0.25, tower: 0.1, smoke: '#3a3842' });
  town(s, { x0: tx + 0.03, x1: 1.02, base: onRidge(s, hs, 0.012), hMin: 0.035, hMax: 0.07, wMin: 6, wMax: 11, col: '#121017', roof: '#09080c', rim: C.moonRim, lx: mx, win: 0.35, tower: 0.12, smoke: '#3a3842' });
  if (o.lighthouse !== false) {
    const lx0 = (tx + 0.02) * w, lb = hs[Math.floor(tx * w + 4 * u)];
    roundTower(s, lx0, lb, 5 * u, h * 0.17, '#4a4652', '#141218', 'cone', mx > tx ? 1 : -1);
    rays(s, lx0, lb - h * 0.16, Math.PI * 1.02, 0.12, w * 0.4, 3, '#ffd590', 0.12);
    glow(s, lx0, lb - h * 0.16, 10 * u, '#ffc670', 0.5);
    lamp(s, lx0, lb - h * 0.16, '#fff0c0', 1, 6);
  }
  for (let i = 0; i < (o.boats ?? 2); i++) boat(s, rr(s, 0.1, tx - 0.05) * w, h * rr(s, 0.7, 0.82), rr(s, 9, 13) * u, '#0a0a10', true);
  return hs;
}

/** Ersatzbild und Grundlage: Mond über Landschaft mit Nebel und Asche */
function fallbackScene(s: S): void {
  const { w, h, u } = s;
  const mx = rr(s, 0.25, 0.75);
  sky(s, NIGHT); stars(s, 60, 0.6, 0.7);
  moon(s, mx * w, h * rr(s, 0.22, 0.32), h * 0.14, { cracks: 4, ash: 0.8, seed: Math.floor(s.r() * 1e6) });
  clouds(s, 0.4, 0.55, '#1a1824', 0.45, 5, C.cold, mx);
  ridge(s, { y: 0.62, amp: 0.14, freq: 3, sharp: true, top: '#2a2a38', bot: '#1c1b26', rim: C.moonRim, lx: mx, rimA: 0.4, tex: 0.4 });
  fog(s, 0.64, 0.05, '#4a4e60', 0.4);
  const hs = ridge(s, { y: 0.78, amp: 0.1, freq: 2.5, top: '#15131b', bot: '#0b0a0e', rim: C.moonRim, lx: mx, rimA: 0.4, tex: 0.7 });
  pines(s, 0, 0.3, onRidge(s, hs, 0.01), 0.06, 0.12, '#0c0b10', 0.8, C.moonRim);
  town(s, { x0: 0.6, x1: 0.78, base: onRidge(s, hs, 0.01), hMin: 0.03, hMax: 0.05, col: '#0f0d14', rim: C.moonRim, lx: mx, win: 0.35 });
  figure(s, { x: w * 0.45, y: hs[Math.floor(w * 0.45)] + u, h: h * 0.12, rim: C.moonRim, lx: mx > 0.45 ? 1 : -1, prop: 'sword', cape: 0.5 });
  ash(s, 140); vignette(s, 0.75);
}

// ───────────────────────────── Die Bilder ─────────────────────────────

const SCENES: Record<string, Paint> = {
  /** Selume stirbt: der graue, gesprungene Mond über Grauhafen, Asche rieselt */
  ch1_ashfall: (s) => {
    const { w, h } = s; const mx = 0.33;
    sky(s, NIGHT); stars(s, 80, 0.55, 0.8);
    moon(s, w * mx, h * 0.27, h * 0.18, { cracks: 4, ash: 1.4, seed: 11 });
    clouds(s, 0.44, 0.58, '#1b1a26', 0.5, 6, C.cold, mx);
    harbour(s, mx, { townX: 0.55 });
    ash(s, 150, C.ash, 0.8, 0, 1); ash(s, 30, '#d8d2cc', 0.9, 0.5, 1);
    vignette(s, 0.7);
  },
  /** Tote stehen auf; die Silberne Wacht hält die Mauer */
  ch1_moon: (s) => {
    const { w, h, u } = s; const mx = 0.36;
    sky(s, [[0, '#07060b'], [0.5, '#17161f'], [1, '#2c2832']]); stars(s, 60, 0.45, 0.6);
    moon(s, w * mx, h * 0.2, h * 0.12, { cracks: 3, ash: 1.2, seed: 12 });
    clouds(s, 0.3, 0.42, '#1c1a24', 0.4, 4, C.cold, mx);
    ridge(s, { y: 0.56, amp: 0.1, freq: 3, top: '#26242e', bot: '#1e1c24', rim: C.moonRim, lx: mx, rimA: 0.25 });
    fog(s, 0.58, 0.05, '#44444f', 0.45);
    // Stadtmauer rechts mit Fackeln und Wachen
    const wt = h * 0.4, wb = h * 0.66;
    wall(s, w * 0.64, w * 1.02, wt, wb, '#3e3c46', '#141218', 3);
    roundTower(s, w * 0.68, wb, 16 * u, h * 0.36, '#4a4852', '#121016', 'crenel', -1);
    roundTower(s, w * 0.95, wb, 18 * u, h * 0.42, '#4a4852', '#121016', 'cone', -1);
    for (const [fx, sp] of [[0.75, 1], [0.82, 0], [0.89, 1]] as const) {
      flame(s, w * fx, wt - 5 * u, 1);
      if (sp) figure(s, { x: w * fx + 6 * u, y: wt - 3 * u, h: h * 0.085, col: '#0c0b10', rim: '#ffa860', lx: -1, prop: 'spear', cape: 0.2, face: -1 });
    }
    glow(s, w * 0.82, wb, w * 0.2, '#ff9040', 0.12, 0.4);
    // Friedhof im Bodennebel
    const hs = ridge(s, { y: 0.74, amp: 0.04, freq: 2, top: '#24222a', bot: '#0e0d10', rim: '#a8a8b4', lx: mx, rimA: 0.35, tex: 0.8 });
    for (let i = 0; i < 18; i++) { const t = rr(s, 0.12, 0.66); grave(s, t * w, hs[Math.floor(t * w)] + rr(s, 1, 4) * u, rr(s, 4, 8) * u, '#16141a', '#9a96a0', s.r() < 0.4); }
    fog(s, 0.74, 0.03, '#6a6a7a', 0.35, 10);
    // Die Aufgestandenen
    for (const [fx, sz, pose, f] of [[0.33, 0.15, 'reach', 1], [0.42, 0.12, 'bow', 1], [0.5, 0.14, 'reach', 1], [0.25, 0.11, 'bow', 1], [0.58, 0.1, 'bow', 1], [0.46, 0.09, 'bow', -1]] as const) {
      const by = hs[Math.floor(fx * w)] + 2 * u;
      figure(s, { x: fx * w, y: by, h: h * sz, col: '#121116', rim: '#a8b4d0', lx: -1, pose, cape: 0.15, face: f });
      blob(s, fx * w, by, 8 * u, 1.5 * u, '#9a96a0', 0.45);
    }
    // Vordergrund: Grabhügel, Kreuze, eine Laterne am Pfahl
    poly(s, [0, h, 0, h * 0.8, w * 0.12, h * 0.82, w * 0.3, h * 0.88, w * 0.48, h * 0.92, w * 0.62, h], vgrad(s, h * 0.8, h, [[0, '#121014'], [1, '#060507']]));
    for (let i = 0; i < 30; i++) { const x = rr(s, 0, 0.5) * w, y = h * rr(s, 0.84, 1); blob(s, x, y, rr(s, 4, 10) * u, rr(s, 1, 2) * u, '#7a7680', 0.3); }
    deadTree(s, w * 0.06, h * 0.84, h * 0.32, -Math.PI / 2 - 0.12, 4 * u, '#060508', 7);
    grave(s, w * 0.2, h * 0.9, 20 * u, '#08070a', '#a8a4ac', true);
    grave(s, w * 0.33, h * 0.95, 14 * u, '#08070a', '#a8a4ac', false);
    const lx = w * 0.44, ly = h * 0.78;
    line(s, '#08070a', Math.max(1, u * 1.2), lx, h * 0.95, lx, ly - 4 * u); line(s, '#08070a', Math.max(1, u), lx, ly - 4 * u, lx + 4 * u, ly - 4 * u);
    rect(s, lx + 3 * u, ly - 3 * u, 3 * u, 4 * u, '#1a1410');
    glow(s, lx + 4.5 * u, ly - u, 30 * u, '#ffa040', 0.25); lamp(s, lx + 4 * u, ly - 2 * u, '#ffe0a0', 1, 6);
    blob(s, lx + 4 * u, h * 0.93, 30 * u, 5 * u, '#ffa040', 0.15, 'lighter');
    ash(s, 180); vignette(s, 0.72);
  },
  /** Vision: Steg aus Licht über dem Nichts, Morvath mit der Maske aus Mondglas */
  ch1_vision: (s) => {
    const { w, h, u } = s;
    sky(s, [[0, '#04040a'], [0.5, '#0c1024'], [1, '#05060c']]);
    for (let i = 0; i < 10; i++) blob(s, rr(s, 0, 1) * w, rr(s, 0.1, 0.9) * h, rr(s, 0.1, 0.3) * w, rr(s, 0.05, 0.14) * h, s.r() < 0.5 ? '#2a3a7a' : '#4a2a6a', 0.14, 'lighter');
    stars(s, 160, 1, 0.9);
    moon(s, w * 0.5, h * 0.34, h * 0.3, { cracks: 5, halo: 1.3, core: '#d8e6ff', seed: 13, shade: 0.4 });
    walkway(s, w * 0.5, h * 1.02, w * 0.42, w * 0.5, h * 0.66, w * 0.035, '#a8ccff', 0.28);
    glow(s, w * 0.5, h * 0.95, w * 0.25, '#7aa8ff', 0.12, 0.3);
    sparks(s, 60, w * 0.5, h * 0.8, w * 0.3, h * 0.2, '#bcd4ff', 0.6);
    figure(s, { x: w * 0.5, y: h * 0.665, h: h * 0.2, col: '#07070c', rim: '#c8d8ff', lx: -1, robe: true, cape: 0.15, mask: true, face: -1 });
    figure(s, { x: w * 0.41, y: h * 1.06, h: h * 0.56, col: '#050508', rim: '#8eaee8', lx: 1, cape: 0.7, prop: 'sword', face: 1 });
    glow(s, w * 0.41 + h * 0.56 * 0.17, h * 1.06 - h * 0.56 * 0.5, 10 * u, '#bcd4ff', 0.45);
    vignette(s, 0.85);
  },
  /** Mirela singt das Glockenlied rückwärts; das Meer weicht, ein Tor im Fels öffnet sich */
  ch1_seagate: (s) => {
    const { g, w, h, u } = s; const mx = 0.78;
    sky(s, [[0, '#06070d'], [0.5, '#141a26'], [1, '#26303a']], 0.5); stars(s, 50, 0.3, 0.6);
    moon(s, w * mx, h * 0.14, h * 0.09, { cracks: 3, seed: 14 });
    clouds(s, 0.18, 0.32, '#151a24', 0.5, 5, C.cold, mx);
    // Klippe hinten mit Tor
    ridge(s, { y: 0.32, amp: 0.1, freq: 2.5, top: '#1e2028', bot: '#121318', rim: C.moonRim, lx: mx, rimA: 0.4, tex: 1.2, shape: (t) => -0.25 * Math.abs(t - 0.5) });
    const gx = w * 0.5, gb = h * 0.56, gw = w * 0.11, gh = h * 0.16;
    glow(s, gx, gb - gh * 0.5, w * 0.25, '#ffcf8a', 0.25);
    arch(s, gx, gb, gw, gh, 4 * u, '#2a2a30');
    g.fillStyle = vgrad(s, gb - gh * 1.4, gb, [[0, '#ffe2a8'], [1, '#c87a3a']]); g.beginPath(); g.moveTo(gx - gw / 2, gb); g.lineTo(gx - gw / 2, gb - gh); g.arc(gx, gb - gh, gw / 2, Math.PI, 0); g.lineTo(gx + gw / 2, gb); g.fill();
    for (let i = 0; i < 6; i++) rect(s, gx - gw / 2 + i * u, gb - (6 - i) * 2 * u, gw - i * 2 * u, Math.max(1, u), rgba('#5a3a20', 0.8));
    rays(s, gx, gb - gh * 0.6, Math.PI / 2, 0.8, h * 0.5, 7, '#ffd9a0', 0.12);
    // Meeresboden-Gasse
    poly(s, [w * 0.44, gb, w * 0.56, gb, w * 0.86, h, w * 0.14, h], vgrad(s, gb, h, [[0, '#3a3430'], [1, '#14110f']]));
    for (let i = 0; i < 40; i++) { const t = s.r(), y = gb + t * t * (h - gb), half = (0.06 + 0.36 * t * t) * w; rect(s, w * 0.5 + (s.r() - 0.5) * half * 2, y, rr(s, 1, 4) * u * (0.5 + t), Math.max(1, u * 0.6), rgba(s.r() < 0.5 ? '#000000' : '#8a8a9a', 0.3)); }
    // Wasserwände
    for (const side of [-1, 1]) {
      const pts: number[] = [], inner: number[] = [];
      for (let i = 0; i <= 12; i++) { const t = i / 12, y = gb - h * 0.02 + t * (h - gb + h * 0.04); const x = w * 0.5 + side * (w * 0.06 + t * t * w * 0.34); const top = h * (0.4 - t * 0.3) + Math.sin(i * 1.7) * 2 * u; pts.push(x, y); inner.push(x, top); }
      const poly2: number[] = [side < 0 ? -1 : w + 1, 0.18 * h];
      for (let i = 12; i >= 0; i--) poly2.push(inner[i * 2], inner[i * 2 + 1]);
      for (let i = 0; i <= 12; i++) poly2.push(pts[i * 2], pts[i * 2 + 1]);
      poly2.push(side < 0 ? -1 : w + 1, h + 1);
      poly(s, poly2, vgrad(s, h * 0.15, h, [[0, '#2c4a58'], [0.35, '#12262e'], [1, '#050c10']]));
      for (let i = 0; i < 60; i++) { const k = Math.floor(s.r() * 12), t = s.r(); const x = pts[k * 2] + side * rr(s, 0, 8) * u, y0 = inner[k * 2 + 1] + t * (pts[k * 2 + 1] - inner[k * 2 + 1]); line(s, rgba('#9ad0e0', 0.12), Math.max(1, u * 0.6), x, y0, x + side * u, y0 + rr(s, 4, 14) * u); }
      g.save(); g.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 12; i++) blob(s, inner[i * 2], inner[i * 2 + 1], 6 * u, 2.5 * u, '#cfe8f0', 0.3);
      g.restore();
      sparks(s, 50, (w * 0.5 + side * w * 0.2), h * 0.25, w * 0.15, h * 0.1, '#d0e8f0', 0.5);
    }
    // Felsen im Vordergrund mit Mirela und Taren
    poly(s, [0, h, 0, h * 0.84, w * 0.12, h * 0.8, w * 0.3, h * 0.86, w * 0.36, h], '#07080b');
    figure(s, { x: w * 0.17, y: h * 0.82, h: h * 0.34, col: '#07080b', rim: '#bfe0ff', lx: 1, pose: 'raise', hood: true, cape: 0.8, robe: true, lit: '#c8e6ff' });
    figure(s, { x: w * 0.27, y: h * 0.86, h: h * 0.3, col: '#07080b', rim: '#ffcf8a', lx: 1, prop: 'sword', cape: 0.6 });
    g.save(); g.globalCompositeOperation = 'lighter'; g.strokeStyle = rgba('#c8e6ff', 0.25); g.lineWidth = Math.max(1, u * 0.7);
    for (let i = 1; i < 5; i++) { g.beginPath(); g.arc(w * 0.17, h * 0.6, i * 9 * u, -0.9, 0.1); g.stroke(); }
    g.restore();
    vignette(s, 0.7);
  },
  /** Die Glocke unter dem Meer ist verstummt */
  ch1_bell: (s) => {
    const { g, w, h, u } = s;
    sky(s, [[0, '#1c4a58'], [0.35, '#0e2a34'], [0.75, '#071419'], [1, '#030809']]);
    glow(s, w * 0.62, -h * 0.05, w * 0.3, '#bfe8f0', 0.35, 0.4);
    for (let i = 0; i < 26; i++) { const y = rr(s, 0, 0.08) * h, x = s.r() * w; line(s, rgba('#cdf0f8', 0.3), Math.max(1, u * 0.6), x, y, x + rr(s, 4, 14) * u, y + rr(s, -1, 1) * u); }
    rays(s, w * 0.62, -h * 0.1, Math.PI / 2 + 0.05, 0.9, h * 1.1, 9, '#9ad8e4', 0.12);
    // versunkene Abtei
    for (const [ax, ah, aw] of [[0.12, 0.42, 0.1], [0.24, 0.36, 0.08], [0.82, 0.46, 0.12], [0.94, 0.38, 0.08]] as const) { arch(s, ax * w, h * 0.86, aw * w, ah * h, 4 * u, '#0a1c22'); }
    column(s, w * 0.36, h * 0.84, 6 * u, h * 0.3, '#0c2026', true); column(s, w * 0.7, h * 0.84, 7 * u, h * 0.4, '#0c2026', true);
    fog(s, 0.72, 0.1, '#1a4048', 0.4);
    const hs = ridge(s, { y: 0.86, amp: 0.05, freq: 3, top: '#1e2e2c', bot: '#070c0c', rim: '#6ab0b8', lx: 0.62, rimA: 0.35, tex: 1 });
    // die Glocke
    const bx = w * 0.5, by = hs[Math.floor(w * 0.5)] - h * 0.13;
    glow(s, bx, by, h * 0.35, '#4aa0b0', 0.12);
    bellShape(s, bx, by, h * 0.42, 0.42, '#5a6a58', '#0c1614');
    for (let i = 0; i < 12; i++) blob(s, bx + rr(s, -0.12, 0.12) * h, by + rr(s, -0.12, 0.08) * h, rr(s, 2, 5) * u, rr(s, 1, 3) * u, '#3a7a6a', 0.35);
    blob(s, bx, by, h * 0.25, h * 0.2, '#0e2a34', 0.35);
    for (let i = 0; i < 9; i++) { const x = bx + rr(s, -0.2, 0.2) * h, y = by + rr(s, -0.12, 0.12) * h; line(s, rgba('#3a6a50', 0.7), Math.max(1, u * 0.8), x, y, x + rr(s, -2, 2) * u, y - rr(s, 4, 10) * u); }
    for (let i = 0; i < 18; i++) { const x = rr(s, 0, 1) * w, b = hs[Math.floor(x)] + u; line(s, rgba('#0e2620', 0.9), Math.max(1, u), x, b, x + rr(s, -3, 3) * u, b - rr(s, 6, 20) * u); }
    g.strokeStyle = rgba('#cdf0f8', 0.5); g.lineWidth = Math.max(0.7, u * 0.6);
    for (let i = 0; i < 14; i++) { g.beginPath(); g.arc(bx + rr(s, -0.15, 0.3) * w, rr(s, 0.1, 0.6) * h, rr(s, 0.6, 1.8) * u, 0, TAU); g.stroke(); }
    sparks(s, 80, w * 0.5, h * 0.5, w * 0.5, h * 0.45, '#9ad8e4', 0.4);
    vignette(s, 0.8);
  },
  /** Der Mond bleibt grau; über den Bergen im Osten fällt die Asche dichter */
  ch1_dawn: (s) => {
    const { g, w, h, u } = s;
    sky(s, [[0, '#14161f'], [0.35, '#3a3442'], [0.55, '#8a5a52'], [0.68, '#d8885a'], [0.75, '#f0b070']], 0.8);
    glow(s, w * 0.72, h * 0.66, w * 0.4, '#ffb070', 0.35, 0.35);
    moon(s, w * 0.2, h * 0.18, h * 0.08, { tone: 'pale', halo: 0.4, cracks: 1, seed: 15, shade: 0.3 });
    // Aschewolke über den Bergen
    clouds(s, 0.12, 0.32, '#2a2228', 0.7, 6, '#e0906a', 0.75);
    for (let i = 0; i < 160; i++) { const x = rr(s, 0.4, 1.05) * w, y0 = h * rr(s, 0.2, 0.3), L = h * rr(s, 0.15, 0.45); g.strokeStyle = vgrad(s, y0, y0 + L, [[0, 'rgba(36,28,34,0.3)'], [1, 'rgba(36,28,34,0)']]); g.lineWidth = Math.max(1, u * rr(s, 0.6, 2)); g.beginPath(); g.moveTo(x, y0); g.lineTo(x - L * 0.15, y0 + L); g.stroke(); }
    ridge(s, { y: 0.66, amp: 0.26, freq: 3.5, sharp: true, top: '#4a4050', bot: '#3a3442', rim: '#ffb890', lx: 0.72, rimA: 0.55, snow: 0.47, snowCol: '#c8b4b8', tex: 0.8, shape: (t) => bump(t, 0.75, 0.35) * 0.08 });
    fog(s, 0.67, 0.05, '#c88a70', 0.35);
    const mid = ridge(s, { y: 0.76, amp: 0.08, freq: 2.5, top: '#2a2430', bot: '#1c1820', rim: '#e8a070', lx: 0.72, rimA: 0.35, tex: 0.6 });
    pines(s, 0, 0.4, onRidge(s, mid, 0.01), 0.03, 0.07, '#17131a', 1.2);
    // Straße zum Pass
    g.strokeStyle = rgba('#8a7068', 0.5); g.lineWidth = Math.max(1, u * 1.5); g.beginPath(); g.moveTo(w * 0.3, h); g.bezierCurveTo(w * 0.5, h * 0.9, w * 0.4, h * 0.82, w * 0.62, h * 0.76); g.stroke();
    const fg = ridge(s, { y: 0.9, amp: 0.06, freq: 2, top: '#120f14', bot: '#060507', rim: '#ffb080', lx: 0.72, rimA: 0.5, tex: 0.8, shape: (t) => bump(t, 0.3, 0.3) * 0.05 });
    for (let i = 0; i < 50; i++) { const x = s.r() * w, b = fg[Math.floor(x)]; line(s, rgba('#0a080b', 1), Math.max(0.7, u * 0.6), x, b + u, x + rr(s, -2, 2) * u, b - rr(s, 2, 5) * u); }
    const bx = Math.floor(w * 0.3);
    figure(s, { x: bx, y: fg[bx] + u, h: h * 0.16, rim: '#ffc090', lx: 1, prop: 'sword', cape: 0.6 });
    figure(s, { x: bx + 8 * u, y: fg[bx + Math.floor(8 * u)] + u, h: h * 0.15, rim: '#ffc090', lx: 1, prop: 'staff', hood: true, robe: true, cape: 0.7, lit: '#c8e6ff' });
    ash(s, 220, '#5a5058', 0.7, 0, 0.7); ash(s, 60, '#c8b8b0', 0.6, 0.3, 1);
    vignette(s, 0.6);
  },

  /** Kapitel 2: grauer Schnee über dem Gebirge, Hohenast und das Schweigende Kloster */
  ch2_title: (s) => {
    const { w, h, u } = s; const mx = 0.3;
    sky(s, [[0, '#1c1c24'], [0.5, '#3c3c46'], [1, '#5a5860']]);
    moon(s, w * mx, h * 0.18, h * 0.08, { tone: 'dead', halo: 0.6, seed: 21, cracks: 1 });
    clouds(s, 0.05, 0.3, '#34343c', 0.6, 7, '#8a8a98', mx);
    ridge(s, { y: 0.5, amp: 0.25, freq: 3, sharp: true, top: '#56566a', bot: '#3c3c48', rim: '#b8bccc', lx: mx, rimA: 0.4, snow: 0.38, snowCol: '#9a9aa4', tex: 0.4 });
    fog(s, 0.5, 0.06, '#6a6a74', 0.45);
    const crag = ridge(s, { y: 0.66, amp: 0.12, freq: 5, sharp: true, top: '#2e2e38', bot: '#24242c', rim: '#a8acbc', lx: mx, rimA: 0.5, snow: 0.44, snowCol: '#8a8a94', tex: 1, shape: (t) => bump(t, 0.8, 0.1) * 0.3 + bump(t, 0.9, 0.12) * 0.1 });
    // Kloster auf dem Felsen
    let top = h, kx = w * 0.8; for (let x = Math.floor(w * 0.72); x < w * 0.88; x++) if (crag[x] < top) { top = crag[x]; kx = x; }
    const kb = top + 4 * u;
    rect(s, kx - 13 * u, kb - 14 * u, 26 * u, 18 * u, '#3a3a46'); rect(s, kx, kb - 14 * u, 13 * u, 18 * u, '#22222a');
    poly(s, [kx - 14 * u, kb - 14 * u, kx, kb - 21 * u, kx + 14 * u, kb - 14 * u], '#1a1a22'); line(s, rgba('#b0b4c4', 0.6), Math.max(1, u * 0.7), kx, kb - 21 * u, kx - 14 * u, kb - 14 * u);
    roundTower(s, kx - 9 * u, kb - 12 * u, 6 * u, 20 * u, '#4a4a56', '#1c1c24', 'cone', -1);
    for (let i = 0; i < 3; i++) rect(s, kx - 6 * u + i * 5 * u, kb - 9 * u, Math.max(1, u), 3 * u, '#14141a');
    lamp(s, kx - 9 * u, kb - 26 * u, C.win, 1, 10);
    fog(s, 0.62, 0.05, '#7a7a84', 0.4);
    const hs = ridge(s, { y: 0.76, amp: 0.06, freq: 2, top: '#24242c', bot: '#18181e', rim: '#b0b4c4', lx: mx, rimA: 0.4, snow: 0.8, snowCol: '#8c8c96', tex: 0.6, shape: (t) => bump(t, 0.3, 0.3) * 0.08 });
    // Hohenast am Hang
    town(s, { x0: 0.12, x1: 0.5, base: onRidge(s, hs, 0.012), hMin: 0.03, hMax: 0.06, wMin: 5, wMax: 9, col: '#17161c', rim: '#a0a4b4', lx: mx, win: 0.4, steep: 1, tower: 0.1, snow: '#9a9aa4', smoke: '#5a5a62' });
    wall(s, w * 0.08, w * 0.12, h * 0.62, h * 0.8, '#3a3a44', '#16161c', 2);
    const fg = ridge(s, { y: 0.92, amp: 0.05, freq: 2, top: '#4a4a54', bot: '#2a2a32', rim: '#c8ccd8', lx: mx, rimA: 0.5, tex: 0.8 });
    pines(s, 0.55, 1.02, onRidge(s, fg, 0.01), 0.1, 0.22, '#121216', 0.6, '#9a9eb0');
    pines(s, -0.02, 0.1, onRidge(s, fg, 0.01), 0.12, 0.2, '#121216', 0.6, '#9a9eb0');
    ash(s, 260, '#8a8890', 0.8); ash(s, 40, '#b0aeb4', 0.9, 0.4, 1);
    vignette(s, 0.6);
  },
  /** Der Eisenhirte und seine Herde aus Eisenknechten */
  ch2_shepherd: (s) => {
    const { w, h, u } = s;
    sky(s, [[0, '#050407'], [0.6, '#100e14'], [1, '#1a1612']]);
    // hohes Fenster mit Mondlicht
    const wx = w * 0.62;
    poly(s, [wx - 9 * u, h * 0.32, wx - 9 * u, h * 0.12, wx, h * 0.04, wx + 9 * u, h * 0.12, wx + 9 * u, h * 0.32], '#6a7a9a');
    line(s, '#0a090c', Math.max(1, u), wx, h * 0.05, wx, h * 0.32); line(s, '#0a090c', Math.max(1, u), wx - 9 * u, h * 0.18, wx + 9 * u, h * 0.18);
    rays(s, wx, h * 0.18, Math.PI * 0.6, 0.35, h * 1.1, 8, '#9ab0d8', 0.1);
    // Säulen
    for (let i = 0; i < 5; i++) {
      const t = i / 4, sc = 1 - t * 0.6;
      for (const side of [-1, 1]) {
        const x = w * 0.5 + side * w * (0.46 - t * 0.3), cw = 14 * u * sc, top = 0, base = h * (0.98 - t * 0.28);
        rect(s, x - cw / 2, top, cw, base, mix('#1c1a20', '#0a090c', t));
        rect(s, x + (side > 0 ? -cw / 2 : cw / 2 - u), top, Math.max(1, u), base, rgba('#ff9a50', 0.3 * sc));
      }
    }
    // Glocken an Ketten
    for (let i = 0; i < 26; i++) { const x = rr(s, 0.08, 0.92) * w, len = rr(s, 0.05, 0.3) * h, sz = rr(s, 3, 7) * u; line(s, '#0c0b0e', Math.max(0.7, u * 0.5), x, 0, x, len); bellShape(s, x, len + sz * 0.6, sz, rr(s, -0.1, 0.1), '#5a4a3a', '#141010'); }
    // Boden
    poly(s, [0, h, 0, h * 0.7, w, h * 0.7, w, h], vgrad(s, h * 0.7, h, [[0, '#14110f'], [1, '#221a14']]));
    // Kohlebecken
    for (const bx of [0.18, 0.82]) { rect(s, w * bx - 4 * u, h * 0.74, 8 * u, 2 * u, '#1a1410'); line(s, '#1a1410', Math.max(1, u), w * bx, h * 0.74, w * bx, h * 0.86); flame(s, w * bx, h * 0.72, 1.6, '#ffd27a', '#ff7a2a', 1.4); sparks(s, 20, w * bx, h * 0.62, 6 * u, 10 * u, '#ffb050', 0.8); }
    // Eisenknechte in Reihen
    for (let row = 3; row >= 0; row--) {
      const y = h * (0.73 + row * 0.07), sz = h * (0.1 + row * 0.04), n = 6 + row * 2;
      for (let i = 0; i < n; i++) {
        const x = w * (0.05 + (i + 0.5) * (0.9 / n)) + rr(s, -2, 2) * u;
        if (Math.abs(x / w - 0.55) < 0.12 && row < 2) continue;
        figure(s, { x, y, h: sz, col: mix('#0c0b0e', '#1a1816', row * 0.1), rim: x < w * 0.5 ? '#8a4a24' : '#4a5a78', lx: x < w * 0.5 ? -1 : 1, pose: 'bow', helm: true, cape: 0.05, wide: 1.15 });
      }
    }
    // der Riese
    giant(s, w * 0.56, h * 0.86, h * 0.56, '#0a0909', '#9ab0d8', '#ff9a50');
    glow(s, w * 0.18, h * 0.72, w * 0.2, '#ff8a30', 0.12);
    ash(s, 80, '#8a8078', 0.5); vignette(s, 0.85);
  },
  /** Weißer Schnee, der Wagen nach Osten, Brannoc schläft; am Horizont glimmt die Narbe */
  ch2_end: (s) => {
    const { g, w, h, u } = s; const mx = 0.72;
    sky(s, [[0, '#0a0c16'], [0.45, '#1a1e30'], [0.62, '#3a2a36'], [0.7, '#6a3a30']], 0.72);
    stars(s, 70, 0.45, 0.7);
    moon(s, w * mx, h * 0.22, h * 0.1, { cracks: 3, seed: 22 });
    glow(s, w * 0.74, h * 0.66, w * 0.3, '#ff5a2a', 0.35, 0.22);
    glow(s, w * 0.74, h * 0.67, w * 0.1, '#ffb060', 0.5, 0.2);
    ridge(s, { y: 0.67, amp: 0.03, freq: 4, top: '#1a1620', bot: '#120f16', rim: '#ff8050', lx: 0.74, rimA: 0.4, shape: (t) => bump(t, 0.74, 0.08) * 0.03 });
    // Schneefeld
    poly(s, [0, h, 0, h * 0.68, w, h * 0.68, w, h], vgrad(s, h * 0.68, h, [[0, '#4a5068'], [0.5, '#7a84a0'], [1, '#a8b0c8']]));
    // Spuren
    g.strokeStyle = rgba('#3a4058', 0.6); g.lineWidth = Math.max(1, u);
    for (const o of [-1, 1]) { g.beginPath(); g.moveTo(w * 0.05 + o * 4 * u, h); g.quadraticCurveTo(w * 0.3 + o * 3 * u, h * 0.8, w * 0.62 + o * u, h * 0.69); g.stroke(); }
    // Hohenast hinten links
    town(s, { x0: 0.02, x1: 0.2, base: 0.695, hMin: 0.015, hMax: 0.03, wMin: 3, wMax: 6, col: '#2a2c3c', roof: '#16161e', win: 0.5, steep: 1, snow: '#c8d0e0', tower: 0.15 });
    // Wagen
    const wx = w * 0.42, wy = h * 0.84;
    horse(s, wx + 34 * u, wy + 3 * u, 22 * u, '#0c0c12', 1);
    line(s, '#0c0c12', Math.max(1, u), wx + 14 * u, wy - 6 * u, wx + 30 * u, wy - 9 * u);
    poly(s, [wx - 22 * u, wy - 12 * u, wx + 16 * u, wy - 12 * u, wx + 14 * u, wy - 4 * u, wx - 20 * u, wy - 4 * u], '#1a120e');
    for (let i = 0; i < 40; i++) { const x = wx + rr(s, -21, 14) * u, y = wy - 12 * u - rr(s, 0, 5) * u; line(s, rgba('#d8a858', 0.8), Math.max(0.7, u * 0.6), x, y, x + rr(s, -3, 3) * u, y - rr(s, 0, 2) * u); }
    figure(s, { x: wx - 6 * u, y: wy - 12 * u, h: h * 0.2, col: '#120c0a', rim: '#ffb060', lx: 1, pose: 'lie' });
    figure(s, { x: wx + 14 * u, y: wy - 10 * u, h: h * 0.17, col: '#0e0c10', rim: '#ffb060', lx: -1, pose: 'sit', hood: true, cape: 0.4 });
    for (const wxx of [-14, 8]) { g.strokeStyle = '#120c0a'; g.lineWidth = Math.max(1, u * 1.2); g.beginPath(); g.arc(wx + wxx * u, wy - 2 * u, 5 * u, 0, TAU); g.stroke(); line(s, '#120c0a', Math.max(0.7, u * 0.6), wx + wxx * u - 5 * u, wy - 2 * u, wx + wxx * u + 5 * u, wy - 2 * u); }
    line(s, '#120c0a', Math.max(1, u * 0.8), wx - 20 * u, wy - 12 * u, wx - 20 * u, wy - 26 * u);
    glow(s, wx - 20 * u, wy - 26 * u, 24 * u, '#ffa040', 0.35); lamp(s, wx - 20 * u, wy - 25 * u, '#ffe0a0', 1, 4);
    blob(s, wx - 20 * u, wy + 2 * u, 26 * u, 6 * u, '#ffb060', 0.18, 'lighter');
    ash(s, 260, '#f0f4ff', 0.85, 0, 1, 0.2);
    vignette(s, 0.6);
  },

  /** Lichtwacht: weiße Mauern, ein Meer aus Zelten, im Norden wächst ein Turm aus Glas */
  ch3_title: (s) => {
    const { g, w, h, u } = s; const mx = 0.18;
    sky(s, [[0, '#07070e'], [0.45, '#161a2c'], [0.7, '#2c2c40'], [1, '#3a3442']]);
    glow(s, w * 0.8, h * 0.5, w * 0.35, '#9ac8ff', 0.25, 0.8); glow(s, w * 0.8, h * 0.55, w * 0.18, '#e0d0ff', 0.2);
    stars(s, 60, 0.5, 0.6);
    moon(s, w * mx, h * 0.18, h * 0.08, { cracks: 3, seed: 31 });
    // Turm aus Glas
    const tx = w * 0.8, tb = h * 0.58;
    g.save(); g.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 7; i++) { const ox = rr(s, -5, 5) * u, th = h * rr(s, 0.25, 0.48), tw2 = rr(s, 2, 5) * u; poly(s, [tx + ox - tw2, tb, tx + ox + rr(s, -2, 2) * u, tb - th, tx + ox + tw2, tb], rgba(s.r() < 0.5 ? '#bfe0ff' : '#e0d0ff', 0.22)); }
    g.restore();
    poly(s, [tx - 4 * u, tb, tx, h * 0.08, tx + 4 * u, tb], 'rgba(220,235,255,0.55)');
    rays(s, tx, h * 0.12, -Math.PI / 2, 2.6, h * 0.25, 8, '#cfe4ff', 0.12);
    ridge(s, { y: 0.58, amp: 0.06, freq: 3, top: '#262634', bot: '#1c1c26', rim: '#a8c0e8', lx: 0.8, rimA: 0.3 });
    fog(s, 0.6, 0.04, '#5a6078', 0.4);
    // Lichtwacht auf ihrem Hügel
    const hs = ridge(s, { y: 0.72, amp: 0.03, freq: 2, top: '#24222a', bot: '#141218', rim: '#9aa6c4', lx: mx, rimA: 0.35, tex: 0.6, shape: (t) => bump(t, 0.36, 0.34) * 0.12 });
    const base = (t: number): number => hs[Math.floor(t * w)];
    const lit = '#a29ea0', dark = '#2c2a32';
    rect(s, w * 0.33, h * 0.2, 24 * u, base(0.36) - h * 0.2, vgrad(s, h * 0.2, base(0.36), [[0, lit], [1, '#55525a']])); rect(s, w * 0.33 + 12 * u, h * 0.2, 12 * u, base(0.36) - h * 0.2, 'rgba(10,10,24,0.45)');
    for (let m = 0; m < 24; m += 4) rect(s, w * 0.33 + m * u, h * 0.2 - 3 * u, 2 * u, 3 * u, lit);
    lamp(s, w * 0.33 + 6 * u, h * 0.27, C.win, 1, 7); lamp(s, w * 0.33 + 17 * u, h * 0.32, C.win, 0.8, 5);
    for (const [x0, x1, top] of [[0.08, 0.3, 0.47], [0.3, 0.46, 0.43], [0.46, 0.66, 0.48]] as const) wall(s, w * x0, w * x1, h * top, Math.max(base(x0), base(x1)) + 2 * u, mix(lit, dark, 0.15), dark, 3);
    for (const [x, th, cone, tw] of [[0.08, 0.2, 0, 12], [0.2, 0.27, 1, 14], [0.3, 0.33, 0, 12], [0.48, 0.3, 1, 15], [0.66, 0.19, 0, 12]] as const) roundTower(s, w * x, base(x) + 2 * u, tw * u, h * th, lit, dark, cone ? 'cone' : 'crenel', -1);
    for (let i = 0; i < 7; i++) lamp(s, w * rr(s, 0.1, 0.64), h * rr(s, 0.5, 0.56), C.win, 0.8, 4);
    const gx = w * 0.39, gb = base(0.39) + u;
    arch(s, gx, gb, 10 * u, 6 * u, 3 * u, '#4a4650'); rect(s, gx - 5 * u, gb - 6 * u, 10 * u, 6 * u, '#ffb060'); glow(s, gx, gb - 4 * u, 22 * u, '#ffa040', 0.4);
    flame(s, gx - 9 * u, gb - 10 * u, 0.8); flame(s, gx + 9 * u, gb - 10 * u, 0.8);
    fog(s, 0.7, 0.04, '#4a4a5c', 0.45);
    // Zeltmeer vor den Toren
    for (let row = 0; row < 5; row++) {
      const y = h * (0.76 + row * 0.06), sz = (5 + row * 4) * u;
      for (let x = -sz + rr(s, 0, sz); x < w + sz; x += sz * rr(s, 1.2, 2.4)) {
        if (s.r() < 0.15) continue;
        const k = rr(s, 0.8, 1.25);
        tent(s, x, y + rr(s, -2, 2) * u, sz * 1.5 * k, sz * k, mix(mix('#5a544c', '#2a2620', row / 5), '#000000', rr(s, 0, 0.3)), '#c8d0e8', s.r() < 0.3 ? '#ff9a40' : null);
        if (s.r() < 0.1) { flame(s, x + sz, y, 0.6 + row * 0.15); for (let k2 = 0; k2 < 4; k2++) blob(s, x + sz + k2 * 2 * u, y - sz - k2 * 6 * u, (3 + k2 * 2) * u, (3 + k2 * 2) * u, '#4a4652', 0.2); }
      }
      if (row === 1) fog(s, 0.8, 0.03, '#3a3844', 0.35, 8);
    }
    ash(s, 130); vignette(s, 0.65);
  },
  /** Vor dreihundert Jahren: zwölf Magier rufen einen Stern herab */
  ch3_circle: (s) => {
    const { g, w, h, u } = s;
    sky(s, [[0, '#05040e'], [0.5, '#141434'], [0.8, '#2a2448'], [1, '#2a2438']]);
    stars(s, 160, 0.8, 0.9);
    moon(s, w * 0.13, h * 0.22, h * 0.07, { tone: 'silver', halo: 0.8, seed: 32, shade: 0.4 });
    const sx = w * 0.55, sy = h * 0.15;
    glow(s, sx, sy, w * 0.35, '#a8c8ff', 0.25); glow(s, sx, sy, w * 0.08, '#ffffff', 0.7);
    g.save(); g.globalCompositeOperation = 'lighter';
    for (const [a, L] of [[0, 0.3], [Math.PI / 2, 0.22], [Math.PI, 0.3], [-Math.PI / 2, 0.22], [Math.PI / 4, 0.1], [3 * Math.PI / 4, 0.1], [-Math.PI / 4, 0.1], [-3 * Math.PI / 4, 0.1]] as const) {
      const ex = sx + Math.cos(a) * L * w, ey = sy + Math.sin(a) * L * w; const gr = g.createLinearGradient(sx, sy, ex, ey); gr.addColorStop(0, 'rgba(240,248,255,0.9)'); gr.addColorStop(1, 'rgba(160,200,255,0)');
      g.strokeStyle = gr; g.lineWidth = Math.max(1, u); g.beginPath(); g.moveTo(sx, sy); g.lineTo(ex, ey); g.stroke();
    }
    g.restore();
    ridge(s, { y: 0.62, amp: 0.15, freq: 3, sharp: true, top: '#2a2a44', bot: '#1e1e30', rim: '#b8c8ff', lx: 0.55, rimA: 0.4, snow: 0.52, snowCol: '#8a90b0' });
    fog(s, 0.64, 0.05, '#4a4a6a', 0.4);
    poly(s, [0, h, 0, h * 0.7, w, h * 0.68, w, h], vgrad(s, h * 0.68, h, [[0, '#24223a'], [1, '#0c0b14']]));
    // Lichtsäule
    const cx = w * 0.52, cy = h * 0.8;
    g.save(); g.globalCompositeOperation = 'lighter';
    const bg = g.createLinearGradient(0, sy, 0, cy); bg.addColorStop(0, 'rgba(220,235,255,0.5)'); bg.addColorStop(1, 'rgba(160,200,255,0.25)');
    g.fillStyle = bg; g.beginPath(); g.moveTo(sx - 2 * u, sy); g.lineTo(cx - 16 * u, cy); g.lineTo(cx + 16 * u, cy); g.lineTo(sx + 2 * u, sy); g.fill();
    g.restore();
    glow(s, cx, cy, w * 0.3, '#a8c8ff', 0.3, 0.3);
    g.save(); g.globalCompositeOperation = 'lighter'; g.strokeStyle = rgba('#c8dcff', 0.55); g.lineWidth = Math.max(1, u);
    g.beginPath(); g.ellipse(cx, cy, w * 0.3, h * 0.08, 0, 0, TAU); g.stroke(); g.beginPath(); g.ellipse(cx, cy, w * 0.2, h * 0.05, 0, 0, TAU); g.stroke(); g.restore();
    // Steine
    for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU + 0.2, x = cx + Math.cos(a) * w * 0.38, y = cy + Math.sin(a) * h * 0.12; if (Math.sin(a) < 0) column(s, x, y, 5 * u, h * 0.1, '#14121e', s.r() < 0.5, '#b8c8ff'); }
    // Zwölf Magier
    const mages: [number, number][] = [];
    for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU + 0.13; mages.push([a, Math.sin(a)]); }
    mages.sort((a, b) => a[1] - b[1]);
    for (const [a, sn] of mages) {
      const x = cx + Math.cos(a) * w * 0.3, y = cy + sn * h * 0.08, sz = h * (0.17 + sn * 0.04);
      line(s, rgba('#cfe0ff', 0.2), Math.max(0.7, u * 0.6), x, y - sz * 1.1, sx, sy);
      figure(s, { x, y, h: sz, col: '#1e1e2c', rim: '#e0e8ff', lx: x < cx ? 1 : -1, pose: 'raise', robe: true, hood: true, cape: -2, face: x < cx ? 1 : -1, lit: '#cfe0ff' });
    }
    for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU + 0.2, x = cx + Math.cos(a) * w * 0.38, y = cy + Math.sin(a) * h * 0.12; if (Math.sin(a) >= 0) column(s, x, y, 7 * u, h * 0.14, '#0c0b12', s.r() < 0.5, '#b8c8ff'); }
    sparks(s, 90, cx, h * 0.55, w * 0.08, h * 0.3, '#dfe8ff', 0.7);
    vignette(s, 0.7);
  },
  /** Jedes Licht ein Schluck aus einem Gefängnis: Fäden aus Laternen steigen zum gefesselten Mond */
  ch3_circle2: (s) => {
    const { g, w, h, u } = s;
    sky(s, [[0, '#06050c'], [0.5, '#14121e'], [1, '#2a2028']]);
    stars(s, 80, 0.6, 0.6);
    const mx = w * 0.5, my = h * 0.3, R = h * 0.2;
    glow(s, mx, my, R * 0.9, '#ff8a3a', 0.25);
    moon(s, mx, my, R, { cracks: 9, core: '#ffc070', halo: 0.8, seed: 33, shade: 0.5 });
    // der Gefangene: glühender Kern hinter den Rissen
    g.save(); g.beginPath(); g.arc(mx, my, R, 0, TAU); g.clip();
    blob(s, mx + R * 0.1, my + R * 0.1, R * 0.5, R * 0.35, '#ff7a2a', 0.25, 'lighter');
    poly(s, [mx - R * 0.3, my + R * 0.1, mx, my - R * 0.06, mx + R * 0.32, my + R * 0.1, mx, my + R * 0.22], rgba('#2a0c08', 0.5));
    blob(s, mx, my + R * 0.08, R * 0.08, R * 0.08, '#ffd090', 0.6, 'lighter');
    g.restore();
    chains(s, mx, my, R, '#ffd890', 0.55, 3, 0.45);
    // Fäden aus Licht
    const lamps: number[] = [];
    const hs = ridge(s, { y: 0.8, amp: 0.04, freq: 2, top: '#16121a', bot: '#0a080c' });
    town(s, { x0: -0.02, x1: 1.02, base: onRidge(s, hs, 0.01), hMin: 0.04, hMax: 0.09, col: '#0e0c12', rim: '#ffb070', lx: 0.5, win: 0, tower: 0.12 });
    for (let i = 0; i < 34; i++) { const x = rr(s, 0.02, 0.98) * w, y = hs[Math.floor(x)] - rr(s, 0.01, 0.07) * h; lamps.push(x, y); }
    g.save(); g.globalCompositeOperation = 'lighter';
    for (let i = 0; i < lamps.length; i += 2) {
      const x = lamps[i], y = lamps[i + 1]; const gr = g.createLinearGradient(x, y, mx, my + R);
      gr.addColorStop(0, 'rgba(255,200,120,0.35)'); gr.addColorStop(1, 'rgba(255,200,120,0.02)');
      g.strokeStyle = gr; g.lineWidth = Math.max(0.6, u * 0.5); g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + (mx - x) * 0.2, my + R * 1.8, mx + (x - mx) * 0.15, my + R * 0.9); g.stroke();
    }
    g.restore();
    for (let i = 0; i < lamps.length; i += 2) lamp(s, lamps[i], lamps[i + 1], '#ffc070', 1, 5);
    fog(s, 0.84, 0.06, '#3a2c30', 0.4);
    rect(s, 0, h * 0.9, w, h * 0.1, vgrad(s, h * 0.9, h, [[0, 'rgba(6,5,8,0)'], [1, '#060508']]));
    ash(s, 90, '#a89c98', 0.6); vignette(s, 0.75);
  },
  /** Die Mondbraut auf der Krone des Turms vor dem Tor zum Mond */
  ch3_bride: (s) => {
    const { g, w, h, u } = s;
    sky(s, [[0, '#04040a'], [0.6, '#100e22'], [1, '#1a1428']]);
    for (let i = 0; i < 8; i++) blob(s, rr(s, 0, 1) * w, rr(s, 0, 0.8) * h, rr(s, 0.1, 0.25) * w, rr(s, 0.05, 0.12) * h, '#3a2a6a', 0.14, 'lighter');
    stars(s, 140, 1, 0.8);
    // das Tor
    const gx = w * 0.5, gy = h * 0.42, rx = w * 0.15, ry = h * 0.34;
    glow(s, gx, gy, w * 0.32, '#b8c8ff', 0.22, 1.2);
    g.save(); g.beginPath(); g.ellipse(gx, gy, rx, ry, 0, 0, TAU); g.clip();
    g.fillStyle = '#020204'; g.fillRect(gx - rx, gy - ry, rx * 2, ry * 2);
    stars(s, 40, 0.5, 0.8);
    g.fillStyle = vgrad(s, gy, gy + ry, [[0, '#a8a4a2'], [0.4, '#6a6668'], [1, '#2a282c']]); g.beginPath(); g.ellipse(gx, gy + ry * 1.25, rx * 2.4, ry * 1.2, 0, 0, TAU); g.fill();
    for (let i = 0; i < 14; i++) { const x = gx + rr(s, -1, 1) * rx, y = gy + rr(s, 0.15, 0.9) * ry; g.fillStyle = 'rgba(30,28,34,0.45)'; g.beginPath(); g.ellipse(x, y, rr(s, 2, 7) * u, rr(s, 0.6, 2) * u, 0, 0, TAU); g.fill(); }
    g.restore();
    g.save(); g.globalCompositeOperation = 'lighter'; g.strokeStyle = rgba('#d0dcff', 0.75); g.lineWidth = Math.max(1, u * 1.5); g.beginPath(); g.ellipse(gx, gy, rx, ry, 0, 0, TAU); g.stroke();
    g.strokeStyle = rgba('#a8b8ff', 0.3); g.lineWidth = Math.max(1, u * 4); g.beginPath(); g.ellipse(gx, gy, rx + 2 * u, ry + 2 * u, 0, 0, TAU); g.stroke(); g.restore();
    for (let i = 0; i < 24; i++) { const a = (i / 24) * TAU; rect(s, gx + Math.cos(a) * (rx + 4 * u), gy + Math.sin(a) * (ry + 4 * u), Math.max(1, u), Math.max(1, u), rgba('#e0e8ff', 0.7)); }
    // Turmkrone
    const pb = h * 0.82;
    poly(s, [0, h, 0, pb + h * 0.04, w * 0.15, pb, w * 0.85, pb, w, pb + h * 0.04, w, h], vgrad(s, pb, h, [[0, '#2a2838'], [1, '#08070c']]));
    for (let x = 0; x < w; x += 10 * u) rect(s, x, pb - 4 * u, 5 * u, 4 * u, '#1a1824');
    rect(s, 0, pb, w, Math.max(1, u), rgba('#b8c8ff', 0.4));
    for (const [x, hh] of [[0.08, 0.3], [0.16, 0.2], [0.86, 0.34], [0.94, 0.22]] as const) { poly(s, [x * w - 4 * u, pb, x * w, pb - hh * h, x * w + 4 * u, pb], '#1e2030'); line(s, rgba('#c8d8ff', 0.5), Math.max(1, u * 0.7), x * w, pb - hh * h, x * w + 4 * u, pb); }
    figure(s, { x: gx, y: pb + u, h: h * 0.42, col: '#0e0c16', rim: '#e0e8ff', lx: -1, robe: true, hair: true, cape: -2, veil: '#c8d8ff', pose: 'open', lit: '#e8f0ff', face: -1 });
    figure(s, { x: w * 0.16, y: h * 1.04, h: h * 0.36, col: '#050408', rim: '#a8b8e8', lx: 1, prop: 'sword', cape: 0.6 });
    sparks(s, 80, gx, gy, rx * 1.6, ry * 1.2, '#d8e4ff', 0.6);
    vignette(s, 0.8);
  },

  /** Hinter dem Tor: grauer Staub, schwarzes Nichts, ein Steg aus Glas zum Thron; tief unten Velgrund */
  ch4_throne: (s) => {
    const { g, w, h, u } = s;
    sky(s, [[0, '#000000'], [1, '#06060c']]);
    stars(s, 200, 1, 0.9);
    // Velgrund tief unten
    const vx = w * 0.58, vy = h * 1.3, vr = h * 0.5;
    glow(s, vx, vy, vr * 1.3, '#4a7ad0', 0.3);
    g.save(); g.beginPath(); g.arc(vx, vy, vr, 0, TAU); g.clip();
    g.fillStyle = vgrad(s, vy - vr, vy, [[0, '#1a2232'], [1, '#080a10']]); g.fillRect(vx - vr, vy - vr, vr * 2, vr * 2);
    for (let i = 0; i < 14; i++) blob(s, vx + rr(s, -0.8, 0.8) * vr, vy - vr + rr(s, 0.05, 0.45) * vr, rr(s, 0.1, 0.3) * vr, rr(s, 0.02, 0.06) * vr, s.r() < 0.5 ? '#2a2c26' : '#1a2a36', 0.7);
    for (let i = 0; i < 10; i++) blob(s, vx + rr(s, -0.8, 0.8) * vr, vy - vr + rr(s, 0.03, 0.4) * vr, rr(s, 0.15, 0.4) * vr, rr(s, 0.015, 0.03) * vr, '#8a94a8', 0.25);
    for (let i = 0; i < 18; i++) lamp(s, vx + rr(s, -0.6, 0.6) * vr, vy - vr + rr(s, 0.08, 0.3) * vr, '#ffb060', 0.7, 2);
    g.restore();
    g.save(); g.globalCompositeOperation = 'lighter'; g.strokeStyle = rgba('#8ab0e8', 0.35); g.lineWidth = Math.max(1, u); g.beginPath(); g.arc(vx, vy, vr, Math.PI * 1.1, Math.PI * 1.9); g.stroke(); g.restore();
    fog(s, 0.86, 0.06, '#5a6a8a', 0.3, 8);
    // Mondboden vorn
    const hs = ridge(s, { y: 0.84, amp: 0.05, freq: 2, top: '#8a8682', bot: '#2a2826', rim: '#e8e4dc', lx: 0.9, rimA: 0.5, tex: 1, shape: (t) => (t > 0.36 ? -1 : (0.36 - t) * 0.4) });
    for (let i = 0; i < 12; i++) { const x = rr(s, 0, 0.45) * w, y = hs[Math.floor(x)] + rr(s, 3, 20) * u; g.fillStyle = 'rgba(30,28,30,0.5)'; g.beginPath(); g.ellipse(x, y, rr(s, 3, 8) * u, rr(s, 1, 2) * u, 0, 0, TAU); g.fill(); }
    // schwebender Fels mit Thron
    const tx = w * 0.74, tb = h * 0.48;
    poly(s, [tx - 30 * u, tb, tx + 30 * u, tb, tx + 22 * u, tb + 8 * u, tx + 6 * u, tb + 22 * u, tx - 8 * u, tb + 14 * u, tx - 24 * u, tb + 7 * u], vgrad(s, tb, tb + 22 * u, [[0, '#7a7672'], [1, '#141214']]));
    rect(s, tx - 30 * u, tb, 60 * u, Math.max(1, u), '#c8c4bc');
    glow(s, tx, tb - 16 * u, 40 * u, '#a8c0ff', 0.25);
    throne(s, tx, tb, h * 0.3, '#0c0c14', '#c8dcff');
    walkway(s, w * 0.24, h * 0.84, w * 0.1, tx - 4 * u, tb + u, 7 * u, '#b8d4ff', 0.3);
    sparks(s, 40, w * 0.45, h * 0.6, w * 0.3, h * 0.2, '#c8dcff', 0.5);
    figure(s, { x: w * 0.13, y: hs[Math.floor(w * 0.13)] + 3 * u, h: h * 0.3, col: '#08070a', rim: '#d8e0ff', lx: 1, prop: 'sword', cape: 0.5 });
    vignette(s, 0.7);
  },
  /** Die Maske springt entzwei; darunter ein müder Mann. Unter dem Thron schlägt etwas */
  ch4_fall: (s) => {
    const { g, w, h, u } = s;
    sky(s, [[0, '#000000'], [1, '#0a0810']]);
    for (let i = 0; i < 5; i++) blob(s, rr(s, 0, 1) * w, rr(s, 0, 0.5) * h, rr(s, 0.15, 0.3) * w, rr(s, 0.05, 0.1) * h, '#2a2050', 0.12, 'lighter');
    stars(s, 160, 0.7, 0.8);
    const fb = h * 0.62;
    poly(s, [0, h, 0, fb, w, fb, w, h], vgrad(s, fb, h, [[0, '#3a3634'], [0.4, '#5a5450'], [1, '#1a1614']]));
    for (let i = 0; i < 40; i++) { const y = fb + Math.pow(s.r(), 1.5) * (h - fb), x = s.r() * w, k = 0.4 + (y - fb) / (h - fb); g.fillStyle = 'rgba(20,18,20,0.35)'; g.beginPath(); g.ellipse(x, y, rr(s, 2, 6) * u * k, rr(s, 0.5, 1.4) * u * k, 0, 0, TAU); g.fill(); }
    // Herzschlag unter dem Thron
    const tx = w * 0.62;
    glow(s, tx, fb + 2 * u, w * 0.45, '#ff5a1a', 0.3, 0.32); glow(s, tx, fb + 2 * u, w * 0.14, '#ffc070', 0.55, 0.3);
    g.save(); g.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 11; i++) { let x = tx + rr(s, -12, 12) * u, y = fb + 2 * u, a = rr(s, 0.15, Math.PI - 0.15); const pts = [x, y]; for (let k = 0; k < 8; k++) { a += rr(s, -0.45, 0.45); x += Math.cos(a) * 6 * u; y += Math.sin(a) * 2.6 * u; pts.push(x, y); } line(s, rgba('#ff9a4a', 0.55), Math.max(1, u * 0.7), ...pts); }
    g.restore();
    throne(s, tx, fb + 2 * u, h * 0.42, '#0e1018', '#c8d8ff');
    // Morvath kniet, ohne Maske: ein müder Mann
    const mx = w * 0.36, my = h * 0.95, mh = h * 0.56;
    figure(s, { x: mx, y: my, h: mh, col: '#100c12', rim: '#ffa860', lx: 1, pose: 'kneel', robe: true, cape: 0.4, face: 1 });
    const hx = mx + 0.07 * mh, hy = my - 0.64 * mh, hr = 0.072 * mh;
    // Gesicht im Profil, nur vom warmen Licht gestreift
    poly(s, [hx + hr * 0.6, hy - hr * 0.7, hx + hr * 1.0, hy - hr * 0.2, hx + hr * 1.25, hy + hr * 0.15, hx + hr * 0.95, hy + hr * 0.3, hx + hr * 1.0, hy + hr * 0.55, hx + hr * 0.7, hy + hr * 1.0, hx + hr * 0.4, hy + hr * 0.9, hx + hr * 0.5, hy - hr * 0.3], '#c09a80');
    poly(s, [hx + hr * 0.5, hy - hr * 0.3, hx + hr * 0.75, hy - hr * 0.3, hx + hr * 0.8, hy + hr * 0.7, hx + hr * 0.4, hy + hr * 0.9], '#6a4a40');
    g.fillStyle = '#16121a'; g.beginPath(); g.arc(hx - hr * 0.05, hy - hr * 0.15, hr * 0.95, Math.PI * 0.45, Math.PI * 1.85); g.fill();
    glow(s, hx + hr, hy, hr * 2.5, '#ffb070', 0.25);
    // Hände mit Tinte
    const fx = mx + 0.17 * mh, fy = my - 0.27 * mh;
    rect(s, fx, fy, 3 * u, 2.5 * u, '#b89880'); rect(s, fx + 3 * u, fy + 0.5 * u, 1.5 * u, 1.5 * u, '#1c1830'); rect(s, fx + 2 * u, fy + 2 * u, 1.5 * u, u, '#1c1830');
    // Maskenhälften
    for (const [x, y, rot, flip] of [[0.5, 0.93, -0.4, -1], [0.66, 0.97, 0.8, 1]] as const) {
      g.save(); g.translate(w * x, h * y); g.rotate(rot);
      glow(s, 0, 0, 14 * u, '#b8ccff', 0.4);
      g.fillStyle = '#d8e2f4'; g.beginPath(); g.ellipse(0, 0, 5 * u, 7 * u, 0, flip > 0 ? -Math.PI / 2 : Math.PI / 2, flip > 0 ? Math.PI / 2 : Math.PI * 1.5); g.closePath(); g.fill();
      rect(s, flip * 2.5 * u - u, -2 * u, 2 * u, Math.max(1, u), '#2a2838');
      g.restore();
    }
    sparks(s, 60, w * 0.56, h * 0.84, w * 0.2, h * 0.1, '#c8dcff', 0.6);
    figure(s, { x: w * 0.9, y: h * 1.02, h: h * 0.5, col: '#060508', rim: '#c8d8ff', lx: -1, prop: 'sword', cape: 0.4, face: -1 });
    vignette(s, 0.8);
  },
  /** Abspann: Feuer auf dem Hügel über Grauhafen, die Gefährten, der graue Mond */
  credits: (s) => {
    const { w, h, u } = s; const mx = 0.7;
    sky(s, NIGHT); stars(s, 110, 0.6, 0.8);
    moon(s, w * mx, h * 0.24, h * 0.12, { cracks: 3, seed: 41, halo: 0.9 });
    clouds(s, 0.38, 0.5, '#1a1a26', 0.4, 4, C.cold, mx);
    harbour(s, mx, { townX: 0.62, boats: 3 });
    const hs = ridge(s, { y: 0.92, amp: 0.05, freq: 2, top: '#120f12', bot: '#060507', rim: '#ffa860', lx: 0.32, rimA: 0.45, tex: 0.6, shape: (t) => bump(t, 0.3, 0.32) * 0.12 });
    const fx = w * 0.3, fy = hs[Math.floor(fx)] + u;
    blob(s, fx, fy, 40 * u, 8 * u, '#ff9a40', 0.25, 'lighter');
    flame(s, fx, fy - 3 * u, 2, '#ffe090', '#ff8a30', 1.6);
    sparks(s, 30, fx, fy - 18 * u, 6 * u, 14 * u, '#ffb050', 0.9);
    const by = (x: number): number => hs[Math.floor(x)] + u;
    figure(s, { x: fx - 16 * u, y: by(fx - 16 * u), h: h * 0.15, col: '#0a0809', rim: '#ffb060', lx: 1, prop: 'sword', cape: 0.2 });
    figure(s, { x: fx - 28 * u, y: by(fx - 28 * u), h: h * 0.14, col: '#0a0809', rim: '#ffb060', lx: 1, pose: 'sit', hood: true, robe: true, cape: 0.3 });
    figure(s, { x: fx + 15 * u, y: by(fx + 15 * u), h: h * 0.15, col: '#0a0809', rim: '#ffb060', lx: -1, pose: 'sit', bulk: true, wide: 1.25, face: -1, cape: 0.2 });
    figure(s, { x: fx + 26 * u, y: by(fx + 26 * u), h: h * 0.15, col: '#0a0809', rim: '#ffb060', lx: -1, prop: 'bow', face: -1, hair: true, cape: 0.2 });
    ash(s, 60, C.ash, 0.5); vignette(s, 0.7);
  },

  /** Neuer Morgen: Ilyra und Taren legen neue Ketten aus geliehenem Licht um den Mond */
  end_dawn: (s) => {
    const { w, h, u } = s;
    sky(s, [[0, '#0a0a18'], [0.45, '#22223a'], [0.75, '#6a5060'], [0.9, '#d89a70'], [1, '#f0c080']]);
    stars(s, 60, 0.45, 0.6);
    const mx = w * 0.5, my = h * 0.28, R = h * 0.17;
    moon(s, mx, my, R, { cracks: 5, seed: 51, halo: 1, core: '#ffe0a0' });
    chains(s, mx, my, R, '#ffe0a0', 0.7, 3, 0.4);
    glow(s, w * 0.5, h * 0.95, w * 0.5, '#ffb070', 0.3, 0.3);
    ridge(s, { y: 0.8, amp: 0.05, freq: 3, top: '#3a2c38', bot: '#2a2030', rim: '#ffc890', lx: 0.5, rimA: 0.4 });
    // Sternenruinen
    for (const [x, ch, br] of [[0.08, 0.5, 1], [0.18, 0.36, 0], [0.82, 0.44, 1], [0.93, 0.56, 0]] as const) column(s, x * w, h * 0.92, 9 * u, ch * h, '#0e0c12', br === 1, '#ffc890');
    arch(s, w * 0.13, h * 0.92, w * 0.09, h * 0.36, 4 * u, '#0e0c12');
    poly(s, [0, h, 0, h * 0.9, w * 0.3, h * 0.88, w * 0.7, h * 0.88, w, h * 0.9, w, h], '#0a080c');
    for (const [x, f, veil] of [[0.44, 1, false], [0.56, -1, true]] as const) {
      figure(s, { x: x * w, y: h * 0.885, h: h * 0.27, col: '#0a080c', rim: '#ffd0a0', lx: -f, pose: 'raise', face: f, robe: veil, hair: veil, cape: veil ? -2 : 0.4, lit: '#ffe0a0', veil: veil ? '#ffe8c8' : undefined });
      line(s, rgba('#ffe0a0', 0.25), Math.max(0.7, u * 0.6), x * w + f * 7 * u, h * 0.885 - h * 0.27 * 1.13, mx, my + R);
    }
    sparks(s, 60, mx, h * 0.55, w * 0.2, h * 0.2, '#ffe0a0', 0.6);
    ash(s, 30, '#c8b8b0', 0.4); vignette(s, 0.6);
  },
  /** Die Asche hört auf; jeder Zauber beginnt mit einer Bitte */
  end_dawn2: (s) => {
    const { w, h, u } = s;
    sky(s, [[0, '#3a4a6a'], [0.4, '#8a90a8'], [0.65, '#e8b890'], [0.75, '#ffd8a0']], 0.75);
    glow(s, w * 0.66, h * 0.7, w * 0.5, '#ffd090', 0.4, 0.5); glow(s, w * 0.66, h * 0.72, w * 0.06, '#fff4d0', 0.9);
    moon(s, w * 0.22, h * 0.2, h * 0.07, { tone: 'pale', halo: 0.3, seed: 52, shade: 0.25, cracks: 1 });
    clouds(s, 0.2, 0.45, '#c8a8a8', 0.3, 5, '#fff0d0', 0.66);
    ridge(s, { y: 0.66, amp: 0.1, freq: 3, top: '#7a7890', bot: '#6a6a80', rim: '#ffe0b0', lx: 0.66, rimA: 0.5, snow: 0.58, snowCol: '#e8e0e0' });
    fog(s, 0.68, 0.05, '#e8c8b0', 0.5);
    const mid = ridge(s, { y: 0.76, amp: 0.05, freq: 2.5, top: '#4a4a3a', bot: '#3a3a30', rim: '#ffe0a0', lx: 0.66, rimA: 0.5, tex: 1 });
    town(s, { x0: 0.06, x1: 0.3, base: onRidge(s, mid, 0.012), hMin: 0.025, hMax: 0.045, wMin: 5, wMax: 9, col: '#8a7a70', roof: '#4a3430', rim: '#ffe0b0', lx: 0.66, win: 0.1, smoke: '#d8c8c0' });
    pines(s, 0.6, 1, onRidge(s, mid, 0.01), 0.04, 0.08, '#2e3028', 1, '#ffe0a0');
    // Felder
    const fg = ridge(s, { y: 0.88, amp: 0.04, freq: 2, top: '#6a6038', bot: '#2a2818', rim: '#ffe8a0', lx: 0.66, rimA: 0.6, tex: 2 });
    for (let i = 0; i < 90; i++) { const x = s.r() * w, b = fg[Math.floor(x)]; line(s, rgba(s.r() < 0.5 ? '#d8b870' : '#3a3420', 0.8), Math.max(0.7, u * 0.6), x, b + rr(s, 0, 20) * u, x + rr(s, -1, 1) * u, b + rr(s, -4, 16) * u); }
    const px = w * 0.38;
    figure(s, { x: px, y: fg[Math.floor(px)] + 3 * u, h: h * 0.3, col: '#2a2024', rim: '#ffe0a0', lx: 1, pose: 'open', hood: false, cape: 0.4, lit: '#fff0c0' });
    ash(s, 14, '#8a8080', 0.5, 0, 0.6);
    vignette(s, 0.45);
  },
  /** Der leere Himmel: Selume bricht lautlos auseinander, ein Licht steigt auf */
  end_empty: (s) => {
    const { g, w, h, u } = s;
    sky(s, [[0, '#030308'], [0.6, '#0e0e1c'], [1, '#1a1820']]);
    for (let i = 0; i < 8; i++) blob(s, rr(s, 0, 1) * w, rr(s, 0, 0.7) * h, rr(s, 0.1, 0.3) * w, rr(s, 0.05, 0.12) * h, s.r() < 0.5 ? '#2a3070' : '#4a2a5a', 0.12, 'lighter');
    stars(s, 220, 1, 0.9);
    const mx = w * 0.5, my = h * 0.5, R = h * 0.2;
    glow(s, mx, my, R * 3, '#c8d8ff', 0.18);
    // das aufsteigende Licht mit Schweif
    g.save(); g.globalCompositeOperation = 'lighter';
    const gr = g.createLinearGradient(0, my, 0, h * 0.1); gr.addColorStop(0, 'rgba(255,240,210,0)'); gr.addColorStop(1, 'rgba(255,244,220,0.75)');
    g.fillStyle = gr; g.beginPath(); g.moveTo(mx - u, my); g.quadraticCurveTo(mx - 6 * u, h * 0.3, mx - 3 * u, h * 0.12); g.lineTo(mx + 3 * u, h * 0.12); g.quadraticCurveTo(mx + 6 * u, h * 0.3, mx + u, my); g.fill(); g.restore();
    rays(s, mx, h * 0.12, 0, TAU, w * 0.25, 16, '#fff4e0', 0.18);
    glow(s, mx, h * 0.12, w * 0.14, '#fff0d8', 0.5); glow(s, mx, h * 0.12, w * 0.03, '#ffffff', 1);
    // Scherben des Mondes
    const shards: [number, number, number, number][] = [];
    for (let i = 0; i < 22; i++) { const a = (i / 22) * TAU + rr(s, -0.12, 0.12), d = R * rr(s, 0.45, 1.6), sz = R * rr(s, 0.12, 0.38) * (1.2 - d / R / 2.2); shards.push([mx + Math.cos(a) * d, my + Math.sin(a) * d * 0.75, sz, a]); }
    for (const [x, y, sz, a] of shards) {
      const pts: number[] = [], k = 4 + Math.floor(s.r() * 3), rot = s.r() * TAU;
      for (let j = 0; j < k; j++) { const aa = rot + (j / k) * TAU + rr(s, -0.3, 0.3), r2 = sz * rr(s, 0.55, 1); pts.push(x + Math.cos(aa) * r2, y + Math.sin(aa) * r2 * 0.8); }
      const lg = g.createLinearGradient(x - Math.cos(a) * sz, y - Math.sin(a) * sz, x + Math.cos(a) * sz, y + Math.sin(a) * sz);
      lg.addColorStop(0, '#d8d2c8'); lg.addColorStop(0.5, '#8a8680'); lg.addColorStop(1, '#2a282e');
      poly(s, pts, lg);
      g.save(); g.beginPath(); g.moveTo(pts[0], pts[1]); for (let j = 2; j < pts.length; j += 2) g.lineTo(pts[j], pts[j + 1]); g.closePath(); g.clip();
      for (let c = 0; c < 3; c++) { g.fillStyle = 'rgba(40,38,44,0.4)'; g.beginPath(); g.arc(x + rr(s, -0.5, 0.5) * sz, y + rr(s, -0.5, 0.5) * sz, sz * rr(s, 0.1, 0.25), 0, TAU); g.fill(); }
      g.restore();
      g.save(); g.globalCompositeOperation = 'lighter'; g.strokeStyle = rgba('#ffe8c0', 0.55); g.lineWidth = Math.max(1, u * 0.8);
      let best = 0; for (let j = 2; j < pts.length; j += 2) if (Math.hypot(pts[j] - mx, pts[j + 1] - my) < Math.hypot(pts[best] - mx, pts[best + 1] - my)) best = j;
      const nx = (best + 2) % pts.length; g.beginPath(); g.moveTo(pts[best], pts[best + 1]); g.lineTo(pts[nx], pts[nx + 1]); g.stroke(); g.restore();
    }
    sparks(s, 200, mx, my, R * 2.2, R * 1.6, '#e8e0ff', 0.8);
    const hs = ridge(s, { y: 0.93, amp: 0.05, freq: 3, top: '#0e0c12', bot: '#060508', rim: '#c8d8ff', lx: 0.5, rimA: 0.45 });
    town(s, { x0: 0.62, x1: 0.84, base: onRidge(s, hs, 0.01), hMin: 0.03, hMax: 0.05, col: '#16141c', roof: '#08070a', win: 0.25, rim: '#c8d8ff', lx: 0.5 });
    vignette(s, 0.7);
  },
  /** Dunkle Nächte: Menschen tragen Fackeln und halten sich an den Händen; am Himmel zwei Ringe aus Staub */
  end_empty2: (s) => {
    const { g, w, h, u } = s;
    sky(s, [[0, '#020204'], [0.6, '#08080e'], [1, '#121014']]);
    stars(s, 260, 0.9, 1);
    g.save(); g.globalCompositeOperation = 'lighter';
    for (const [ry, rot, a, wd] of [[0.2, -0.1, 0.2, 7], [0.27, -0.07, 0.13, 5]] as const) {
      for (let k = 0; k < 4; k++) { g.strokeStyle = rgba(k % 2 ? '#c8b8d8' : '#a8b0c8', a * (k === 0 ? 0.5 : 0.35)); g.lineWidth = Math.max(1, u * wd * (1 - k * 0.22)); g.beginPath(); g.ellipse(w * 0.52, h * 0.62, w * 0.75, h * ry * 2, rot, Math.PI * 1.02, Math.PI * 1.98); g.stroke(); }
      g.strokeStyle = rgba('#e8e4f4', a * 0.9); g.lineWidth = Math.max(1, u * 0.6); g.beginPath(); g.ellipse(w * 0.52, h * 0.62, w * 0.75, h * ry * 2, rot, Math.PI * 1.02, Math.PI * 1.98); g.stroke();
    }
    g.restore();
    sparks(s, 120, w * 0.5, h * 0.25, w * 0.5, h * 0.12, '#c8c4d8', 0.5);
    sea(s, 0.66, { top: '#08080c', bot: '#030304' });
    const hs = ridge(s, { y: 0.74, amp: 0.04, freq: 2, top: '#0a090c', bot: '#050406', shape: (t) => (t > 0.55 ? 0.02 + (t - 0.55) * 0.1 : -1) });
    town(s, { x0: 0.6, x1: 1.02, base: onRidge(s, hs, 0.01), hMin: 0.03, hMax: 0.06, col: '#08070a', win: 0 });
    for (let i = 0; i < 10; i++) { const x = rr(s, 0.6, 1) * w; flame(s, x, hs[Math.floor(x)] - rr(s, 0, 8) * u, 0.5); }
    const fg = ridge(s, { y: 0.92, amp: 0.04, freq: 2, top: '#0c0a0c', bot: '#040304', rim: '#ff9a50', lx: 0.4, rimA: 0.3, shape: (t) => bump(t, 0.3, 0.4) * 0.06 });
    // Kette der Menschen mit Fackeln
    const xs = [0.1, 0.17, 0.23, 0.29, 0.35, 0.41, 0.47, 0.53];
    for (const i of [0, 3, 5, 7]) { const x = xs[i] * w; blob(s, x, fg[Math.floor(x)] + 2 * u, 34 * u, 7 * u, '#ff8a30', 0.3, 'lighter'); glow(s, x, fg[Math.floor(x)] - h * 0.2, 40 * u, '#ff8a30', 0.12); }
    for (let i = 0; i < xs.length; i++) {
      const x = xs[i] * w, y = fg[Math.floor(x)] + u, small = i === 2 || i === 6, torch = i === 0 || i === 3 || i === 5 || i === 7;
      const near = torch ? (i % 2 ? -1 : 1) : ([0, 3, 5, 7].reduce((b, j) => (Math.abs(j - i) < Math.abs(b - i) ? j : b), 0) > i ? 1 : -1);
      figure(s, { x, y, h: h * (small ? 0.12 : 0.17), col: '#070506', rim: '#c06a30', lx: near, prop: torch ? 'torch' : undefined, cape: 0.2, hood: i % 2 === 0, hair: i % 3 === 1, face: near });
      if (i < xs.length - 1) line(s, '#070506', Math.max(1, u * 0.9), x + (small ? 2 : 3) * u, y - h * (small ? 0.06 : 0.08), xs[i + 1] * w - 3 * u, fg[Math.floor(xs[i + 1] * w)] - h * (i + 1 === 2 || i + 1 === 6 ? 0.06 : 0.08));
    }
    vignette(s, 0.75);
  },
  /** Der neue Mond: der Splitter in Tarens Hand wird hell, und dann ist da nur noch Licht */
  end_newmoon: (s) => {
    const { g, w, h, u } = s;
    sky(s, [[0, '#04040a'], [1, '#0e0c14']]);
    stars(s, 120, 1, 0.7);
    const fb = h * 0.82;
    poly(s, [0, h, 0, fb, w, fb - h * 0.02, w, h], vgrad(s, fb, h, [[0, '#4a4644'], [1, '#100e0e']]));
    throne(s, w * 0.8, fb, h * 0.35, '#0a0a10', '#8aa0d0');
    const px = w * 0.42, py = h * 0.36;
    rays(s, px, py, 0, TAU, w * 0.9, 28, '#fff2d0', 0.16);
    glow(s, px, py, w * 0.5, '#ffe8b0', 0.4); glow(s, px, py, w * 0.12, '#ffffff', 0.9);
    figure(s, { x: w * 0.38, y: h * 0.86, h: h * 0.62, col: '#14101a', rim: '#fff0c8', lx: 1, pose: 'raise', cape: 0.8 });
    glow(s, px, py, w * 0.06, '#ffffff', 1);
    // er löst sich in Licht auf
    g.save(); g.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 220; i++) { const x = w * 0.38 + rr(s, -0.12, 0.14) * w, y = h * rr(s, 0.25, 0.86), d = Math.hypot(x - px, y - py) / w; g.fillStyle = rgba('#fff0c8', Math.max(0.1, 0.9 - d * 2)); g.fillRect(Math.floor(x), Math.floor(y - (0.86 * h - y) * 0.1), Math.max(1, u), Math.max(1, u)); }
    g.restore();
    sparks(s, 120, px, py - h * 0.1, w * 0.2, h * 0.3, '#fff8e0', 0.8);
    vignette(s, 0.6);
  },
  /** Selume leuchtet wieder silbern; die Fischer von Grauhafen sehen hinauf */
  end_newmoon2: (s) => {
    const { w, h, u } = s; const mx = 0.5;
    sky(s, [[0, '#0a1020'], [0.5, '#1a2440'], [0.8, '#34405a'], [1, '#4a5068']]);
    stars(s, 70, 0.5, 0.6);
    moon(s, w * mx, h * 0.27, h * 0.17, { tone: 'silver', halo: 1.6, seed: 53, shade: 0.35 });
    glow(s, w * mx, h * 0.27, h * 0.6, '#c8d8ff', 0.15);
    clouds(s, 0.42, 0.55, '#1e2840', 0.4, 5, '#e0e8ff', mx);
    harbour(s, mx, { townX: 0.7, boats: 0, silver: true, sea: { top: '#1e2840', bot: '#080c14', glint: '#f0f4ff', gx: mx, gw: 0.1, ga: 0.8 } });
    boat(s, w * 0.38, h * 0.82, 18 * u, '#06080c', true, 2, true);
    boat(s, w * 0.6, h * 0.76, 12 * u, '#080a10', true, 1, true);
    boat(s, w * 0.2, h * 0.72, 9 * u, '#0a0c12', false, 1, true);
    vignette(s, 0.6);
  },

  /** Epilog Brannoc: die Schenke in Hohenast, Feuer, zwei Krüge */
  ep_brannoc: (s) => {
    const { g, w, h, u } = s;
    sky(s, [[0, '#120a08'], [1, '#2a1810']]);
    // Balken und Wand
    for (let x = 0; x < w; x += rr(s, 6, 12) * u) rect(s, x, 0, rr(s, 4, 10) * u, h * 0.7, rgba(s.r() < 0.5 ? '#3a2416' : '#22140c', 0.6));
    rect(s, 0, h * 0.12, w, 5 * u, '#140b06'); rect(s, 0, h * 0.66, w, h * 0.34, vgrad(s, h * 0.66, h, [[0, '#2a1a10'], [1, '#120a06']]));
    for (let y = h * 0.7; y < h; y += 4 * u) rect(s, 0, y, w, Math.max(1, u * 0.5), 'rgba(0,0,0,0.25)');
    // Fenster mit Schnee
    const wx = w * 0.2, wy = h * 0.26;
    rect(s, wx - 14 * u, wy - 12 * u, 28 * u, 26 * u, '#1a2236');
    for (let i = 0; i < 30; i++) rect(s, wx + rr(s, -13, 13) * u, wy + rr(s, -11, 13) * u, Math.max(1, u), Math.max(1, u), rgba('#e0e8ff', 0.7));
    moon(s, wx + 6 * u, wy - 5 * u, 3 * u, { tone: 'pale', halo: 0.3, seed: 61 });
    rect(s, wx - u * 0.5, wy - 12 * u, Math.max(1, u), 26 * u, '#140b06'); rect(s, wx - 14 * u, wy, 28 * u, Math.max(1, u), '#140b06');
    g.strokeStyle = '#140b06'; g.lineWidth = Math.max(1, u * 2); g.strokeRect(wx - 14 * u, wy - 12 * u, 28 * u, 26 * u);
    // Herd
    const hx = w * 0.8;
    rect(s, hx - 28 * u, h * 0.28, 56 * u, h * 0.42, vgrad(s, h * 0.28, h * 0.7, [[0, '#2a1e18'], [1, '#4a3022']]));
    for (let y = h * 0.3; y < h * 0.7; y += 4 * u) for (let x = hx - 28 * u + ((y / u) % 2) * 3 * u; x < hx + 28 * u; x += 7 * u) rect(s, x, y, 6 * u, 3 * u, rgba(s.r() < 0.5 ? '#5a3a26' : '#3a2418', 0.6));
    rect(s, hx - 31 * u, h * 0.4, 62 * u, 3 * u, '#2a1810'); rect(s, hx - 31 * u, h * 0.4, 62 * u, Math.max(1, u), rgba('#ffb060', 0.6));
    s.g.fillStyle = '#0a0604'; s.g.beginPath(); s.g.moveTo(hx - 18 * u, h * 0.7); s.g.lineTo(hx - 18 * u, h * 0.54); s.g.quadraticCurveTo(hx, h * 0.44, hx + 18 * u, h * 0.54); s.g.lineTo(hx + 18 * u, h * 0.7); s.g.fill();
    glow(s, hx, h * 0.6, w * 0.5, '#ff8a30', 0.3); flame(s, hx - 6 * u, h * 0.63, 2.2, '#ffe090', '#ff7a2a', 1.5); flame(s, hx + 5 * u, h * 0.64, 1.6, '#ffe090', '#ff7a2a', 0.5);
    sparks(s, 20, hx, h * 0.52, 10 * u, 8 * u, '#ffb050', 0.8);
    // Schild und Hammer an der Wand
    poly(s, [w * 0.5 - 8 * u, h * 0.2, w * 0.5 + 8 * u, h * 0.2, w * 0.5 + 7 * u, h * 0.42, w * 0.5, h * 0.48, w * 0.5 - 7 * u, h * 0.42], '#3a2a20');
    line(s, rgba('#ffb060', 0.5), Math.max(1, u), w * 0.5 + 7 * u, h * 0.21, w * 0.5 + 6 * u, h * 0.42);
    // Tisch, Krüge, Brannoc
    const ty = h * 0.74;
    rect(s, w * 0.3, ty, w * 0.36, 4 * u, '#3a2414'); rect(s, w * 0.3, ty, w * 0.36, Math.max(1, u), rgba('#ffb060', 0.5));
    rect(s, w * 0.33, ty, 3 * u, h - ty, '#1a0e08'); rect(s, w * 0.62, ty, 3 * u, h - ty, '#1a0e08');
    for (const mx2 of [0.47, 0.56]) { rect(s, w * mx2, ty - 8 * u, 6 * u, 8 * u, '#5a3a20'); rect(s, w * mx2 + 5 * u, ty - 7 * u, 3 * u, 5 * u, '#3a2414'); rect(s, w * mx2 + 4 * u, ty - 8 * u, Math.max(1, u), 8 * u, rgba('#ffc070', 0.6)); rect(s, w * mx2, ty - 9 * u, 6 * u, 2 * u, '#e8d8b8'); }
    figure(s, { x: w * 0.38, y: h * 0.96, h: h * 0.5, col: '#120a08', rim: '#ffa850', lx: 1, pose: 'sit', wide: 1.4, hair: true, cape: -2 });
    glow(s, w * 0.2, wy, w * 0.15, '#6a88c0', 0.15);
    blob(s, hx - 10 * u, h * 0.86, w * 0.4, h * 0.1, '#ff9a40', 0.18, 'lighter');
    glow(s, w * 0.6, h * 0.6, w * 0.6, '#ff9040', 0.08);
    vignette(s, 0.7);
  },
  /** Epilog Vesna: die graue Jägerin auf dem Hügel, Bogen gespannt */
  ep_vesna: (s) => {
    const { w, h, u } = s;
    sky(s, [[0, '#141626'], [0.45, '#3a3448'], [0.7, '#a86a58'], [0.8, '#e09868']], 0.8);
    glow(s, w * 0.75, h * 0.72, w * 0.35, '#ffa060', 0.35, 0.4);
    moon(s, w * 0.2, h * 0.2, h * 0.07, { tone: 'grey', halo: 0.5, seed: 62, cracks: 1 });
    clouds(s, 0.25, 0.45, '#4a3a48', 0.4, 5, '#ffb890', 0.75);
    ridge(s, { y: 0.7, amp: 0.06, freq: 3, top: '#3a2c38', bot: '#2a2230', rim: '#ffb080', lx: 0.75, rimA: 0.4 });
    fog(s, 0.72, 0.04, '#c88a78', 0.4);
    // Moor mit Wasser
    const mid = ridge(s, { y: 0.8, amp: 0.03, freq: 3, top: '#1e1a20', bot: '#141016', tex: 0.5 });
    for (let i = 0; i < 7; i++) { const x = rr(s, 0.05, 0.9) * w, y = h * rr(s, 0.82, 0.92), rw = rr(s, 10, 30) * u; s.g.fillStyle = vgrad(s, y - 2 * u, y + 2 * u, [[0, '#e0a070'], [1, '#6a4a48']]); s.g.beginPath(); s.g.ellipse(x, y, rw, 2 * u, 0, 0, TAU); s.g.fill(); }
    for (let i = 0; i < 6; i++) { const x = rr(s, 0, 1) * w; deadTree(s, x, mid[Math.floor(x)] + u, rr(s, 6, 14) * u, -Math.PI / 2 + rr(s, -0.2, 0.2), 1.5 * u, '#100c10', 5); }
    const fg = ridge(s, { y: 0.98, amp: 0.05, freq: 2, top: '#0c090c', bot: '#050405', rim: '#ffa070', lx: 0.75, rimA: 0.5, shape: (t) => bump(t, 0.4, 0.3) * 0.18 });
    const vx = w * 0.42;
    figure(s, { x: vx, y: fg[Math.floor(vx)] + u, h: h * 0.42, col: '#0a080a', rim: '#ffb080', lx: 1, pose: 'draw', prop: 'bow', hair: true, cape: 0.7, greyArm: '#9a9aa4' });
    ash(s, 30, '#b0a8a4', 0.4); vignette(s, 0.6);
  },
  /** Epilog Mirela: im Dornhain lehrt sie wieder Hexen, Licht ist geliehen */
  ep_mirela: (s) => {
    const { g, w, h, u } = s;
    sky(s, [[0, '#060a10'], [0.6, '#0e1a20'], [1, '#141e1c']]);
    moon(s, w * 0.5, h * 0.12, h * 0.07, { cracks: 1, seed: 63, halo: 0.7 });
    rays(s, w * 0.5, -h * 0.05, Math.PI / 2, 0.5, h * 1.1, 6, '#a8c8e8', 0.08);
    for (let i = 0; i < 3; i++) pines(s, -0.02, 1.02, 0.55 + i * 0.1, 0.25 - i * 0.03, 0.5 - i * 0.05, mix('#16222a', '#080c0e', i / 2), 1.2 - i * 0.3);
    fog(s, 0.62, 0.08, '#3a5a68', 0.4);
    poly(s, [0, h, 0, h * 0.78, w, h * 0.78, w, h], vgrad(s, h * 0.78, h, [[0, '#14201c'], [1, '#060a08']]));
    // Dornenbäume vorn
    deadTree(s, w * 0.05, h, h * 0.4, -Math.PI / 2 + 0.2, 4 * u, '#050706', 7);
    deadTree(s, w * 0.96, h, h * 0.42, -Math.PI / 2 - 0.25, 4 * u, '#050706', 7);
    // Lichtkugel
    const ox = w * 0.52, oy = h * 0.62;
    glow(s, ox, oy, w * 0.3, '#bfe0ff', 0.3); glow(s, ox, oy, 8 * u, '#ffffff', 0.8);
    blob(s, ox, h * 0.86, 50 * u, 8 * u, '#bfe0ff', 0.2, 'lighter');
    figure(s, { x: w * 0.36, y: h * 0.9, h: h * 0.38, col: '#081010', rim: '#c8e6ff', lx: 1, prop: 'staff', hood: true, robe: true, cape: 0.4, lit: '#c8e6ff' });
    for (const [x, sz, f] of [[0.48, 0.2, -1], [0.6, 0.22, -1], [0.68, 0.19, -1], [0.56, 0.17, 1]] as const) figure(s, { x: x * w, y: h * (0.88 + sz * 0.1), h: h * sz, col: '#081010', rim: '#c8e6ff', lx: x * w < ox ? 1 : -1, pose: x === 0.6 ? 'reach' : 'stand', hood: x !== 0.68, robe: true, cape: -2, face: f });
    g.save(); g.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 40; i++) { g.fillStyle = rgba('#d8f0a0', rr(s, 0.3, 0.9)); g.fillRect(Math.floor(rr(s, 0.05, 0.95) * w), Math.floor(rr(s, 0.4, 0.9) * h), Math.max(1, u), Math.max(1, u)); }
    g.restore();
    vignette(s, 0.75);
  },
  /** Epilog Archiv: Schriften des Zirkels werden abgeschrieben, bei Kerzenlicht */
  ep_archive: (s) => {
    const { g, w, h, u } = s;
    sky(s, [[0, '#0c0a0e'], [1, '#1a1210']]);
    // Bogenfenster mit Mond
    const ax = w * 0.5;
    g.fillStyle = vgrad(s, h * 0.06, h * 0.6, [[0, '#2a3450'], [1, '#4a5068']]); g.beginPath(); g.moveTo(ax - 18 * u, h * 0.6); g.lineTo(ax - 18 * u, h * 0.24); g.arc(ax, h * 0.24, 18 * u, Math.PI, 0); g.lineTo(ax + 18 * u, h * 0.6); g.fill();
    moon(s, ax + 6 * u, h * 0.22, 6 * u, { tone: 'grey', halo: 0.5, seed: 64, cracks: 1 });
    line(s, '#0c0a0e', Math.max(1, u * 1.2), ax, h * 0.06, ax, h * 0.6); line(s, '#0c0a0e', Math.max(1, u * 1.2), ax - 18 * u, h * 0.38, ax + 18 * u, h * 0.38);
    rays(s, ax, h * 0.3, Math.PI * 0.62, 0.3, h * 0.9, 6, '#8aa0c8', 0.08);
    // Regale
    for (const side of [-1, 1]) {
      const x0 = side < 0 ? 0 : w * 0.7, x1 = side < 0 ? w * 0.3 : w;
      rect(s, x0, 0, x1 - x0, h, '#160e0a');
      for (let y = h * 0.08; y < h * 0.86; y += 14 * u) {
        rect(s, x0, y + 11 * u, x1 - x0, 2 * u, '#2a1a10');
        for (let x = x0 + u; x < x1 - 2 * u; x += rr(s, 2, 4) * u) { const bh = rr(s, 7, 11) * u; rect(s, x, y + 11 * u - bh, rr(s, 1.5, 3) * u, bh, mix(['#4a2a1a', '#2a3a2a', '#3a2a3a', '#5a4a2a'][Math.floor(s.r() * 4)], '#000000', rr(s, 0, 0.5))); }
      }
    }
    // Pult mit Kerze und Schreiber
    const dx = w * 0.56, dy = h * 0.74;
    poly(s, [dx - 30 * u, dy, dx + 26 * u, dy - 4 * u, dx + 28 * u, dy, dx - 28 * u, dy + 4 * u], '#3a2414');
    rect(s, dx - 26 * u, dy + 3 * u, 3 * u, h - dy, '#1a0e08'); rect(s, dx + 22 * u, dy, 3 * u, h - dy, '#1a0e08');
    poly(s, [dx - 8 * u, dy - 1 * u, dx + 10 * u, dy - 3 * u, dx + 11 * u, dy - 1 * u, dx - 7 * u, dy + u], '#e8d8b0');
    for (let i = 0; i < 6; i++) rect(s, dx - 6 * u + i * 2.5 * u, dy - 1.5 * u, 2 * u, Math.max(1, u * 0.5), 'rgba(40,30,20,0.6)');
    rect(s, dx + 18 * u, dy - 9 * u, 2 * u, 7 * u, '#e8e0d0');
    flame(s, dx + 19 * u, dy - 11 * u, 0.9, '#fff0b0', '#ffa040', 1.6);
    figure(s, { x: dx - 20 * u, y: h * 0.98, h: h * 0.48, col: '#0e0a0a', rim: '#ffb060', lx: 1, pose: 'sit', hood: true, robe: true, cape: -2 });
    sparks(s, 40, dx + 10 * u, dy - 20 * u, 30 * u, 20 * u, '#ffd090', 0.5);
    vignette(s, 0.75);
  },
  /** Epilog Pilger: Die Aschenpilger fegen die Straßen von Lichtwacht; Hennek predigt */
  ep_pilgrims: (s) => {
    const { w, h, u } = s;
    sky(s, [[0, '#5a6a8a'], [0.5, '#c8b0a0'], [1, '#ffd8a8']], 0.6);
    glow(s, w * 0.5, h * 0.55, w * 0.3, '#fff0c8', 0.5);
    // Häuserfluchten in Perspektive
    for (const side of [-1, 1]) {
      for (let i = 0; i < 6; i++) {
        const t0 = i / 6, t1 = (i + 1) / 6, x0 = w * 0.5 + side * w * (0.06 + t0 * t0 * 0.6), x1 = w * 0.5 + side * w * (0.06 + t1 * t1 * 0.6);
        const top0 = h * (0.4 - t0 * 0.4), top1 = h * (0.4 - t1 * 0.4), bot0 = h * (0.6 + t0 * 0.45), bot1 = h * (0.6 + t1 * 0.45);
        poly(s, [x0, top0, x1, top1, x1, bot1, x0, bot0], side < 0 ? mix('#d8bc9c', '#a08470', (i % 2) * 0.3) : mix('#7a7480', '#5a5462', (i % 2) * 0.4));
        const sc2 = 1 + t0 * 3;
        for (let k = 1; k < 4; k++) { const tt = k / 4; line(s, 'rgba(50,32,28,0.35)', Math.max(1, u * 0.5 * sc2), x0 + (x1 - x0) * tt, top0 + (top1 - top0) * tt + 2 * u * sc2, x0 + (x1 - x0) * tt, bot0 + (bot1 - bot0) * tt); }
        line(s, 'rgba(50,32,28,0.4)', Math.max(1, u * 0.6 * sc2), x0, top0 + (bot0 - top0) * 0.45, x1, top1 + (bot1 - top1) * 0.45);
        if (i % 2 === 0) { const dx0 = x0 + (x1 - x0) * 0.6, dx1 = x0 + (x1 - x0) * 0.8; poly(s, [dx0, bot0 + (bot1 - bot0) * 0.6 - 9 * u * sc2, dx1, bot0 + (bot1 - bot0) * 0.8 - 9 * u * sc2, dx1, bot0 + (bot1 - bot0) * 0.8, dx0, bot0 + (bot1 - bot0) * 0.6], '#2a1c18'); }
        poly(s, [x0, top0, x1, top1, x1, bot1, x0, bot0], vgrad(s, Math.min(top0, top1), Math.max(bot0, bot1), [[0, side < 0 ? 'rgba(255,220,170,0.18)' : 'rgba(150,170,220,0.1)'], [1, 'rgba(40,24,24,0.5)']]));
        line(s, 'rgba(40,30,30,0.5)', Math.max(1, u * (0.6 + t0 * 1.2)), x1, top1, x1, bot1);
        poly(s, [x0, top0, (x0 + x1) / 2, top0 - h * 0.08 * (1 + t0), x1, top1], mix('#6a4a3a', '#4a3028', t0));
        const wxm = (x0 + x1) / 2, wym = (top0 + bot0) / 2;
        rect(s, wxm - 1.5 * u * (1 + t0 * 2), wym, 3 * u * (1 + t0 * 2), 4 * u * (1 + t0 * 2), i % 3 === 1 ? '#e8a850' : '#2a2028');
        if (i % 3 === 1) glow(s, wxm, wym + 2 * u * (1 + t0 * 2), 6 * u * (1 + t0), '#ffb060', 0.3);
      }
    }
    poly(s, [w * 0.44, h * 0.6, w * 0.56, h * 0.6, w * 1.1, h, -w * 0.1, h], vgrad(s, h * 0.6, h, [[0, '#a89888'], [1, '#5a4a40']]));
    for (let i = 0; i < 60; i++) { const t = s.r(), y = h * (0.6 + t * 0.4), x = w * 0.5 + (s.r() - 0.5) * w * (0.12 + t * 1.1); rect(s, x, y, rr(s, 2, 6) * u * (0.4 + t), Math.max(1, u * 0.6), rgba('#3a3030', 0.25)); }
    for (const side of [-1, 1]) poly(s, [w * 0.5 + side * w * 0.06, h * 0.6, w * 0.5 + side * w * 0.66, h * 1.05, w * 0.5 + side * w * 0.5, h * 1.05], rgba('#8a848c', 0.55));
    rays(s, w * 0.5, h * 0.5, Math.PI / 2, 1.2, h * 0.6, 8, '#ffe0b0', 0.1);
    // Aschehaufen, Pilger mit Besen
    for (const [x, y, sz, f] of [[0.24, 0.9, 0.3, 1], [0.7, 0.86, 0.26, -1], [0.4, 0.74, 0.15, 1], [0.6, 0.72, 0.13, -1], [0.82, 0.97, 0.34, -1]] as const) {
      blob(s, x * w + f * sz * h * 0.3, y * h, sz * h * 0.3, sz * h * 0.06, '#6a6470', 0.7);
      figure(s, { x: x * w, y: y * h, h: sz * h, col: '#2a2228', rim: '#fff0c8', lx: f > 0 ? 1 : -1, prop: 'broom', hood: true, robe: true, cape: 0.1, face: f });
    }
    rect(s, w * 0.5 - 5 * u, h * 0.7, 10 * u, 5 * u, '#3a2a1a');
    figure(s, { x: w * 0.5, y: h * 0.7, h: h * 0.2, col: '#2a2024', rim: '#fff0c8', lx: 1, pose: 'raise', robe: true, cape: 0.2 });
    for (let i = 0; i < 6; i++) figure(s, { x: w * (0.43 + i * 0.03), y: h * 0.8, h: h * 0.12, col: '#1e1a1e', rim: '#ffe8c0', lx: 1, hood: i % 2 === 0, cape: 0.1, face: i < 3 ? 1 : -1 });
    sparks(s, 50, w * 0.5, h * 0.5, w * 0.3, h * 0.3, '#fff0d0', 0.4);
    vignette(s, 0.5);
  },
  /** Epilog Jaro: der Brunnen, den er gebaut hat, vor dem Rathaus von Lichtwacht */
  ep_jaro: (s) => {
    const { g, w, h, u } = s;
    sky(s, [[0, '#1a1a2e'], [0.5, '#5a4a5a'], [1, '#d8906a']], 0.62);
    moon(s, w * 0.82, h * 0.16, h * 0.06, { tone: 'pale', halo: 0.4, seed: 65, cracks: 1 });
    town(s, { x0: -0.02, x1: 0.24, base: 0.645, hMin: 0.06, hMax: 0.12, col: '#2a2230', roof: '#1a141c', win: 0.25, rim: '#ffb080', lx: 0.9, smoke: '#4a3a44' });
    town(s, { x0: 0.76, x1: 1.02, base: 0.645, hMin: 0.06, hMax: 0.12, col: '#2a2230', roof: '#1a141c', win: 0.25, rim: '#ffb080', lx: 0.9, smoke: '#4a3a44' });
    // Rathaus
    rect(s, w * 0.22, h * 0.22, w * 0.56, h * 0.42, vgrad(s, h * 0.22, h * 0.64, [[0, '#c8b8a8'], [1, '#6a5a58']]));
    bricks(s, w * 0.22, h * 0.22, w * 0.56, h * 0.42, 10 * u, 4 * u, 0.22);
    rect(s, w * 0.22, h * 0.22, w * 0.56, h * 0.42, vgrad(s, h * 0.22, h * 0.64, [[0, 'rgba(255,170,110,0.12)'], [1, 'rgba(20,10,20,0.35)']]));
    poly(s, [w * 0.2, h * 0.22, w * 0.5, h * 0.06, w * 0.8, h * 0.22], vgrad(s, h * 0.06, h * 0.22, [[0, '#5a4038'], [1, '#2a1c1c']]));
    for (let k = 1; k < 6; k++) { const y = h * (0.06 + k * 0.032); line(s, 'rgba(10,6,6,0.4)', Math.max(1, u * 0.5), w * 0.5 - (y - h * 0.06) / (h * 0.16) * w * 0.3, y, w * 0.5 + (y - h * 0.06) / (h * 0.16) * w * 0.3, y); }
    rect(s, w * 0.2, h * 0.22, w * 0.6, 2 * u, '#2a1c1c');
    for (let i = 0; i < 4; i++) rect(s, w * (0.42 + i * 0.05), h * 0.58, 3 * u, h * 0.06, '#8a7a70');
    for (let i = 0; i < 3; i++) rect(s, w * (0.38 - i * 0.01), h * (0.635 + i * 0.012), w * (0.24 + i * 0.02), h * 0.012, mix('#7a6a60', '#4a3e3a', i / 3));
    for (let i = 0; i < 5; i++) { const x = w * (0.28 + i * 0.11); g.fillStyle = '#2a2430'; g.beginPath(); g.moveTo(x - 4 * u, h * 0.5); g.lineTo(x - 4 * u, h * 0.36); g.arc(x, h * 0.36, 4 * u, Math.PI, 0); g.lineTo(x + 4 * u, h * 0.5); g.fill(); if (i % 2) lamp(s, x, h * 0.44, C.win, 0.9, 6); }
    rect(s, w * 0.49, h * 0.1, 2 * u, h * 0.12, '#2a2020'); poly(s, [w * 0.49 + 2 * u, h * 0.1, w * 0.49 + 14 * u, h * 0.12, w * 0.49 + 2 * u, h * 0.15], '#a83a2a');
    // Platz
    poly(s, [0, h, 0, h * 0.64, w, h * 0.64, w, h], vgrad(s, h * 0.64, h, [[0, '#8a7a6a'], [1, '#3a3028']]));
    for (let y = h * 0.66; y < h; y += 3 * u) for (let x = (y / u % 2) * 2 * u; x < w; x += rr(s, 4, 9) * u * (1 + (y - h * 0.64) / h)) rect(s, x, y, Math.max(1, u * 0.6), Math.max(1, u * 0.5), 'rgba(30,20,16,0.3)');
    // Brunnen
    const bx = w * 0.5, by = h * 0.84;
    g.fillStyle = '#5a5258'; g.beginPath(); g.ellipse(bx, by, 26 * u, 7 * u, 0, 0, TAU); g.fill();
    rect(s, bx - 26 * u, by - 9 * u, 52 * u, 9 * u, vgrad(s, by - 9 * u, by, [[0, '#a89c94'], [1, '#5a5258']]));
    g.fillStyle = '#1a2a3a'; g.beginPath(); g.ellipse(bx, by - 9 * u, 24 * u, 5 * u, 0, 0, TAU); g.fill();
    g.fillStyle = '#c8bcb0'; g.beginPath(); g.ellipse(bx, by - 9 * u, 26 * u, 6.5 * u, 0, Math.PI, TAU); g.lineTo(bx + 24 * u, by - 9 * u); g.ellipse(bx, by - 9 * u, 24 * u, 5 * u, 0, TAU, Math.PI, true); g.fill();
    line(s, '#2a1e18', Math.max(1, u * 1.5), bx - 20 * u, by - 9 * u, bx - 20 * u, by - 36 * u); line(s, '#2a1e18', Math.max(1, u * 1.5), bx + 20 * u, by - 9 * u, bx + 20 * u, by - 36 * u);
    poly(s, [bx - 26 * u, by - 34 * u, bx, by - 46 * u, bx + 26 * u, by - 34 * u], '#3a2418');
    line(s, '#2a1e18', Math.max(1, u * 2), bx - 20 * u, by - 30 * u, bx + 20 * u, by - 30 * u); line(s, '#4a3a30', Math.max(0.7, u * 0.5), bx + 4 * u, by - 30 * u, bx + 4 * u, by - 18 * u);
    rect(s, bx + 2 * u, by - 18 * u, 4 * u, 4 * u, '#3a2a1a');
    figure(s, { x: bx + 34 * u, y: by + 4 * u, h: h * 0.36, col: '#1e1618', rim: '#ffb080', lx: 1, prop: 'bucket', cape: 0.2, face: -1 });
    for (const lx of [0.15, 0.85]) { line(s, '#1a1414', Math.max(1, u), w * lx, h * 0.9, w * lx, h * 0.6); lamp(s, w * lx, h * 0.59, '#ffc070', 1, 10); }
    figure(s, { x: w * 0.2, y: h * 0.8, h: h * 0.18, col: '#1e1618', rim: '#ffb080', lx: 1, pose: 'walk', cape: 0.3 });
    vignette(s, 0.55);
  },
  /** Epilog Jorin: Briefe in Hohenast, Bruder und Schwester, die Raben folgen aus Freundschaft */
  ep_jorin: (s) => {
    const { w, h, u } = s;
    sky(s, [[0, '#3a4258'], [0.6, '#8a8c9c'], [1, '#c8c0c0']], 0.6);
    ridge(s, { y: 0.4, amp: 0.18, freq: 3, sharp: true, top: '#8a90a4', bot: '#7a8094', rim: '#f0f0f8', lx: 0.3, rimA: 0.5, snow: 0.34, snowCol: '#e8ecf4' });
    fog(s, 0.44, 0.05, '#c8ccd8', 0.5);
    // Straße mit steilen Dächern
    for (const side of [-1, 1]) for (let i = 0; i < 5; i++) {
      const t = i / 5, x = w * 0.5 + side * w * (0.12 + t * 0.4), bw = (14 + t * 26) * u, bh = (14 + t * 30) * u, by = h * (0.62 + t * 0.4);
      rect(s, x - bw / 2, by - bh, bw, bh + h, mix('#4a3a34', '#2a201c', t));
      poly(s, [x - bw / 2 - 2 * u, by - bh, x, by - bh - bw * 0.9, x + bw / 2 + 2 * u, by - bh], '#2a2024');
      const ex = side > 0 ? x - bw / 2 - 2 * u : x + bw / 2 + 2 * u;
      poly(s, [x, by - bh - bw * 0.9, ex, by - bh, ex - side * 3 * u * (1 + t), by - bh + u, x, by - bh - bw * 0.9 + 4 * u * (1 + t)], rgba('#f0f4ff', 0.9));
      rect(s, x - bw / 2 - 2 * u, by - bh - u, bw + 4 * u, 2 * u * (1 + t), rgba('#e8ecf8', 0.8));
      lamp(s, x - side * bw * 0.2, by - bh * 0.5, C.win, 1, 6 + t * 6);
    }
    poly(s, [w * 0.4, h * 0.62, w * 0.6, h * 0.62, w * 1.1, h, -w * 0.1, h], vgrad(s, h * 0.62, h, [[0, '#c8ccd8'], [1, '#f0f2f8']]));
    for (let i = 0; i < 40; i++) { const t = s.r(); rect(s, w * 0.5 + (s.r() - 0.5) * w * (0.2 + t), h * (0.62 + t * 0.38), rr(s, 1, 3) * u, Math.max(1, u * 0.6), 'rgba(90,96,120,0.25)'); }
    figure(s, { x: w * 0.47, y: h * 0.86, h: h * 0.32, col: '#1e1a22', rim: '#ffffff', lx: -1, pose: 'walk', prop: 'bag', cape: 0.4 });
    figure(s, { x: w * 0.56, y: h * 0.86, h: h * 0.24, col: '#2a1e22', rim: '#ffffff', lx: -1, pose: 'walk', hair: true, cape: 0.3, prop: 'letter' });
    for (let i = 0; i < 9; i++) raven(s, rr(s, 0.25, 0.8) * w, rr(s, 0.12, 0.5) * h, rr(s, 2.5, 5) * u, '#101014', rr(s, -0.4, 0.8));
    raven(s, w * 0.6, h * 0.54, 3 * u, '#101014', 0.2);
    ash(s, 150, '#ffffff', 0.85, 0, 1, 0.2);
    vignette(s, 0.45);
  },
  /** Epilog Mutter: ein Brief, den es nicht gibt; Brot und Meer; das Fährmannslied */
  ep_mother: (s) => {
    const { w, h, u } = s;
    sky(s, [[0, '#1a1a2e'], [0.4, '#4a3a50'], [0.62, '#c07a60'], [0.7, '#f0a868']], 0.7);
    glow(s, w * 0.36, h * 0.66, w * 0.4, '#ffb070', 0.4, 0.4);
    moon(s, w * 0.78, h * 0.18, h * 0.07, { cracks: 1, seed: 66, halo: 0.5 });
    clouds(s, 0.3, 0.5, '#5a4050', 0.35, 5, '#ffc090', 0.36);
    ridge(s, { y: 0.64, amp: 0.05, freq: 3, top: '#2a2030', bot: '#201828', rim: '#ffb080', lx: 0.36, rimA: 0.4, shape: (t) => (t < 0.5 ? -1 : 0) });
    sea(s, 0.66, { top: '#4a3a48', bot: '#100c14', glint: '#ffc080', gx: 0.36, gw: 0.08, ga: 0.7 });
    // Steg
    const py = h * 0.84;
    rect(s, w * 0.45, py, w * 0.6, 4 * u, '#1a1210'); for (let x = w * 0.48; x < w; x += 12 * u) rect(s, x, py, 2 * u, h, '#120c0a');
    rect(s, w * 0.45, py, w * 0.6, Math.max(1, u), rgba('#ffb070', 0.6));
    boat(s, w * 0.6, h * 0.92, 28 * u, '#0e0a0c', true, 0);
    figure(s, { x: w * 0.5, y: py, h: h * 0.3, col: '#120c10', rim: '#ffb070', lx: -1, pose: 'sit', prop: 'letter', cape: 0.3, face: -1 });
    vignette(s, 0.6);
  },
};

/** Alle Story-Bild-IDs, die eigene Bilder haben */
export const STORY_IMAGE_IDS: string[] = Object.keys(SCENES);

// ───────────────────────────── Einstieg ─────────────────────────────

function makeCanvas(w: number, h: number): HTMLCanvasElement {
  const c = document.createElement('canvas'); c.width = w; c.height = h; return c;
}
/** Malt fn in interner Auflösung (iw Pixel Breite) und gibt die kleine Leinwand zurück */
function paintSmall(cw: number, ch: number, iw: number, seed: number, fn: Paint, fin: Finish | null): HTMLCanvasElement {
  const k = Math.max(1, Math.round(cw / iw));
  const w = Math.max(16, Math.round(cw / k)), h = Math.max(9, Math.round(ch / k));
  const off = makeCanvas(w, h);
  const g = off.getContext('2d', { willReadFrequently: true })!;
  const s: S = { g, w, h, u: w / 240, r: rng(seed) };
  try { fn(s); }
  catch {
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
    g.clearRect(0, 0, w, h); s.r = rng(seed ^ 0x9e3779b9); fallbackScene(s);
  }
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
  if (fin) finish(s, fin);
  return off;
}
function blit(src: HTMLCanvasElement, dst: HTMLCanvasElement): void {
  const g = dst.getContext('2d')!;
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.imageSmoothingEnabled = false; g.globalCompositeOperation = 'source-over';
  g.clearRect(0, 0, dst.width, dst.height); g.drawImage(src, 0, 0, src.width, src.height, 0, 0, dst.width, dst.height); g.restore();
}

/** Malt das Story-Bild id auf c (beliebige 16:9-Größe). Unbekannte IDs bekommen ein Ersatzbild (Mond über Landschaft). */
export function paintStory(id: string, c: HTMLCanvasElement): void {
  if (c.width < 2 || c.height < 2) return;
  const fn = SCENES[id] ?? fallbackScene;
  blit(paintSmall(c.width, c.height, STORY_W, hash(id), fn, {}), c);
}

// ───────────────────────────── Titelbild ─────────────────────────────

interface TitleCache { key: string; bg: HTMLCanvasElement; fog: HTMLCanvasElement; fg: HTMLCanvasElement; mx: number; my: number; mr: number; k: number; flakes: Float32Array; }
let titleCache: TitleCache | null = null;
const T_MX = 0.66, T_MY = 0.36, T_MR = 0.26;

function titleBg(s: S): void {
  const { w, h } = s;
  sky(s, [[0, '#05040a'], [0.4, '#121222'], [0.7, '#262434'], [1, '#2e2a34']]);
  stars(s, 160, 0.7, 0.8);
  moon(s, w * T_MX, h * T_MY, h * T_MR, { cracks: 6, halo: 1.1, ash: 1.6, seed: 4242, shade: 0.6, dim: 0.18 });
  clouds(s, 0.62, 0.72, '#1c1a26', 0.5, 6, C.cold, T_MX);
  ridge(s, { y: 0.72, amp: 0.08, freq: 3, top: '#24222e', bot: '#1c1a24', rim: C.moonRim, lx: T_MX, rimA: 0.3 });
  sea(s, 0.74, { top: '#181a26', bot: '#07080c', glint: '#c8d0e8', gx: T_MX, gw: 0.08, ga: 0.6 });
}
function titleFog(s: S): void {
  const { w, h } = s;
  for (let i = 0; i < 26; i++) blob(s, (i / 26) * w + rr(s, -0.02, 0.02) * w, h * rr(s, 0.7, 0.8), rr(s, 0.1, 0.2) * w, rr(s, 0.02, 0.05) * h, '#5a6074', rr(s, 0.15, 0.3));
}
function titleFg(s: S): void {
  const { g, w, h, u } = s;
  // Klippe links, steil zum Meer abfallend
  const n = noise(s.r), pts: number[] = [-2, h + 2, -2, h * 0.6];
  for (let i = 0; i <= 24; i++) { const t = i / 24; pts.push(t * w * 0.36, h * (0.62 - Math.sin(t * Math.PI * 0.5) * 0.02) + (n(i * 0.7) - 0.5) * 4 * u); }
  for (let i = 0; i <= 12; i++) { const t = i / 12; pts.push(w * (0.36 + Math.sin(t * 2.3) * 0.02 + (n(i * 1.3 + 9) - 0.5) * 0.025 + t * 0.03), h * (0.62 + t * 0.4)); }
  pts.push(-2, h + 2);
  poly(s, pts, vgrad(s, h * 0.6, h, [[0, '#121018'], [1, '#050407']]));
  g.save(); g.beginPath(); g.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]); g.closePath(); g.clip();
  for (let i = 0; i < 120; i++) { const x = s.r() * w * 0.4, y = h * rr(s, 0.62, 1); line(s, s.r() < 0.4 ? rgba(C.moonRim, 0.12) : 'rgba(0,0,0,0.3)', Math.max(1, u * 0.6), x, y, x + rr(s, -2, 2) * u, y + rr(s, 3, 8) * u); }
  g.restore();
  // Randlicht an der Kante zur Mondseite
  for (let i = 52; i < pts.length - 4; i += 2) rect(s, pts[i] - u, pts[i + 1], Math.max(1, u * 1.2), 3 * u, rgba(C.moonRim, 0.35));
  for (let i = 4; i < 54; i += 2) rect(s, pts[i], pts[i + 1], 2 * u, Math.max(1, u * 0.6), rgba(C.moonRim, 0.3));
  // Turmruine mit einem warmen Fenster
  const tx = w * 0.09, tb = h * 0.63;
  poly(s, [tx - 10 * u, tb, tx - 10 * u, tb - h * 0.36, tx - 6 * u, tb - h * 0.39, tx - 2 * u, tb - h * 0.34, tx + 2 * u, tb - h * 0.31, tx + 6 * u, tb - h * 0.27, tx + 10 * u, tb - h * 0.24, tx + 10 * u, tb], '#0b0a10');
  rect(s, tx + 9 * u, tb - h * 0.24, Math.max(1, u), h * 0.24, rgba(C.moonRim, 0.45));
  for (let y = tb - h * 0.3; y < tb; y += 6 * u) rect(s, tx - 10 * u, y, 20 * u, Math.max(1, u * 0.5), 'rgba(80,90,120,0.12)');
  rect(s, tx - 2 * u, tb - h * 0.22, 3 * u, 5 * u, '#ffb050'); glow(s, tx, tb - h * 0.21, 22 * u, '#ff9a40', 0.35);
  // Gras an der Kante
  for (let i = 0; i < 60; i++) { const x = rr(s, 0.12, 0.36) * w, y = h * 0.62 + (n(x / w * 24 * 0.7) - 0.5) * 4 * u; line(s, '#08070b', Math.max(0.7, u * 0.5), x, y + u, x + rr(s, 0, 3) * u, y - rr(s, 2, 5) * u); }
  // Der Wanderer am Abgrund
  figure(s, { x: w * 0.3, y: h * 0.625, h: h * 0.2, col: '#060509', rim: '#b8c8ec', lx: 1, prop: 'sword', cape: 1 });
  // Felsen rechts unten
  ridge(s, { y: 1.02, amp: 0.05, freq: 3, top: '#0c0b10', bot: '#050407', rim: C.moonRim, lx: T_MX, rimA: 0.5, shape: (t) => bump(t, 0.9, 0.16) * 0.1 });
}

/**
 * Hintergrund des Titelbildschirms: großer Mond Selume über dem Meer, fallende Asche.
 * Statische Ebenen werden je Größe einmal gemalt; pro Bild nur Mond-Glühen, Nebelzug und Asche.
 */
export function paintTitle(c: HTMLCanvasElement, t: number): void {
  const W = c.width, H = c.height;
  if (W < 2 || H < 2) return;
  const key = `${W}x${H}`;
  if (!titleCache || titleCache.key !== key) {
    const up = (src: HTMLCanvasElement): HTMLCanvasElement => { const d = makeCanvas(W, H); blit(src, d); return d; };
    const k = Math.max(1, Math.round(W / TITLE_W));
    const r = rng(9001), n = 170, flakes = new Float32Array(n * 6);
    for (let i = 0; i < n; i++) { flakes[i * 6] = r(); flakes[i * 6 + 1] = r(); flakes[i * 6 + 2] = 0.02 + r() * 0.05; flakes[i * 6 + 3] = r() * 0.015; flakes[i * 6 + 4] = r() * TAU; flakes[i * 6 + 5] = r(); }
    titleCache = {
      key, k, flakes,
      bg: up(paintSmall(W, H, TITLE_W, 4242, titleBg, {})),
      fog: up(paintSmall(W, H, TITLE_W, 4243, titleFog, null)),
      fg: up(paintSmall(W, H, TITLE_W, 4244, titleFg, { alpha: true, smear: 0, tex: 0 })),
      mx: W * T_MX, my: H * T_MY, mr: H * T_MR,
    };
  }
  const tc = titleCache, g = c.getContext('2d')!;
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; g.imageSmoothingEnabled = false;
  g.drawImage(tc.bg, 0, 0);
  // Mond-Glühen (langsames Atmen)
  const p = 0.5 + 0.5 * Math.sin(t * 0.7), gr = g.createRadialGradient(tc.mx, tc.my, tc.mr * 0.9, tc.mx, tc.my, tc.mr * 2.2);
  gr.addColorStop(0, `rgba(150,170,215,${(0.1 + 0.08 * p).toFixed(3)})`); gr.addColorStop(1, 'rgba(150,170,215,0)');
  g.globalCompositeOperation = 'lighter'; g.fillStyle = gr; g.fillRect(tc.mx - tc.mr * 2.2, tc.my - tc.mr * 2.2, tc.mr * 4.4, tc.mr * 4.4);
  g.globalCompositeOperation = 'source-over';
  // Nebel zieht
  const off = Math.floor(((t * 0.012) % 1) * W / tc.k) * tc.k;
  g.globalAlpha = 0.9; g.drawImage(tc.fog, -off, 0); g.drawImage(tc.fog, W - off, 0); g.globalAlpha = 1;
  g.drawImage(tc.fg, 0, 0);
  // Asche
  const k = tc.k, f = tc.flakes, n = f.length / 6;
  const cols = ['rgba(150,146,150,0.45)', 'rgba(185,180,180,0.7)', 'rgba(220,214,210,0.9)'];
  for (let b = 0; b < 3; b++) {
    g.fillStyle = cols[b];
    for (let i = b; i < n; i += 3) {
      const j = i * 6, sp = f[j + 2] * (0.6 + b * 0.4);
      const y = ((f[j + 1] + t * sp) % 1.04) - 0.02;
      const x = (((f[j] + t * sp * 0.35 + Math.sin(t * 0.8 + f[j + 4]) * f[j + 3]) % 1) + 1) % 1;
      const sz = (f[j + 5] > 0.85 ? 2 : 1) * k;
      g.fillRect(Math.floor(x * W / k) * k, Math.floor(y * H / k) * k, sz, sz);
    }
  }
  g.restore();
}
