/**
 * HUD: Leben/Ausdauer/Mana, Stufe, Begleiter, Mond und Uhrzeit, Minikarte (isometrisch gedreht, mit Nebel),
 * Quest-Anzeige, Boss-Balken, Gebietstitel, Interaktions-Hinweis, Kategorienleiste (Tastatur/Pad), Gürtel.
 */
import type { Session } from '../play/session';
import { catName } from '../play/session';
import { Ter } from '../core/map';
import { dayTime, moonPhase } from '../core/moon';
import { xpNeed } from '../core/stats';
import { CATS, INNER, OUTER_OF, type Cat } from '../core/types';
import { CATEGORIES } from '../data/categories';
import { COMPANIONS, QUESTS } from '../data/story';
import type { Actor } from '../core/actor';
import { h, icon } from './dom';
import { glyph } from './glyphs';
import { tx, getLang } from '../i18n';
import { input } from '../input/input';

const TER_C: Record<number, string> = {
  [Ter.Grass]: '#3b4a2e', [Ter.Path]: '#6b5d45', [Ter.Stone]: '#59565a', [Ter.Mud]: '#3d3426', [Ter.Water]: '#1f3448', [Ter.Snow]: '#a7afb8',
  [Ter.Floor]: '#4a4044', [Ter.Ash]: '#4a4542', [Ter.Wood]: '#5a4430', [Ter.Moss]: '#34442c', [Ter.Crystal]: '#5a6a8a', [Ter.Void]: '#08060a',
};

class Bar {
  readonly el: HTMLDivElement;
  private v: HTMLElement; private lag: HTMLElement; private txt: HTMLElement | null;
  private last = -1; private lastMax = -1;
  constructor(cls: string, withText = false) {
    this.lag = h('i.lag'); this.v = h('i.v');
    this.txt = withText ? h('em') : null;
    this.el = h('div.bar.' + cls, this.lag, this.v, this.txt);
  }
  set(v: number, max: number): void {
    const f = max > 0 ? Math.max(0, Math.min(1, v / max)) : 0;
    const r = Math.round(f * 400);
    if (r !== this.last) {
      this.v.style.transform = `scaleX(${f})`;
      if (r < this.last || this.last < 0) this.lag.style.transform = `scaleX(${f})`; else this.lag.style.transform = `scaleX(${f})`;
      this.last = r;
    }
    if (this.txt && (Math.round(v) !== Math.round(this.lastMax * 0 + v) || max !== this.lastMax)) { this.txt.textContent = `${Math.ceil(v)} / ${Math.round(max)}`; this.lastMax = max; }
  }
}

export class Hud {
  readonly root: HTMLElement;
  private hp = new Bar('hp', true); private sta = new Bar('sta'); private mp = new Bar('mp'); private xp = new Bar('xp');
  private lvl: HTMLElement; private lvlTxt: HTMLElement;
  private party: HTMLElement;
  private partyRows = new Map<string, { row: HTMLElement; bar: Bar; ord: HTMLElement }>();
  private mmCanvas: HTMLCanvasElement; private mm: CanvasRenderingContext2D;
  private base: HTMLCanvasElement | null = null; private baseMap = '';
  private moonC: HTMLCanvasElement; private clockTxt: HTMLElement;
  private tracker: HTMLElement;
  private boss: HTMLElement; private bossName: HTMLElement; private bossBar = new Bar('boss'); private bossActor: Actor | null = null;
  private area: HTMLElement; private areaT = 0;
  private prompt: HTMLElement;
  private catbar: HTMLElement; private catEls = new Map<Cat, HTMLElement>();
  private belt: HTMLElement;
  private fps: HTMLElement;
  private frame = 0;
  private lastCat: Cat | null = null;
  private lastNear = '';
  private lastPhase = -1;
  private fogT = 0;
  onMap: (() => void) | null = null;
  onQuests: (() => void) | null = null;
  onPause: (() => void) | null = null;
  onInteract: (() => void) | null = null;

