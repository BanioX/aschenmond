/**
 * Steuerung des Helden: Bewegung, Blickrichtung (Auto-Zielen), Gesten → Aktionen je Kategorie,
 * Halten (Block, Aufladen, Spannen, Sammeln), Parade-Fenster, Eingabepuffer, Kombos, Verwandlungen,
 * Kugeln in 3 Ladestufen, Beschwörungen, Sonderpfeile und Meisterschafts-Erfahrung.
 */
import { Actor, SI } from './actor';
import { ComboTracker, type ComboToken, type Dir, type Gesture } from './gesture';
import { clamp, turnTo } from './math';
import type { HitOpts, World } from './world';
import type { ActionDef, Cat, Elem, ProjSpec } from './types';
import { ACTIONS, FORM_ACTIONS } from '../data/actions';
import { CATEGORIES, COMBOS, MASTERY_COST, MASTERY_DMG, type HalfMap } from '../data/categories';
import { CHARGE_AT, ELEMENTS } from '../data/elements';
import { AMMO, BLADE_BLOCK, FORMS, SHIELD_KINDS, SUMMONS, type FormDef, type ShieldKind } from '../data/arsenal';

export interface WeaponStats { dmg: number; speed: number; reach: number; elem?: Elem; kind: string; crit?: number; name?: string; c?: string; c2?: string; glow?: string; }
export interface HeroStats {
  hpMax: number; mpMax: number; staMax: number; armor: number; speed: number;
  crit: number; critMul: number;
  /** Schadensbonus aus Attributen je Kategorie (0.2 = +20 %) */
  bonus: Record<Cat, number>;
  elemBonus: Partial<Record<Elem, number>>;
  staRegen: number; mpRegen: number; hpRegen: number;
  /** Zauberschaden-Basis (Wille) */
  spell: number;
  lifesteal: number;
}
export interface Loadout {
  blade: WeaponStats | null; rune: WeaponStats | null; ranged: WeaponStats | null;
  shield: ShieldKind['id'] | null;
  orb: Elem; summon: string; form: FormDef['id']; ammo: string;
  ammoCount: Record<string, number>;
  /** Waffenzauber der Runenwaffe (L-Wischen: oben, links, rechts, unten) */
  enchants: [Elem, Elem, Elem, Elem];
  /** freigeschaltete Gestalten/Beschwörungen/Elemente */
  forms: string[]; summons: string[]; orbs: Elem[];
}
export interface MasterySrc { level(cat: Cat): number; perk(key: string): boolean; }

const DIR_ANG: Record<Dir, number> = { U: 0, R: Math.PI / 2, D: Math.PI, L: -Math.PI / 2 };
const BUFFER = 0.15;

export class HeroCtl {
  cat: Cat = 'blade';
  /** Bewegung (Weltrichtung, Länge 0..1) */
  mx = 0; my = 0;
  /** Zielpunkt (Maus am PC); null = automatisch */
  aim: { x: number; y: number } | null = null;
  private queue: Gesture[] = [];
  private buffered: { g: Gesture; t: number } | null = null;
  private warnT: Record<string, number> = {};
  /** Hinweis über dem Kopf (zu wenig Mana, Ausdauer, Pfeile), höchstens einmal pro Sekunde */
  private warn(key: string, col: string): void {
    const t = this.w.t;
    if (t - (this.warnT[key] ?? -9) < 1) return;
    this.warnT[key] = t;
    const a = this.a;
    this.w.fx.push('text', a.x, a.y, 2.2, 0, 0, col, key);
  }
  /** Halten: Art, Beginn, Hälfte */
  hold: HalfMap['hold'] | null = null;
  holdT = 0; holdHalf: 'L' | 'R' = 'R'; crossed = false;
  /** Ladestufe beim Kugel-Sammeln (1..3) */
  chargeLvl = 0;
  combos = new ComboTracker(700);
  enchant: { elem: Elem; t: number } | null = null;
  lastHitT = -10;
  transformed = false;
  /** Pause der Regeneration nach Verbrauch */
  private staDelay = 0;
  private pendingShot: { lvl: number; elem: Elem | ''; dir: number | null; ammo: string; place: number; strong: boolean; target: Actor | null } = { lvl: 1, elem: '', dir: null, ammo: '', place: 0, strong: false, target: null };
  /** Letzte Richtung durch Geste (bleibt kurz stehen, bevor Auto-Zielen wieder greift) */
  private gestureFaceT = 0;
  /** Zähler für Tests und Kodex */
  used: Record<string, number> = {};
  /** Erfahrung je Kategorie seit dem letzten Abholen */
  xp: Partial<Record<Cat, number>> = {};
  autoTarget: Actor | null = null;
  invulnerable = false;
  /** Ende des kurzen Parade-Blocks (Tippen links) */
  parryEnd = 0;

