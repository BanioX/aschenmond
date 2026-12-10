/**
 * Wegweiser zeichnen: goldene Pfeile auf dem Boden entlang des Wegs, ein heller Puls läuft voraus,
 * dunkler Grund darunter (lesbar auf hellem Sand und Schnee), nach vorn schwächer. Liegt das Ziel
 * außerhalb des Bildes, zeigt ein Pfeil am Rand dorthin, mit Name und Entfernung in Metern.
 */
import Phaser from 'phaser';
import { along, GUIDE, type GuideView } from '../core/route';
import { isoX, isoY } from '../core/math';

const GOLD = 0xf2c35a, MOON = 0xfff4d6, DARK = 0x0a0608;

export class GuideLayer {
  private g: Phaser.GameObjects.Graphics;
  private edge: Phaser.GameObjects.Graphics;
  private txt: Phaser.GameObjects.Text;
  private txtScale = 0;
  /** Pfeile auf erhöhtem Boden: je einer, einsortiert wie die Geländereihe darunter */
  private up: Phaser.GameObjects.Graphics[] = [];
  private sc: Phaser.Scene;
  /** Gelände (Bodenhöhe und Sortierung) */
  ground: { heightAt(x: number, y: number): number; depthKey(x: number, y: number): number; levelAt(x: number, y: number): number } | null = null;
  /** Lichtpunkte für die Lichtkarte (nachts glimmen die Pfeile) */
  readonly lights: { x: number; y: number; a: number }[] = [];

  constructor(sc: Phaser.Scene) {
    this.sc = sc;
    this.g = sc.add.graphics().setDepth(5);
    this.edge = sc.add.graphics().setDepth(8300);
    this.txt = sc.add.text(0, 0, '', { fontFamily: 'Georgia, serif', fontSize: '11px', color: '#f4e2b0', stroke: '#140c0c', strokeThickness: 3 })
      .setOrigin(0.5).setDepth(8301).setResolution(2).setVisible(false);
  }

  clear(): void {
    this.g.clear(); this.edge.clear(); for (const u of this.up) u.clear().setVisible(false); this.txt.setVisible(false); this.lights.length = 0;
  }

