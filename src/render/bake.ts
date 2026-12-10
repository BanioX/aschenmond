/**
 * Puppen backen: Figuren (src/art/rig.ts) werden beim Laden eines Gebiets in 5 Richtungen gezeichnet
 * (die anderen 3 sind gespiegelt), mit Licht von oben links, Teilkonturen und harter Kante (Pixel-Look).
 * Ergebnis: Canvas-Blätter als Phaser-Texturen und je Bild Ursprung und Hand-Positionen.
 */
import { PPU } from '../core/math';
import { buildBeast, buildHuman, BEAST_ANIMS, HUMAN_ANIMS, samplePose, shadeHex, type AnimDef, type Drawable, type FrameOut, type Look, type V3 } from '../art/rig';

export type { Look };
export interface BakeReq { key: string; look: Look; anims: string[]; scale?: number; }

/** Bild-Metadaten: Textur + Rahmen, Ursprung (Bodenpunkt) im Rahmen, Hände (Pixel relativ zum Ursprung) */
export interface FrameMeta { tex: string; frame: string; ox: number; oy: number; w: number; h: number; held: Float32Array | null; }
export interface SheetSet { key: string; anims: Record<string, { n: number; loop: boolean; dirs: FrameMeta[][] }>; }

const BAKED_DIRS = [0, 1, 2, 6, 7];
/** Für Richtung k: welches gebackene Bild, gespiegelt? */
export const DIR_SRC: [number, boolean][] = [[0, false], [1, false], [2, false], [1, true], [0, true], [7, true], [6, false], [7, false]];

const L3: V3 = (() => { const v: V3 = [-0.55, 0.3, 0.8]; const l = Math.hypot(...v); return [v[0] / l, v[1] / l, v[2] / l]; })();
const LS = { x: -0.55, y: 0.3 * 0.5 - 0.8 * 0.866 }; // Lichtrichtung im Bild
{ const l = Math.hypot(LS.x, LS.y); LS.x /= l; LS.y /= l; }

interface PD { d: Drawable; depth: number; }

export class Baker {
  private sheets: HTMLCanvasElement[] = [];
  private sx = 0; private sy = 0; private rowH = 0;
  private scratch = document.createElement('canvas');
  private sg: CanvasRenderingContext2D;
  readonly sets = new Map<string, SheetSet>();
  /** neue Blätter für Phaser (Schlüssel → Canvas); onSheet registriert sie */
  constructor(private onSheet: (key: string, c: HTMLCanvasElement) => void, private onFrame: (sheet: string, name: string, x: number, y: number, w: number, h: number) => void, private prefix = 'pup') {
    this.scratch.width = 384; this.scratch.height = 384;
    this.sg = this.scratch.getContext('2d', { willReadFrequently: true })!;
    this.newSheet();
  }
  private get sheetKey(): string { return `${this.prefix}${this.sheets.length - 1}`; }
  private newSheet(): void {
    const c = document.createElement('canvas'); c.width = 2048; c.height = 2048;
    this.sheets.push(c); this.sx = 1; this.sy = 1; this.rowH = 0;
  }
  /** Fertige Blätter an Phaser übergeben (einmal je Blatt, nach dem Backen) */
  flush(): void {
    for (let i = 0; i < this.sheets.length; i++) if (!(this.sheets[i] as unknown as { _reg?: boolean })._reg) {
      (this.sheets[i] as unknown as { _reg?: boolean })._reg = true;
      this.onSheet(`${this.prefix}${i}`, this.sheets[i]);
    }
    for (const f of this.pendingFrames) this.onFrame(f[0], f[1], f[2], f[3], f[4], f[5]);
    this.pendingFrames.length = 0;
  }
  private pendingFrames: [string, string, number, number, number, number][] = [];

  has(key: string): boolean { return this.sets.has(key); }

