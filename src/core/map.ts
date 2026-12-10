/**
 * Karte eines Gebiets: Bodenarten, Hindernisse, Objekte (Requisiten), Ausgänge, Nebel des Krieges,
 * Kollision für Kreise mit Gleiten, Sichtlinie und Wegfeld (Breitensuche) für die Gegner-KI.
 */
export const enum Ter { Grass = 0, Path = 1, Stone = 2, Mud = 3, Water = 4, Snow = 5, Floor = 6, Ash = 7, Wood = 8, Moss = 9, Crystal = 10, Void = 11 }

export interface PropInst {
  type: string; x: number; y: number;
  /** Größe, Variante, Drehung (0..3) */
  s: number; v: number; rot: number;
  /** Kollisionsradius (0 = keiner) */
  solid: number;
  /** kann den Helden verdecken (wird durchsichtig) */
  occl: boolean;
  light?: { c: string; r: number; flick: number; z?: number };
  /** Interaktion: Altar, Truhe, Tür, Hebel, Schild … */
  use?: string;
  id?: string;
}
export interface Exit { x: number; y: number; r: number; to: string; spawn: string; label?: string; }
/** Höhe einer Geländestufe in Welt-Einheiten */
export const LV = 0.5;
/** Treppen: Richtung, in die es hinaufgeht (dx, dy je Code 1..4) */
export const STAIR_DIR: readonly (readonly [number, number])[] = [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]];

export class GameMap {
  readonly terrain: Uint8Array;
  /** 0 frei, 1 Wand/Hindernis, 2 Wasser/Abgrund (Fliegende und Geschosse dürfen drüber) */
  readonly solid: Uint8Array;
  readonly fog: Uint8Array;
  /** Geländestufe je Feld (0 = Grundebene); Felder an Stufenkanten sind fest (solid 1), außer Treppen */
  readonly level: Uint8Array;
  /** Treppe/Rampe: 0 keine, sonst Richtung nach oben (STAIR_DIR); level ist die obere Stufe */
  readonly stair: Uint8Array;
  /** Fels/Berg: fest, oben gewachsener Stein (für die Darstellung) */
  readonly rock: Uint8Array;
  props: PropInst[] = [];
  exits: Exit[] = [];
  spawns: Record<string, [number, number]> = {};
  /** Wegfeld zum Ziel (Feld-Abstände), wird von der KI regelmäßig neu berechnet */
  readonly flow: Uint16Array;
  private queue: Int32Array;
  flowFrom = -1;

