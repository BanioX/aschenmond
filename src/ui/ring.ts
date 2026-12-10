/**
 * Ringmenü: Auswahlrad aus geschwärztem Silber mit Runen-Gravur und Edelsteinen.
 * Bedienung: ziehen und loslassen (Touch, aus dem langen Drücken eines Feldes), Maus zeigen und klicken,
 * Mausrad/Pfeiltasten schrittweise, Gamepad-Stick zeigt, A wählt, B bricht ab. Mitte = Abbruch.
 * Einrasten mit Klick-Ton und Vibration. Viele Einträge verteilen sich auf Seiten.
 */
import { input } from '../input/input';
import { audio } from '../audio/audio';
import { vibrate } from '../platform/storage';
import { icon } from './dom';
import { glyph } from './glyphs';
import { tx } from '../i18n';

export interface RingItem {
  id: string;
  label: string;
  /** Atlas-Icon oder Strich-Symbol */
  icon?: string; glyph?: string;
  gem?: string;
  count?: string;
  lock?: boolean;
  on?: boolean;
  info?: () => Node | string | null;
  act: () => void;
}
export interface RingPage { title: string; items: RingItem[]; }

const NS = 'http://www.w3.org/2000/svg';
const PER_PAGE = 10;
const RUNES = 'ᚨᛊᚺᛖᚾᛗᛟᚾᛞ·ᛊᛁᛚᚢᛖᚱ·ᛗᛟᚾᛞ·ᚨᛊᚲᚺᛖ·';

export class RingMenu {
  private root: HTMLDivElement | null = null;
  private pages: RingPage[] = [];
  private page = 0;
  private sel = -1;
  private cx = 0; private cy = 0; private Ro = 140; private Ri = 58;
  private segs: SVGPathElement[] = [];
  private lbls: HTMLElement[] = [];
  private info!: HTMLDivElement;
  private hubTitle!: HTMLElement;
  private dots!: HTMLElement;
  private ptr: { id: number; x: number; y: number } | null = null;
  private openT = 0;
  private onClose: (() => void) | null = null;
  vibration = true;

  get isOpen(): boolean { return !!this.root; }

  open(pages: RingPage[], opts: { ptr?: { id: number; x: number; y: number } | null; page?: number; onClose?: () => void } = {}): void {
    if (this.root) this.close();
    this.pages = pages.flatMap((p) => {
      if (p.items.length <= PER_PAGE) return [p];
      const out: RingPage[] = [];
      for (let i = 0; i < p.items.length; i += PER_PAGE) out.push({ title: p.title, items: p.items.slice(i, i + PER_PAGE) });
      return out;
    }).filter((p) => p.items.length);
    if (!this.pages.length) return;
    this.page = Math.min(opts.page ?? 0, this.pages.length - 1);
    this.ptr = opts.ptr ?? null;
    this.onClose = opts.onClose ?? null;
    this.openT = performance.now();
    const W = window.innerWidth, H = window.innerHeight;
    this.Ro = Math.round(Math.min(150, Math.min(W, H) * 0.36));
    this.Ri = Math.round(this.Ro * 0.4);
    // Mitte: beim Ziehen am Finger (auf den Schirm geklemmt), sonst Bildmitte
    const m = this.Ro + 14;
    const px = this.ptr ? this.ptr.x : W / 2, py = this.ptr ? this.ptr.y : H / 2;
    this.cx = Math.max(m, Math.min(W - m, px));
    this.cy = Math.max(m, Math.min(H - m - 10, py));
    const root = document.createElement('div');
    root.className = 'ring';
    root.style.setProperty('--cx', this.cx + 'px'); root.style.setProperty('--cy', this.cy + 'px');
    document.getElementById('ui')!.appendChild(root);
    this.root = root;
    input.ringOpen = true;
    input.ringCenter = { x: this.cx, y: this.cy };
    input.takeRing();
    root.addEventListener('pointerdown', (e) => this.down(e));
    root.addEventListener('pointermove', (e) => this.move(e));
    root.addEventListener('pointerup', (e) => this.up(e));
    root.addEventListener('contextmenu', (e) => { e.preventDefault(); this.close(); });
    root.addEventListener('wheel', (e) => { e.preventDefault(); this.step(e.deltaY > 0 ? 1 : -1); }, { passive: false });
    if (this.ptr) { window.addEventListener('pointermove', this.winMove); window.addEventListener('pointerup', this.winUp); }
    this.build();
    audio.sfx('ui_open');
    audio.setDucked(true);
  }

