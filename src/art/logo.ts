/**
 * Schriftzug „MOONSWORN“ (eigene, kantige Lettern ohne Schrift-Import) vor einem gesprungenen Aschenmond,
 * dazu das App-Zeichen: grauer Mond mit Riss, davor ein Schwert im Nachtboden.
 */
import { Pix, artRng, type Reg } from './pix';
import { C } from './palette';

// Lettern 7×10 (M und W 9×10), # = gefüllt. Kantig, unten leicht gespornt.
const GLYPHS: Record<string, string[]> = {
  A: ['..###..', '.##.##.', '##...##', '##...##', '##...##', '#######', '##...##', '##...##', '##...##', '##...##'],
  S: ['.######', '##.....', '##.....', '##.....', '.#####.', '.....##', '.....##', '.....##', '.....##', '######.'],
  C: ['.######', '##.....', '##.....', '##.....', '##.....', '##.....', '##.....', '##.....', '##.....', '.######'],
  H: ['##...##', '##...##', '##...##', '##...##', '#######', '##...##', '##...##', '##...##', '##...##', '##...##'],
  E: ['#######', '##.....', '##.....', '##.....', '######.', '##.....', '##.....', '##.....', '##.....', '#######'],
  N: ['##...##', '###..##', '####.##', '##.####', '##..###', '##...##', '##...##', '##...##', '##...##', '##...##'],
  M: ['##.....##', '###...###', '####.####', '##.###.##', '##..#..##', '##.....##', '##.....##', '##.....##', '##.....##', '##.....##'],
  O: ['.#####.', '##...##', '##...##', '##...##', '##...##', '##...##', '##...##', '##...##', '##...##', '.#####.'],
  D: ['#####..', '##..##.', '##...##', '##...##', '##...##', '##...##', '##...##', '##...##', '##..##.', '#####..'],
  W: ['##.....##', '##.....##', '##.....##', '##.....##', '##.....##', '##..#..##', '##.###.##', '####.####', '###...###', '##.....##'],
  R: ['######.', '##...##', '##...##', '##...##', '######.', '##.##..', '##..##.', '##...##', '##...##', '##...##'],
};
const K = 3; // Maßstab der Lettern

/** Eine Letter als Maske (Maßstab K, Ecken abgeschrägt) */
function glyphMask(ch: string): { w: number; h: number; m: Uint8Array } {
  const rows = GLYPHS[ch], gw = rows[0].length, gh = rows.length, w = gw * K, h = gh * K, m = new Uint8Array(w * h);
  const on = (x: number, y: number) => x >= 0 && y >= 0 && x < gw && y < gh && rows[y][x] === '#';
  for (let y = 0; y < gh; y++) for (let x = 0; x < gw; x++) {
    if (!on(x, y)) continue;
    for (let j = 0; j < K; j++) for (let i = 0; i < K; i++) {
      // Außenecken kappen (je ein Pixel), so wirken die Lettern gemeißelt
      const L = i === 0 && !on(x - 1, y), R = i === K - 1 && !on(x + 1, y), T = j === 0 && !on(x, y - 1), B = j === K - 1 && !on(x, y + 1);
      if ((L && T) || (R && T) || (L && B) || (R && B)) continue;
      m[(y * K + j) * w + x * K + i] = 1;
    }
    // Innenecke füllen: Diagonale Nachbarn verbinden (für N und M)
    for (const [dx, dy] of [[1, 1], [-1, 1]]) if (on(x + dx, y + dy) && !on(x + dx, y) && !on(x, y + dy)) {
      const cx = dx > 0 ? x * K + K : x * K - 1, cy = y * K + K;
      if (cx >= 0 && cx < w) m[cy * w + cx] = 1;
      const cx2 = dx > 0 ? x * K + K - 1 : x * K, cy2 = y * K + K;
      if (cy2 < h) m[cy2 * w + cx2] = 1;
    }
  }
  return { w, h, m };
}

/** Bayer-Matrix für geordnetes Dithering */
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