  constructor(readonly id: string, readonly w: number, readonly h: number) {
    this.terrain = new Uint8Array(w * h);
    this.solid = new Uint8Array(w * h);
    this.fog = new Uint8Array(w * h);
    this.level = new Uint8Array(w * h);
    this.stair = new Uint8Array(w * h);
    this.rock = new Uint8Array(w * h);
    this.flow = new Uint16Array(w * h);
    this.queue = new Int32Array(w * h);
  }
  inside(tx: number, ty: number): boolean { return tx >= 0 && ty >= 0 && tx < this.w && ty < this.h; }
  idx(tx: number, ty: number): number { return ty * this.w + tx; }
  ter(x: number, y: number): number { const tx = x | 0, ty = y | 0; return this.inside(tx, ty) ? this.terrain[ty * this.w + tx] : Ter.Void; }
  /** Bodenhöhe (Welt-Einheiten) am Punkt: Stufe des Feldes, auf Treppen stufenlos von unten nach oben */
  heightAt(x: number, y: number): number {
    const tx = Math.floor(x), ty = Math.floor(y);
    if (!this.inside(tx, ty)) return 0;
    const i = ty * this.w + tx, l = this.level[i], st = this.stair[i];
    if (!st) return l * LV;
    const f = st === 1 ? x - tx : st === 2 ? 1 - (x - tx) : st === 3 ? y - ty : 1 - (y - ty);
    return (l - 1 + f) * LV;
  }
  /** Geländestufe des Feldes am Punkt (0 außerhalb) */
  levelAt(x: number, y: number): number { const tx = Math.floor(x), ty = Math.floor(y); return this.inside(tx, ty) ? this.level[ty * this.w + tx] : 0; }
  /** Sortier-Schlüssel (x + y) für Figuren und Requisiten: auf erhöhtem Boden mindestens vor der eigenen Feldreihe */
  depthKey(x: number, y: number): number {
    const tx = Math.floor(x), ty = Math.floor(y);
    if (!this.inside(tx, ty) || !this.level[ty * this.w + tx]) return x + y;
    return Math.max(x + y, tx + ty + 1.02);
  }
  /** blockiert für Gehende? */
  blocked(tx: number, ty: number, fly = false): boolean {
    if (!this.inside(tx, ty)) return true;
    const s = this.solid[ty * this.w + tx];
    return fly ? s === 1 : s !== 0;
  }
  /** Kreis frei? */
  free(x: number, y: number, r: number, fly = false): boolean {
    const x0 = Math.floor(x - r), x1 = Math.floor(x + r), y0 = Math.floor(y - r), y1 = Math.floor(y + r);
    for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) {
      if (!this.blocked(tx, ty, fly)) continue;
      // nächster Punkt des Feldes zum Kreis
      const cx = Math.max(tx, Math.min(x, tx + 1)), cy = Math.max(ty, Math.min(y, ty + 1));
      if ((cx - x) * (cx - x) + (cy - y) * (cy - y) < r * r) return false;
    }
    return true;
  }
  /** Bewegung mit Gleiten an Wänden; schreibt das Ergebnis in out */
  slide(x: number, y: number, dx: number, dy: number, r: number, fly: boolean, out: { x: number; y: number }): void {
    // in kleinen Schritten, damit schnelle Bewegungen nicht durch Wände gehen
    const steps = Math.max(1, Math.ceil(Math.hypot(dx, dy) / (r * 0.8)));
    const sx = dx / steps, sy = dy / steps;
    for (let i = 0; i < steps; i++) {
      if (this.free(x + sx, y + sy, r, fly)) { x += sx; y += sy; continue; }
      if (sx && this.free(x + sx, y, r, fly)) x += sx;
      else if (sy && this.free(x, y + sy, r, fly)) y += sy;
    }
    out.x = x; out.y = y;
  }
  /** Sichtlinie (Wände blockieren, Wasser nicht) */
  los(x0: number, y0: number, x1: number, y1: number): boolean {
    const d = Math.hypot(x1 - x0, y1 - y0), n = Math.ceil(d * 2);
    for (let i = 1; i < n; i++) {
      const t = i / n, x = x0 + (x1 - x0) * t, y = y0 + (y1 - y0) * t;
      const tx = x | 0, ty = y | 0;
      if (!this.inside(tx, ty) || this.solid[ty * this.w + tx] === 1) return false;
    }
    return true;
  }
  /** Wegfeld (Breitensuche) vom Punkt aus; maxD begrenzt die Suche */
  computeFlow(x: number, y: number, maxD = 60): void {
    const tx = Math.max(0, Math.min(this.w - 1, x | 0)), ty = Math.max(0, Math.min(this.h - 1, y | 0));
    const start = ty * this.w + tx;
    this.flowFrom = start;
    this.flow.fill(65535);
    const q = this.queue, W = this.w;
    let qh = 0, qt = 0;
    this.flow[start] = 0; q[qt++] = start;
    while (qh < qt) {
      const c = q[qh++], d = this.flow[c];
      if (d >= maxD) continue;
      const cx = c % W, cy = (c / W) | 0;
      for (let k = 0; k < 4; k++) {
        const nx = cx + (k === 0 ? 1 : k === 1 ? -1 : 0), ny = cy + (k === 2 ? 1 : k === 3 ? -1 : 0);
        if (nx < 0 || ny < 0 || nx >= W || ny >= this.h) continue;
        const n = ny * W + nx;
        if (this.solid[n] !== 0 || this.flow[n] !== 65535) continue;
        this.flow[n] = d + 1; q[qt++] = n;
      }
    }
  }
  /** Richtung entlang des Wegfelds (zum Ursprung hin); false, wenn unbekannt */
  flowDir(x: number, y: number, out: { x: number; y: number }): boolean {
    const tx = x | 0, ty = y | 0;
    if (!this.inside(tx, ty)) return false;
    let best = this.flow[ty * this.w + tx], bx = 0, by = 0;
    if (best === 65535) best = 65534;
    for (let oy = -1; oy <= 1; oy++) for (let ox = -1; ox <= 1; ox++) {
      if (!ox && !oy) continue;
      const nx = tx + ox, ny = ty + oy;
      if (!this.inside(nx, ny)) continue;
      const v = this.flow[ny * this.w + nx];
      // diagonal nur, wenn beide Nachbarn frei
      if (ox && oy && (this.solid[ty * this.w + nx] !== 0 || this.solid[ny * this.w + tx] !== 0)) continue;
      if (v < best) { best = v; bx = ox; by = oy; }
    }
    if (!bx && !by) return false;
    const l = Math.hypot(bx, by); out.x = bx / l; out.y = by / l;
    return true;
  }
  /** Nebel des Krieges aufdecken (Kreis) */
  reveal(x: number, y: number, r: number): boolean {
    let changed = false;
    const x0 = Math.max(0, Math.floor(x - r)), x1 = Math.min(this.w - 1, Math.ceil(x + r));
    const y0 = Math.max(0, Math.floor(y - r)), y1 = Math.min(this.h - 1, Math.ceil(y + r));
    for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) {
      const i = ty * this.w + tx;
      if (!this.fog[i] && (tx + 0.5 - x) ** 2 + (ty + 0.5 - y) ** 2 <= r * r) { this.fog[i] = 1; changed = true; }
    }
    return changed;
  }
  /** Nebel als kurzer Text speichern (Lauflängen) */
  fogString(): string {
    let s = '', cur = this.fog[0], n = 0;
    for (let i = 0; i < this.fog.length; i++) {
      if (this.fog[i] === cur && n < 4000) n++;
      else { s += (cur ? '+' : '-') + n.toString(36) + '.'; cur = this.fog[i]; n = 1; }
    }
    return s + (cur ? '+' : '-') + n.toString(36);
  }
  loadFog(s: string | undefined): void {
    if (!s) return;
    let i = 0;
    for (const part of s.split('.')) {
      if (!part) continue;
      const on = part[0] === '+' ? 1 : 0, n = parseInt(part.slice(1), 36);
      for (let k = 0; k < n && i < this.fog.length; k++) this.fog[i++] = on;
    }
  }
}