  constructor(public w: World, public a: Actor, public stats: HeroStats, public load: Loadout, public mastery: MasterySrc) {
    w.heroCtl = this;
    w.onShoot = (a, act) => this.shoot(a, act);
    w.heroHitOpts = (a, act) => this.hitOpts(a, act);
    w.guardOf = () => this.guard();
    this.applyStats();
  }

  applyStats(): void {
    const s = this.stats, a = this.a;
    const fh = a.hp / Math.max(1, a.hpMax);
    a.hpMax = s.hpMax; a.mpMax = s.mpMax; a.staMax = s.staMax;
    if (a.hp <= 0 || a.hp > a.hpMax) a.hp = a.hpMax * (a.hp <= 0 ? 1 : Math.min(1, fh));
    a.mp = Math.min(a.mp, a.mpMax); a.sta = Math.min(a.sta, a.staMax);
    a.armor = s.armor; a.crit = s.crit; a.critMul = s.critMul;
  }

  /** Feld antippen: Kategorie aktivieren (Verwandlungen: verwandeln bzw. zurück) */
  selectCat(c: Cat): void {
    if (c === 'form') {
      if (this.transformed && this.cat === 'form') { this.revert(); this.cat = 'blade'; return; }
      this.endHold();
      if (!this.transform()) return;
      this.cat = 'form';
      return;
    }
    if (this.transformed) this.revert();
    this.endHold();
    this.cat = c;
    this.combos.reset();
  }
  gesture(g: Gesture): void { this.queue.push(g); }

  // ---------------------------------------------------------------------------------------------
  update(dt: number): void {
    const a = this.a, w = this.w;
    if (!a.alive) return;
    if (this.invulnerable) a.hp = a.hpMax;
    // Regeneration
    this.staDelay -= dt;
    const busy = !!a.act || this.hold === 'block';
    if (this.staDelay <= 0 && !busy) a.sta = Math.min(a.staMax, a.sta + this.stats.staRegen * dt);
    if (!this.transformed) a.mp = Math.min(a.mpMax, a.mp + this.stats.mpRegen * dt);
    a.hp = Math.min(a.hpMax, a.hp + this.stats.hpRegen * dt);
    if (this.enchant && (this.enchant.t -= dt) <= 0) this.enchant = null;
    // Verwandlung kostet fortlaufend Mana
    if (this.transformed) {
      const f = FORMS[this.load.form];
      a.mp -= f.drain * (this.mastery.perk('formCheap') ? 0.75 : 1) * dt;
      if (a.mp <= 0) { a.mp = 0; this.revert(); this.cat = 'blade'; }
    }
    // Kurzer Parade-Block
    if (this.parryEnd > 0) {
      if (w.t >= this.parryEnd || a.stagger > 0) { this.parryEnd = 0; if (this.hold !== 'block') a.blockT = -1; }
      else a.blockT += dt;
    }
    // Halten
    if (this.hold) {
      this.holdT += dt;
      if (this.hold === 'block') { if (a.blockT >= 0) a.blockT += dt; a.sta -= 2.5 * dt; this.staDelay = 0.5; if (a.sta <= 0) { a.sta = 0; this.endHold(); } }
      if (this.hold === 'gather' && this.cat === 'orb') {
        const f = this.mastery.perk('chargeFast') ? 0.8 : 1;
        const lvl = this.holdT >= CHARGE_AT[2] * f ? 3 : this.holdT >= CHARGE_AT[1] * f ? 2 : 1;
        if (lvl !== this.chargeLvl) { this.chargeLvl = lvl; w.fx.push('charge', a.x, a.y, 1.1, 0, lvl, this.orbColor(), 'orb', a.id); }
      }
      if (this.hold === 'charge' || this.hold === 'draw') {
        const lvl = this.holdT >= 1.0 ? 3 : this.holdT >= 0.45 ? 2 : 1;
        if (lvl !== this.chargeLvl) { this.chargeLvl = lvl; w.fx.push('charge', a.x, a.y, 1.1, 0, lvl, CATEGORIES[this.cat].gem, this.hold, a.id); }
      }
    }
    // Gesten verarbeiten
    for (const g of this.queue) this.handle(g);
    this.queue.length = 0;
    // Puffer: nächste Aktion, sobald die laufende abbrechbar ist
    if (this.buffered) {
      if (w.t - this.buffered.t > BUFFER + 0.6) this.buffered = null;
      else if (this.canAct()) { const g = this.buffered.g; this.buffered = null; this.handle(g); }
    }
    // Bewegung und Blickrichtung
    this.gestureFaceT -= dt;
    let sp = this.stats.speed * (this.transformed ? FORMS[this.load.form].speed : 1);
    if (this.transformed && this.mastery.perk('formSpeed')) sp *= 1.1;
    if (this.hold === 'block') sp *= this.guard()?.moveMul ?? 0.6;
    else if (this.hold) sp *= 0.5;
    if (a.act || a.stagger > 0) sp = 0;
    a.vx = this.mx * sp; a.vy = this.my * sp;
    const moving = Math.hypot(this.mx, this.my) > 0.1;
    const t = this.pickTarget();
    this.autoTarget = t;
    if (!a.act && a.stagger <= 0) {
      let want: number | null = null;
      if (this.aim) want = Math.atan2(this.aim.y - a.y, this.aim.x - a.x);
      else if (moving && !this.hold) want = Math.atan2(this.my, this.mx);
      else if (t && this.gestureFaceT <= 0) want = Math.atan2(t.y - a.y, t.x - a.x);
      else if (moving) want = Math.atan2(this.my, this.mx);
      if (want !== null) a.face = turnTo(a.face, want, (this.hold ? 8 : 16) * dt);
    }
    // Animation
    if (!a.act && a.stagger <= 0) {
      if (this.hold === 'block') a.setAnim(this.transformed ? 'idle' : 'block', 0.5, true);
      else if (this.hold === 'charge') a.setAnim(this.transformed ? 'idle' : 'charge', 0.6, true);
      else if (this.hold === 'draw') a.setAnim('draw', 0.6, true);
      else if (this.hold === 'gather') a.setAnim(this.cat === 'summon' ? 'gather' : 'gather', 0.6, true);
      else if (moving) a.setAnim('walk', 0.75 / Math.max(0.6, sp / 4.2), true);
      else a.setAnim('idle', 1.6, true);
      a.state = moving ? 'move' : this.hold === 'block' ? 'block' : 'idle';
    } else if (a.stagger > 0 && !a.act) a.setAnim('hit', 0.35, false);
  }

