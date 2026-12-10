/**
 * Die Welt eines Gebiets: Figuren, Geschosse, Zonen am Boden, Treffer und Paraden, Statuseffekte,
 * Wechselwirkungen der Elemente. Feste Schrittweite 1/60 s, keine Darstellung. Visuelle Ereignisse
 * gehen in einen Ringpuffer (fx), spielrelevante (Tod, Erfahrung) in events.
 */
import { Actor, SI, STATUS_IDS, T_BEAST, T_BOSS, T_COUNTER, T_ETHEREAL, T_FLY, T_GUARD, T_PARRYONLY, T_UNDEAD, T_HEAVY, T_SWARM, TRAIT_BITS, NST } from './actor';
import { computeDamage, DIFF, guardCheck, ngScale } from './combat';
import type { GameMap } from './map';
import { foeMoonMul, isNight, moonElemMul, type Clock } from './moon';
import { Rng } from './rng';
import type { ActionDef, Difficulty, Elem, FoeAttack, FoeDef, ProjSpec, StatusApply, StatusId } from './types';
import { angDiff, wrap } from './math';
import { BLIND_MISS, DOT_BOSS, DOT_SHARE, HEAVY_VULN, LIGHT_VS_UNDEAD, REACTIONS, SILVER_VS_BEAST, STATUSES, SWARM_BONUS, SWARM_R, type ZoneSpec } from '../data/elements';

// ------------------------------------------------------------------------------------------------
export type FxType = 'hit' | 'crit' | 'block' | 'parry' | 'die' | 'shoot' | 'cast' | 'blast' | 'heal' | 'text' | 'shake' | 'flash' | 'sfx'
  | 'react' | 'tell' | 'swing' | 'charge' | 'levelup' | 'pickup' | 'transform' | 'chain' | 'reflect' | 'miss' | 'status' | 'dodge' | 'summon' | 'dust' | 'guardbreak' | 'immune';
export interface Fx { type: FxType; x: number; y: number; z: number; a: number; v: number; c: string; s: string; id: number; id2: number; }
export class FxRing {
  readonly buf: Fx[] = [];
  head = 0; count = 0;
  constructor(readonly size = 512) { for (let i = 0; i < size; i++) this.buf.push({ type: 'hit', x: 0, y: 0, z: 0, a: 0, v: 0, c: '', s: '', id: 0, id2: 0 }); }
  push(type: FxType, x: number, y: number, z = 0, a = 0, v = 0, c = '', s = '', id = 0, id2 = 0): void {
    const f = this.buf[(this.head + this.count) % this.size];
    f.type = type; f.x = x; f.y = y; f.z = z; f.a = a; f.v = v; f.c = c; f.s = s; f.id = id; f.id2 = id2;
    if (this.count < this.size) this.count++; else this.head = (this.head + 1) % this.size;
  }
  /** alle abholen */
  drain(fn: (f: Fx) => void): void { for (let i = 0; i < this.count; i++) fn(this.buf[(this.head + i) % this.size]); this.head = 0; this.count = 0; }
}

export interface GameEvent { type: 'kill' | 'heroHit' | 'heroDown' | 'mastery' | 'parry' | 'combo' | 'reaction' | 'loot' | 'summon' | 'bossPhase' | 'use'; id: string; n: number; x: number; y: number; a?: Actor; }

// ------------------------------------------------------------------------------------------------
export class Proj {
  on = false;
  x = 0; y = 0; z = 0.9; vx = 0; vy = 0; r = 0.2;
  team: 0 | 1 = 0; owner: Actor | null = null;
  dmg = 0; life = 0; pierce = 0; homing = 0;
  spec: ProjSpec | null = null;
  elem: Elem | '' = '';
  status: StatusApply | null = null;
  blast = 0; net = false; lob = false; tx = 0; ty = 0; t0 = 0; tl = 0;
  kind = ''; color = ''; cat = '';
  hit: number[] = [];
  /** Kugel-Stufe (Effekte), Kette, Zone beim Aufprall */
  lvl = 0; chain = 0; zone: ZoneSpec | null = null; ammo = '';
  magic = false; reflected = false;
  /** Splitter: zerfällt beim ersten Treffer */
  split = 0;
}
export class Zone {
  on = false;
  x = 0; y = 0; spec: ZoneSpec | null = null;
  t = 0; dur = 0; r = 0; team: 0 | 1 = 0; dmg = 0; tick = 0; owner: Actor | null = null;
  lvl = 1; elem: Elem | '' = '';
}

export interface HitOpts {
  base: number; mult?: number; elem?: Elem | ''; crit?: boolean; critChance?: number;
  knock?: number; ka?: number; stagger?: number; status?: StatusApply | null;
  heavy?: boolean; bash?: boolean; magic?: boolean; proj?: Proj | null; unblockable?: boolean;
  cat?: string; drain?: number; silver?: boolean; noReact?: boolean; hitstop?: number; quiet?: boolean;
}

/** Steuerung des Helden (hero.ts), von der Welt jeden Schritt aufgerufen */
export interface HeroCtl { update(dt: number): void; onHit?(o: HitOpts, dmg: number, tgt: Actor): void; }
/** Aufsicht über Gegner/Begleiter (ai.ts) */
export interface Brain { think(w: World, a: Actor, dt: number): void; }

export const FOE_TOKENS = 3;

export class World {
  t = 0;
  readonly dt = 1 / 60;
  rng: Rng;
  actors: Actor[] = [];
  hero!: Actor;
  heroCtl: HeroCtl | null = null;
  brain: Brain | null = null;
  readonly proj: Proj[] = [];
  readonly zones: Zone[] = [];
  readonly fx = new FxRing();
  events: GameEvent[] = [];
  /** Treffer-Einfrieren (s) */
  freeze = 0;
  clock: Clock;
  diff: Difficulty = 'normal';
  ng = 0;
  foes: Record<string, FoeDef> = {};
  /** Kollisions-Raster */
  private cell = 2;
  private gw = 1; private gh = 1;
  private gridHead = new Int32Array(1);
  private gridNext = new Int32Array(1);
  private flowT = 0;
  /** Treffer-Bilanz für Tests und Balance */
  stats = { heroDmg: 0, heroTaken: 0, parries: 0, blocks: 0, kills: 0, reactions: 0, byCat: {} as Record<string, number> };
  /** nichts greift an (Dialog, Zwischensequenz) */
  peaceful = false;
  slowmo = 1;
  private tmp = { x: 0, y: 0 };

  constructor(public map: GameMap, seed: number, clock: Clock) {
    this.rng = new Rng(seed);
    this.clock = clock;
    for (let i = 0; i < 400; i++) this.proj.push(new Proj());
    for (let i = 0; i < 64; i++) this.zones.push(new Zone());
    this.gw = Math.ceil(map.w / this.cell) + 1; this.gh = Math.ceil(map.h / this.cell) + 1;
    this.gridHead = new Int32Array(this.gw * this.gh);
  }