  update(v: GuideView | null, time: number, cam: Phaser.Cameras.Scene2D.Camera, hx: number, hy: number): void {
    this.clear();
    if (!v || v.alpha <= 0 || v.pts.length < 2) return;
    const A = v.alpha, g = this.g;
    // Pfeile auf dem Boden: ab gut einem Meter vor dem Helden
    const ch = along(v.pts, 1.3, GUIDE.spacing, GUIDE.chevrons);
    const n = ch.length, head = (time / 1000 * 7) % 6;
    const gr = this.ground;
    const wing = (c: { x: number; y: number; a: number }, s: number, out: number[]) => {
      const z = gr ? gr.heightAt(c.x, c.y) : 0;
      const dx = Math.cos(c.a), dy = Math.sin(c.a), nx = -dy, ny = dx;
      const tipX = c.x + dx * 0.36 * s, tipY = c.y + dy * 0.36 * s;
      const bx = c.x - dx * 0.24 * s, by = c.y - dy * 0.24 * s;
      out.length = 0;
      out.push(isoX(bx + nx * 0.5 * s, by + ny * 0.5 * s), isoY(bx + nx * 0.5 * s, by + ny * 0.5 * s, z),
        isoX(tipX, tipY), isoY(tipX, tipY, z),
        isoX(bx - nx * 0.5 * s, by - ny * 0.5 * s), isoY(bx - nx * 0.5 * s, by - ny * 0.5 * s, z));
    };
    const P: number[] = [];
    // Pfeil auf erhöhtem Boden: eigenes Grafik-Objekt über der Geländereihe, sonst läge er darunter
    let nUp = 0;
    const target = (c: { x: number; y: number }): Phaser.GameObjects.Graphics => {
      if (!gr || gr.levelAt(c.x, c.y) <= 0) return g;
      let u = this.up[nUp];
      if (!u) { u = this.sc.add.graphics(); this.up.push(u); }
      nUp++;
      return u.setVisible(true).setDepth(1000 + gr.depthKey(c.x, c.y) * 10 - 0.05);
    };
    const tg: Phaser.GameObjects.Graphics[] = [];
    for (let i = 0; i < n; i++) tg.push(target(ch[i]));
    const stroke = (g: Phaser.GameObjects.Graphics) => { g.beginPath(); g.moveTo(P[0], P[1]); g.lineTo(P[2], P[3]); g.lineTo(P[4], P[5]); g.strokePath(); };
    for (let i = 0; i < n; i++) {
      const fall = 1 - 0.75 * i / n;
      // dunkler Grund
      tg[i].lineStyle(5.5, DARK, 0.5 * A * fall);
      wing(ch[i], 1, P); stroke(tg[i]);
    }
    for (let i = 0; i < n; i++) {
      const fall = 1 - 0.75 * i / n, pulse = Math.max(0, 1 - Math.abs((i % 6) - head) / 1.5);
      const a = A * fall * (0.6 + 0.4 * pulse);
      tg[i].lineStyle(2.6, pulse > 0.5 ? MOON : GOLD, a);
      wing(ch[i], 1, P); stroke(tg[i]);
      if (i % 3 === 1) this.lights.push({ x: ch[i].x, y: ch[i].y, a: a * 0.6 });
    }
    // Randpfeil, wenn das Ziel außerhalb des Bildes liegt
    const vw = cam.worldView, z = cam.zoom / Math.min(3, Math.max(1, window.devicePixelRatio || 1));
    // Ränder frei von der Anzeige: Balken oben links, Karte oben rechts, Leiste unten
    const mx = 44 / z, mt = 92 / z, mb = 92 / z;
    const L = vw.x + mx, R = vw.right - mx, T = vw.y + mt, B = vw.bottom - mb;
    const sx = isoX(v.tx, v.ty), sy = isoY(v.tx, v.ty, 0.6);
    if (sx > L && sx < R && sy > T && sy < B) return;
    const cx = Math.max(L + 1, Math.min(R - 1, isoX(hx, hy))), cy = Math.max(T + 1, Math.min(B - 1, isoY(hx, hy, 0.8)));
    const dx = sx - cx, dy = sy - cy;
    const t = Math.min(Math.abs(((dx > 0 ? R : L) - cx) / (dx || 1e-6)), Math.abs(((dy > 0 ? B : T) - cy) / (dy || 1e-6)));
    let ex = cx + dx * t, ey = cy + dy * t;
    const a = Math.atan2(dy, dx), r = 11 / z;
    // nicht unter die Karte oben rechts
    const mapB = vw.y + 196 / z, mapL = vw.right - 150 / z;
    if (ex > mapL && ey < mapB) { if (mapB - ey < ex - mapL) ey = mapB; else ex = mapL; }
    const e = this.edge;
    // Pfeilspitze mit Kerbe: Spitze, Flügel, Kerbe hinten
    const arrowHead = (rr: number) => {
      const P2 = (ang: number, d: number) => new Phaser.Math.Vector2(ex + Math.cos(ang) * d, ey + Math.sin(ang) * d);
      return [P2(a, rr), P2(a + 2.55, rr), P2(a + Math.PI, rr * 0.3), P2(a - 2.55, rr)];
    };
    const pulse = 0.75 + 0.25 * Math.sin(time / 1000 * 4);
    e.fillStyle(DARK, 0.75 * A); e.fillPoints(arrowHead(r + 3.5 / z), true);
    const q = arrowHead(r);
    e.fillStyle(GOLD, A * pulse); e.fillPoints(q, true);
    e.lineStyle(1.2 / z, MOON, 0.8 * A); e.strokePoints(q, true);
    // Beschriftung nach innen versetzt, ganz im Bild
    const m = Math.round(v.dist);
    // Schrift etwa 13 CSS-Pixel groß, Textur 1:1 zu den Gerätepixeln (Auflösung nur bei neuem Zoom setzen)
    const sc = 13 / (11 * z);
    if (Math.abs(sc - this.txtScale) > 1e-3) { this.txtScale = sc; this.txt.setScale(sc).setResolution(Math.max(1, sc * cam.zoom)); }
    this.txt.setText(v.label ? `${v.label} · ${m} m` : `${m} m`).setVisible(true).setAlpha(A);
    const tw = this.txt.displayWidth / 2 + 4 / z, th = this.txt.displayHeight / 2 + 2 / z;
    const lx = ex - Math.cos(a) * (r * 1.8 + tw), ly = ey - Math.sin(a) * (r * 1.8 + th);
    this.txt.setPosition(Math.max(vw.x + tw, Math.min(vw.right - tw, lx)), Math.max(vw.y + th, Math.min(vw.bottom - th, ly)));
  }
}