  private pickTarget(): Actor | null {
    const a = this.a;
    const cur = this.autoTarget;
    if (cur && cur.alive && Math.hypot(cur.x - a.x, cur.y - a.y) < 9) {
      // anhänglich, solange nicht ein viel näherer da ist
      const n = this.w.nearest(a.x, a.y, 1, 7, true);
      if (!n || Math.hypot(n.x - a.x, n.y - a.y) > Math.hypot(cur.x - a.x, cur.y - a.y) - 1.5) return cur;
      return n;
    }
    return this.w.nearest(a.x, a.y, 1, 9, true);
  }
  private canAct(): boolean {
    const a = this.a;
    if (!a.alive || a.stagger > 0 || a.has('freeze') || a.has('stagger')) return false;
    if (!a.act) return true;
    return a.actT / a.actDur >= (a.act.cancel ?? 1);
  }
  /** Zeit bis zur Abbrechbarkeit (s) */
  private timeToFree(): number {
    const a = this.a;
    if (!a.act) return a.stagger > 0 ? a.stagger : 0;
    return Math.max(0, (a.act.cancel ?? 1) * a.actDur - a.actT);
  }

  // ---------------------------------------------------------------------------------------------
  private halfMap(half: 'L' | 'R'): HalfMap {
    if (this.cat === 'form' && this.transformed) return FORMS[this.load.form].map[half];
    return CATEGORIES[this.cat].map[half];
  }
  private handle(g: Gesture): void {
    const a = this.a;
    if (!a.alive) return;
    const map = this.halfMap(g.half);
    switch (g.kind) {
      case 'hold': {
        if (!map.hold || map.hold === 'none') return;
        if (!this.canAct()) { if (this.timeToFree() <= BUFFER) this.buffered = { g, t: this.w.t }; return; }
        this.hold = map.hold; this.holdT = 0; this.holdHalf = g.half; this.crossed = false; this.chargeLvl = 0;
        if (map.hold === 'block') { a.blockT = 0; this.staDelay = 0.5; }
        if (map.hold === 'gather' && this.cat === 'orb') { this.chargeLvl = 1; }
        this.gestureFaceT = 0.6;
        return;
      }
      case 'half': {
        if (this.hold) this.crossed = g.half !== this.holdHalf;
        return;
      }
      case 'cancel': {
        this.endHold();
        this.w.fx.push('text', a.x, a.y, 2, 0, 0, '#a0a0b0', 'cancel');
        return;
      }
      case 'release': {
        const hk = this.hold;
        const held = this.holdT, lvl = this.chargeLvl, crossed = this.crossed, startHalf = this.holdHalf;
        this.endHold();
        if (!hk) return;
        const sm = this.halfMap(startHalf);
        this.combos.push('H', this.w.t * 1000);
        if (hk === 'block') {
          if (crossed && sm.cross) return this.doAction(sm.cross, g.dir, { charge: 1 });
          if (sm.release && sm.release !== 'none' && held >= 0.45) return this.doAction(sm.release, g.dir, { charge: 1 });
          return;
        }
        if (!sm.release) return;
        if (this.tryCombo()) return;
        return this.doAction(sm.release, g.dir, { charge: lvl || 1, held, release: true });
      }
      case 'tap': case 'swipe': {
        const tok: ComboToken = g.kind === 'tap' ? 'T' : g.dir!;
        this.combos.push(tok, this.w.t * 1000);
        if (!this.canAct()) {
          if (this.timeToFree() <= BUFFER || a.act) this.buffered = { g, t: this.w.t };
          return;
        }
        if (this.tryCombo()) return;
        const id = g.kind === 'tap' ? map.tap : map[g.dir!];
        if (!id) return;
        // Runen: links = Waffenzauber in Wischrichtung
        if (id === 'r_enchant') return this.doEnchant(g.dir);
        return this.doAction(id, g.kind === 'swipe' ? g.dir : null, { charge: 1, tap: g.kind === 'tap' });
      }
    }
  }
  private endHold(): void {
    this.hold = null; this.a.blockT = -1; this.chargeLvl = 0; this.crossed = false;
  }
  private tryCombo(): boolean {
    for (const c of COMBOS) {
      if (c.cat !== this.cat) continue;
      if (c.form && (!this.transformed || this.load.form !== c.form)) continue;
      if (this.mastery.level(c.cat) < c.mastery) continue;
      if (!this.combos.match(c.seq)) continue;
      this.combos.reset();
      if (!this.canAct()) { return false; }
      this.used['combo:' + c.id] = (this.used['combo:' + c.id] ?? 0) + 1;
      this.w.events.push({ type: 'combo', id: c.id, n: 1, x: this.a.x, y: this.a.y });
      this.w.fx.push('text', this.a.x, this.a.y, 2.4, 0, 0, '#ffd080', 'combo.' + c.id);
      this.doAction(c.action, null, { charge: 2, combo: true });
      return true;
    }
    return false;
  }