  private build(): void {
    const root = this.root!;
    root.innerHTML = '';
    const p = this.pages[this.page];
    const n = p.items.length;
    const { cx, cy, Ro, Ri } = this;
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('width', String(window.innerWidth)); svg.setAttribute('height', String(window.innerHeight));
    const add = (tag: string, a: Record<string, string | number>, parent: Element = svg) => { const e = document.createElementNS(NS, tag); for (const k in a) e.setAttribute(k, String(a[k])); parent.appendChild(e); return e; };
    // Rand mit Runen
    add('circle', { class: 'rim', cx, cy, r: Ro + 15 });
    add('circle', { class: 'rim2', cx, cy, r: Ro + 30 });
    add('circle', { class: 'rim2', cx, cy, r: Ro + 1 });
    const pathId = 'rr' + Math.floor(Math.random() * 1e6);
    add('path', { id: pathId, d: `M ${cx} ${cy - Ro - 18} a ${Ro + 18} ${Ro + 18} 0 1 1 -0.01 0`, fill: 'none' });
    const txt = add('text', { class: 'runes' });
    const tp = add('textPath', { href: '#' + pathId }, txt);
    const circ = 2 * Math.PI * (Ro + 18);
    tp.textContent = RUNES.repeat(Math.ceil(circ / (RUNES.length * 9)) + 1).slice(0, Math.floor(circ / 9));
    // Segmente
    this.segs = []; this.lbls = [];
    const step = 360 / n;
    for (let i = 0; i < n; i++) {
      const it = p.items[i];
      const a0 = (i - 0.5) * step + 1.2, a1 = (i + 0.5) * step - 1.2;
      const d = this.sector(Ri + 4, Ro, a0, a1);
      const seg = add('path', { class: 'seg' + (it.lock ? ' lock' : '') + (it.on ? ' on2' : ''), d, 'data-i': i }) as SVGPathElement;
      if (it.on) seg.setAttribute('stroke', '#8a7444');
      this.segs.push(seg);
      // Edelstein am äußeren Rand
      const ga = this.rad(i * step), gr = Ro - 7;
      add('circle', { class: 'gem', cx: cx + Math.sin(ga) * gr, cy: cy - Math.cos(ga) * gr, r: it.on ? 4.5 : 3, fill: it.gem ?? (it.on ? '#d8b25a' : '#3a3336') });
    }
    add('circle', { class: 'hub', cx, cy, r: Ri });
    root.appendChild(svg);
    // Beschriftungen (HTML, damit Atlas-Icons scharf bleiben)
    for (let i = 0; i < n; i++) {
      const it = p.items[i];
      const a = this.rad(i * step), r = (Ri + Ro) / 2 + 2;
      const x = cx + Math.sin(a) * r, y = cy - Math.cos(a) * r;
      const box = document.createElement('div');
      box.style.cssText = `position:absolute;left:${x}px;top:${y}px;transform:translate(-50%,-50%);display:flex;flex-direction:column;align-items:center;gap:1px;pointer-events:none;width:${Math.min(96, (Ro - Ri) * 1.25)}px;text-align:center;${it.lock ? 'opacity:.35;' : ''}`;
      if (it.icon) box.appendChild(icon(it.icon, n > 8 ? 1 : 2));
      else if (it.glyph) box.insertAdjacentHTML('beforeend', `<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="#e4ddd2" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${glyph(it.glyph)}</svg>`);
      const l = document.createElement('div');
      l.style.cssText = `font-size:${n > 8 ? 10 : 11.5}px;line-height:1.1;color:${it.on ? '#f1dfb0' : '#ddd5c8'};text-shadow:0 1px 2px #000,0 0 3px #000;max-height:2.3em;overflow:hidden`;
      l.textContent = it.label;
      box.appendChild(l);
      if (it.count) { const c = document.createElement('div'); c.style.cssText = 'font:10px ui-monospace,monospace;color:#d8c8a0;text-shadow:0 1px 2px #000'; c.textContent = it.count; box.appendChild(c); }
      root.appendChild(box);
      this.lbls.push(box);
    }
    // Mitte
    this.hubTitle = document.createElement('div');
    this.hubTitle.style.cssText = `position:absolute;left:${cx}px;top:${cy}px;transform:translate(-50%,-50%);width:${Ri * 1.7}px;text-align:center;font-size:12px;line-height:1.2;color:#b9b4ae;pointer-events:none;letter-spacing:.04em`;
    this.hubTitle.textContent = p.title;
    root.appendChild(this.hubTitle);
    // Seiten
    if (this.pages.length > 1) {
      this.dots = document.createElement('div');
      this.dots.className = 'pages';
      this.dots.style.top = cy + Ri * 0.45 + 'px';
      this.dots.style.left = cx + 'px';
      for (let i = 0; i < this.pages.length; i++) { const d = document.createElement('i'); if (i === this.page) d.className = 'on'; this.dots.appendChild(d); }
      root.appendChild(this.dots);
      const mk = (txt: string, dx: number, d: number) => {
        const b = document.createElement('button');
        b.className = 'btn small silent';
        b.textContent = txt;
        b.style.cssText = `position:absolute;left:${cx + dx}px;top:${cy}px;transform:translate(-50%,-50%);min-width:30px;min-height:30px;padding:0 6px`;
        b.addEventListener('pointerdown', (e) => { e.stopPropagation(); this.turn(d); });
        root.appendChild(b);
      };
      mk('‹', -Ri * 0.62, -1); mk('›', Ri * 0.62, 1);
    }
    // Info
    this.info = document.createElement('div');
    this.info.className = 'info frame';
    const W = window.innerWidth, H = window.innerHeight;
    const rightSp = W - (this.cx + Ro + 40), leftSp = this.cx - Ro - 40;
    if (Math.max(rightSp, leftSp) >= 180) {
      const right = rightSp >= leftSp;
      const w = Math.min(340, (right ? rightSp : leftSp) - 12);
      this.info.style.width = w + 'px';
      this.info.style.left = (right ? this.cx + Ro + 44 : this.cx - Ro - 44 - w) + 'px';
      this.info.style.top = Math.max(10, Math.min(H - 200, this.cy - 60)) + 'px';
    } else if (this.cy + Ro + 40 + 90 < H) { this.info.style.left = Math.max(8, this.cx - 170) + 'px'; this.info.style.top = this.cy + Ro + 36 + 'px'; }
    else { this.info.style.left = Math.max(8, this.cx - 170) + 'px'; this.info.style.top = Math.max(6, this.cy - Ro - 36 - 92) + 'px'; }
    this.info.style.display = 'none';
    root.appendChild(this.info);
    const hint = document.createElement('div');
    hint.className = 'hint';
    hint.style.top = Math.min(H - 22, this.cy + Ro + 34) + 'px';
    {
      hint.textContent = input.device === 'touch' ? tx(['Ziehen und loslassen · Mitte schließt', 'Drag and release · centre closes']) : input.device === 'pad' ? tx(['Stick zeigt · A wählt · B zurück · LB/RB blättern', 'Stick points · A selects · B back · LB/RB page']) : tx(['Zeigen und klicken · Rad blättert · Rechtsklick schließt', 'Point and click · wheel steps · right-click closes']);
      root.appendChild(hint);
    }
    this.highlight(this.sel >= n ? -1 : this.sel, true);
  }

