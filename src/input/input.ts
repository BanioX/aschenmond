/**
 * Eingabe: Tastatur (frei belegbar), Maus-Gesten, Gamepad. Touch-Joystick und Gesten-Kreis liegen in
 * src/ui/touch.ts und speisen dieselben Warteschlangen. Das zuletzt benutzte Gerät wird erkannt
 * (body-Klasse input-kb / input-pad / input-touch).
 *
 * PC: WASD/Pfeile laufen; linke Maus = Tippen (gedrückt halten = Halten, beim Loslassen ziehen = Richtung);
 *     rechte Maus halten+ziehen = Wischgesten; Maus = Blickrichtung; Umschalt + Maus = linke Kreishälfte;
 *     1–4 innere Felder, Umschalt+1–4 äußere Felder; Mausrad oder Tab halten = Ringmenü.
 * Gamepad: linker Stick laufen; rechter Stick schnippen = Wischen; RT = Tippen (halten = Halten);
 *     LT halten = linke Hälfte (Block), dabei RT = Konter; LB/RB = Kategorie wechseln; Y halten = Ringmenü.
 */
import { GestureRecognizer, type Gesture } from '../core/gesture';
import { DEFAULT_KEYS, DEFAULT_PAD, type Action } from '../core/settings';
import { INNER, OUTER_OF, type Cat } from '../core/types';

export type Device = 'kb' | 'pad' | 'touch';
export type NavEvent = 'up' | 'down' | 'left' | 'right' | 'confirm' | 'back' | 'pause' | 'debug' | 'alt1' | 'alt2' | 'alt3' | 'tabL' | 'tabR';

/** Spiel-Befehle (diskret) */
export type Cmd =
  | { k: 'cat'; cat: Cat }
  | { k: 'catMenu'; cat: Cat }
  | { k: 'cycle'; d: 1 | -1 }
  | { k: 'ring'; open: boolean; cat?: Cat }
  | { k: 'interact' } | { k: 'dodge' } | { k: 'potion' } | { k: 'map' } | { k: 'quests' } | { k: 'pause' } | { k: 'debug' };

/** Ringmenü-Steuerung durch Maus/Pad (Winkel in Grad, 0 = oben, im Uhrzeigersinn; null = Mitte) */
export interface RingCtl { angle: number | null; step: number; confirm: boolean; cancel: boolean; }

class Input {
  device: Device = 'kb';
  keys: Record<Action, string[]> = structuredClone(DEFAULT_KEYS);
  pad: Record<string, number> = { ...DEFAULT_PAD };
  private down = new Set<string>();
  /** Bewegung (Bildschirmrichtung, x rechts, y unten; Länge 0..1) */
  readonly move = { x: 0, y: 0 };
  /** Touch-Joystick (vom Touch-Modul gesetzt) */
  readonly touchMove = { x: 0, y: 0 };
  /** Mausposition (CSS-Pixel) bzw. null */
  mouse: { x: number; y: number } | null = null;
  /** Blickrichtung vom rechten Stick (wenn nicht gewischt wird) */
  padAim: { x: number; y: number } | null = null;
  readonly gestures: Gesture[] = [];
  readonly cmds: Cmd[] = [];
  readonly ring: RingCtl = { angle: null, step: 0, confirm: false, cancel: false };
  /** Spiel läuft (sonst gehen Tasten nur an Menüs) */
  inGame = false;
  ringOpen = false;
  private listeners: ((e: NavEvent) => void)[] = [];
  private capture: ((code: string) => void) | null = null;
  private rec = new GestureRecognizer();
  private mouseBtn = -1;
  private mx0 = 0; private my0 = 0;
  private padPrev: boolean[] = [];
  private padAxisNav = { x: 0, y: 0, t: 0 };
  private padStick = { active: false, t: 0, hold: false, lx: 0, ly: 0 };
  private padRT = false; private padLT = false;
  private tabT = 0;
  seq = 0;

  setGestureCfg(c: Partial<GestureRecognizer['cfg']>): void { this.rec.cfg = { ...this.rec.cfg, ...c }; }

