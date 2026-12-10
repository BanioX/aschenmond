/**
 * Touch-Steuerung: dynamischer Stick (linker Daumen) und Gesten-Kreis (rechter Daumen).
 *
 * Der Kreis ist die Gestenfläche (Tippen, Wischen, Halten, Hälfte wechseln, zur Mitte zurück = Abbruch).
 * Um ihn liegt ein Fächer: innen die vier Hauptfelder (Klingen, Runenwaffen, Fernwaffen, Magiekugeln),
 * außen daneben die Partner (Schilde, Verwandlungen, Geschossarten, Beschwörungen).
 * Feld antippen = Kategorie wählen; Feld lang drücken = Ringmenü der Kategorie (ziehen und loslassen wählt).
 * Langes Drücken im Kreis ist immer Halten und öffnet nie ein Menü.
 * Linkshänder-Modus spiegelt alles. Größe, Abstand und Deckkraft aus den Einstellungen.
 */
import { GestureRecognizer, type Gesture } from '../core/gesture';
import type { Settings } from '../core/settings';
import { INNER, OUTER_OF, type Cat } from '../core/types';
import { CATEGORIES } from '../data/categories';
import { CHARGE_AT } from '../data/elements';
import { input } from '../input/input';
import { t } from '../i18n';
import { glyph } from './glyphs';
import { vibrate } from '../platform/storage';

export interface TouchHost {
  settings: Settings;
  cat(): Cat;
  unlocked(c: Cat): boolean;
  selectCat(c: Cat): void;
  openRing(c: Cat | null, ptr: { id: number; x: number; y: number } | null): void;
  gesture(g: Gesture): void;
  interact(): void;
  potion(): void;
  potions(): number;
  near(): string | null;
  active(): boolean;
}

const NS = 'http://www.w3.org/2000/svg';
const el = <K extends keyof SVGElementTagNameMap>(tag: K, attrs: Record<string, string | number> = {}, parent?: Element): SVGElementTagNameMap[K] => {
  const e = document.createElementNS(NS, tag);
  for (const k in attrs) e.setAttribute(k, String(attrs[k]));
  parent?.appendChild(e);
  return e;
};
const rad = (d: number): number => (d * Math.PI) / 180;
/** Ringsektor als Pfad (Winkel in Grad, Bildschirm: 0 = rechts, 90 = unten) */
function sector(cx: number, cy: number, r0: number, r1: number, a0: number, a1: number): string {
  const p = (r: number, a: number) => `${(cx + Math.cos(rad(a)) * r).toFixed(1)} ${(cy + Math.sin(rad(a)) * r).toFixed(1)}`;
  const large = Math.abs(a1 - a0) > 180 ? 1 : 0;
  const sw = a1 > a0 ? 1 : 0;
  return `M${p(r0, a0)} L${p(r1, a0)} A${r1} ${r1} 0 ${large} ${sw} ${p(r1, a1)} L${p(r0, a1)} A${r0} ${r0} 0 ${large} ${1 - sw} ${p(r0, a0)} Z`;
}
function arc(cx: number, cy: number, r: number, a0: number, a1: number): string {
  const p = (a: number) => `${(cx + Math.cos(rad(a)) * r).toFixed(1)} ${(cy + Math.sin(rad(a)) * r).toFixed(1)}`;
  return `M${p(a0)} A${r} ${r} 0 ${a1 - a0 > 180 ? 1 : 0} 1 ${p(a1)}`;
}

interface Field { cat: Cat; g: SVGGElement; bg: SVGPathElement; ico: SVGGElement; gem: SVGCircleElement; }