  // ---------------------------------------------------------------------------------------------
  /** Gegner/Verbündeten aus einer Vorlage erzeugen */
  spawn(defId: string, x: number, y: number, team: 0 | 1 = 1, kind: Actor['kind'] = 'foe'): Actor {
    const def = this.foes[defId];
    if (!def) throw new Error('Unbekannter Gegner: ' + defId);
    const a = new Actor();
    a.kind = kind; a.team = team; a.def = def; a.set = def.id; a.name = def.id;
    a.x = a.homeX = x; a.y = a.homeY = y; a.r = def.r; a.mass = def.rank === 'boss' || def.rank === 'final' ? 6 : def.rank === 'mini' ? 3 : def.r * 2.5;
    const dif = DIFF[this.diff], ng = ngScale(this.ng);
    const hpS = team === 1 ? dif.foeHp * ng.hp : 1, dmgS = team === 1 ? dif.foeDmg * ng.dmg : 1;
    a.hpMax = a.hp = Math.round(def.hp * hpS); a.dmg = def.dmg * dmgS; a.armor = def.armor; a.speed = def.speed;
    a.hpScale = hpS; a.dmgScale = dmgS;
    for (const tr of def.traits ?? []) a.traits |= TRAIT_BITS[tr] ?? 0;
    if (def.rank === 'boss' || def.rank === 'final' || def.rank === 'mini') a.traits |= T_BOSS;
    a.fly = (a.traits & T_FLY) !== 0; a.ghost = (a.traits & T_ETHEREAL) !== 0;
    a.face = this.rng.next() * Math.PI * 2;
    a.strafe = this.rng.next() < 0.5 ? -1 : 1;
    this.actors.push(a);
    return a;
  }
  add(a: Actor): Actor { this.actors.push(a); return a; }
  remove(a: Actor): void { const i = this.actors.indexOf(a); if (i >= 0) this.actors.splice(i, 1); }

  // ---------------------------------------------------------------------------------------------
  step(): void {
    const dt = this.dt;
    if (this.freeze > 0) { this.freeze -= dt; return; }
    this.t += dt;
    this.clock.time += dt;
    this.buildGrid();
    this.flowT -= dt;
    if (this.flowT <= 0 && this.hero) { this.map.computeFlow(this.hero.x, this.hero.y, 70); this.flowT = 0.35; }
    this.heroCtl?.update(dt);
    for (let i = 0; i < this.actors.length; i++) {
      const a = this.actors[i];
      this.tickStatus(a, dt);
      a.animT += dt * (a.has('chill') ? 0.7 : 1) * (a.has('haste') ? 1.2 : 1);
      if (!a.alive) { a.deadT += dt; continue; }
      if (a.flash > 0) a.flash -= dt;
      if (a.iframes > 0) a.iframes -= dt;
      if (a.riposte > 0) a.riposte -= dt;
      for (const k in a.cds) if (a.cds[k] > 0) a.cds[k] -= dt;
      if (a.stagger > 0) { a.stagger -= dt; if (a.stagger <= 0 && a.state === 'stagger') a.state = 'idle'; }
      if (a.life > 0) { a.life -= dt; if (a.life <= 0) { this.kill(a, null); continue; } }
      if (a.kind !== 'hero' && a.kind !== 'npc' && this.brain) this.brain.think(this, a, dt);
      if (a.act) this.runAction(a, dt);
      if (a.atk) this.runAttack(a, dt);
      this.integrate(a, dt);
    }
    this.separate();
    this.updateProj(dt);
    this.updateZones(dt);
    // Tote nach der Sterbe-Animation entfernen (nicht den Helden)
    for (let i = this.actors.length - 1; i >= 0; i--) { const a = this.actors[i]; if (!a.alive && a.kind !== 'hero' && a.deadT > 2.5) this.actors.splice(i, 1); }
    if (this.hero?.alive) this.map.reveal(this.hero.x, this.hero.y, 9);
  }

  private integrate(a: Actor, dt: number): void {
    let mx = a.vx, my = a.vy;
    if (a.stagger > 0 || a.has('freeze') || a.has('root') || a.has('stagger')) { mx = 0; my = 0; }
    const slow = (a.has('chill') ? 1 - a.pow('chill') : 1) * (a.has('slow') ? 1 - a.pow('slow') : 1) * (a.has('haste') ? 1 + a.pow('haste') : 1);
    mx = (mx * slow + a.kx) * dt; my = (my * slow + a.ky) * dt;
    const damp = Math.exp(-dt * 9);
    a.kx *= damp; a.ky *= damp;
    if (Math.abs(a.kx) < 0.01) a.kx = 0; if (Math.abs(a.ky) < 0.01) a.ky = 0;
    if (mx || my) { this.map.slide(a.x, a.y, mx, my, a.r, a.fly, this.tmp); a.x = this.tmp.x; a.y = this.tmp.y; }
  }