  init(): void {
    window.addEventListener('keydown', (e) => this.onKey(e, true));
    window.addEventListener('keyup', (e) => this.onKey(e, false));
    window.addEventListener('blur', () => { this.down.clear(); this.rec.abort(performance.now()); this.mouseBtn = -1; });
    window.addEventListener('pointerdown', (e) => { if (e.pointerType === 'touch' || e.pointerType === 'pen') this.setDevice('touch'); else if (e.pointerType === 'mouse') this.setDevice('kb'); }, true);
    const zone = document.getElementById('game')!;
    zone.addEventListener('contextmenu', (e) => e.preventDefault());
    zone.addEventListener('mousedown', (e) => this.mouseDown(e));
    window.addEventListener('mousemove', (e) => this.mouseMove(e));
    window.addEventListener('mouseup', (e) => this.mouseUp(e));
    zone.addEventListener('wheel', (e) => this.wheel(e), { passive: false });
    this.setDevice(matchMedia('(pointer: coarse)').matches ? 'touch' : 'kb');
    document.body.classList.add('input-' + this.device);
  }
  setDevice(d: Device): void {
    if (this.device === d) return;
    this.device = d;
    document.body.classList.remove('input-kb', 'input-pad', 'input-touch');
    document.body.classList.add('input-' + d);
  }
  onNav(fn: (e: NavEvent) => void): () => void { this.listeners.push(fn); return () => { this.listeners = this.listeners.filter((x) => x !== fn); }; }
  emit(e: NavEvent): void { for (const l of [...this.listeners]) l(e); }
  captureKey(fn: (code: string) => void): void { this.capture = fn; }
  cancelCapture(): void { this.capture = null; }
  held(a: Action): boolean { for (const c of this.keys[a]) if (this.down.has(c)) return true; return false; }

  private onKey(e: KeyboardEvent, isDown: boolean): void {
    if (isDown && this.capture) { e.preventDefault(); const c = this.capture; this.capture = null; c(e.code); return; }
    this.setDevice('kb');
    const code = e.code;
    if (isDown) this.down.add(code); else this.down.delete(code);
    const k = this.keys;
    // Tab halten = Ringmenü
    if (k.ring.includes(code)) {
      e.preventDefault();
      if (this.inGame) {
        if (isDown && !e.repeat) { this.tabT = performance.now(); this.cmds.push({ k: 'ring', open: true }); }
        if (!isDown) { this.ring.confirm = true; this.cmds.push({ k: 'ring', open: false }); }
      }
      return;
    }
    if (!isDown) return;
    if (e.repeat && !code.startsWith('Arrow')) return;
    this.seq++;
    const tag = (e.target as HTMLElement)?.tagName;
    if (tag === 'INPUT' && (e.target as HTMLInputElement).type === 'range' && (code === 'ArrowLeft' || code === 'ArrowRight')) return;
    if (this.inGame && !this.ringOpen) {
      for (let i = 0; i < 4; i++) if (k[('cat' + (i + 1)) as Action].includes(code)) {
        const c = e.shiftKey ? OUTER_OF[INNER[i]] : INNER[i];
        this.cmds.push({ k: 'cat', cat: c });
        return;
      }
      if (k.interact.includes(code)) { this.cmds.push({ k: 'interact' }); return; }
      if (k.dodge.includes(code)) { e.preventDefault(); this.cmds.push({ k: 'dodge' }); return; }
      if (k.potion.includes(code)) { this.cmds.push({ k: 'potion' }); return; }
      if (k.map.includes(code)) { this.cmds.push({ k: 'map' }); return; }
      if (k.quests.includes(code)) { this.cmds.push({ k: 'quests' }); return; }
      if (k.pause.includes(code)) { this.cmds.push({ k: 'pause' }); return; }
      if (k.debug.includes(code)) { e.preventDefault(); this.cmds.push({ k: 'debug' }); return; }
      return;
    }
    if (this.ringOpen) {
      if (k.left.includes(code)) this.ring.step--;
      else if (k.right.includes(code)) this.ring.step++;
      else if (k.confirm.includes(code)) this.ring.confirm = true;
      else if (k.back.includes(code)) this.ring.cancel = true;
      e.preventDefault();
      return;
    }
    if (k.up.includes(code)) this.emit('up');
    else if (k.down.includes(code)) this.emit('down');
    else if (k.left.includes(code)) this.emit('left');
    else if (k.right.includes(code)) this.emit('right');
    if (k.confirm.includes(code)) { e.preventDefault(); this.emit('confirm'); }
    if (k.back.includes(code)) this.emit('back');
    if (k.pause.includes(code) && code !== 'Escape') this.emit('pause');
    if (k.debug.includes(code)) { e.preventDefault(); this.emit('debug'); }
    if (code === 'KeyQ') this.emit('tabL');
    if (code === 'KeyE' && !k.confirm.includes(code)) this.emit('tabR');
    if (code.startsWith('Arrow') || code === 'Space') e.preventDefault();
  }