  // ---------------------------------------------------------------------------------------------
  private getAct(id: string): ActionDef | undefined { return ACTIONS[id] ?? FORM_ACTIONS[id]; }
  weapon(cat: Cat = this.cat): WeaponStats {
    const L = this.load;
    const c = cat === 'shield' ? 'blade' : cat === 'ammo' ? 'ranged' : cat;
    const w = c === 'blade' ? L.blade : c === 'rune' ? L.rune : c === 'ranged' ? L.ranged : null;
    return w ?? { dmg: 8, speed: 1, reach: 1, kind: 'fist' };
  }
  private costMul(cat: Cat): number { return 1 - this.mastery.level(cat) * MASTERY_COST; }

  /** Aktion ausführen. dir = Wischrichtung (relativ zur Blickrichtung) oder null */
  doAction(id: string, dir: Dir | null, o: { charge?: number; held?: number; release?: boolean; tap?: boolean; combo?: boolean }): void {
    const a = this.a, w = this.w;
    const act = this.getAct(id);
    if (!act) {
      if (id === 'o_twin') { this.doAction('o_fire', dir, { ...o, charge: 2 }); return; }
      if (id === 'z_echo') { this.doAction('z_cast', dir, { ...o, charge: 2 }); return; }
      return;
    }
    if (!this.canAct()) { this.buffered = null; return; }
    const cm = this.costMul(this.cat);
    // Kosten
    let mp = (act.mp ?? 0) * cm, sta = (act.sta ?? 0) * cm;
    if (this.cat === 'orb' && (id === 'o_fire' || id === 'o_self' || id === 'o_step')) {
      const lvl = clamp(o.charge ?? 1, 1, 3) as 1 | 2 | 3;
      const e = ELEMENTS[this.load.orb];
      mp = (id === 'o_fire' ? e.fire[lvl - 1].mp : e.self[lvl - 1].mp) * cm * (this.mastery.perk('manaThrift') ? 0.85 : 1);
      if (id === 'o_step') mp = e.self[0].mp * cm;
    }
    if (this.cat === 'summon' && id === 'z_cast') { const s = SUMMONS[this.load.summon]; mp = s.mp * cm * (o.release ? 1.4 : 1); }
    if ((this.cat === 'ammo') && act.tags?.includes('ammo')) {
      const n = this.load.ammoCount[this.load.ammo] ?? 0;
      const need = id === 'g_volley' ? 3 : id === 'g_rain' ? 5 : 1;
      if (n < need) { this.warn('noammo', '#ff8060'); return; }
      this.load.ammoCount[this.load.ammo] = n - need;
    }
    if (mp > 0 && a.has('silence')) { this.warn('silenced', '#9090a0'); return; }
    if (a.mp < mp) { this.warn('nomana', '#6090ff'); return; }
    if (sta > 0 && a.sta < sta * 0.5) { this.warn('nostamina', '#ffd060'); return; }
    a.mp -= mp; a.sta = Math.max(0, a.sta - sta);
    if (sta > 0) this.staDelay = 0.6;
    // Richtung
    const target = this.autoTarget && this.autoTarget.alive ? this.autoTarget : null;
    let ang = a.face;
    if (act.tags?.includes('auto') && target) ang = Math.atan2(target.y - a.y, target.x - a.x);
    const isRanged = !!act.proj || act.shootAt !== undefined;
    if (dir) {
      const off = DIR_ANG[dir];
      // Nahkampf-Aktionen tragen ihre Seite selbst; Fernkampf/Zauber/Schritte drehen in die Wischrichtung
      if (isRanged || act.tags?.includes('dodge') || o.release) ang = a.face + off;
      if (act.tags?.includes('dodge')) ang = a.face + off;
    }
    if (act.tags?.includes('dodge') && !dir) ang = a.face + Math.PI; // Rolle ohne Richtung: zurück
    this.gestureFaceT = 0.5;
    // Tempo: Waffe, Eile
    const wp = this.weapon();
    let speed = act.anim === 'roll' ? 1 : wp.speed;
    if (a.has('haste')) speed *= 1 + a.pow('haste') * 0.5;
    if (this.cat === 'ranged' && this.mastery.perk('drawFast')) speed *= 1.1;
    // Ladung (Halten): Faktor
    let mul = 1;
    if (o.release && (id === 'b_heavy' || id === 'r_bolt' || id === 'f_full' || id === 'g_volley' || id.startsWith('w_') || id.startsWith('c_') || id.startsWith('g_') || id.startsWith('m_'))) {
      const held = o.held ?? 0.5;
      mul = 1 + Math.min(1, held / (this.mastery.perk('heavyCharge') ? 0.8 : 1.1)) * 0.6;
    }
    // Verbundangriff: Rune direkt nach einem Treffer losgelassen
    if (id === 'r_bolt' && w.t - this.lastHitT < 0.45) { this.doActionRaw(this.getAct('r_fusion')!, ang, mul, speed); this.count('r_fusion'); return; }
    this.pendingShot = { lvl: clamp(o.charge ?? 1, 1, 3), elem: '', dir: dir ? DIR_ANG[dir] : null, ammo: this.load.ammo, place: dir ? 3 : 0, strong: !!o.release, target };
    if (id === 'o_fire' && !dir && !o.release && target) ang = Math.atan2(target.y - a.y, target.x - a.x);
    if (id === 'o_fire' && o.release && !dir && target) ang = Math.atan2(target.y - a.y, target.x - a.x);
    this.doActionRaw(act, ang, mul, speed);
    this.count(id);
    if (act.status && !act.hitAt && !act.proj && act.shootAt === undefined) this.w.applyStatus(a, act.status);
    if (act.tags?.includes('parry')) { a.blockT = 0; this.hold = null; this.parryEnd = w.t + act.dur; }
  }
  private doActionRaw(act: ActionDef, ang: number, mul: number, speed: number): void {
    this.w.startAction(this.a, act, ang, mul, this.cat, speed);
    if (!act.tags?.includes('dodge')) this.a.face = ang;
  }
  private count(id: string): void { this.used[id] = (this.used[id] ?? 0) + 1; }

