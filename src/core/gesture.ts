/**
 * Gestenerkennung für den Gesten-Kreis (rein, ohne DOM). Eingabe: Zeiger-Positionen relativ zur
 * Kreismitte in Kreisradien (x nach rechts, y nach unten) und Zeit in Millisekunden.
 *
 * Ausgabe (Ereignisse):
 *  - tap:     kurz gedrückt, kaum bewegt
 *  - swipe:   bewegt und losgelassen (Richtung U/D/L/R mit Toleranzwinkel)
 *  - hold:    länger als holdMs gedrückt, ohne zu wischen (Halten beginnt)
 *  - half:    während des Haltens die Kreishälfte gewechselt (z. B. Block → Konter)
 *  - release: nach dem Halten losgelassen; dir = Wischrichtung beim Loslassen oder null
 *  - cancel:  weggezogen und in der Kreismitte losgelassen (Abbruch), oder Winkel außerhalb der Toleranz
 * Die Kreishälfte (half) gilt ab dem Aufsetzen; bei half-Ereignissen die neue Hälfte.
 */
export type Dir = 'U' | 'D' | 'L' | 'R';
export type Half = 'L' | 'R';
export type GestureKind = 'tap' | 'swipe' | 'hold' | 'half' | 'release' | 'cancel';
export interface Gesture {
  kind: GestureKind;
  dir: Dir | null;
  /** Hälfte beim Aufsetzen (bei 'half': neue Hälfte) */
  half: Half;
  /** gehaltene Zeit in ms (bei release/hold) */
  held: number;
  t: number;
}
export interface GestureCfg {
  /** ab dieser Dauer ist es Halten (ms) */
  holdMs: number;
  /** Mindestweg für ein Wischen (Anteil des Radius) */
  swipeMin: number;
  /** größte Abweichung von der Achse (Grad); darüber wird nichts ausgelöst */
  angleTol: number;
  /** Radius der Abbruch-Zone in der Mitte (Anteil des Radius) */
  cancelR: number;
  /** längstes Tippen (ms); länger ohne Bewegung = Halten */
  tapMaxMs: number;
}
export const DEFAULT_GESTURE: GestureCfg = { holdMs: 180, swipeMin: 0.3, angleTol: 40, cancelR: 0.2, tapMaxMs: 180 };

/** Richtung eines Vektors (Bildschirm, y nach unten) oder null, wenn außerhalb der Toleranz */
export function classify(dx: number, dy: number, tolDeg: number): Dir | null {
  const a = (Math.atan2(-dy, dx) * 180) / Math.PI; // 0 = rechts, 90 = oben
  const axes: [Dir, number][] = [['R', 0], ['U', 90], ['L', 180], ['D', -90], ['L', -180]];
  for (const [d, ax] of axes) if (Math.abs(a - ax) <= tolDeg) return d;
  return null;
}

export class GestureRecognizer {
  cfg: GestureCfg;
  private downT = -1;
  private sx = 0; private sy = 0;
  private cx = 0; private cy = 0;
  private holding = false;
  private moved = false;
  private wentOut = false;
  private half: Half = 'R';
  private curHalf: Half = 'R';
  /** Startpunkt der Wischbewegung beim Loslassen nach dem Halten */
  private hx = 0; private hy = 0;
  private out: Gesture[] = [];

  constructor(cfg: Partial<GestureCfg> = {}) { this.cfg = { ...DEFAULT_GESTURE, ...cfg }; }

  get active(): boolean { return this.downT >= 0; }
  get isHolding(): boolean { return this.holding; }
  /** Aktuelle Hälfte unter dem Finger */
  get currentHalf(): Half { return this.curHalf; }
  /** Wie lange schon gehalten (ms) */
  heldFor(t: number): number { return this.holding ? t - this.downT : 0; }
  /** Aktueller Zeiger (für die Anzeige) */
  get pos(): { x: number; y: number } { return { x: this.cx, y: this.cy }; }