  // ---------------------------------------------------------------- Maus
  private mouseDown(e: MouseEvent): void {
    this.setDevice('kb');
    this.mouse = { x: e.clientX, y: e.clientY };
    if (!this.inGame || this.ringOpen) return;
    if (e.button === 1) { this.cmds.push({ k: 'ring', open: true }); return; }
    if (this.mouseBtn >= 0) return;
    this.mouseBtn = e.button;
    this.mx0 = e.clientX; this.my0 = e.clientY;
    this.startHalfX = e.shiftKey ? -0.3 : 0.3;
    this.rec.down(this.startHalfX, 0, performance.now());
  }
  private mouseMove(e: MouseEvent): void {
    this.mouse = { x: e.clientX, y: e.clientY };
    if (this.mouseBtn < 0) return;
    const R = 110;
    this.rec.move(this.startHalfX + (e.clientX - this.mx0) / R, (e.clientY - this.my0) / R, performance.now());
  }
  private startHalfX = 0.3;
  private mouseUp(e: MouseEvent): void {
    if (e.button !== this.mouseBtn) return;
    const R = 110;
    this.rec.up(this.startHalfX + (e.clientX - this.mx0) / R, (e.clientY - this.my0) / R, performance.now());
    this.mouseBtn = -1;
  }
  private wheel(e: WheelEvent): void {
    if (!this.inGame) return;
    e.preventDefault();
    if (!this.ringOpen) { this.cmds.push({ k: 'ring', open: true }); return; }
    this.ring.step += e.deltaY > 0 ? 1 : -1;
  }

  // ---------------------------------------------------------------- Bild für Bild
  /** Jeden Frame: Gamepad lesen, Bewegung zusammenführen, Gesten abholen */
  private lastPoll = -1;
  poll(): void {
    const now = performance.now();
    if (now - this.lastPoll < 4) return;
    this.lastPoll = now;
    this.pollPad(now);
    let x = 0, y = 0;
    if (this.inGame && !this.ringOpen) {
      if (this.held('left')) x -= 1; if (this.held('right')) x += 1;
      if (this.held('up')) y -= 1; if (this.held('down')) y += 1;
    }
    if (x || y) { const l = Math.hypot(x, y); x /= l; y /= l; }
    if (this.touchMove.x || this.touchMove.y) { x = this.touchMove.x; y = this.touchMove.y; }
    if (this.padMove.x || this.padMove.y) { x = this.padMove.x; y = this.padMove.y; }
    this.move.x = x; this.move.y = y;
    this.rec.update(now);
    for (const g of this.rec.drain()) this.gestures.push(g);
  }
  /** Halten läuft gerade (Maus/Pad) */
  get holding(): boolean { return this.rec.isHolding; }