  constructor(private s: () => Session | null) {
    this.root = document.getElementById('hud')!;
    this.lvlTxt = h('span', '1');
    this.lvl = h('div.lvl', this.lvlTxt);
    this.party = h('div.party');
    const tl = h('div.hud-tl', h('div.lvl-row', this.lvl, h('div.bars', this.hp.el, this.sta.el, this.mp.el)), this.xp.el, this.party);
    this.mmCanvas = document.createElement('canvas');
    this.mmCanvas.width = this.mmCanvas.height = 236;
    this.mm = this.mmCanvas.getContext('2d')!;
    const mmw = h('div.mm-wrap', { onclick: () => this.onMap?.() }, this.mmCanvas);
    this.moonC = document.createElement('canvas'); this.moonC.width = this.moonC.height = 44;
    this.clockTxt = h('span');
    this.tracker = h('div.tracker', { onclick: () => this.onQuests?.() });
    const btns = h('div.hud-btns',
      h('button.btn.icon.silent', { 'aria-label': 'Menü', onclick: () => this.onPause?.(), html: `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round">${glyph('pause')}</svg>` }),
    );
    const tr = h('div.hud-tr', h('div.row', h('div.clock', this.moonC, this.clockTxt), btns), mmw, this.tracker);
    this.bossName = h('div.name');
    this.boss = h('div.bossbar', this.bossName, this.bossBar.el);
    this.area = h('div.areatitle', h('h3'), h('div.rune-line'), h('p'));
    const tc = h('div.hud-tc', this.boss);
    this.prompt = h('div.prompt', { onclick: () => this.onInteract?.() });
    this.catbar = h('div.catbar');
    INNER.forEach((c, i) => {
      for (const cc of [c, OUTER_OF[c]] as Cat[]) {
        const e = h('div.c', { title: catName(cc), html: `<svg viewBox="0 0 24 24" fill="none" stroke="#e4ddd2" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${glyph(cc)}</svg>` }, h('span.k', (cc === c ? '' : '⇧') + (i + 1)));
        e.style.setProperty('--gem', CATEGORIES[cc].gem);
        this.catEls.set(cc, e);
        this.catbar.appendChild(e);
      }
      if (i < 3) this.catbar.appendChild(h('div.sep'));
    });
    this.belt = h('div.belt');
    this.fps = h('div.fps');
    this.root.append(tl, tr, tc, this.area, this.prompt, this.catbar, this.belt, this.fps);
    this.show(false);
  }

  show(on: boolean): void { this.root.style.display = on ? '' : 'none'; }

  areaTitle(name: string, sub: string): void {
    (this.area.querySelector('h3') as HTMLElement).textContent = name;
    (this.area.querySelector('p') as HTMLElement).textContent = sub;
    this.area.classList.add('on');
    this.areaT = performance.now();
  }
  setBoss(a: Actor | null, name: string): void {
    this.bossActor = a;
    this.boss.classList.toggle('on', !!a);
    this.bossName.textContent = name;
  }

  /** Nach Story-/Inventar-Änderungen */
  changed(): void {
    const s = this.s(); if (!s) return;
    this.renderTracker(s);
    this.renderBelt(s);
    this.lastCat = null;
  }

  private renderTracker(s: Session): void {
    const qs = s.save.story.quests;
    let best: string | null = null;
    for (const id in qs) { if (qs[id].st !== 'active' || !QUESTS[id]) continue; if (!best || (QUESTS[id].main && !QUESTS[best].main)) best = id; }
    this.tracker.innerHTML = '';
    if (!best) return;
    const q = QUESTS[best], st = qs[best];
    const stage = q.stages[Math.min(st.stage, q.stages.length - 1)];
    const goal = stage?.goal;
    const cnt = goal?.kill && (goal.n ?? 1) > 1 ? ` (${st.n}/${goal.n})` : '';
    this.tracker.append(h('b', tx(q.name)), h('span', stage ? tx(stage.text) + cnt : ''));
  }
  private renderBelt(s: Session): void {
    this.belt.innerHTML = '';
    const pots = ['potion_hp', 'potion_big_hp', 'potion_mp', 'elixir', 'antidote'];
    let n = 0;
    for (const id of pots) {
      const c = s.count(id); if (!c) continue;
      const it = s.itemBase(id);
      this.belt.appendChild(h('div.c', { style: 'position:relative;display:grid;place-items:center;width:40px;height:40px;background:rgba(14,11,13,.85);border:1px solid #3e373a' }, it ? icon(it.icon, 1) : null, h('span.k', { style: 'position:absolute;right:2px;bottom:0;font:10px ui-monospace,monospace' }, String(c))));
      if (++n >= 3) break;
    }
    if (n) this.belt.appendChild(h('span.key', { style: 'align-self:center' }, input.keys.potion[0]?.replace('Key', '') ?? 'Q'));
  }