  /** Satz backen bzw. um fehlende Animationen ergänzen */
  bake(req: BakeReq): SheetSet {
    const set: SheetSet = this.sets.get(req.key) ?? { key: req.key, anims: {} };
    const sc = req.scale ?? 1;
    for (const an of req.anims) {
      if (set.anims[an]) continue;
      const def: AnimDef | undefined = req.look.t === 'human' ? HUMAN_ANIMS[an] : BEAST_ANIMS[an];
      if (!def) continue;
      const dirs: FrameMeta[][] = [];
      for (let k = 0; k < 8; k++) dirs.push([]);
      for (const k of BAKED_DIRS) {
        for (let f = 0; f < def.frames; f++) {
          const t = def.loop ? f / def.frames : def.frames === 1 ? 0 : f / (def.frames - 1);
          const fo = frameOf(req.look, an, def, t);
          dirs[k].push(this.draw(fo, k, sc, `${req.key}|${an}|${k}|${f}`));
        }
      }
      set.anims[an] = { n: def.frames, loop: !!def.loop, dirs };
    }
    this.sets.set(req.key, set);
    return set;
  }

  /** Ein Bild zeichnen und ins Blatt packen */
  private draw(fo: FrameOut, k: number, sc: number, name: string): FrameMeta {
    const phi = (k * Math.PI) / 4, cs = Math.cos(phi), sn = Math.sin(phi);
    const P = PPU * sc;
    const proj = (v: V3): [number, number, number] => {
      const gx = v[0] * cs - v[1] * sn, gy = v[0] * sn + v[1] * cs;
      return [gx * P, (gy * 0.5 - v[2] * 0.866) * P, gy * 0.866 + v[2] * 0.5];
    };
    const g = this.sg, W = this.scratch.width, H = this.scratch.height, OX = W / 2, OY = H * 0.72;
    g.clearRect(0, 0, W, H);
    // Tiefe sortieren
    const list: PD[] = [];
    let minX = 1e9, maxX = -1e9, minY = 1e9, maxY = -1e9;
    const grow = (x: number, y: number, r: number) => { minX = Math.min(minX, x - r); maxX = Math.max(maxX, x + r); minY = Math.min(minY, y - r); maxY = Math.max(maxY, y + r); };
    for (const d of fo.parts) {
      let depth = 0;
      if (d.k === 'ball' || d.k === 'dot') { const p = proj(d.p); depth = p[2]; grow(p[0], p[1], d.r * P * (d.k === 'ball' && d.sy ? Math.max(1, d.sy) : 1) + 2); }
      else if (d.k === 'cap') { const a = proj(d.a), b = proj(d.b); depth = (a[2] + b[2]) / 2; grow(a[0], a[1], d.ra * P + 2); grow(b[0], b[1], d.rb * P + 2); }
      else { let s = 0; for (const p of d.pts) { const q = proj(p); s += q[2]; grow(q[0], q[1], 2); } depth = s / d.pts.length; }
      if (d.k === 'dot' && d.face) { const f = d.face; const gy = f[0] * sn + f[1] * cs; if (gy * 0.866 + f[2] * 0.5 < 0.05) continue; depth += 0.05; }
      list.push({ d, depth: depth + (d.z ?? 0) });
    }
    list.sort((a, b) => a.depth - b.depth);
    for (const { d } of list) this.part(g, d, proj, P, OX, OY, cs, sn);
    // Ausschnitt
    const x0 = Math.max(0, Math.floor(OX + minX)), y0 = Math.max(0, Math.floor(OY + minY));
    const x1 = Math.min(W, Math.ceil(OX + maxX) + 1), y1 = Math.min(H, Math.ceil(OY + maxY) + 1);
    const w = Math.max(1, x1 - x0), h = Math.max(1, y1 - y0);
    // harte Kante + dunkle Außenkontur (1 px)
    const img = g.getImageData(x0, y0, w, h), px = img.data;
    const solid = new Uint8Array(w * h);
    for (let i = 0; i < w * h; i++) { const a = px[i * 4 + 3]; if (a >= 110) { solid[i] = 1; px[i * 4 + 3] = 255; } else px[i * 4 + 3] = 0; }
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x;
      if (solid[i]) continue;
      if ((x > 0 && solid[i - 1]) || (x < w - 1 && solid[i + 1]) || (y > 0 && solid[i - w]) || (y < h - 1 && solid[i + w])) {
        px[i * 4] = 14; px[i * 4 + 1] = 9; px[i * 4 + 2] = 12; px[i * 4 + 3] = 255;
      }
    }
    // Platz im Blatt
    if (this.sx + w + 1 > 2048) { this.sx = 1; this.sy += this.rowH + 1; this.rowH = 0; }
    if (this.sy + h + 1 > 2048) this.newSheet();
    const sheet = this.sheets[this.sheets.length - 1];
    sheet.getContext('2d')!.putImageData(img, this.sx, this.sy);
    const meta: FrameMeta = { tex: this.sheetKey, frame: name, ox: OX - x0, oy: OY - y0, w, h, held: null };
    if (fo.held[0] || fo.held[1]) {
      const hv = new Float32Array(12);
      for (let i = 0; i < 2; i++) {
        const hi = fo.held[i];
        if (!hi) { hv[i * 6 + 5] = -1; continue; }
        const a = proj(hi.hand), b = proj([hi.hand[0] + hi.dir[0], hi.hand[1] + hi.dir[1], hi.hand[2] + hi.dir[2]]);
        hv[i * 6] = a[0]; hv[i * 6 + 1] = a[1];
        hv[i * 6 + 2] = b[0] - a[0]; hv[i * 6 + 3] = b[1] - a[1];
        hv[i * 6 + 4] = b[2] - a[2]; // > 0: Waffe zeigt zur Kamera
        hv[i * 6 + 5] = a[2]; // Tiefe der Hand
      }
      meta.held = hv;
    }
    this.pendingFrames.push([meta.tex, name, this.sx, this.sy, w, h]);
    this.sx += w + 1; this.rowH = Math.max(this.rowH, h);
    return meta;
  }

  private part(g: CanvasRenderingContext2D, d: Drawable, proj: (v: V3) => [number, number, number], P: number, OX: number, OY: number, cs: number, sn: number): void {
    const edge = (c: string) => shadeHex(c, 0.32);
    if (d.k === 'ball') {
      const p = proj(d.p), r = Math.max(1, d.r * P), sy = d.sy ?? 1;
      const x = OX + p[0], y = OY + p[1];
      if (d.glow) {
        g.fillStyle = shadeHex(d.c, 1.25);
        g.beginPath(); g.ellipse(x, y, r, r * sy, 0, 0, Math.PI * 2); g.fill();
        return;
      }
      g.fillStyle = edge(d.c);
      g.beginPath(); g.ellipse(x, y, r + 1, r * sy + 1, 0, 0, Math.PI * 2); g.fill();
      const gr = g.createRadialGradient(x + LS.x * r * 0.4, y + LS.y * r * 0.4, r * 0.1, x, y, r * 1.05);
      gr.addColorStop(0, shadeHex(d.c, 1.28)); gr.addColorStop(0.45, d.c); gr.addColorStop(1, shadeHex(d.c, 0.5));
      g.fillStyle = gr;
      g.beginPath(); g.ellipse(x, y, r, r * sy, 0, 0, Math.PI * 2); g.fill();
      return;
    }
    if (d.k === 'dot') {
      const p = proj(d.p), r = Math.max(0.9, d.r * P);
      g.fillStyle = d.glow ? shadeHex(d.c, 1.3) : d.c;
      g.beginPath(); g.arc(OX + p[0], OY + p[1], r, 0, Math.PI * 2); g.fill();
      return;
    }
    if (d.k === 'cap') {
      const a = proj(d.a), b = proj(d.b);
      const ax = OX + a[0], ay = OY + a[1], bx = OX + b[0], by = OY + b[1];
      const ra = Math.max(0.8, d.ra * P), rb = Math.max(0.6, d.rb * P);
      let nx = -(by - ay), ny = bx - ax; const nl = Math.hypot(nx, ny) || 1; nx /= nl; ny /= nl;
      const path = (grow: number) => {
        g.beginPath();
        g.moveTo(ax + nx * (ra + grow), ay + ny * (ra + grow));
        g.lineTo(bx + nx * (rb + grow), by + ny * (rb + grow));
        g.arc(bx, by, rb + grow, Math.atan2(ny, nx), Math.atan2(-ny, -nx));
        g.lineTo(ax - nx * (ra + grow), ay - ny * (ra + grow));
        g.arc(ax, ay, ra + grow, Math.atan2(-ny, -nx), Math.atan2(ny, nx));
        g.closePath();
      };
      if (d.glow) { g.fillStyle = shadeHex(d.c, 1.25); path(0); g.fill(); return; }
      g.fillStyle = edge(d.c); path(1); g.fill();
      const sgn = nx * LS.x + ny * LS.y > 0 ? 1 : -1;
      const mx = (ax + bx) / 2, my = (ay + by) / 2, rr = (ra + rb) / 2;
      const gr = g.createLinearGradient(mx - nx * sgn * rr, my - ny * sgn * rr, mx + nx * sgn * rr, my + ny * sgn * rr);
      gr.addColorStop(0, shadeHex(d.c, 0.55)); gr.addColorStop(0.55, d.c); gr.addColorStop(0.85, shadeHex(d.c, 1.22)); gr.addColorStop(1, shadeHex(d.c, 1.05));
      g.fillStyle = gr; path(0); g.fill();
      return;
    }
    // Fläche: flach schattiert nach Normale
    const pts = d.pts.map(proj);
    const A = d.pts[0], B = d.pts[1], C = d.pts[2];
    const u: V3 = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], v: V3 = [C[0] - A[0], C[1] - A[1], C[2] - A[2]];
    // Normale in den Bodenraum drehen: das Licht dreht nicht mit der Figur
    const n0: V3 = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    const n: V3 = [n0[0] * cs - n0[1] * sn, n0[0] * sn + n0[1] * cs, n0[2]];
    const nl = Math.hypot(n[0], n[1], n[2]) || 1;
    let lam = (n[0] * L3[0] + n[1] * L3[1] + n[2] * L3[2]) / nl;
    if (d.two) lam = Math.abs(lam);
    const col = d.glow ? shadeHex(d.c, 1.25) : shadeHex(d.c, 0.55 + Math.max(0, lam) * 0.65);
    g.beginPath();
    g.moveTo(OX + pts[0][0], OY + pts[0][1]);
    for (let i = 1; i < pts.length; i++) g.lineTo(OX + pts[i][0], OY + pts[i][1]);
    g.closePath();
    if (!d.glow) { g.strokeStyle = edge(d.c); g.lineWidth = 2; g.stroke(); }
    g.fillStyle = col; g.fill();
  }
}