export class TouchControls {
  readonly root: HTMLDivElement;
  private joy: HTMLDivElement;
  private base: HTMLDivElement;
  private knob: HTMLDivElement;
  private gc: HTMLDivElement;
  private svg: SVGSVGElement;
  private padC!: SVGCircleElement;
  private ringMain!: SVGCircleElement;
  private holdArc!: SVGPathElement;
  private trail!: SVGLineElement;
  private dot!: SVGCircleElement;
  private halfHi!: SVGPathElement;
  private centerIco!: SVGGElement;
  private lblL!: SVGTextElement;
  private lblR!: SVGTextElement;
  private glbl!: SVGTextElement;
  private fields: Field[] = [];
  private btnInteract: HTMLButtonElement;
  private btnPotion: HTMLButtonElement;
  private btnRing: HTMLButtonElement;
  private rec = new GestureRecognizer();
  private joyId = -1; private joyX = 0; private joyY = 0;
  private padId = -1;
  private R = 78; private cx = 0; private cy = 0;
  private fieldPress: { cat: Cat; id: number; t: number; x: number; y: number; timer: number } | null = null;
  private lastCat: Cat | null = null;
  private glblT = 0;
  private lastLbl = '';
  private shownNear: string | null = '#';
  private shownPot = -1;

  constructor(private host: TouchHost) {
    this.root = document.createElement('div');
    this.root.id = 'touch';
    document.body.appendChild(this.root);
    // Stick
    this.joy = document.createElement('div'); this.joy.className = 'joy idle';
    this.base = document.createElement('div'); this.base.className = 'base';
    this.knob = document.createElement('div'); this.knob.className = 'knob';
    this.joy.append(this.base, this.knob);
    this.root.appendChild(this.joy);
    this.joy.addEventListener('pointerdown', (e) => this.joyDown(e));
    this.joy.addEventListener('pointermove', (e) => this.joyMove(e));
    this.joy.addEventListener('pointerup', (e) => this.joyUp(e));
    this.joy.addEventListener('pointercancel', (e) => this.joyUp(e));
    // Gesten-Kreis
    this.gc = document.createElement('div'); this.gc.className = 'gc';
    this.svg = el('svg');
    this.gc.appendChild(this.svg);
    this.root.appendChild(this.gc);
    // Knöpfe
    this.btnInteract = this.mkBtn('hand', 'big', () => this.host.interact());
    this.btnPotion = this.mkBtn('potion', '', () => this.host.potion());
    this.btnRing = this.mkBtn('ring', '', () => this.host.openRing(null, null));
    this.btnPotion.appendChild(Object.assign(document.createElement('span'), { className: 'n' }));
    window.addEventListener('resize', () => this.layout());
    this.layout();
  }