  private rad(deg: number): number { return (deg * Math.PI) / 180; }
  /** Sektor, Winkel in Grad ab oben im Uhrzeigersinn */
  private sector(r0: number, r1: number, a0: number, a1: number): string {
    const { cx, cy } = this;
    const p = (r: number, a: number) => `${(cx + Math.sin(this.rad(a)) * r).toFixed(1)} ${(cy - Math.cos(this.rad(a)) * r).toFixed(1)}`;
    const large = a1 - a0 > 180 ? 1 : 0;
    return `M${p(r0, a0)} L${p(r1, a0)} A${r1} ${r1} 0 ${large} 1 ${p(r1, a1)} L${p(r0, a1)} A${r0} ${r0} 0 ${large} 0 ${p(r0, a0)} Z`;
  }
  private indexAt(angle: number): number {
    const n = this.pages[this.page].items.length;
    const step = 360 / n;
    return Math.floor(((angle + step / 2) % 360 + 360) % 360 / step) % n;
  }
  private highlight(i: number, force = false): void {
    if (i === this.sel && !force) return;
    const changed = i !== this.sel;
    this.sel = i;
    this.segs.forEach((s, k) => s.classList.toggle('on', k === i));
    const it = i >= 0 ? this.pages[this.page].items[i] : null;
    if (it) {
      this.info.style.display = '';
      this.info.innerHTML = '';
      const h4 = document.createElement('h4'); h4.textContent = it.label; this.info.appendChild(h4);
      const inf = it.info?.();
      if (inf) { if (typeof inf === 'string') { const d = document.createElement('div'); d.className = 'stats'; d.textContent = inf; this.info.appendChild(d); } else this.info.appendChild(inf); }
      if (it.lock) { const d = document.createElement('div'); d.className = 'stats'; d.textContent = tx(['Noch nicht erlernt', 'Not learned yet']); this.info.appendChild(d); }
      this.hubTitle.textContent = it.label;
    } else {
      this.info.style.display = 'none';
      this.hubTitle.textContent = this.pages[this.page].title;
    }
    if (changed && !force && i >= 0) { audio.sfx('ui_tick', { vol: 0.7, pitch: 1.35 }); if (this.vibration) vibrate('tick'); }
  }
  private turn(d: number): void {
    if (this.pages.length < 2) return;
    this.page = (this.page + d + this.pages.length) % this.pages.length;
    this.sel = -1;
    audio.sfx('ui_tick');
    this.build();
  }
  private step(d: number): void {
    const n = this.pages[this.page].items.length;
    let i = this.sel + d;
    if (this.sel < 0) i = d > 0 ? 0 : n - 1;
    if (i >= n && this.pages.length > 1) { this.turn(1); this.highlight(0); return; }
    if (i < 0 && this.pages.length > 1) { this.turn(-1); this.highlight(this.pages[this.page].items.length - 1); return; }
    this.highlight(((i % n) + n) % n);
  }
  private angleOf(x: number, y: number): number { return ((Math.atan2(x - this.cx, -(y - this.cy)) * 180) / Math.PI + 360) % 360; }