function frameOf(look: Look, anim: string, def: AnimDef, t: number): FrameOut {
  if (look.t === 'beast') return buildBeast(look, anim, t, t * Math.PI * 2);
  const keys = def.keys ?? [{ t: 0 }];
  const pose = samplePose(keys, t);
  if (def.fn) Object.assign(pose, def.fn(t));
  return buildHuman(look, pose, t * Math.PI * 2);
}

/** Einzelbild (z. B. Porträt, Vorschau) direkt auf ein Canvas */
export function renderStill(look: Look, anim: string, t: number, k: number, scale: number, c: HTMLCanvasElement): void {
  const b = new Baker(() => undefined, () => undefined, 'tmp');
  const def = (look.t === 'human' ? HUMAN_ANIMS : BEAST_ANIMS)[anim] ?? { frames: 1 };
  const fo = frameOf(look, anim, def, t);
  const m = (b as unknown as { draw: (fo: FrameOut, k: number, sc: number, n: string) => FrameMeta }).draw(fo, k, scale, 'x');
  const sheet = (b as unknown as { sheets: HTMLCanvasElement[] }).sheets[0];
  const g = c.getContext('2d')!;
  g.imageSmoothingEnabled = false;
  g.drawImage(sheet, 1, 1, m.w, m.h, (c.width - m.w) / 2, c.height - m.h - 4, m.w, m.h);
}