  private doEnchant(dir: Dir | null): void {
    const a = this.a;
    const en = this.load.enchants;
    const elem: Elem = dir === 'U' ? en[0] : dir === 'L' ? en[1] : dir === 'R' ? en[2] : dir === 'D' ? en[3] : this.enchant?.elem ?? en[0];
    const cost = 12 * this.costMul('rune');
    if (a.mp < cost) { this.warn('nomana', '#6090ff'); return; }
    if (!this.canAct()) return;
    a.mp -= cost;
    this.enchant = { elem, t: this.mastery.perk('enchantLong') ? 22 : 15 };
    this.w.startAction(a, ACTIONS.r_enchant, a.face, 1, 'rune');
    this.w.fx.push('transform', a.x, a.y, 1.2, 0, 0, ELEMENTS[elem].color, 'enchant', a.id);
    this.count('r_enchant');
  }

  // ---------------------------------------------------------------------------------------------
  /** Trefferwerte für Nahkampf-Aktionen */
  private hitOpts(_a: Actor, act: ActionDef): HitOpts {
    const cat = this.a.actCat as Cat || this.cat;
    const wp = this.weapon(cat);
    const lvl = this.mastery.level(cat);
    let base = wp.dmg;
    if (this.transformed) base = this.stats.spell * 0.8 + wp.dmg * 0.4;
    if (cat === 'shield') base = wp.dmg * 0.8 + (this.load.shield === 'tower' ? 6 : 3);
    const bonus = (this.stats.bonus[cat] ?? 0) + lvl * MASTERY_DMG;
    let elem: Elem | '' = act.elem ?? wp.elem ?? '';
    if ((cat === 'rune' || cat === 'blade') && this.enchant) elem = this.enchant.elem;
    const eb = elem ? this.stats.elemBonus[elem] ?? 0 : 0;
    const mult = (act.dmg ?? 1) * this.a.actMul * (1 + bonus + eb);
    const tags = act.tags ?? [];
    return {
      base, mult, elem, critChance: this.stats.crit + (wp.crit ?? 0) + (this.mastery.perk('bladeMaster') && cat === 'blade' ? 0.1 : 0),
      cat, drain: tags.includes('drain') ? 0.25 : this.stats.lifesteal, magic: cat === 'rune' || this.transformed && this.load.form === 'spirit',
      status: tags.includes('counter') && this.mastery.perk('riposteBleed') ? { id: 'bleed', dur: 4, pow: 0.4 } : act.status ?? null,
    };
  }
  /** Bei jedem Treffer des Helden: Erfahrung, Verbundangriff-Fenster, Waffenzauber-Status */
  onHit(o: HitOpts, dmg: number, _t: Actor): void {
    const cat = (o.cat || this.cat) as Cat;
    this.xp[cat] = (this.xp[cat] ?? 0) + 1 + Math.min(4, dmg / 25);
    if (cat === 'rune' && !o.proj) this.lastHitT = this.w.t;
    if (this.enchant && (cat === 'rune' || cat === 'blade') && !o.proj && Math.random() < 0.35) this.w.applyStatus(_t, ELEMENTS[this.enchant.elem].status);
  }