  // ---------------------------------------------------------------------------------------------
  // Raster für Nachbarschaftssuche
  private buildGrid(): void {
    const n = this.actors.length;
    if (this.gridNext.length < n) this.gridNext = new Int32Array(n * 2);
    this.gridHead.fill(-1);
    for (let i = 0; i < n; i++) {
      const a = this.actors[i];
      const c = Math.max(0, Math.min(this.gw - 1, (a.x / this.cell) | 0)) + Math.max(0, Math.min(this.gh - 1, (a.y / this.cell) | 0)) * this.gw;
      this.gridNext[i] = this.gridHead[c]; this.gridHead[c] = i;
    }
  }
  /** Ruft fn für jede lebende Figur im Radius auf (ohne Speicheranforderung) */
  near(x: number, y: number, r: number, fn: (a: Actor) => void): void {
    const c0x = Math.max(0, ((x - r) / this.cell) | 0), c1x = Math.min(this.gw - 1, ((x + r) / this.cell) | 0);
    const c0y = Math.max(0, ((y - r) / this.cell) | 0), c1y = Math.min(this.gh - 1, ((y + r) / this.cell) | 0);
    for (let cy = c0y; cy <= c1y; cy++) for (let cx = c0x; cx <= c1x; cx++) {
      for (let i = this.gridHead[cx + cy * this.gw]; i >= 0; i = this.gridNext[i]) {
        const a = this.actors[i];
        if (!a || !a.alive) continue;
        const dx = a.x - x, dy = a.y - y, rr = r + a.r;
        if (dx * dx + dy * dy <= rr * rr) fn(a);
      }
    }
  }
  /** Nächster Gegner einer Seite (lebend, sichtbar) */
  nearest(x: number, y: number, team: 0 | 1, maxR: number, los = true): Actor | null {
    let best: Actor | null = null, bd = maxR * maxR;
    for (const a of this.actors) {
      if (!a.alive || a.team !== team || a.kind === 'npc') continue;
      const d = (a.x - x) ** 2 + (a.y - y) ** 2;
      if (d < bd && (!los || this.map.los(x, y, a.x, a.y))) { bd = d; best = a; }
    }
    return best;
  }
  private separate(): void {
    const n = this.actors.length;
    for (let i = 0; i < n; i++) {
      const a = this.actors[i];
      if (!a.alive || a.ghost || a.kind === 'npc' && a.r < 0.1) continue;
      const c0x = Math.max(0, ((a.x - 1.5) / this.cell) | 0), c1x = Math.min(this.gw - 1, ((a.x + 1.5) / this.cell) | 0);
      const c0y = Math.max(0, ((a.y - 1.5) / this.cell) | 0), c1y = Math.min(this.gh - 1, ((a.y + 1.5) / this.cell) | 0);
      for (let cy = c0y; cy <= c1y; cy++) for (let cx = c0x; cx <= c1x; cx++) {
        for (let j = this.gridHead[cx + cy * this.gw]; j >= 0; j = this.gridNext[j]) {
          if (j <= i) continue;
          const b = this.actors[j];
          if (!b || !b.alive || b.ghost) continue;
          if (a.fly !== b.fly) continue;
          const dx = b.x - a.x, dy = b.y - a.y, rr = a.r + b.r, d2 = dx * dx + dy * dy;
          if (d2 >= rr * rr || d2 < 1e-8) continue;
          const d = Math.sqrt(d2), push = (rr - d) * 0.5;
          const ma = a.mass, mb = b.mass, wa = mb / (ma + mb), wb = ma / (ma + mb);
          const nx = dx / d, ny = dy / d;
          if (this.map.free(a.x - nx * push * wa * 2, a.y - ny * push * wa * 2, a.r, a.fly)) { a.x -= nx * push * wa * 2; a.y -= ny * push * wa * 2; }
          if (this.map.free(b.x + nx * push * wb * 2, b.y + ny * push * wb * 2, b.r, b.fly)) { b.x += nx * push * wb * 2; b.y += ny * push * wb * 2; }
        }
      }
    }
  }

  // ---------------------------------------------------------------------------------------------
  // Aktionen (Held, Gestalten): Zeitverlauf, Schritte, Treffer, Geschosse
  startAction(a: Actor, act: ActionDef, angle: number, mul = 1, cat = '', speed = 1): void {
    a.act = act; a.actT = 0; a.actDur = act.dur / Math.max(0.3, speed); a.actAngle = angle; a.actHit = 0; a.actShot = false;
    a.actMul = mul; a.actCat = cat; a.hitIds.length = 0; a.state = 'act';
    a.setAnim(act.anim, a.actDur, false);
    if (act.iframes) a.iframes = Math.max(a.iframes, (act.iframes[1] - act.iframes[0]) * a.actDur + act.iframes[0] * a.actDur);
    if (act.hitAt?.length) this.fx.push('swing', a.x, a.y, 1, angle, act.arc ?? 90, a.actCat, act.id, a.id);
  }
  /** Rückgabe true, solange die Aktion läuft */
  private runAction(a: Actor, dt: number): void {
    const act = a.act!;
    if (!a.free) { a.act = null; a.state = 'stagger'; return; }
    const p0 = a.actT / a.actDur;
    a.actT += dt;
    const p = Math.min(1, a.actT / a.actDur);
    // Schritt
    if (act.step) {
      const ang = a.actAngle + ((act.stepAngle ?? 0) * Math.PI) / 180;
      const w0 = Math.min(1, p0 / 0.7), w1 = Math.min(1, p / 0.7);
      const d = act.step * (w1 - w0) * (a.has('slow') ? 0.6 : 1);
      if (d > 0) { this.map.slide(a.x, a.y, Math.cos(ang) * d, Math.sin(ang) * d, a.r, a.fly, this.tmp); a.x = this.tmp.x; a.y = this.tmp.y; }
    }
    // Treffer-Zeitpunkte
    const hits = act.hitAt;
    while (hits && a.actHit < hits.length && p >= hits[a.actHit]) {
      a.actHit++;
      this.actionHit(a, act);
    }
    if (!a.actShot && act.shootAt !== undefined && p >= act.shootAt) {
      a.actShot = true;
      this.onShoot?.(a, act);
    }
    if (p >= 1) { a.act = null; if (a.state === 'act') a.state = 'idle'; }
  }
  /** Rückruf für Geschosse/Zauber der Helden-Aktion (hero.ts setzt ihn) */
  onShoot: ((a: Actor, act: ActionDef) => void) | null = null;
  /** Rückruf: Wert eines Treffers des Helden (Waffenschaden, Element, Krit) */
  heroHitOpts: ((a: Actor, act: ActionDef) => HitOpts) | null = null;

  private actionHit(a: Actor, act: ActionDef): void {
    const reach = act.reach ?? 1.6, arc = ((act.arc ?? 90) * Math.PI) / 360;
    const dir = a.actAngle + ((act.angle ?? 0) * Math.PI) / 180;
    const opts = a.kind === 'hero' && this.heroHitOpts ? this.heroHitOpts(a, act) : { base: a.dmg, mult: act.dmg ?? 1 };
    if (act.status && !opts.status) opts.status = act.status;
    let any = false;
    this.near(a.x, a.y, reach + 0.6, (t) => {
      if (t.team === a.team || t.kind === 'npc' || !t.alive) return;
      if (a.hitIds.includes(t.id)) return;
      const dx = t.x - a.x, dy = t.y - a.y, d = Math.hypot(dx, dy);
      if (d > reach + t.r) return;
      if (arc < Math.PI && d > 0.3 && angDiff(Math.atan2(dy, dx), dir) > arc + 0.15) return;
      if (t.fly && !a.fly && !(act.tags?.includes('heavy'))) { /* Fliegende sind schwer zu treffen: halber Schaden */ }
      a.hitIds.push(t.id);
      any = true;
      this.hit(a, t, { ...opts, knock: act.knock ?? 0.4, ka: Math.atan2(dy, dx), stagger: act.stagger, heavy: act.tags?.includes('heavy'), bash: act.tags?.includes('bash'), hitstop: act.hitstop });
    });
    if (act.aoe) this.fx.push('blast', a.x + Math.cos(dir) * 0.8, a.y + Math.sin(dir) * 0.8, 0, 0, act.aoe, opts.elem || 'rune', a.actCat);
    if (!any && a.kind === 'hero') this.fx.push('sfx', a.x, a.y, 0, 0, 0, '', 'whoosh');
  }