/** Gesprungener Aschenmond: Licht von oben links, Krater, glühende Risse, ausgebrochenes Stück */
function ashMoon(g: Pix, cx: number, cy: number, r: number, seed: number, opt: { ramp?: number[]; bite?: boolean } = {}): void {
  const ramp = opt.ramp ?? [C.dusk, C.slate, C.smoke, C.ash, C.ashL, C.pale];
  const rnd = artRng(seed);
  const m = new Pix(g.w, g.h);
  const L = [-0.55, -0.6, 0.58], ll = Math.hypot(L[0], L[1], L[2]);
  const craters: [number, number, number][] = [];
  for (let i = 0; i < Math.max(4, Math.round(r / 4)); i++) {
    const a = rnd() * Math.PI * 2, d = Math.sqrt(rnd()) * r * 0.78;
    craters.push([cx + Math.cos(a) * d, cy + Math.sin(a) * d, r * (0.06 + rnd() * 0.12)]);
  }
  const bite: [number, number, number] = [cx + r * 0.78, cy + r * 0.58, r * 0.34];
  const inBite = (x: number, y: number) => opt.bite !== false && Math.hypot(x - bite[0], y - bite[1]) < bite[2] + Math.sin(Math.atan2(y - bite[1], x - bite[0]) * 7) * 1.3;
  for (let y = Math.floor(cy - r - 1); y <= cy + r + 1; y++) for (let x = Math.floor(cx - r - 1); x <= cx + r + 1; x++) {
    const nx = (x + 0.5 - cx) / r, ny = (y + 0.5 - cy) / r, q = nx * nx + ny * ny;
    if (q > 1 || inBite(x + 0.5, y + 0.5)) continue;
    const nz = Math.sqrt(1 - q);
    let b = (nx * L[0] + ny * L[1] + nz * L[2]) / ll; // -1..1
    for (const [kx, ky, kr] of craters) {
      const d = Math.hypot(x + 0.5 - kx, y + 0.5 - ky);
      if (d < kr) b -= 0.22 * (1 - (x + 0.5 - kx + y + 0.5 - ky) / (kr * 2.4)); // Mulde: oben links im Schatten
      else if (d < kr + 1.1 && x + 0.5 > kx && y + 0.5 > ky) b += 0.16; // Kraterrand unten rechts im Licht
    }
    const v = Math.max(0, Math.min(0.999, (b + 0.35) / 1.25)) * (ramp.length - 1);
    const lo = Math.floor(v), f = v - lo;
    const th = (BAYER[(y & 3) * 4 + (x & 3)] + 0.5) / 16;
    m.px(x, y, ramp[Math.min(ramp.length - 1, lo + (f > th ? 1 : 0))]);
  }
  // Risse: Zickzack-Wege vom Bruch aus, dunkel mit glimmender Glut
  const cracks = Math.max(3, Math.round(r / 7));
  for (let k = 0; k < cracks; k++) {
    let x = bite[0] - bite[2] * 0.8 + (rnd() - 0.5) * 3, y = bite[1] - bite[2] * 0.6 + (rnd() - 0.5) * 3;
    let a = Math.PI + 0.9 + (k / cracks) * 1.6 + (rnd() - 0.5) * 0.4;
    const len = r * (0.45 + rnd() * 0.75);
    for (let s = 0; s < len; s++) {
      a += (rnd() - 0.5) * 0.9;
      x += Math.cos(a); y += Math.sin(a);
      if (!m.get(x, y)) break;
      m.px(x, y, C.ink);
      if (s < len * 0.5 && rnd() < 0.5) m.px(x + (rnd() < 0.5 ? 1 : 0), y + 1, s < len * 0.25 ? C.ember : C.wine);
      if (rnd() < 0.08 && s > 3) { // Seitenast
        let bx = x, by = y, ba = a + (rnd() < 0.5 ? 1 : -1) * 1.1;
        for (let t = 0; t < r * 0.18; t++) { ba += (rnd() - 0.5) * 0.7; bx += Math.cos(ba); by += Math.sin(ba); if (!m.get(bx, by)) break; m.px(bx, by, C.ink); }
      }
    }
  }
  // Bruchkante glüht
  if (opt.bite !== false) for (let y = 0; y < m.h; y++) for (let x = 0; x < m.w; x++) {
    if (!m.get(x, y)) continue;
    if (inBite(x - 0.5, y - 0.5) || inBite(x + 0.5, y - 0.5) || inBite(x - 0.5, y + 1.5) || inBite(x + 1.5, y + 0.5)) m.px(x, y, rnd() < 0.5 ? C.ember : C.wine);
  }
  m.outline(C.ink);
  // Lichtkante oben links (Silberrand)
  for (let y = 0; y < m.h; y++) for (let x = 0; x < m.w; x++) {
    const c = m.get(x, y);
    if (c <= 1) continue;
    const nx = x + 0.5 - cx, ny = y + 0.5 - cy;
    if (nx + ny < -r * 0.5 && (m.get(x - 1, y) <= 1 || m.get(x, y - 1) <= 1)) m.px(x, y, C.bone);
  }
  g.blit(m, 0, 0);
  // Bruchstücke, die davontreiben
  for (let i = 0; i < 4; i++) {
    const a = 0.3 + rnd() * 0.9, d = r + 2 + rnd() * r * 0.25, s = 1 + rnd() * Math.max(1, r / 14);
    const fx = cx + Math.cos(a) * d * 1.02, fy = cy + Math.sin(a) * d;
    if (fx < 1 || fy < 1 || fx > g.w - 2 || fy > g.h - 2) continue;
    const pts = [fx - s, fy - s * 0.4, fx + s * 0.5, fy - s, fx + s, fy + s * 0.6, fx - s * 0.3, fy + s];
    const f = new Pix(g.w, g.h); f.poly(pts, C.smoke); f.shade(); f.outline(C.ink); g.blit(f, 0, 0);
  }
}