  update(): void {
    const s = this.s();
    const w = s?.world; if (!s || !w) return;
    this.frame++;
    const a = w.hero;
    this.hp.set(a.hp, a.hpMax); this.sta.set(a.sta, a.staMax); this.mp.set(a.mp, a.mpMax);
    const hl = s.save.hero;
    this.xp.set(hl.xp, xpNeed(hl.lvl));
    if (this.lvlTxt.textContent !== String(hl.lvl)) this.lvlTxt.textContent = String(hl.lvl);
    this.lvl.classList.toggle('pts', hl.points > 0);
    // Begleiter
    if (this.frame % 6 === 0) this.updateParty(s);
    // Boss
    if (this.bossActor) this.bossBar.set(this.bossActor.alive ? this.bossActor.hp : 0, this.bossActor.hpMax);
    // Gebietstitel ausblenden
    if (this.areaT && performance.now() - this.areaT > 3600) { this.area.classList.remove('on'); this.areaT = 0; }
    // Interaktion
    const near = s.near;
    const nk = near ? near.kind + near.label : '';
    if (nk !== this.lastNear) {
      this.lastNear = nk;
      this.prompt.classList.toggle('on', !!near && input.device !== 'touch');
      if (near) {
        const key = input.device === 'pad' ? 'X' : (input.keys.interact[0] ?? 'KeyE').replace('Key', '');
        const verb = near.kind === 'npc' ? tx(['Sprechen', 'Talk']) : near.kind === 'altar' ? tx(['Rasten', 'Rest']) : near.kind === 'chest' ? tx(['Öffnen', 'Open']) : tx(['Untersuchen', 'Examine']);
        this.prompt.innerHTML = '';
        this.prompt.append(h('span.key', key), h('span', `${verb}: ${near.label}`));
      }
    }
    // Kategorie
    const cat = s.hero?.cat ?? 'blade';
    if (cat !== this.lastCat) {
      this.lastCat = cat;
      for (const c of CATS) { const e = this.catEls.get(c)!; e.classList.toggle('on', c === cat); e.classList.toggle('lock', !s.unlockedCat(c)); }
    }
    // Uhr und Mond
    if (this.frame % 30 === 1) this.updateClock(s);
    // Minikarte
    if (this.frame % 3 === 0) this.drawMinimap(s);
    // FPS
    if (s.settings.showFps || s.debug) {
      const sc = s.scene;
      const alive = w.actors.filter((q) => q.alive).length;
      this.fps.textContent = s.debug ? `${sc.fps.toFixed(0)} fps  ${alive} Figuren  ${w.proj.length} Geschosse  ${w.zones.length} Zonen\n${s.def?.id}  x ${a.x.toFixed(1)} y ${a.y.toFixed(1)}  ${s.mode}  Kat ${s.hero?.cat}` : `${sc.fps.toFixed(0)} fps`;
    } else if (this.fps.textContent) this.fps.textContent = '';
  }

  private updateParty(s: Session): void {
    const comps = s.companions();
    const seen = new Set<string>();
    for (const c of comps) {
      seen.add(c.name);
      let r = this.partyRows.get(c.name);
      if (!r) {
        const bar = new Bar('cp'); const ord = h('span.ord');
        const def = COMPANIONS[c.name];
        const row = h('div.pm', h('span', def ? tx(def.name) : c.name), bar.el, ord);
        (bar.el.querySelector('i.v') as HTMLElement).style.background = 'linear-gradient(#7fc07a,#3f7a3a)';
        r = { row, bar, ord }; this.partyRows.set(c.name, r); this.party.appendChild(row);
      }
      r.bar.set(c.alive ? c.hp : 0, c.hpMax);
      r.row.classList.toggle('down', !c.alive);
      const o = s.save.party.orders[c.name] ?? 'follow';
      const ot = ({ follow: '→', attack: '⚔', hold: '■', retreat: '←', ability: '★' } as Record<string, string>)[o] ?? '';
      if (r.ord.textContent !== ot) r.ord.textContent = ot;
    }
    for (const [k, r] of this.partyRows) if (!seen.has(k)) { r.row.remove(); this.partyRows.delete(k); }
  }