  // ---------------------------------------------------------------------------------------------
  // Gegner-Angriffe mit Ankündigung
  startAttack(a: Actor, atk: FoeAttack, tx: number, ty: number): void {
    a.atk = atk; a.atkT = 0; a.atkPhase = 0; a.atkDone = false; a.atkX = tx; a.atkY = ty; a.state = 'attack';
    a.hitIds.length = 0;
    a.cds[atk.id] = atk.cd ?? 2;
    const total = atk.tell + atk.act + atk.rec;
    a.setAnim(atk.anim ?? 'atk', total / Math.max(0.3, 1), false);
    this.fx.push('tell', a.x, a.y, 0, Math.atan2(ty - a.y, tx - a.x), atk.tell, atk.unblockable ? '#ff3030' : '#ffd040', atk.kind, a.id, atk.radius ? Math.round(atk.radius * 10) : Math.round((atk.reach ?? 0) * 10));
  }
  private runAttack(a: Actor, dt: number): void {
    const atk = a.atk!;
    if (!a.free) { a.atk = null; a.state = 'stagger'; return; }
    const sp = a.has('chill') ? 1 - a.pow('chill') * 0.6 : 1;
    a.atkT += dt * sp;
    if (a.atkPhase === 0 && a.atkT >= atk.tell) { a.atkPhase = 1; a.atkT = 0; this.attackFire(a, atk); }
    else if (a.atkPhase === 1) {
      if (atk.kind === 'charge' || atk.kind === 'beam') this.attackFire(a, atk, dt);
      if (a.atkT >= atk.act) { a.atkPhase = 2; a.atkT = 0; }
    } else if (a.atkPhase === 2 && a.atkT >= atk.rec) { a.atk = null; a.state = 'idle'; }
  }
  /** Angriff auslösen (oder fortlaufend bei Ansturm/Strahl) */
  private attackFire(a: Actor, atk: FoeAttack, dt = 0): void {
    const dirA = Math.atan2(a.atkY - a.y, a.atkX - a.x);
    const team = a.team === 1 ? 0 : 1;
    const base = a.dmg * atk.dmg;
    switch (atk.kind) {
      case 'melee': case 'cone': {
        const reach = atk.reach ?? 1.6, arc = ((atk.arc ?? 90) * Math.PI) / 360;
        this.fx.push('swing', a.x, a.y, 1, dirA, atk.arc ?? 90, '', atk.id, a.id);
        this.near(a.x, a.y, reach + 0.6, (t) => {
          if (t.team !== team || t.kind === 'npc') return;
          const dx = t.x - a.x, dy = t.y - a.y, d = Math.hypot(dx, dy);
          if (d > reach + t.r || (d > 0.3 && angDiff(Math.atan2(dy, dx), dirA) > arc + 0.1)) return;
          this.hit(a, t, { base, mult: 1, knock: 0.8, ka: Math.atan2(dy, dx), unblockable: atk.unblockable, status: atk.status, elem: atk.elem });
        });
        break;
      }
      case 'nova': case 'leap': {
        if (atk.kind === 'leap') { const d = Math.min(atk.max ?? 6, Math.hypot(a.atkX - a.x, a.atkY - a.y)); this.map.slide(a.x, a.y, Math.cos(dirA) * d, Math.sin(dirA) * d, a.r, true, this.tmp); a.x = this.tmp.x; a.y = this.tmp.y; }
        const rad = atk.radius ?? 2.5;
        this.fx.push('blast', a.x, a.y, 0, 0, rad, atk.elem ?? 'phys', 'foe');
        this.fx.push('shake', a.x, a.y, 0, 0, rad > 3 ? 0.5 : 0.25);
        this.near(a.x, a.y, rad, (t) => { if (t.team === team && t.kind !== 'npc') this.hit(a, t, { base, mult: 1, knock: 1.4, ka: Math.atan2(t.y - a.y, t.x - a.x), unblockable: atk.unblockable, status: atk.status, elem: atk.elem, magic: !!atk.elem }); });
        break;
      }
      case 'charge': {
        const sp = (atk.max ?? 8) / Math.max(0.1, atk.act);
        this.map.slide(a.x, a.y, Math.cos(dirA) * sp * dt, Math.sin(dirA) * sp * dt, a.r, a.fly, this.tmp); a.x = this.tmp.x; a.y = this.tmp.y;
        this.near(a.x, a.y, a.r + 0.7, (t) => {
          if (t.team !== team || t.kind === 'npc' || a.hitIds.includes(t.id)) return;
          a.hitIds.push(t.id);
          this.hit(a, t, { base, mult: 1, knock: 2.2, ka: dirA, unblockable: atk.unblockable, status: atk.status });
        });
        if (dt && this.rng.next() < 0.3) this.fx.push('dust', a.x, a.y, 0, dirA, 1);
        break;
      }
      case 'shot': case 'cast': case 'rain': {
        const sp = atk.proj!;
        const n = sp.count ?? 1;
        for (let i = 0; i < n; i++) {
          if (atk.kind === 'rain') {
            const rx = a.atkX + (this.rng.next() - 0.5) * 4, ry = a.atkY + (this.rng.next() - 0.5) * 4;
            this.shoot(a, { ...sp, lob: true }, Math.atan2(ry - a.y, rx - a.x), base, team === 0 ? 1 : 0, rx, ry);
          } else {
            const off = n > 1 ? ((i / (n - 1)) - 0.5) * ((sp.spread ?? 30) * Math.PI / 180) : 0;
            this.shoot(a, sp, dirA + off, base, a.team, a.atkX, a.atkY);
          }
        }
        this.fx.push('cast', a.x, a.y, 1.2, dirA, 0, sp.color ?? sp.elem ?? '', 'foe');
        break;
      }
      case 'beam': {
        // Strahl: Linie in Richtung, trifft alle 0.25 s
        if (((a.atkT / 0.25) | 0) !== (((a.atkT - dt) / 0.25) | 0) || dt === 0) {
          const len = atk.reach ?? 8;
          this.fx.push('cast', a.x, a.y, 1.2, dirA, len, atk.elem ?? 'shadow', 'beam');
          for (const t of this.actors) {
            if (!t.alive || t.team !== team || t.kind === 'npc') continue;
            const dx = t.x - a.x, dy = t.y - a.y, along = dx * Math.cos(dirA) + dy * Math.sin(dirA), perp = Math.abs(-dx * Math.sin(dirA) + dy * Math.cos(dirA));
            if (along > 0 && along < len && perp < 0.6 + t.r) this.hit(a, t, { base: base * 0.35, mult: 1, knock: 0.3, ka: dirA, elem: atk.elem, magic: true, unblockable: atk.unblockable });
          }
        }
        break;
      }
      case 'summon': {
        const n = atk.count ?? 2;
        for (let i = 0; i < n; i++) {
          const ang = (i / n) * Math.PI * 2 + this.rng.next();
          const x = a.x + Math.cos(ang) * 1.6, y = a.y + Math.sin(ang) * 1.6;
          if (!this.map.free(x, y, 0.4) || !atk.summon) continue;
          const s = this.spawn(atk.summon, x, y, a.team, a.team === 1 ? 'foe' : 'summon');
          s.aggro = true; s.owner = a;
          this.fx.push('summon', x, y, 0, 0, 1, '#8a5ad6');
        }
        break;
      }
      case 'heal': {
        this.near(a.x, a.y, atk.radius ?? 5, (t) => { if (t.team === a.team && t.alive) { const h = t.hpMax * atk.dmg; t.hp = Math.min(t.hpMax, t.hp + h); this.fx.push('heal', t.x, t.y, 1.5, 0, h, '#7fe07f'); } });
        break;
      }
      case 'counter': {
        // Gegenzauber-Haltung: zerstört Zauber in der Nähe (siehe updateProj)
        a.blockT = 0; a.blockKind = 'counter';
        break;
      }
    }
  }