  /** Geschosse, Kugeln, Beschwörungen zum Zeitpunkt shootAt */
  private shoot(a: Actor, act: ActionDef): void {
    const w = this.w, ps = this.pendingShot;
    const cat = a.actCat as Cat;
    if (act.id === 'r_fusion') {
      // Entladung um den Helden
      const wp = this.weapon('rune'), el = this.enchant?.elem ?? wp.elem ?? 'storm';
      w.fx.push('blast', a.x, a.y, 0, 0, act.aoe ?? 2.6, el, 'fusion');
      w.near(a.x, a.y, act.aoe ?? 2.6, (t) => { if (t.team === 1 && t.kind !== 'npc') w.hit(a, t, { base: this.stats.spell * 0.6 + wp.dmg * 0.7, mult: (act.dmg ?? 2) * a.actMul * (this.mastery.perk('fusionWide') ? 1.2 : 1), elem: el, knock: 1.4, ka: Math.atan2(t.y - a.y, t.x - a.x), magic: true, cat: 'rune', stagger: 0.5 }); });
      w.fx.push('shake', a.x, a.y, 0, 0, 0.4);
      return;
    }
    if (act.id === 'o_fire') return this.castOrb(ps.lvl);
    if (act.id === 'o_self' || act.id === 'o_step') return this.castSelf(act.id === 'o_step' ? 1 : ps.lvl);
    if (act.id === 'z_cast') return this.summon(ps.place, ps.strong);
    if (!act.proj) return;
    const spec: ProjSpec = { ...act.proj };
    const wp = this.weapon(cat);
    let base = wp.dmg * (act.dmg ?? 1) * a.actMul * (1 + (this.stats.bonus[cat] ?? 0) + this.mastery.level(cat) * MASTERY_DMG);
    if (cat === 'rune') { spec.elem = this.enchant?.elem ?? wp.elem ?? 'storm'; spec.color = ELEMENTS[spec.elem].color; base = (this.stats.spell * 0.5 + wp.dmg * 0.8) * (act.dmg ?? 1) * a.actMul * (1 + (this.stats.bonus.rune ?? 0)); }
    if (this.transformed) base = this.stats.spell * (act.dmg ?? 1) * a.actMul;
    let ammo = '';
    if (act.tags?.includes('ammo')) {
      ammo = ps.ammo;
      const am = AMMO[ammo];
      if (am) { Object.assign(spec, am.proj); spec.status = am.status; spec.color = am.color; base *= am.mult; if (am.elem) spec.elem = am.elem; if (am.id === 'fire' && this.mastery.perk('bigBlast')) spec.blast = (spec.blast ?? 0) * 1.4; }
    }
    if (cat === 'ranged' && wp.kind === 'crossbow') { spec.speed *= 1.3; spec.pierce = (spec.pierce ?? 0) + 1; }
    if (cat === 'ranged' && wp.kind === 'knives') { spec.count = Math.max(3, spec.count ?? 1); spec.spread = spec.spread ?? 24; spec.kind = 'knife'; spec.range *= 0.7; }
    const n = spec.count ?? 1;
    let ang = a.actAngle;
    if (act.tags?.includes('auto') && ps.target?.alive) ang = Math.atan2(ps.target.y - a.y, ps.target.x - a.x);
    for (let i = 0; i < n; i++) {
      const spr = ((spec.spread ?? 0) * Math.PI) / 180;
      const off = n > 1 ? (spr >= Math.PI * 1.9 ? (i / n) * Math.PI * 2 : (i / (n - 1) - 0.5) * spr) : 0;
      let tx = 0, ty = 0;
      if (spec.lob) { const tg = ps.target ?? a; const r = 1.5 + Math.random() * 2.5, aa = Math.random() * Math.PI * 2; tx = tg.x + Math.cos(aa) * r; ty = tg.y + Math.sin(aa) * r; }
      const p = w.shoot(a, spec, spec.lob ? Math.atan2(ty - a.y, tx - a.x) : ang + off, base, 0, tx, ty);
      if (p) { p.cat = cat; p.ammo = ammo; if (ammo === 'splinter') p.split = 1; }
    }
    if (cat === 'ranged' && this.mastery.perk('twinShot') && Math.random() < 0.25) { const p = w.shoot(a, spec, ang + 0.08, base * 0.6, 0); if (p) p.cat = cat; }
  }