  private mkBtn(icon: string, cls: string, fn: () => void): HTMLButtonElement {
    const b = document.createElement('button');
    b.className = 'tbtn ' + cls;
    b.innerHTML = `<svg viewBox="0 0 24 24">${glyph(icon)}</svg>`;
    b.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); if (this.host.settings.vibration) vibrate('light'); fn(); });
    this.root.appendChild(b);
    return b;
  }

  show(on: boolean): void { this.root.classList.toggle('on', on); if (!on) this.reset(); }

  reset(): void {
    this.joyId = -1; this.padId = -1;
    input.touchMove.x = input.touchMove.y = 0;
    this.joy.classList.add('idle');
    this.rec.abort(performance.now()); this.rec.drain();
    if (this.fieldPress) { clearTimeout(this.fieldPress.timer); this.fieldPress = null; }
  }

  /** Aufbau nach Größe, Einstellungen und Händigkeit */
  layout(): void {
    const S = this.host.settings;
    const gap = S.ctlGap;
    // Auf flachen Bildschirmen (Handy quer) schrumpft der Fächer, damit oben Minimap und Aufgabe frei bleiben
    const want = 18 * gap + 9 * gap + 5 * gap + (78 + 44 + 38) * S.ctlSize;
    const room = Math.max(160, window.innerHeight - 128);
    const s = S.ctlSize * Math.min(1, room / want);
    document.documentElement.style.setProperty('--ctl', String(s.toFixed(3)));
    document.documentElement.style.setProperty('--ctl-a', String(S.ctlAlpha));
    this.rec.cfg = { ...this.rec.cfg, ...S.gesture };
    const W = window.innerWidth, H = window.innerHeight;
    const vv = getComputedStyle(document.documentElement);
    const safeR = parseFloat(vv.getPropertyValue('--safe-r')) || 0, safeB = parseFloat(vv.getPropertyValue('--safe-b')) || 0, safeL = parseFloat(vv.getPropertyValue('--safe-l')) || 0;
    const left = S.leftHand;
    const R = Math.round(Math.min(78 * s, H * 0.25));
    this.R = R;
    const margin = 18 * gap;
    const cx = left ? safeL + margin + R : W - safeR - margin - R;
    const cy = H - safeB - margin - R;
    this.cx = cx; this.cy = cy;
    // Stick-Zone
    this.joy.style.left = left ? '54%' : '0';
    this.joy.style.width = '46%';
    // Fächer: innen r0..r1, außen r2..r3
    const r0 = R + 9 * gap, r1 = r0 + Math.round(44 * s), r2 = r1 + 5 * gap, r3 = r2 + Math.round(38 * s);
    const ext = r3 + 4;
    this.gc.style.left = cx - ext + 'px'; this.gc.style.top = cy - ext + 'px';
    this.svg.setAttribute('width', String(ext * 2)); this.svg.setAttribute('height', String(ext * 2));
    this.svg.setAttribute('viewBox', `0 0 ${ext * 2} ${ext * 2}`);
    this.svg.innerHTML = '';
    const o = ext; // Mitte im SVG
    const mirror = (a: number) => (left ? 180 - a : a);
    // Felder
    this.fields = [];
    const a0 = 156, span = 22, g = 2.2;
    INNER.forEach((cat, i) => {
      const aa = a0 + i * (span + g), ab = aa + span;
      for (const [c, ra, rb] of [[cat, r0, r1], [OUTER_OF[cat], r2, r3]] as [Cat, number, number][]) {
        const m0 = mirror(aa), m1 = mirror(ab);
        const grp = el('g', { class: 'field' }, this.svg);
        grp.style.setProperty('--gem', CATEGORIES[c].gem);
        const bg = el('path', { class: 'bg', d: sector(o, o, ra, rb, Math.min(m0, m1), Math.max(m0, m1)) }, grp);
        const mid = rad(mirror(aa + span / 2)), rm = (ra + rb) / 2;
        const ix = o + Math.cos(mid) * rm, iy = o + Math.sin(mid) * rm;
        const isz = Math.min(rb - ra, 30) * 0.72;
        const ico = el('g', { class: 'ico', transform: `translate(${(ix - isz / 2).toFixed(1)} ${(iy - isz / 2).toFixed(1)}) scale(${(isz / 24).toFixed(3)})` }, grp);
        ico.innerHTML = glyph(c);
        const gr = rb + 0.5 - 4;
        const gem = el('circle', { class: 'gem', r: 3.2, cx: (o + Math.cos(rad(mirror(aa + 3))) * gr).toFixed(1), cy: (o + Math.sin(rad(mirror(aa + 3))) * gr).toFixed(1), fill: CATEGORIES[c].gem }, grp);
        grp.addEventListener('pointerdown', (e) => this.fieldDown(e, c));
        grp.addEventListener('pointerup', (e) => this.fieldUp(e, c));
        grp.addEventListener('pointercancel', () => this.fieldCancel());
        grp.addEventListener('pointerleave', (e) => { if (this.fieldPress && this.fieldPress.id === e.pointerId && e.pointerType !== 'touch') this.fieldCancel(); });
        this.fields.push({ cat: c, g: grp, bg, ico, gem });
      }
    });
    // Kreis
    this.halfHi = el('path', { class: 'halfhi', d: '' }, this.svg);
    this.ringMain = el('circle', { class: 'ring-main', cx: o, cy: o, r: R }, this.svg);
    el('line', { class: 'split', x1: o, y1: o - R + 8, x2: o, y2: o + R - 8 }, this.svg);
    el('circle', { class: 'cancelz', cx: o, cy: o, r: R * this.rec.cfg.cancelR }, this.svg);
    this.lblL = el('text', { class: 'halflbl', x: o - R * 0.5, y: o + R * 0.62 }, this.svg);
    this.lblR = el('text', { class: 'halflbl', x: o + R * 0.5, y: o + R * 0.62 }, this.svg);
    const cs = R * 0.5;
    this.centerIco = el('g', { class: 'center-ico', transform: `translate(${o - cs / 2} ${o - cs / 2 - R * 0.12}) scale(${cs / 24})` }, this.svg);
    this.holdArc = el('path', { class: 'holdarc', d: '' }, this.svg);
    // Ladestufen als Marken
    for (const at of CHARGE_AT.slice(1)) {
      const a = -90 + (at / CHARGE_AT[2]) * 360;
      const p0 = [o + Math.cos(rad(a)) * (R + 3), o + Math.sin(rad(a)) * (R + 3)], p1 = [o + Math.cos(rad(a)) * (R - 5), o + Math.sin(rad(a)) * (R - 5)];
      el('line', { x1: p0[0], y1: p0[1], x2: p1[0], y2: p1[1], stroke: '#8a7444', 'stroke-width': 2 }, this.svg);
    }
    this.trail = el('line', { class: 'trail', x1: o, y1: o, x2: o, y2: o, visibility: 'hidden' }, this.svg);
    this.dot = el('circle', { class: 'dot', r: 7, cx: o, cy: o, visibility: 'hidden' }, this.svg);
    this.glbl = el('text', { class: 'glbl', x: o, y: o - R - 2 }, this.svg);
    this.padC = el('circle', { class: 'pad', cx: o, cy: o, r: R * 1.1, fill: 'transparent' }, this.svg);
    this.padC.addEventListener('pointerdown', (e) => this.padDown(e));
    this.padC.addEventListener('pointermove', (e) => this.padMove(e));
    this.padC.addEventListener('pointerup', (e) => this.padUp(e));
    this.padC.addEventListener('pointercancel', (e) => this.padUp(e, true));
    this.lastCat = null; this.lastLbl = '';
    // Knöpfe um den Kreis
    const place = (b: HTMLElement, ang: number, dist: number) => {
      const a = rad(mirror(ang));
      const bw = b.offsetWidth || 48 * s;
      let x = cx + Math.cos(a) * dist, y = cy + Math.sin(a) * dist;
      x = Math.max(bw / 2 + 4, Math.min(W - bw / 2 - 4, x)); y = Math.max(bw / 2 + 4, Math.min(H - bw / 2 - 4, y));
      b.style.left = x - bw / 2 + 'px'; b.style.top = y - bw / 2 + 'px';
    };
    place(this.btnRing, 292, R + 30 * s);
    place(this.btnPotion, 326, R + 26 * s);
    const ib = this.btnInteract;
    const bw = 64 * s;
    const ix = left ? cx + r3 + bw * 0.75 : cx - r3 - bw * 0.75;
    ib.style.left = ix - bw / 2 + 'px'; ib.style.top = cy + R * 0.5 - bw / 2 + 'px';
  }

  // ---------------------------------------------------------------- Stick
  private joyDown(e: PointerEvent): void {
    if (this.joyId >= 0 || !this.host.active()) return;
    e.preventDefault();
    this.joyId = e.pointerId;
    this.joy.setPointerCapture(e.pointerId);
    const s = this.host.settings.ctlSize;
    const m = 70 * s;
    this.joyX = Math.max(m, Math.min(window.innerWidth - m, e.clientX));
    this.joyY = Math.max(m, Math.min(window.innerHeight - m, e.clientY));
    this.base.style.left = this.joyX + 'px'; this.base.style.top = this.joyY + 'px';
    this.knob.style.left = this.joyX + 'px'; this.knob.style.top = this.joyY + 'px';
    this.joy.classList.remove('idle');
    this.joyMove(e);
  }
  private joyMove(e: PointerEvent): void {
    if (e.pointerId !== this.joyId) return;
    const s = this.host.settings.ctlSize;
    const max = 52 * s;
    let dx = e.clientX - this.joyX, dy = e.clientY - this.joyY;
    const d = Math.hypot(dx, dy);
    // Basis folgt, wenn der Daumen weit wegzieht
    if (d > max * 1.6) { const k = (d - max * 1.6) / d; this.joyX += dx * k; this.joyY += dy * k; this.base.style.left = this.joyX + 'px'; this.base.style.top = this.joyY + 'px'; dx = e.clientX - this.joyX; dy = e.clientY - this.joyY; }
    const dd = Math.hypot(dx, dy);
    const cl = Math.min(1, dd / max);
    const nx = dd > 0 ? dx / dd : 0, ny = dd > 0 ? dy / dd : 0;
    this.knob.style.left = this.joyX + nx * cl * max + 'px'; this.knob.style.top = this.joyY + ny * cl * max + 'px';
    const dead = 0.14;
    const mag = cl < dead ? 0 : (cl - dead) / (1 - dead);
    input.touchMove.x = nx * mag; input.touchMove.y = ny * mag;
  }
  private joyUp(e: PointerEvent): void {
    if (e.pointerId !== this.joyId) return;
    this.joyId = -1;
    input.touchMove.x = input.touchMove.y = 0;
    this.joy.classList.add('idle');
  }

  // ---------------------------------------------------------------- Kreis
  private local(e: PointerEvent): { x: number; y: number } { return { x: (e.clientX - this.cx) / this.R, y: (e.clientY - this.cy) / this.R }; }
  private padDown(e: PointerEvent): void {
    if (this.padId >= 0 || !this.host.active()) return;
    e.preventDefault();
    this.padId = e.pointerId;
    this.padC.setPointerCapture(e.pointerId);
    const p = this.local(e);
    this.rec.down(p.x, p.y, performance.now());
  }
  private padMove(e: PointerEvent): void {
    if (e.pointerId !== this.padId) return;
    const p = this.local(e);
    this.rec.move(p.x, p.y, performance.now());
  }
  private padUp(e: PointerEvent, cancel = false): void {
    if (e.pointerId !== this.padId) return;
    this.padId = -1;
    if (cancel) { this.rec.abort(performance.now()); return; }
    const p = this.local(e);
    this.rec.up(p.x, p.y, performance.now());
  }

  // ---------------------------------------------------------------- Felder
  private fieldDown(e: PointerEvent, c: Cat): void {
    e.preventDefault(); e.stopPropagation();
    if (this.fieldPress || !this.host.active()) return;
    const fp = { cat: c, id: e.pointerId, t: performance.now(), x: e.clientX, y: e.clientY, timer: 0 };
    fp.timer = window.setTimeout(() => {
      if (this.fieldPress !== fp) return;
      this.fieldPress = null;
      this.markPress(null);
      if (this.host.settings.vibration) vibrate('heavy');
      this.host.openRing(c, { id: fp.id, x: fp.x, y: fp.y });
    }, 420);
    this.fieldPress = fp;
    this.markPress(c);
  }
  private fieldUp(e: PointerEvent, c: Cat): void {
    const fp = this.fieldPress;
    if (!fp || fp.id !== e.pointerId) return;
    clearTimeout(fp.timer);
    this.fieldPress = null;
    this.markPress(null);
    if (fp.cat === c) {
      if (!this.host.unlocked(c)) { if (this.host.settings.vibration) vibrate('tick'); }
      else { if (this.host.settings.vibration) vibrate('light'); this.host.selectCat(c); }
    }
  }
  private fieldCancel(): void {
    if (!this.fieldPress) return;
    clearTimeout(this.fieldPress.timer);
    this.fieldPress = null;
    this.markPress(null);
  }
  private markPress(c: Cat | null): void { for (const f of this.fields) f.g.classList.toggle('press', f.cat === c); }

  /** Jedes Bild: Gesten weiterreichen, Anzeige auffrischen */
  update(): void {
    const now = performance.now();
    this.rec.update(now);
    for (const g of this.rec.drain()) {
      this.host.gesture(g);
      const lbl = g.kind === 'swipe' || (g.kind === 'release' && g.dir) ? ({ U: '↑', D: '↓', L: '←', R: '→' } as const)[g.dir!] : g.kind === 'tap' ? '•' : g.kind === 'cancel' ? '×' : '';
      if (lbl) { this.glbl.textContent = lbl; this.glblT = now; }
      if (g.kind === 'hold' && this.host.settings.vibration) vibrate('tick');
    }
    if (now - this.glblT > 450 && this.glbl.textContent) this.glbl.textContent = '';
    const o = parseFloat(this.svg.getAttribute('width') ?? '0') / 2, R = this.R;
    // Kategorie
    const cat = this.host.cat();
    if (cat !== this.lastCat) {
      this.lastCat = cat;
      for (const f of this.fields) { f.g.classList.toggle('on', f.cat === cat); f.g.classList.toggle('lock', !this.host.unlocked(f.cat)); }
      this.centerIco.innerHTML = glyph(cat);
      this.ringMain.style.stroke = CATEGORIES[cat].gem;
      const hv = CATEGORIES[cat].halves;
      const k = t(hv.L) + '|' + t(hv.R);
      if (k !== this.lastLbl) { this.lastLbl = k; this.lblL.textContent = t(hv.L); this.lblR.textContent = t(hv.R); }
    }
    // Finger im Kreis
    if (this.rec.active) {
      const p = this.rec.pos;
      const x = o + p.x * R, y = o + p.y * R;
      this.dot.setAttribute('cx', x.toFixed(1)); this.dot.setAttribute('cy', y.toFixed(1)); this.dot.setAttribute('visibility', 'visible');
      this.trail.setAttribute('x2', x.toFixed(1)); this.trail.setAttribute('y2', y.toFixed(1));
      this.trail.setAttribute('visibility', this.rec.isHolding ? 'hidden' : 'visible');
      const half = this.rec.currentHalf;
      this.halfHi.setAttribute('d', half === 'L' ? `M${o} ${o - R} A${R} ${R} 0 0 0 ${o} ${o + R} Z` : `M${o} ${o - R} A${R} ${R} 0 0 1 ${o} ${o + R} Z`);
      if (this.rec.isHolding) {
        const sec = this.rec.heldFor(now) / 1000;
        const f = Math.min(0.999, sec / CHARGE_AT[2]);
        this.holdArc.setAttribute('d', arc(o, o, R, -90, -90 + f * 360));
        this.ringMain.classList.add('hold');
      }
    } else {
      this.dot.setAttribute('visibility', 'hidden'); this.trail.setAttribute('visibility', 'hidden');
      this.halfHi.setAttribute('d', ''); this.holdArc.setAttribute('d', ''); this.ringMain.classList.remove('hold');
    }
    if (this.rec.active && !this.trail.dataset.s) { /* Startpunkt merken */ }
    // Kontext-Knöpfe
    const near = this.host.near();
    if (near !== this.shownNear) { this.shownNear = near; this.btnInteract.classList.toggle('hidden', !near); this.btnInteract.title = near ?? ''; }
    const pn = this.host.potions();
    if (pn !== this.shownPot) { this.shownPot = pn; (this.btnPotion.querySelector('.n') as HTMLElement).textContent = String(pn); this.btnPotion.style.opacity = pn ? '' : '0.4'; }
  }

  /** Beim Aufsetzen den Wisch-Startpunkt als Spur-Anfang setzen */
  syncTrailStart(): void {
    const o = parseFloat(this.svg.getAttribute('width') ?? '0') / 2;
    this.trail.setAttribute('x1', String(o)); this.trail.setAttribute('y1', String(o));
  }
}