  private padMove = { x: 0, y: 0 };
  private pollPad(now: number): void {
    const pads = navigator.getGamepads?.() ?? [];
    let gp: Gamepad | null = null;
    for (const p of pads) if (p && p.connected) { gp = p; break; }
    this.padMove.x = this.padMove.y = 0;
    if (!gp) return;
    const btn = gp.buttons.map((b) => b.pressed || b.value > 0.5);
    const pressed = (i: number) => btn[i] && !this.padPrev[i];
    const released = (i: number) => !btn[i] && this.padPrev[i];
    const ax = gp.axes[0] ?? 0, ay = gp.axes[1] ?? 0, rx = gp.axes[2] ?? 0, ry = gp.axes[3] ?? 0;
    if (btn.some((b) => b) || Math.hypot(ax, ay) > 0.4 || Math.hypot(rx, ry) > 0.4) this.setDevice('pad');
    const P = this.pad;
    if (this.inGame && !this.ringOpen) {
      const m = Math.hypot(ax, ay);
      if (m > 0.2) { const s = Math.min(1, (m - 0.2) / 0.7); this.padMove.x = (ax / m) * s; this.padMove.y = (ay / m) * s; }
      // Rechter Stick: Schnippen = Wischen in rechter (oder bei LT linker) Hälfte; ruhig halten = Zielen
      const rm = Math.hypot(rx, ry);
      const hx = this.padLT ? -0.3 : 0.3;
      if (rm > 0.55 && !this.padStick.active) { this.padStick.active = true; this.padStick.t = now; this.padStick.lx = rx; this.padStick.ly = ry; this.rec.down(hx, 0, now); this.rec.move(hx + rx * 0.9, ry * 0.9, now + 1); }
      else if (this.padStick.active && rm > 0.25) { if (rm > 0.55) { this.padStick.lx = rx; this.padStick.ly = ry; } this.rec.move(hx + rx * 0.9, ry * 0.9, now); if (now - this.padStick.t > 260) this.padAim = { x: rx, y: ry }; }
      else if (this.padStick.active && rm <= 0.25) {
        this.padStick.active = false;
        if (now - this.padStick.t > 260) this.rec.abort(now); else this.rec.up(hx + this.padStick.lx * 0.9, this.padStick.ly * 0.9, now);
      }
      if (!this.padStick.active && rm < 0.25) this.padAim = null;
      // RT: Tippen / Halten
      if (pressed(P.tap)) { this.padRT = true; if (!this.rec.active) this.rec.down(this.padLT ? 0.3 : 0.3, 0, now); else if (this.padLT) this.rec.move(0.4, 0, now); }
      if (released(P.tap) && this.padRT) { this.padRT = false; if (!this.padLT) this.rec.up(0.3, 0, now); }
      // LT: linke Hälfte halten (Block); RT währenddessen = gleiten nach rechts (Konter)
      if (pressed(P.block)) { this.padLT = true; this.rec.down(-0.3, 0, now); }
      if (released(P.block)) { this.padLT = false; this.rec.up(this.padRT ? 0.4 : -0.3, 0, now); }
      if (pressed(P.prev)) this.cmds.push({ k: 'cycle', d: -1 });
      if (pressed(P.next)) this.cmds.push({ k: 'cycle', d: 1 });
      if (pressed(P.dodge)) this.cmds.push({ k: 'dodge' });
      if (pressed(P.interact)) this.cmds.push({ k: 'interact' });
      if (pressed(P.potion)) this.cmds.push({ k: 'potion' });
      if (pressed(P.ring)) this.cmds.push({ k: 'ring', open: true });
      if (pressed(P.pause)) this.cmds.push({ k: 'pause' });
      if (pressed(P.map)) this.cmds.push({ k: 'map' });
    } else if (this.ringOpen) {
      // Ringmenü: rechter (oder linker) Stick zeigt, Y loslassen / A = wählen, B = abbrechen
      const sx = Math.abs(rx) + Math.abs(ry) > Math.abs(ax) + Math.abs(ay) ? rx : ax, sy = Math.abs(rx) + Math.abs(ry) > Math.abs(ax) + Math.abs(ay) ? ry : ay;
      this.ring.angle = Math.hypot(sx, sy) > 0.5 ? ((Math.atan2(sx, -sy) * 180) / Math.PI + 360) % 360 : null;
      if (released(P.ring) || pressed(0)) this.ring.confirm = true;
      if (pressed(1)) this.ring.cancel = true;
      if (pressed(P.prev)) this.ring.step--;
      if (pressed(P.next)) this.ring.step++;
    } else {
      // Menüs: Steuerkreuz/Stick → Navigation
      const nx = (btn[15] ? 1 : 0) - (btn[14] ? 1 : 0) || (Math.abs(ax) > 0.6 ? Math.sign(ax) : 0);
      const ny = (btn[13] ? 1 : 0) - (btn[12] ? 1 : 0) || (Math.abs(ay) > 0.6 ? Math.sign(ay) : 0);
      if ((nx !== this.padAxisNav.x || ny !== this.padAxisNav.y) || (nx || ny) && now - this.padAxisNav.t > 220) {
        if (nx || ny) { this.padAxisNav.t = now + ((nx !== this.padAxisNav.x || ny !== this.padAxisNav.y) ? 200 : 0); if (ny < 0) this.emit('up'); else if (ny > 0) this.emit('down'); else if (nx < 0) this.emit('left'); else this.emit('right'); }
        this.padAxisNav.x = nx; this.padAxisNav.y = ny;
      }
      if (pressed(0)) this.emit('confirm');
      if (pressed(1)) this.emit('back');
      if (pressed(P.pause)) this.emit('pause');
      if (pressed(P.prev)) this.emit('tabL');
      if (pressed(P.next)) this.emit('tabR');
    }
    this.padPrev = btn;
  }
  /** Ringmenü-Steuerung abholen (setzt Einmal-Felder zurück) */
  takeRing(): RingCtl {
    const r = { ...this.ring };
    if (this.device === 'kb' && this.mouse && this.ringCenter) {
      const dx = this.mouse.x - this.ringCenter.x, dy = this.mouse.y - this.ringCenter.y;
      if (Math.hypot(dx, dy) > 30) r.angle = ((Math.atan2(dx, -dy) * 180) / Math.PI + 360) % 360;
    }
    this.ring.step = 0; this.ring.confirm = false; this.ring.cancel = false;
    return r;
  }
  ringCenter: { x: number; y: number } | null = null;
  /** Halten beim Öffnen per Tab: kurz gedrückt = offen lassen */
  get tabHeldMs(): number { return performance.now() - this.tabT; }
}

export const input = new Input();