  orbColor(): string { return ELEMENTS[this.load.orb].color; }
  private castOrb(lvl: number): void {
    const a = this.a, w = this.w, e = ELEMENTS[this.load.orb];
    const L = e.fire[Math.max(0, Math.min(2, lvl - 1))];
    const bonus = 1 + (this.stats.bonus.orb ?? 0) + this.mastery.level('orb') * MASTERY_DMG + (this.stats.elemBonus[e.id] ?? 0);
    const over = this.mastery.perk('overcharge') && lvl === 3 ? 1.25 : 1;
    const base = this.stats.spell * L.dmg * bonus * over;
    const p = w.shoot(a, { ...L.proj, color: e.color }, a.actAngle, base, 0, a.x + Math.cos(a.actAngle) * 7, a.y + Math.sin(a.actAngle) * 7);
    if (p) { p.lvl = lvl; p.cat = 'orb'; p.chain = L.chain ?? 0; p.zone = L.zone ?? null; }
    w.fx.push('cast', a.x, a.y, 1.2, a.actAngle, lvl, e.color, 'orb:' + e.id, a.id);
    if (lvl >= 2) w.fx.push('shake', a.x, a.y, 0, 0, L.shake * 0.5);
    if (lvl === 3) w.fx.push('flash', a.x, a.y, 0, 0, 0.5, e.light);
  }
  private castSelf(lvl: number): void {
    const a = this.a, w = this.w, e = ELEMENTS[this.load.orb];
    const L = e.self[Math.max(0, Math.min(2, lvl - 1))];
    const targets: Actor[] = [a];
    if (L.allies) for (const o of w.actors) if (o !== a && o.alive && o.team === 0 && o.kind !== 'npc' && Math.hypot(o.x - a.x, o.y - a.y) < 6) targets.push(o);
    for (const t of targets) {
      if (L.status) w.applyStatus(t, L.status);
      if (L.heal) { const h = t.hpMax * L.heal * (1 + (this.stats.bonus.orb ?? 0) * 0.5); t.hp = Math.min(t.hpMax, t.hp + h); w.fx.push('heal', t.x, t.y, 1.5, 0, Math.round(h), '#9fef8f'); }
      if (L.cleanse) for (const s of ['burn', 'chill', 'freeze', 'shock', 'root', 'bleed', 'poison', 'blind', 'curse', 'slow', 'weaken'] as const) t.st[SI[s]] = 0;
    }
    if (L.zone) w.addZone(L.zone, a.x, a.y, 0, this.stats.spell, a, 1, e.id);
    w.fx.push('cast', a.x, a.y, 1.2, 0, lvl, e.color, 'self:' + e.id, a.id);
    if (lvl === 3) w.fx.push('flash', a.x, a.y, 0, 0, 0.4, e.light);
  }
  private summon(dist: number, strong: boolean): void {
    const a = this.a, w = this.w, s = SUMMONS[this.load.summon];
    if (!s) return;
    const dirA = a.actAngle;
    let x = a.x + Math.cos(dirA) * dist, y = a.y + Math.sin(dirA) * dist;
    if (!w.map.free(x, y, 0.4)) { x = a.x + Math.cos(dirA) * 1.2; y = a.y + Math.sin(dirA) * 1.2; }
    const k = (strong ? s.strong : 1) * (this.mastery.perk('summonStrong') ? 1.2 : 1);
    const dur = s.dur * (this.mastery.perk('summonLong') ? 1.3 : 1);
    if (s.zone) {
      w.addZone(s.zone, x, y, 0, this.stats.spell * (1 + (this.stats.bonus.summon ?? 0)), a, k, s.zone.kind === 'thorns' ? 'earth' : s.zone.kind === 'void' ? 'shadow' : 'light');
    }
    if (s.ally) {
      // höchstens 1 (mit Meisterschaft 2) Verbündete derselben Art
      const max = this.mastery.perk('twoSummons') ? 2 : 1;
      const mine = w.actors.filter((o) => o.alive && o.kind === 'summon' && o.owner === a);
      while (mine.length >= max) { const old = mine.shift()!; w.kill(old, null); }
      const m = w.spawn(s.ally, x, y, 0, 'summon');
      m.owner = a; m.life = dur; m.aggro = true;
      m.hpMax = m.hp = Math.round(m.hpMax * k * (1 + (this.stats.bonus.summon ?? 0)));
      m.dmg = (m.dmg + this.stats.spell * 0.3) * k;
    }
    w.fx.push('summon', x, y, 0, 0, k, s.color, s.id, a.id);
    w.events.push({ type: 'summon', id: s.id, n: 1, x, y });
  }