  // ---------------------------------------------------------------------------------------------
  /** Geschoss abfeuern */
  shoot(src: Actor, sp: ProjSpec, angle: number, dmg: number, team: 0 | 1, tx = 0, ty = 0, extra?: Partial<Proj>): Proj | null {
    const p = this.proj.find((q) => !q.on);
    if (!p) return null;
    p.on = true; p.spec = sp; p.owner = src; p.team = team;
    p.x = src.x + Math.cos(angle) * (src.r + 0.2); p.y = src.y + Math.sin(angle) * (src.r + 0.2); p.z = src.fly ? 1.4 : 0.9;
    p.vx = Math.cos(angle) * sp.speed; p.vy = Math.sin(angle) * sp.speed;
    p.r = sp.r; p.dmg = dmg; p.life = sp.range / sp.speed; p.pierce = sp.pierce ?? 0; p.homing = sp.homing ?? 0;
    p.elem = sp.elem ?? ''; p.status = sp.status ?? null; p.blast = sp.blast ?? 0; p.net = !!sp.net; p.lob = !!sp.lob;
    p.kind = sp.kind; p.color = sp.color ?? ''; p.hit.length = 0; p.lvl = 0; p.chain = 0; p.zone = null; p.ammo = ''; p.cat = '';
    p.magic = sp.kind === 'orb' || sp.kind === 'rune' || sp.kind === 'wave'; p.reflected = false; p.split = 0;
    if (p.lob) { p.tx = tx; p.ty = ty; p.t0 = 0; const d = Math.hypot(tx - p.x, ty - p.y); p.tl = Math.max(0.35, d / sp.speed); p.life = p.tl + 0.05; }
    if (extra) Object.assign(p, extra);
    this.fx.push('shoot', p.x, p.y, p.z, angle, 0, p.elem || p.color, p.kind, src.id);
    return p;
  }
  private updateProj(dt: number): void {
    for (const p of this.proj) {
      if (!p.on) continue;
      p.life -= dt;
      if (p.lob) {
        p.t0 += dt;
        const k = Math.min(1, p.t0 / p.tl);
        p.z = 0.6 + Math.sin(k * Math.PI) * 3;
        p.x += p.vx * dt * (Math.hypot(p.tx - p.x, p.ty - p.y) > 0.1 ? 1 : 0); p.y += p.vy * dt * (Math.hypot(p.tx - p.x, p.ty - p.y) > 0.1 ? 1 : 0);
        if (k >= 1) { this.impact(p, null); p.on = false; }
        continue;
      }
      if (p.homing) {
        const t = this.nearest(p.x, p.y, p.team === 0 ? 1 : 0, 6, false);
        if (t) {
          const a = Math.atan2(p.vy, p.vx), b = Math.atan2(t.y - p.y, t.x - p.x), sp = Math.hypot(p.vx, p.vy);
          const na = a + Math.max(-p.homing * dt, Math.min(p.homing * dt, wrap(b - a)));
          p.vx = Math.cos(na) * sp; p.vy = Math.sin(na) * sp;
        }
      }
      p.x += p.vx * dt; p.y += p.vy * dt;
      const tx = p.x | 0, ty = p.y | 0;
      if (p.life <= 0 || !this.map.inside(tx, ty) || this.map.solid[ty * this.map.w + tx] === 1) { if (p.blast || p.zone) this.impact(p, null); else this.fx.push('miss', p.x, p.y, p.z, 0, 0, p.elem || p.color, p.kind); p.on = false; continue; }
      // Gegenzauber: Zauber des Helden in der Nähe zerstören
      if (p.magic && p.team === 0) {
        let gone = false;
        this.near(p.x, p.y, 2.6, (a) => {
          if (gone || a.team !== 1 || !(a.traits & T_COUNTER) || !a.free || (a.cds.counter ?? 0) > 0) return;
          a.cds.counter = 3.5; gone = true;
          this.fx.push('reflect', p.x, p.y, p.z, 0, 0, '#c0a0ff', 'counter', a.id);
          // zurückwerfen
          p.team = 1; p.vx *= -1; p.vy *= -1; p.reflected = true; p.dmg *= 0.6; p.hit.length = 0; p.life = 2;
        });
        if (gone) continue;
      }
      const tgtTeam = p.team === 0 ? 1 : 0;
      this.near(p.x, p.y, p.r + 0.2, (a) => {
        if (!p.on || a.team !== tgtTeam || a.kind === 'npc' || p.hit.includes(a.id)) return;
        if (a.ghost && !p.magic) return;
        p.hit.push(a.id);
        this.impact(p, a);
        if (p.pierce-- <= 0) p.on = false;
      });
    }
  }
  /** Rückruf für Kugel-Treffer (Ketten, Zonen) */
  onImpact: ((p: Proj, a: Actor | null) => void) | null = null;
  private impact(p: Proj, a: Actor | null): void {
    const src = p.owner ?? this.hero;
    const ang = Math.atan2(p.vy, p.vx);
    if (a) {
      const r = this.hit(src, a, { base: p.dmg, mult: 1, elem: p.elem, knock: p.blast ? 0.6 : 0.5, ka: ang, status: p.status, magic: p.magic, proj: p, cat: p.cat, silver: p.ammo === 'silver' });
      if (r === 'reflect') return;
      if (p.net) { a.st[SI.root] = Math.max(a.st[SI.root], 2.5); this.fx.push('status', a.x, a.y, 1, 0, 0, '#c9b98a', 'net', a.id); }
    }
    if (p.blast) {
      this.fx.push('blast', p.x, p.y, 0, 0, p.blast, p.elem || p.color || 'phys', p.kind, p.lvl);
      if (p.lvl >= 2 || p.blast > 2.5) this.fx.push('shake', p.x, p.y, 0, 0, p.lvl >= 3 ? 0.7 : 0.3);
      const tgtTeam = p.team === 0 ? 1 : 0;
      this.near(p.x, p.y, p.blast, (b) => {
        if (b === a || b.team !== tgtTeam || b.kind === 'npc') return;
        this.hit(src, b, { base: p.dmg * 0.7, mult: 1, elem: p.elem, knock: 1, ka: Math.atan2(b.y - p.y, b.x - p.x), status: p.status, magic: true, cat: p.cat });
      });
    }
    if (p.split && a) {
      for (let i = 0; i < 5; i++) {
        const q = this.shoot(src, { kind: 'shard', speed: 14, r: 0.14, range: 4 }, ang + (i - 2) * 0.35, p.dmg * 0.45, p.team);
        if (q) { q.x = a.x; q.y = a.y; q.hit.push(a.id); q.cat = p.cat; }
      }
    }
    this.onImpact?.(p, a);
  }