  // ---------------------------------------------------------------- Zeiger
  private winMove = (e: PointerEvent): void => {
    if (!this.ptr || e.pointerId !== this.ptr.id) return;
    const dx = e.clientX - this.ptr.x, dy = e.clientY - this.ptr.y;
    if (Math.hypot(dx, dy) < 26) { this.highlight(-1); return; }
    this.highlight(this.indexAt(((Math.atan2(dx, -dy) * 180) / Math.PI + 360) % 360));
  };
  private winUp = (e: PointerEvent): void => {
    if (!this.ptr || e.pointerId !== this.ptr.id) return;
    this.ptr = null;
    window.removeEventListener('pointermove', this.winMove); window.removeEventListener('pointerup', this.winUp);
    if (this.sel >= 0) this.confirm();
    // ohne Auswahl bleibt das Rad offen: tippen wählt, Mitte schließt
  };
  private downIdx = -1;
  private down(e: PointerEvent): void {
    if (this.ptr && e.pointerId === this.ptr.id) return;
    if (e.button === 2) return;
    const d = Math.hypot(e.clientX - this.cx, e.clientY - this.cy);
    if (d < this.Ri) { this.downIdx = -2; return; }
    if (d > this.Ro + 34) { this.downIdx = -3; return; }
    this.downIdx = this.indexAt(this.angleOf(e.clientX, e.clientY));
    this.highlight(this.downIdx);
  }
  private move(e: PointerEvent): void {
    if (this.ptr && e.pointerId === this.ptr.id) return;
    if (e.pointerType !== 'mouse') return;
    const d = Math.hypot(e.clientX - this.cx, e.clientY - this.cy);
    if (d < this.Ri || d > this.Ro + 34) return;
    this.highlight(this.indexAt(this.angleOf(e.clientX, e.clientY)));
  }
  private up(e: PointerEvent): void {
    if (this.ptr && e.pointerId === this.ptr.id) return;
    if (e.button === 2) return;
    const d = Math.hypot(e.clientX - this.cx, e.clientY - this.cy);
    if (this.downIdx === -2 && d < this.Ri) { audio.sfx('ui_close'); this.close(); return; }
    if (this.downIdx === -3 && d > this.Ro + 34) { audio.sfx('ui_close'); this.close(); return; }
    if (this.downIdx >= 0 && d >= this.Ri && d <= this.Ro + 34 && this.indexAt(this.angleOf(e.clientX, e.clientY)) === this.downIdx) { this.sel = this.downIdx; this.confirm(); }
    this.downIdx = -1;
  }

  /** Jedes Bild: Tastatur/Maus/Pad */
  update(): void {
    if (!this.root) return;
    const r = input.takeRing();
    if (r.step) this.step(r.step);
    if (r.angle !== null && input.device !== 'touch' && !this.ptr) {
      if (input.device === 'pad') this.highlight(this.indexAt(r.angle));
    }
    if (r.cancel) { audio.sfx('ui_close'); this.close(); return; }
    if (r.confirm) {
      if (this.sel >= 0) this.confirm();
      else if (performance.now() - this.openT > 320) { audio.sfx('ui_close'); this.close(); }
    }
  }

  private confirm(): void {
    const it = this.pages[this.page]?.items[this.sel];
    if (!it) return;
    if (it.lock) { audio.sfx('ui_error'); if (this.vibration) vibrate('heavy'); return; }
    audio.sfx('ui_select');
    if (this.vibration) vibrate('light');
    this.close();
    it.act();
  }

  close(): void {
    if (!this.root) return;
    this.root.remove();
    this.root = null;
    this.ptr = null;
    window.removeEventListener('pointermove', this.winMove); window.removeEventListener('pointerup', this.winUp);
    input.ringOpen = false;
    input.ringCenter = null;
    audio.setDucked(false);
    const cb = this.onClose; this.onClose = null;
    cb?.();
  }
}