/** Fallende Asche (feste Saat) */
function ash(g: Pix, n: number, seed: number, avoid?: (x: number, y: number) => boolean): void {
  const rnd = artRng(seed);
  for (let i = 0; i < n; i++) {
    const x = Math.floor(rnd() * g.w), y = Math.floor(rnd() * g.h), t = rnd();
    if (avoid && avoid(x, y)) continue;
    const c = t < 0.1 ? C.orange : t < 0.18 ? C.ember : t < 0.55 ? C.ash : C.smoke;
    g.px(x, y, c);
    if (t > 0.8) g.px(x + 1, y + 1, C.slate); // Flocke mit Schweif
  }
}

function logo(g: Pix): void {
  const word = 'MOONSWORN', gap = 3;
  const masks = [...word].map(glyphMask);
  const totalW = masks.reduce((a, m) => a + m.w, 0) + gap * (word.length - 1);
  const x0 = Math.round((g.w - totalW) / 2), y0 = 34;
  // Mond hinter dem Wort
  ashMoon(g, 128, 47, 44, 4711, { ramp: [C.dusk, C.slate, C.smoke, C.ash, C.ashL] });
  // Schrift erst auf eigener Ebene: Verlauf Silber → Stahl, Glanzlinie, Kontur
  const T = new Pix(g.w, g.h);
  let x = x0;
  const grad = [C.light, C.silver, C.silver, C.silver, C.silver, C.silver, C.steelL, C.silver, C.steelL, C.steelL, C.steelL, C.steelL, C.steelL, C.steelL, C.steelL, C.steel, C.steelL, C.steel, C.steel, C.steel, C.steel, C.steel, C.steel, C.steelM, C.steel, C.steelM, C.steelM, C.steelM, C.steelM, C.steelM];
  for (const mk of masks) {
    for (let j = 0; j < mk.h; j++) for (let i = 0; i < mk.w; i++) if (mk.m[j * mk.w + i]) T.px(x + i, y0 + j, grad[Math.min(grad.length - 1, j)]);
    x += mk.w + gap;
  }
  // Licht von links: linke Kanten heller, rechte dunkler
  const src = T.clone();
  for (let y = 0; y < T.h; y++) for (let xx = 0; xx < T.w; xx++) {
    if (!src.get(xx, y)) continue;
    if (!src.get(xx - 1, y)) T.px(xx, y, C.light);
    else if (!src.get(xx + 1, y)) T.px(xx, y, C.steelM);
    if (!src.get(xx, y + 1)) T.px(xx, y, C.steelD);
  }
  // Mittlerer Gravurstrich: ein heller Strich quer durch, wie eingeschlagen
  for (let xx = 0; xx < T.w; xx++) if (src.get(xx, y0 + 13) && src.get(xx, y0 + 14)) T.px(xx, y0 + 13, C.steelM);
  T.outline(C.ink);
  // Schlagschatten nach unten rechts
  const sh = new Pix(g.w, g.h);
  for (let y = 0; y < T.h; y++) for (let xx = 0; xx < T.w; xx++) if (T.get(xx, y)) { sh.px(xx + 1, y + 2, C.night); sh.px(xx + 2, y + 3, C.night); }
  // Asche vor dem Mond, aber nicht auf der Schrift
  ash(g, 150, 99, (ax, ay) => !!sh.get(ax, ay) || !!T.get(ax, ay));
  g.blit(sh, 0, 0);
  g.blit(T, 0, 0);
  // Glut in einzelnen Lettern: Funken an den unteren Kanten
  const rnd = artRng(13);
  for (let i = 0; i < 14; i++) {
    const xx = x0 + Math.floor(rnd() * totalW), yy = y0 + 31 + Math.floor(rnd() * 3);
    if (!T.get(xx, yy) && T.get(xx, yy - 2)) g.px(xx, yy, rnd() < 0.5 ? C.ember : C.orange);
  }
}