  // ---------------------------------------------------------------------------------------------
  /** Zone am Boden (Flammen, Frost, Bannkreis …) */
  addZone(spec: ZoneSpec, x: number, y: number, team: 0 | 1, dmg: number, owner: Actor | null, mul = 1, elem: Elem | '' = ''): Zone | null {
    const z = this.zones.find((q) => !q.on);
    if (!z) return null;
    z.on = true; z.spec = spec; z.x = x; z.y = y; z.t = 0; z.dur = spec.dur * (mul > 1 ? 1 + (mul - 1) * 0.5 : 1); z.r = spec.r * Math.sqrt(mul);
    z.team = team; z.dmg = dmg * mul; z.tick = 0; z.owner = owner; z.elem = elem;
    this.fx.push('blast', x, y, 0, 0, z.r, spec.kind, 'zone');
    return z;
  }
  private updateZones(dt: number): void {
    for (const z of this.zones) {
      if (!z.on || !z.spec) continue;
      const s = z.spec;
      z.t += dt;
      if (z.t >= z.dur) { z.on = false; continue; }
      z.tick -= dt;
      const doTick = z.tick <= 0;
      if (doTick) z.tick = 0.5;
      this.near(z.x, z.y, z.r, (a) => {
        if (a.kind === 'npc') return;
        const foe = a.team !== z.team, ally = !foe;
        const affects = s.hits === 'all' || (s.hits === 'foe' && foe) || (s.hits === 'ally' && ally) || (!s.hits && foe);
        if (!affects) {
          if (ally && s.heal && doTick) { const h = a.hpMax * s.heal; a.hp = Math.min(a.hpMax, a.hp + h); }
          return;
        }
        if (foe && s.pull) {
          const dx = z.x - a.x, dy = z.y - a.y, d = Math.hypot(dx, dy) || 1;
          if (!(a.traits & T_BOSS)) { a.kx += (dx / d) * s.pull * dt * 3; a.ky += (dy / d) * s.pull * dt * 3; }
        }
        if (foe && s.slow) { a.st[SI.slow] = Math.max(a.st[SI.slow], 0.3); a.stPow[SI.slow] = Math.max(a.stPow[SI.slow], s.slow); }
        if (doTick) {
          if (foe && s.dps) this.hit(z.owner ?? this.hero, a, { base: z.dmg * s.dps * 0.5, mult: 1, elem: z.elem, knock: 0, status: s.status ?? null, magic: true, noReact: true, quiet: true });
          else if (foe && s.status) this.applyStatus(a, s.status);
          if (ally && s.heal) { const h = a.hpMax * s.heal; a.hp = Math.min(a.hpMax, a.hp + h); }
          if (s.strikes && foe && this.rng.next() < s.strikes * 0.15) { this.fx.push('chain', a.x, a.y, 4, 0, 0, '#e0e0ff', 'strike', a.id); }
        }
      });
    }
  }

  // ---------------------------------------------------------------------------------------------
  /** Statuseffekt anwenden (Chance, Stärke, Dauer; Bosse halbieren harte Kontrolle) */
  applyStatus(a: Actor, s: StatusApply): void {
    if (!a.alive) return;
    if (s.chance !== undefined && this.rng.next() > s.chance) return;
    const i = SI[s.id];
    let dur = s.dur;
    if ((a.traits & T_BOSS) && (s.id === 'freeze' || s.id === 'root' || s.id === 'stagger')) dur *= 0.35;
    if (a.kind === 'hero' && a.has('ward') && STATUSES[s.id].bad && s.id !== 'stagger') dur *= 0.5;
    const fresh = a.st[i] <= 0;
    a.st[i] = Math.max(a.st[i], dur);
    a.stPow[i] = Math.max(fresh ? 0 : a.stPow[i], s.pow ?? STATUSES[s.id].slow ?? 0.3);
    if (s.id === 'freeze' || s.id === 'stagger') { a.act = null; a.atk = null; }
    if (fresh) this.fx.push('status', a.x, a.y, 1.6, 0, 0, STATUSES[s.id].color, s.id, a.id);
  }
  private tickStatus(a: Actor, dt: number): void {
    a.stTick -= dt;
    const tick = a.stTick <= 0;
    if (tick) a.stTick = 0.5;
    for (let i = 0; i < NST; i++) {
      if (a.st[i] <= 0) continue;
      a.st[i] -= dt;
      if (!tick || !a.alive) continue;
      const id = STATUS_IDS[i];
      const def = STATUSES[id];
      if (def.tick && def.bad) {
        // Bosse und Häscher: kleiner Anteil, sonst stirbt jeder Boss nach ~30 s Brand
        const share = a.traits & T_BOSS ? DOT_BOSS : DOT_SHARE;
        const d = Math.max(1, a.hpMax * share * (1 + a.stPow[i]) * (id === 'poison' ? 0.8 : 1) + (id === 'burn' ? 2 : 1));
        this.damageRaw(a, d, def.color, null);
      }
      if (id === 'regen') { const h = a.hpMax * a.stPow[i] * 0.5; a.hp = Math.min(a.hpMax, a.hp + h); }
    }
  }
  /** Schaden ohne Formel (Gift, Brand) */
  damageRaw(a: Actor, d: number, color: string, src: Actor | null): void {
    if (!a.alive || this.peaceful) return;
    if (a.kind === 'hero' && a.has('stoneskin')) d *= 1 - a.pow('stoneskin');
    a.hp -= d;
    this.fx.push('hit', a.x, a.y, 1.2, 0, Math.round(d), color, 'dot', a.id);
    if (a.kind === 'hero') this.stats.heroTaken += d;
    if (a.hp <= 0) this.kill(a, src);
  }

  /** Lichtbringer-Faktor, Silber-Faktor, Mond, Schwäche/Resistenz */
  private elemMul(t: Actor, elem: Elem | '' | undefined, silver: boolean): number {
    let m = 1;
    if (elem) {
      m *= t.def?.elem?.[elem] ?? 1;
      m *= moonElemMul(elem, this.clock);
      if (elem === 'light' && (t.traits & T_UNDEAD)) m *= LIGHT_VS_UNDEAD;
    }
    if (silver && (t.traits & T_BEAST)) m *= isNight(this.clock) ? SILVER_VS_BEAST : 1 + (SILVER_VS_BEAST - 1) / 2;
    else if (silver && (t.traits & T_UNDEAD)) m *= 1 + (SILVER_VS_BEAST - 1) / 2;
    return m;
  }

