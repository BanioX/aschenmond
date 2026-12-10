/**
 * Zeichenstift für Icons: Pix mit Verschiebung und Maßstab, stetige Koordinaten (Pixel i liegt auf [i, i+1]).
 * So lassen sich Zeichen (Glyphen) in 24er-Koordinaten entwerfen und verkleinert in Abzeichen setzen.
 */
import type { Pix } from './pix';

export class Pen {
  constructor(public g: Pix, public ox = 0, public oy = 0, public s = 1) {}
  X(x: number): number { return this.ox + x * this.s; }
  Y(y: number): number { return this.oy + y * this.s; }
  /** Unterstift mit zusätzlichem Maßstab um einen Mittelpunkt (in eigenen Koordinaten) */
  sub(cx: number, cy: number, k: number): Pen { return new Pen(this.g, this.X(cx) - cx * this.s * k, this.Y(cy) - cy * this.s * k, this.s * k); }
  poly(pts: number[], c: number): this {
    const q: number[] = [];
    for (let i = 0; i < pts.length; i += 2) q.push(this.X(pts[i]), this.Y(pts[i + 1]));
    this.g.poly(q, c); return this;
  }
  ell(cx: number, cy: number, rx: number, ry: number, c: number): this { this.g.ellipse(this.X(cx) - 0.5, this.Y(cy) - 0.5, rx * this.s, ry * this.s, c); return this; }
  circ(cx: number, cy: number, r: number, c: number): this { return this.ell(cx, cy, r, r, c); }
  ring(cx: number, cy: number, r: number, c: number, t = 1): this { this.g.ring(this.X(cx) - 0.5, this.Y(cy) - 0.5, r * this.s, c, Math.max(1, t * this.s)); return this; }
  rect(x: number, y: number, w: number, h: number, c: number): this {
    const x0 = Math.round(this.X(x)), y0 = Math.round(this.Y(y));
    this.g.rect(x0, y0, Math.max(1, Math.round(this.X(x + w)) - x0), Math.max(1, Math.round(this.Y(y + h)) - y0), c); return this;
  }
  px(x: number, y: number, c: number): this { this.g.px(Math.floor(this.X(x)), Math.floor(this.Y(y)), c); return this; }
  line(x0: number, y0: number, x1: number, y1: number, c: number): this { this.g.line(Math.floor(this.X(x0)), Math.floor(this.Y(y0)), Math.floor(this.X(x1)), Math.floor(this.Y(y1)), c); return this; }
  /** Verjüngtes Band von (x0,y0) nach (x1,y1), Breiten w0 → w1 */
  seg(x0: number, y0: number, x1: number, y1: number, w0: number, w1: number, c: number): this {
    const dx = x1 - x0, dy = y1 - y0, l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l;
    if (w0 < 0.9 && w1 < 0.9) return this.line(x0, y0, x1, y1, c);
    return this.poly([x0 + nx * w0 / 2, y0 + ny * w0 / 2, x1 + nx * w1 / 2, y1 + ny * w1 / 2, x1 - nx * w1 / 2, y1 - ny * w1 / 2, x0 - nx * w0 / 2, y0 - ny * w0 / 2], c);
  }
  /** Pixelweise füllen: fn bekommt die Mitte jedes Pixels in eigenen Koordinaten, liefert Farbe oder -1 */
  fill(fn: (x: number, y: number) => number): this {
    for (let y = 0; y < this.g.h; y++) for (let x = 0; x < this.g.w; x++) {
      const c = fn((x + 0.5 - this.ox) / this.s, (y + 0.5 - this.oy) / this.s);
      if (c >= 0) this.g.px(x, y, c);
    }
    return this;
  }
  /** Bogenlinie (Mittelpunkt, Radius, Winkel in Grad, 0 = rechts, im Uhrzeigersinn wegen y nach unten) */
  arc(cx: number, cy: number, r: number, a0: number, a1: number, w: number, c: number): this {
    const n = Math.max(6, Math.ceil(Math.abs(a1 - a0) / 8));
    for (let i = 0; i < n; i++) {
      const t0 = ((a0 + ((a1 - a0) * i) / n) * Math.PI) / 180, t1 = ((a0 + ((a1 - a0) * (i + 1)) / n) * Math.PI) / 180;
      this.seg(cx + Math.cos(t0) * r, cy + Math.sin(t0) * r, cx + Math.cos(t1) * r, cy + Math.sin(t1) * r, w, w, c);
    }
    return this;
  }
}

/** Diagonale Achse für längliche Gegenstände (unten links → oben rechts) */
export class Diag {
  constructor(public p: Pen, public x0 = 3.5, public y0 = 20.5, public ang = -45) {}
  get dx(): number { return Math.cos((this.ang * Math.PI) / 180); }
  get dy(): number { return Math.sin((this.ang * Math.PI) / 180); }
  /** Punkt bei Länge t und Querversatz s (s > 0 = rechts/unten) */
  at(t: number, s = 0): [number, number] { return [this.x0 + this.dx * t - this.dy * s, this.y0 + this.dy * t + this.dx * s]; }
  seg(t0: number, t1: number, w0: number, w1: number, c: number): this { const a = this.at(t0), b = this.at(t1); this.p.seg(a[0], a[1], b[0], b[1], w0, w1, c); return this; }
  ball(t: number, r: number, c: number, s = 0): this { const a = this.at(t, s); this.p.circ(a[0], a[1], r, c); return this; }
  /** Querbalken bei t (Länge len, Dicke w) */
  cross(t: number, len: number, w: number, c: number): this { const a = this.at(t, -len / 2), b = this.at(t, len / 2); this.p.seg(a[0], a[1], b[0], b[1], w, w, c); return this; }
  /** Vieleck in (t, s)-Koordinaten */
  poly(ts: number[], c: number): this { const q: number[] = []; for (let i = 0; i < ts.length; i += 2) q.push(...this.at(ts[i], ts[i + 1])); this.p.poly(q, c); return this; }
  px(t: number, s: number, c: number): this { const a = this.at(t, s); this.p.px(a[0], a[1], c); return this; }
}