function appIcon(g: Pix): void {
  const W = g.w, H = g.h;
  // Nachthimmel mit Verlauf (gedithert)
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const d = Math.hypot(x + 0.5 - 32, y + 0.5 - 26) / 40, th = (BAYER[(y & 3) * 4 + (x & 3)] + 0.5) / 16;
    const v = (1 - Math.min(1, d)) * 2.2;
    const ramp = [C.night, C.dusk, C.shadow];
    g.px(x, y, ramp[Math.min(2, Math.floor(v) + (v - Math.floor(v) > th ? 1 : 0))]);
  }
  ashMoon(g, 32, 25, 20, 2024);
  // Boden: dunkler Hügel mit Aschekörnern
  for (let x = 0; x < W; x++) {
    const top = 52 + Math.round(Math.sin(x * 0.19) * 1.6 + Math.sin(x * 0.07 + 1) * 1.4);
    for (let y = top; y < H; y++) g.px(x, y, y === top ? C.slate : y < top + 3 ? C.dusk : C.night);
  }
  ash(g, 50, 7, (_x, y) => y > 50);
  // Schwert, im Boden steckend
  const S = new Pix(W, H);
  const cx = 32;
  S.rect(cx - 1, 6, 3, 2, C.goldL); S.rect(cx - 2, 7, 5, 3, C.gold); // Knauf
  S.rect(cx - 1, 10, 3, 8, C.leather); for (let y = 11; y < 18; y += 2) S.px(cx, y, C.leatherL); // Griff
  S.rect(cx - 9, 18, 19, 3, C.gold); S.rect(cx - 10, 19, 1, 1, C.gold); S.rect(cx + 10, 19, 1, 1, C.gold); S.px(cx, 19, C.red); // Parierstange
  S.poly([cx - 2.5, 21, cx + 3.5, 21, cx + 3.5, 50, cx + 0.5, 56, cx - 2.5, 50], C.steelL); // Klinge
  S.rect(cx, 22, 1, 29, C.silver); // Hohlkehle im Licht
  for (const y of [26, 32, 38, 44]) S.px(cx, y, C.moonL); // Runen glimmen
  S.shade();
  S.outline(C.ink);
  // Boden über die Spitze legen: Schwert steckt
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const c = S.get(x, y);
    if (!c) continue;
    const top = 52 + Math.round(Math.sin(x * 0.19) * 1.6 + Math.sin(x * 0.07 + 1) * 1.4);
    if (y < top + 1) g.px(x, y, c);
  }
  // Aufgeworfene Erde um die Klinge
  g.rect(cx - 4, 52, 9, 1, C.smoke); g.px(cx - 5, 53, C.slate); g.px(cx + 5, 53, C.slate);
  // Rahmen: dünner Silberrand
  for (let i = 0; i < W; i++) { g.px(i, 0, C.ink); g.px(i, H - 1, C.ink); g.px(0, i, C.ink); g.px(W - 1, i, C.ink); }
}

export function artLogo(reg: Reg): void {
  reg('logo', 256, 96, logo);
  reg('app_icon', 64, 64, appIcon);
}