  /**
   * Treffer anwenden: Ausweichen, Block/Parade (Held, Schildträger), Rüstung, Elemente, Wechselwirkungen,
   * Rückstoß, Einfrieren beim Aufprall, Status. Rückgabe: was passiert ist.
   */
  hit(src: Actor, t: Actor, o: HitOpts): 'hit' | 'miss' | 'parry' | 'block' | 'reflect' | 'immune' {
    if (!t.alive || this.peaceful && t.team === 0) return 'miss';
    const fromA = Math.atan2(src.y - t.y, src.x - t.x);
    // Ausweichen (Unverwundbarkeit)
    if (t.iframes > 0) { if (!o.quiet) this.fx.push('dodge', t.x, t.y, 1.5, 0, 0, '#ffffff', 'miss', t.id); return 'miss'; }
    // Block/Parade des Helden
    if (t.kind === 'hero' && t.blockT >= 0 && src !== t) {
      const g = this.guardOf?.(t);
      if (g) {
        const magic = !!o.magic;
        const res = guardCheck(t.blockT, g.parry * DIFF[this.diff].parry, angDiff(fromA, t.face), g.arc, !!o.unblockable && !(magic && g.magic >= 1));
        if (res === 'parry') {
          this.stats.parries++;
          t.riposte = 2.2;
          if (src !== t && !o.proj) { src.stagger = Math.max(src.stagger, (src.traits & T_PARRYONLY) ? 2.2 : 1.3); src.state = 'stagger'; src.atk = null; src.act = null; src.kx -= Math.cos(fromA) * 2; src.ky -= Math.sin(fromA) * 2; }
          this.fx.push('parry', (t.x + src.x) / 2, (t.y + src.y) / 2, 1.2, fromA, 0, '#fff4c0', '', t.id, src.id);
          this.freeze = Math.max(this.freeze, 0.12);
          this.events.push({ type: 'parry', id: src.def?.id ?? '', n: 1, x: t.x, y: t.y });
          if (o.proj && (g.reflect || magic && g.magic >= 1)) { this.reflectProj(o.proj, t); return 'reflect'; }
          return 'parry';
        }
        if (res === 'block') {
          const red = magic ? Math.max(g.block * 0.5, g.magic) : g.block;
          const raw = o.base * (o.mult ?? 1);
          t.sta -= raw * 0.9 * g.staMul;
          this.stats.blocks++;
          this.fx.push('block', (t.x + src.x) / 2, (t.y + src.y) / 2, 1.1, fromA, 0, '#c8d0e0', '', t.id);
          if (o.proj && g.reflect && magic) { this.reflectProj(o.proj, t); return 'reflect'; }
          if (t.sta <= 0) {
            t.sta = 0; t.blockT = -1; t.stagger = 0.9; t.state = 'stagger';
            this.fx.push('guardbreak', t.x, t.y, 1.5, 0, 0, '#ff6040');
          } else if (red >= 0.99) { t.kx -= Math.cos(fromA) * 1.2; t.ky -= Math.sin(fromA) * 1.2; return 'block'; }
          o = { ...o, mult: (o.mult ?? 1) * (1 - red), knock: (o.knock ?? 0) * 0.3 };
        }
      }
    }
    // Schildträger: blockt vorne, außer schwere Hiebe/Schildstöße oder Parade-Schwäche
    if ((t.traits & T_GUARD) && t.free && !o.heavy && !o.bash && !o.magic && t.stagger <= 0 && angDiff(fromA, t.face) < 1.15) {
      this.fx.push('block', (t.x + src.x) / 2, (t.y + src.y) / 2, 1.1, fromA, 0, '#c8d0e0', 'foe', t.id);
      t.kx -= Math.cos(fromA) * 0.6; t.ky -= Math.sin(fromA) * 0.6;
      return 'block';
    }
    // Geblendet: Angriffe gehen oft daneben
    if (src.has('blind') && src !== t && !o.proj && this.rng.next() < BLIND_MISS) { if (!o.quiet) this.fx.push('dodge', t.x, t.y, 1.5, 0, 0, '#fff1b0', 'miss', t.id); return 'miss'; }
    // Nur nach Parade verwundbar
    let extra = 1;
    if ((t.traits & T_PARRYONLY) && t.stagger <= 0 && !t.has('freeze')) {
      extra = o.heavy || o.bash ? 0.35 : 0.12;
      if (!o.quiet) this.fx.push('immune', t.x, t.y, 1.6, 0, 0, '#a0a0b0', '', t.id);
    }
    // Ätherisch: Waffen ohne Magie kaum wirksam
    if ((t.traits & T_ETHEREAL) && !o.magic && !o.elem) extra *= 0.35;
    if (t.has('vulnerable')) extra *= 1.3;
    if (t.has('curse')) extra *= 1 + t.pow('curse');
    if (src.has('weaken')) extra *= 0.7;
    // Schwarm: jeder weitere Schwarm-Gegner in der Nähe macht stärker
    if (src.traits & T_SWARM) { let n = 0; for (const o2 of this.actors) if (o2 !== src && o2.alive && (o2.traits & T_SWARM) && Math.abs(o2.x - src.x) < SWARM_R && Math.abs(o2.y - src.y) < SWARM_R && ++n >= 3) break; extra *= 1 + SWARM_BONUS * n; }
    if (t.kind === 'hero' && t.has('stoneskin')) extra *= 1 - t.pow('stoneskin');
    if (t.kind === 'hero' && t.has('ward')) {
      // Eisschild schluckt Schaden
      const absorb = t.pow('ward') * t.hpMax;
      if (absorb > 0) { extra *= 0.6; t.stPow[SI.ward] = Math.max(0, t.stPow[SI.ward] - 0.05); }
    }
    if (src.def?.moon && src.team === 1) extra *= foeMoonMul(src.def.moon, this.clock);
    // von hinten: Bonus
    const back = angDiff(fromA, t.face) > 2.2;
    if (back && src.kind === 'hero') extra *= 1.25;
    const crit = o.crit ?? (src.riposte > 0 || this.rng.next() < (o.critChance ?? src.crit) || (back && src.kind === 'hero' && this.rng.next() < 0.3));
    if (src.riposte > 0 && src.kind === 'hero') src.riposte = 0;
    const em = this.elemMul(t, o.elem, !!o.silver);
    const heroSide = src.team === 0 && t.team === 1;
    const dmg = computeDamage({ base: o.base, mult: o.mult ?? 1, bonus: 0, crit, critMul: src.critMul, elemMul: em, armor: t.armor, diff: heroSide ? DIFF[this.diff].heroDmg : 1, extra });
    t.hp -= dmg;
    t.flash = 0.12;
    t.lastHitBy = src.id;
    if (src.kind === 'hero' || src.owner?.kind === 'hero' || src.team === 0 && src.kind !== 'foe') {
      this.stats.heroDmg += dmg;
      if (o.cat) this.stats.byCat[o.cat] = (this.stats.byCat[o.cat] ?? 0) + dmg;
    }
    if (t.kind === 'hero') { this.stats.heroTaken += dmg; this.events.push({ type: 'heroHit', id: src.def?.id ?? '', n: dmg, x: t.x, y: t.y }); }
    // Lebensentzug
    const drain = (o.drain ?? 0) + (src.has('drain') ? src.pow('drain') : 0);
    if (drain > 0 && src.alive) { const h = dmg * drain; src.hp = Math.min(src.hpMax, src.hp + h); }
    // Rückstoß, Taumeln
    const kb = (o.knock ?? 0) * (t.traits & T_BOSS ? 0.15 : t.traits & T_HEAVY ? 0.3 : 1) / Math.max(0.6, t.mass * 0.6);
    if (kb > 0) { const ka = o.ka ?? fromA + Math.PI; t.kx += Math.cos(ka) * kb * 6; t.ky += Math.sin(ka) * kb * 6; }
    if (o.stagger && !(t.traits & T_BOSS && o.stagger < 1)) { t.stagger = Math.max(t.stagger, o.stagger * (t.traits & T_BOSS ? 0.4 : t.traits & T_HEAVY ? 0.5 : 1)); if (t.stagger > 0.2) { t.atk = null; t.act = null; t.state = 'stagger'; } }
    else if (t.kind !== 'hero' && !(t.traits & T_BOSS) && dmg > t.hpMax * 0.12) { t.stagger = Math.max(t.stagger, 0.25); t.atk = null; t.state = 'stagger'; }
    if (t.kind === 'hero') { t.stagger = Math.max(t.stagger, o.heavy || dmg > t.hpMax * 0.2 ? 0.45 : 0.18); t.act = null; t.blockT = -1; }
    this.fx.push(crit ? 'crit' : 'hit', t.x, t.y, 1.2, fromA + Math.PI, dmg, o.elem || (o.magic ? 'magic' : ''), t.kind === 'hero' ? 'hero' : src.kind === 'hero' ? 'by' : '', t.id, src.id);
    if (o.hitstop && src.kind === 'hero') this.freeze = Math.max(this.freeze, o.hitstop * (crit ? 1.4 : 1));
    // Wechselwirkungen
    if (o.elem && !o.noReact) this.react(src, t, o.elem, o.base);
    if (o.status) this.applyStatus(t, o.status);
    // Schwere Treffer brechen die Deckung: kurz verwundbar
    if (o.heavy && t.alive && t.kind !== 'hero') this.applyStatus(t, { id: 'vulnerable', dur: HEAVY_VULN });
    if (o.elem === 'storm' && o.proj && o.proj.chain > 0) this.chain(src, t, o.proj);
    // Held-Rückruf (Meisterschaft, Verbundangriff)
    if (src.kind === 'hero') this.heroCtl?.onHit?.(o, dmg, t);
    if (t.hp <= 0) this.kill(t, src);
    return 'hit';
  }
  /** Schild-Werte des Helden (hero.ts setzt ihn) */
  guardOf: ((a: Actor) => { parry: number; block: number; arc: number; magic: number; reflect: boolean; staMul: number } | null) | null = null;

