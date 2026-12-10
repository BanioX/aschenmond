/**
 * Figuren backen: Das Skelett (src/art/rig.ts) liefert je Bild Teile, src/render/voxel.ts rastert sie zu Voxeln
 * und zeichnet sie in 5 Richtungen (die anderen 3 sind gespiegelt).
 * Ergebnis: Canvas-Blätter als Phaser-Texturen und je Bild Ursprung und Hand-Positionen.
 */
import { PPU } from '../core/math';
import { prep, renderVox, voxelize } from './voxel';
import { buildBeast, buildHuman, BEAST_ANIMS, HUMAN_ANIMS, samplePose, type AnimDef, type FrameOut, type Look, type V3 } from '../art/rig';

export type { Look };
export interface BakeReq { key: string; look: Look; anims: string[]; scale?: number; }

/** Bild-Metadaten: Textur + Rahmen, Ursprung (Bodenpunkt) im Rahmen, Hände (Pixel relativ zum Ursprung) */
export interface FrameMeta { tex: string; frame: string; ox: number; oy: number; w: number; h: number; held: Float32Array | null; }
export interface SheetSet { key: string; anims: Record<string, { n: number; loop: boolean; dirs: FrameMeta[][] }>; }

const BAKED_DIRS = [0, 1, 2, 6, 7];
/** Für Richtung k: welches gebackene Bild, gespiegelt? */
export const DIR_SRC: [number, boolean][] = [[0, false], [1, false], [2, false], [1, true], [0, true], [7, true], [6, false], [7, false]];


export class Baker {
  private sheets: HTMLCanvasElement[] = [];
  private sx = 0; private sy = 0; private rowH = 0;
  readonly sets = new Map<string, SheetSet>();
  /** neue Blätter für Phaser (Schlüssel → Canvas); onSheet registriert sie */
  constructor(private onSheet: (key: string, c: HTMLCanvasElement) => void, private onFrame: (sheet: string, name: string, x: number, y: number, w: number, h: number) => void, private prefix = 'pup') {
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
      for (let f = 0; f < def.frames; f++) {
        const t = def.loop ? f / def.frames : def.frames === 1 ? 0 : f / (def.frames - 1);
        const fo = frameOf(req.look, an, def, t);
        // ein Voxelgitter je Bild, gezeichnet in allen Richtungen
        const vg = voxelize(fo.parts), pr = prep(vg);
        for (const k of BAKED_DIRS) dirs[k].push(this.drawVox(fo, vg, pr, k, sc, `${req.key}|${an}|${k}|${f}`));
      }
      set.anims[an] = { n: def.frames, loop: !!def.loop, dirs };
    }
    this.sets.set(req.key, set);
    return set;
  }

  /** Voxel-Bild zeichnen und ins Blatt packen */
  private drawVox(fo: FrameOut, vg: ReturnType<typeof voxelize>, pr: ReturnType<typeof prep>, k: number, sc: number, name: string): FrameMeta {
    const phi = (k * Math.PI) / 4, cs = Math.cos(phi), sn = Math.sin(phi);
    const P = PPU * sc;
    const proj = (v: V3): [number, number, number] => {
      const gx = v[0] * cs - v[1] * sn, gy = v[0] * sn + v[1] * cs;
      return [gx * P, (gy * 0.5 - v[2] * 0.866) * P, gy * 0.866 + v[2] * 0.5];
    };
    const r = renderVox(vg, pr, phi, P);
    return this.pack(r.img, r.ox, r.oy, fo, proj, name);
  }
  /** Bild ins Blatt legen, Hände vermerken */
  private pack(img: ImageData, ox: number, oy: number, fo: FrameOut, proj: (v: V3) => [number, number, number], name: string): FrameMeta {
    const w = img.width, h = img.height;
    if (this.sx + w + 1 > 2048) { this.sx = 1; this.sy += this.rowH + 1; this.rowH = 0; }
    if (this.sy + h + 1 > 2048) this.newSheet();
    const sheet = this.sheets[this.sheets.length - 1];
    sheet.getContext('2d')!.putImageData(img, this.sx, this.sy);
    const meta: FrameMeta = { tex: this.sheetKey, frame: name, ox, oy, w, h, held: null };
    if (fo.held[0] || fo.held[1]) {
      const hv = new Float32Array(12);
      for (let i = 0; i < 2; i++) {
        const hi = fo.held[i];
        if (!hi) { hv[i * 6 + 5] = -1; continue; }
        const a = proj(hi.hand), b = proj([hi.hand[0] + hi.dir[0], hi.hand[1] + hi.dir[1], hi.hand[2] + hi.dir[2]]);
        hv[i * 6] = a[0]; hv[i * 6 + 1] = a[1];
        hv[i * 6 + 2] = b[0] - a[0]; hv[i * 6 + 3] = b[1] - a[1];
        hv[i * 6 + 4] = b[2] - a[2];
        hv[i * 6 + 5] = a[2];
      }
      meta.held = hv;
    }
    this.pendingFrames.push([meta.tex, name, this.sx, this.sy, w, h]);
    this.sx += w + 1; this.rowH = Math.max(this.rowH, h);
    return meta;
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
  const vg = voxelize(fo.parts), pr = prep(vg);
  const m = (b as unknown as { drawVox: (fo: FrameOut, vg: unknown, pr: unknown, k: number, sc: number, n: string) => FrameMeta }).drawVox(fo, vg, pr, k, scale, 'x');
  const sheet = (b as unknown as { sheets: HTMLCanvasElement[] }).sheets[0];
  const g = c.getContext('2d')!;
  g.imageSmoothingEnabled = false;
  g.drawImage(sheet, 1, 1, m.w, m.h, (c.width - m.w) / 2, c.height - m.h - 4, m.w, m.h);
}