  down(x: number, y: number, t: number): void {
    this.downT = t; this.sx = this.cx = x; this.sy = this.cy = y;
    this.holding = false; this.moved = false; this.wentOut = false;
    this.half = this.curHalf = x < 0 ? 'L' : 'R';
  }
  move(x: number, y: number, t: number): void {
    if (this.downT < 0) return;
    this.cx = x; this.cy = y;
    const d = Math.hypot(x - this.sx, y - this.sy);
    if (!this.holding && d >= this.cfg.swipeMin) this.moved = true;
    if (Math.hypot(x, y) > this.cfg.cancelR + 0.15) this.wentOut = true;
    if (this.holding) {
      const h: Half = x < -0.08 ? 'L' : x > 0.08 ? 'R' : this.curHalf;
      if (h !== this.curHalf) { this.curHalf = h; this.emit('half', null, h, t); }
    }
    this.update(t);
  }
  up(x: number, y: number, t: number): void {
    if (this.downT < 0) return;
    this.move(x, y, t);
    this.update(t);
    const held = t - this.downT;
    const inCenter = Math.hypot(x, y) < this.cfg.cancelR;
    if (this.holding) {
      const dx = x - this.hx, dy = y - this.hy;
      if (inCenter && this.wentOut) this.emit('cancel', null, this.half, t, held);
      else if (Math.hypot(dx, dy) >= this.cfg.swipeMin) {
        const dir = classify(dx, dy, this.cfg.angleTol);
        this.emit('release', dir, this.half, t, held);
      } else this.emit('release', null, this.half, t, held);
    } else if (this.moved) {
      const dx = x - this.sx, dy = y - this.sy;
      const dir = classify(dx, dy, this.cfg.angleTol);
      if (inCenter && this.wentOut && Math.hypot(this.sx, this.sy) > this.cfg.cancelR) this.emit('cancel', null, this.half, t, held);
      else if (dir) this.emit('swipe', dir, this.half, t, held);
      else this.emit('cancel', null, this.half, t, held);
    } else {
      this.emit('tap', null, this.half, t, held);
    }
    this.downT = -1; this.holding = false;
  }
  /** Abbruch von außen (z. B. Zeiger verloren, Menü geöffnet) */
  abort(t: number): void {
    if (this.downT < 0) return;
    if (this.holding) this.emit('cancel', null, this.half, t, t - this.downT);
    this.downT = -1; this.holding = false;
  }
  /** Jeden Frame aufrufen: erkennt den Beginn des Haltens auch ohne Bewegung */
  update(t: number): void {
    if (this.downT < 0 || this.holding || this.moved) return;
    if (t - this.downT >= this.cfg.holdMs) {
      this.holding = true; this.hx = this.cx; this.hy = this.cy;
      this.emit('hold', null, this.half, t, t - this.downT);
    }
  }
  private emit(kind: GestureKind, dir: Dir | null, half: Half, t: number, held = 0): void {
    this.out.push({ kind, dir, half, held, t });
  }
  /** Gesammelte Ereignisse abholen */
  drain(): Gesture[] { const o = this.out; this.out = []; return o; }
}

/** Kombo-Erkennung: Folge von Zeichen (U/D/L/R/T/H) mit höchstem Abstand je Schritt */
export type ComboToken = Dir | 'T' | 'H';
export class ComboTracker {
  private hist: { tok: ComboToken; t: number }[] = [];
  constructor(public gapMs = 650) {}
  push(tok: ComboToken, t: number): void {
    const last = this.hist[this.hist.length - 1];
    if (last && t - last.t > this.gapMs) this.hist.length = 0;
    this.hist.push({ tok, t });
    if (this.hist.length > 8) this.hist.shift();
  }
  reset(): void { this.hist.length = 0; }
  /** Endet die Folge mit seq? (dann wird die Folge geleert) */
  match(seq: readonly ComboToken[]): boolean {
    const n = seq.length, h = this.hist;
    if (h.length < n) return false;
    for (let i = 0; i < n; i++) if (h[h.length - n + i].tok !== seq[i]) return false;
    return true;
  }
  get tokens(): ComboToken[] { return this.hist.map((x) => x.tok); }
}