  private reflectProj(p: Proj, by: Actor): void {
    p.team = by.team; p.vx *= -1.2; p.vy *= -1.2; p.hit.length = 0; p.life = 2; p.reflected = true; p.owner = by;
    this.fx.push('reflect', p.x, p.y, p.z, 0, 0, '#a0d8ff', '', by.id);
  }
  private chain(src: Actor, from: Actor, p: Proj): void {
    let cur = from, n = p.chain;
    const seen = [from.id];
    while (n-- > 0) {
      let best: Actor | null = null, bd = 25;
      for (const a of this.actors) {
        if (!a.alive || a.team === src.team || a.kind === 'npc' || seen.includes(a.id)) continue;
        const d = (a.x - cur.x) ** 2 + (a.y - cur.y) ** 2;
        if (d < bd) { bd = d; best = a; }
      }
      if (!best) break;
      seen.push(best.id);
      this.fx.push('chain', cur.x, cur.y, 1, 0, 0, '#d9d2ff', '', cur.id, best.id);
      this.hit(src, best, { base: p.dmg * 0.7, mult: 1, elem: 'storm', knock: 0.2, status: { id: 'shock', dur: 2, pow: 0.2 }, magic: true, noReact: true, cat: p.cat });
      cur = best;
    }
  }
  private react(src: Actor, t: Actor, elem: Elem, base: number): void {
    for (const r of REACTIONS) {
      if (!r.hit.includes(elem)) continue;
      const on = r.on.find((s) => t.has(s));
      if (!on) continue;
      if (r.consume) for (const s of r.on) t.st[SI[s]] = 0;
      this.stats.reactions++;
      this.events.push({ type: 'reaction', id: r.id, n: 1, x: t.x, y: t.y });
      this.fx.push('react', t.x, t.y, 1, 0, r.radius, r.color, r.id, t.id);
      this.fx.push('shake', t.x, t.y, 0, 0, 0.35);
      this.near(t.x, t.y, r.radius, (b) => {
        if (b.team === src.team || b.kind === 'npc') return;
        this.hit(src, b, { base: base * r.mult, mult: 1, elem: r.elem, knock: 1, ka: Math.atan2(b.y - t.y, b.x - t.x), magic: true, noReact: true, cat: 'orb' });
      });
      if (r.spawn) this.addZone(r.spawn, t.x, t.y, src.team, base, src, 1, r.elem);
      break;
    }
  }

  /** Tod: Ereignisse, Erfahrung über events, Boss-Phasen bleiben in der KI */
  kill(a: Actor, by: Actor | null): void {
    if (!a.alive) return;
    a.alive = false; a.hp = 0; a.deadT = 0; a.state = 'dead'; a.act = null; a.atk = null;
    a.setAnim('die', 0.9, false);
    this.fx.push('die', a.x, a.y, 0, 0, a.def?.rank === 'boss' || a.def?.rank === 'final' ? 3 : 1, a.def?.color ?? '', a.def?.id ?? a.kind, a.id);
    if (a.kind === 'hero') { this.events.push({ type: 'heroDown', id: '', n: 0, x: a.x, y: a.y }); return; }
    if (a.team === 1 && a.kind === 'foe') {
      this.stats.kills++;
      this.events.push({ type: 'kill', id: a.def?.id ?? '', n: a.def?.xp ?? 0, x: a.x, y: a.y, a });
    }
    void by;
  }

  /** Alle Status-Namen (für Tests) */
  statusOf(a: Actor): StatusId[] { return STATUS_IDS.filter((_, i) => a.st[i] > 0); }}