  // ---------------------------------------------------------------------------------------------
  /** Block-/Paradewerte: Schild (Klingen/Schild-Kategorie) oder Klinge allein */
  guard(): (ShieldKind & { parry: number }) | null {
    if (this.transformed) return this.load.form === 'golem' ? { ...SHIELD_KINDS.tower, parry: 0.1 } : null;
    const sk = this.load.shield ? SHIELD_KINDS[this.load.shield] : BLADE_BLOCK;
    const wide = this.mastery.perk('parryWide') ? 1.25 : 1;
    const g = { ...sk, parry: sk.parry * wide };
    if (this.mastery.perk('blockCheap')) g.staMul *= 0.8;
    if (this.mastery.perk('reflect')) g.reflect = true;
    return g;
  }

  transform(): boolean {
    const a = this.a, f = FORMS[this.load.form];
    if (!f || !this.load.forms.includes(f.id)) return false;
    const cost = f.mp * (this.mastery.perk('formCheap') ? 0.75 : 1);
    if (a.mp < cost) { this.warn('nomana', '#6090ff'); return false; }
    a.mp -= cost;
    this.transformed = true;
    a.form = f.id; a.set = 'form_' + f.id; a.fly = !!f.fly; a.ghost = !!f.ghost;
    a.armor = this.stats.armor * (1 + f.armor) + f.armor * 20;
    this.w.fx.push('transform', a.x, a.y, 1, 0, 1, '#b0e0ff', f.id, a.id);
    this.w.startAction(a, ACTIONS.transform, a.face, 1, 'form');
    a.setAnim('idle', 1, true);
    this.count('transform:' + f.id);
    return true;
  }
  revert(): void {
    const a = this.a;
    if (!this.transformed) return;
    this.transformed = false; a.form = ''; a.set = 'hero'; a.fly = false; a.ghost = false; a.armor = this.stats.armor;
    this.w.fx.push('transform', a.x, a.y, 1, 0, 0, '#b0e0ff', 'revert', a.id);
    // Nicht in einer Wand landen
    if (!this.w.map.free(a.x, a.y, a.r)) { for (let r = 0.5; r < 6; r += 0.5) { let ok = false; for (let k = 0; k < 8 && !ok; k++) { const x = a.x + Math.cos(k * 0.785) * r, y = a.y + Math.sin(k * 0.785) * r; if (this.w.map.free(x, y, a.r)) { a.x = x; a.y = y; ok = true; } } if (ok) break; } }
  }

  /** Was der Held in den Händen hält (Anzeige) */
  held(): { r: string; l: string; elem: Elem | '' } {
    const c = this.cat;
    if (this.transformed) return { r: '', l: '', elem: '' };
    if (c === 'blade' || c === 'shield') return { r: this.load.blade?.kind ?? 'sword', l: this.load.shield ?? '', elem: this.enchant?.elem ?? '' };
    if (c === 'rune') return { r: this.load.rune?.kind ?? 'staff', l: '', elem: this.enchant?.elem ?? this.load.rune?.elem ?? '' };
    if (c === 'ranged' || c === 'ammo') return { r: '', l: this.load.ranged?.kind ?? 'bow', elem: '' };
    if (c === 'orb') return { r: 'orb', l: '', elem: this.load.orb };
    return { r: 'wand', l: '', elem: '' };
  }
}