  private updateClock(s: Session): void {
    const ph = moonPhase(s.clock);
    const dt = dayTime(s.clock);
    const hh = Math.floor(dt * 24), mm = Math.floor((dt * 24 - hh) * 60 / 15) * 15;
    this.clockTxt.textContent = `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
    if (ph !== this.lastPhase) {
      this.lastPhase = ph;
      const g = this.moonC.getContext('2d')!;
      g.clearRect(0, 0, 44, 44);
      // Mondscheibe mit Phase (0 = Neumond, 4 = Vollmond)
      const r = 17, c = 22;
      g.fillStyle = '#1c1a22'; g.beginPath(); g.arc(c, c, r, 0, Math.PI * 2); g.fill();
      const f = ph / 8;
      g.save(); g.beginPath(); g.arc(c, c, r, 0, Math.PI * 2); g.clip();
      g.fillStyle = '#d8dce8';
      const lit = 1 - Math.abs(f - 0.5) * 2; // 0..1
      const waxing = f < 0.5;
      g.beginPath();
      g.arc(c, c, r, -Math.PI / 2, Math.PI / 2, !waxing);
      g.ellipse(c, c, Math.abs(1 - lit * 2) * r, r, 0, Math.PI / 2, -Math.PI / 2, lit > 0.5 ? !waxing : waxing);
      g.fill();
      g.fillStyle = 'rgba(80,70,60,0.35)'; g.beginPath(); g.arc(c - 5, c - 4, 4, 0, 7); g.arc(c + 6, c + 5, 3, 0, 7); g.fill();
      g.restore();
      g.strokeStyle = '#5e5853'; g.lineWidth = 2; g.beginPath(); g.arc(c, c, r + 1, 0, Math.PI * 2); g.stroke();
      const names = getLang() === 'de' ? ['Neumond', 'Junge Sichel', 'Erstes Viertel', 'Zunehmend', 'Vollmond', 'Abnehmend', 'Letztes Viertel', 'Alte Sichel'] : ['New moon', 'Young crescent', 'First quarter', 'Waxing', 'Full moon', 'Waning', 'Last quarter', 'Old crescent'];
      this.moonC.title = names[ph];
    }
  }

  private buildBase(s: Session): void {
    const m = s.map!;
    const c = this.base ?? document.createElement('canvas');
    c.width = m.w; c.height = m.h;
    const g = c.getContext('2d')!;
    const img = g.createImageData(m.w, m.h);
    const col = (hex: string): [number, number, number] => [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)];
    const cache: Record<number, [number, number, number]> = {};
    for (let i = 0; i < m.w * m.h; i++) {
      const o = i * 4;
      if (!m.fog[i]) { img.data[o + 3] = 0; continue; }
      let rgb: [number, number, number];
      if (m.solid[i] === 1) rgb = [22, 19, 21];
      else { const tt = m.terrain[i]; rgb = cache[tt] ??= col(TER_C[tt] ?? '#404040'); }
      img.data[o] = rgb[0]; img.data[o + 1] = rgb[1]; img.data[o + 2] = rgb[2]; img.data[o + 3] = 255;
    }
    g.putImageData(img, 0, 0);
    this.base = c; this.baseMap = m.id;
  }

  private drawMinimap(s: Session): void {
    const w = s.world!, m = s.map!;
    const now = performance.now();
    if (this.baseMap !== m.id || now - this.fogT > 700) { this.buildBase(s); this.fogT = now; }
    const g = this.mm, S = 236, sc = 3.2;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.fillStyle = '#0b090a'; g.fillRect(0, 0, S, S);
    const hx = w.hero.x, hy = w.hero.y;
    // Iso-Drehung: x' = (x - y), y' = (x + y) / 2
    g.setTransform(sc, sc * 0.5, -sc, sc * 0.5, S / 2 - (hx - hy) * sc, S / 2 - (hx + hy) * sc * 0.5);
    g.imageSmoothingEnabled = false;
    if (this.base) g.drawImage(this.base, 0, 0);
    const dot = (x: number, y: number, r: number, c: string) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, r, r, 0, 0, Math.PI * 2); g.fill(); };
    for (const ex of m.exits) if (m.fog[Math.floor(ex.y) * m.w + Math.floor(ex.x)]) { g.fillStyle = '#e8e2d8'; g.fillRect(ex.x - 0.9, ex.y - 0.9, 1.8, 1.8); }
    for (const p of m.props) if (p.use === 'altar' && m.fog[Math.floor(p.y) * m.w + Math.floor(p.x)]) dot(p.x, p.y, 1.1, '#a8c8ff');
    for (const a of w.actors) {
      if (!a.alive || a === w.hero) continue;
      const d = Math.hypot(a.x - hx, a.y - hy);
      if (d > 40) continue;
      if (a.kind === 'npc') dot(a.x, a.y, 0.8, '#d8b25a');
      else if (a.team === 0) dot(a.x, a.y, 0.8, '#7fc07a');
      else if (d < 22 && !w.peaceful) dot(a.x, a.y, a.def?.rank === 'boss' || a.def?.rank === 'mini' ? 1.3 : 0.7, '#d04a40');
    }
    // Quest-Marker
    const mk = s.questMarker();
    if (mk && mk.map === m.id) { g.fillStyle = '#ffd36a'; g.beginPath(); g.moveTo(mk.x, mk.y - 1.6); g.lineTo(mk.x + 1.2, mk.y); g.lineTo(mk.x, mk.y + 1.6); g.lineTo(mk.x - 1.2, mk.y); g.fill(); }
    // Held als Pfeil
    g.setTransform(1, 0, 0, 1, 0, 0);
    const f = w.hero.face;
    const sx = Math.cos(f) - Math.sin(f), sy = (Math.cos(f) + Math.sin(f)) * 0.5;
    const ang = Math.atan2(sy, sx);
    g.translate(S / 2, S / 2); g.rotate(ang);
    g.fillStyle = '#fff'; g.strokeStyle = '#000'; g.lineWidth = 2;
    g.beginPath(); g.moveTo(9, 0); g.lineTo(-6, -6); g.lineTo(-3, 0); g.lineTo(-6, 6); g.closePath(); g.stroke(); g.fill();
    g.setTransform(1, 0, 0, 1, 0, 0);
  }
}
