/**
 * Balance-Simulation ohne Browser: Ein Bot spielt mit der echten Spiellogik (src/core, src/data), ohne
 * Phaser und ohne DOM. Feste Saat, also gleiche Zahlen bei jedem Lauf.
 *
 * Ablauf:
 *  1. Kampagne je Profil (Normal): Der Bot kämpft jede Gegnergruppe, jeden Häscher und jeden Boss der
 *     Kapitel 1–3 und Morvath einmal, sammelt Erfahrung, Beute, Quest-Belohnungen, kauft Tränke und
 *     Ausrüstung, verteilt Attributpunkte. Daraus: Stufen-Kurve und Spielstände (Schnappschüsse) für
 *     jeden Abschnitt des Spiels.
 *  2. Szenarien: typische Gruppen je Kapitel, Häscher, Bosse, Morvath, je auf Geschichte, Normal,
 *     Albtraum und NG+ 1 (Held vom Spielende), mehrere Läufe mit eigener Saat.
 *  3. Übungspuppe: Dauer-Schaden je Kampfkunst bei gleicher Stufe, Ausrüstung und Meisterschaft.
 *
 * Aufruf: npm run sim -- [--runs 6] [--out docs/BALANCE.md] [--json datei.json] [--profiles klinge,rune]
 *         [--quick] (wenige Szenarien, zum Ausprobieren)
 * Läuft parallel über alle Kerne (Kindprozesse).
 */
import { spawn } from 'node:child_process';
import { cpus } from 'node:os';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { Actor, T_COUNTER, T_GUARD, T_PARRYONLY, T_UNDEAD } from '../src/core/actor';
import { AiBrain } from '../src/core/ai';
import { generate, type MapDef } from '../src/core/gen';
import type { Dir, Half } from '../src/core/gesture';
import { HeroCtl } from '../src/core/hero';
import { buy, count, equip, equipKeyFor, equipped, give, grant, isEquipped, isGear, itemPower, makeItem, rollLoot, sell, shopList, upgrade, upgradeInfo, usePotion, type EquipKey } from '../src/core/items';
import type { GameMap } from '../src/core/map';
import { angDiff } from '../src/core/math';
import { Mastery } from '../src/core/mastery';
import { Rng, hashStr } from '../src/core/rng';
import { fresh, type SaveData } from '../src/core/save';
import { derive, gainXp, spendPoint } from '../src/core/stats';
import type { Attr, Cat, Difficulty, Elem, ItemInst, StatKey } from '../src/core/types';
import { CATS, ELEMS } from '../src/core/types';
import { World } from '../src/core/world';
import { SUMMONS } from '../src/data/arsenal';
import { MASTERY_COST } from '../src/data/categories';
import { ELEMENTS, LIGHT_VS_UNDEAD } from '../src/data/elements';
import { FOES } from '../src/data/foes';
import { ITEMS, STARTER } from '../src/data/items';
import { CH_LVL, lootTableFor } from '../src/data/loot';
import { MAPS, QUESTS } from '../src/data/story';

// ================================================================================================
// Zufall: core/hero.ts nutzt an drei Stellen Math.random (Streuung, Statuschance). Für feste Saat
// ersetzt die Simulation es durch einen eigenen Rng, der je Kampf neu gesät wird.
let mathRng = new Rng(1);
Math.random = (): number => mathRng.next();

const STEP = 1 / 60;
/** Fehlersuche: trace = jeder Treffer, debug = Zustand des Helden alle 0,5 s und Hinweise (nur für Einzelläufe) */
export const SIM = { trace: false, debug: false };
/** Feste Tageszeit (Mittag): Mondphasen-Faktoren bleiben 1, damit Läufe vergleichbar sind */
const NOON = 300;

// ================================================================================================
// Profile: je eine Hauptkunst
export interface Profile {
  id: string; name: string;
  /** Hauptkategorie (für Meisterschaft und Schaden) */
  main: Cat;
  /** Verteilung der Attributpunkte */
  attr: Partial<Record<Attr, number>>;
  /** wichtigste Waffe (Ausrüstungs-Wertung) */
  weapon: 'blade' | 'rune' | 'ranged';
  caster: boolean;
  /** kann parieren/blocken (Klinge in der Hand) */
  parry: boolean;
}
export const PROFILES: Profile[] = [
  { id: 'klinge', name: 'Klingen + Schild', main: 'blade', attr: { str: 0.5, end: 0.4, dex: 0.1 }, weapon: 'blade', caster: false, parry: true },
  { id: 'rune', name: 'Runenwaffen', main: 'rune', attr: { wil: 0.45, str: 0.3, end: 0.25 }, weapon: 'rune', caster: true, parry: false },
  { id: 'fern', name: 'Fernwaffen', main: 'ranged', attr: { dex: 0.6, end: 0.4 }, weapon: 'ranged', caster: false, parry: false },
  { id: 'kugel', name: 'Magiekugeln', main: 'orb', attr: { wil: 0.65, end: 0.35 }, weapon: 'rune', caster: true, parry: false },
  { id: 'ruf', name: 'Beschwörungen', main: 'summon', attr: { wil: 0.6, end: 0.4 }, weapon: 'ranged', caster: true, parry: false },
  { id: 'misch', name: 'Gemischt', main: 'blade', attr: { str: 0.3, wil: 0.3, end: 0.3, dex: 0.1 }, weapon: 'blade', caster: true, parry: true },
];

// ================================================================================================
// Arena und Held (wie Session.enter, ohne Grafik)
const ARENA: MapDef = { id: 'sim_arena', name: ['Simulations-Arena', 'Simulation Arena'], ch: 1, kind: 'arena', layout: 'arena', w: 36, h: 36, theme: 'stone', music: 'none', light: 'outdoor', spawns: { start: [18, 25] }, exits: [] };
const CX = 18, CY = 18;
let arena: GameMap | null = null;

export interface FoeSpec { id: string; n: number; elite?: boolean; r?: number }
type FightKind = 'group' | 'mini' | 'boss' | 'final' | 'dummy';
export interface FightRes {
  win: boolean; timeout: boolean; t: number; hpLeft: number; potHp: number; potMp: number;
  hits: number; taken: number; parries: number; blocks: number; dodges: number;
  dmg: Record<string, number>; mxp: number; xp: number; gold: number; kills: number;
}

function makeElite(a: Actor): void {
  // wie Session.makeElite
  a.elite = true; a.hpMax = a.hp = Math.round(a.hpMax * 2.2); a.dmg *= 1.35; a.armor += 6; a.speed *= 1.08;
}

interface FightOpts {
  foes: FoeSpec[]; diff: Difficulty; ng: number; seed: number; limit: number; kind: FightKind;
  /** Übungspuppe: Rüstung, nur diese Kunst */
  dummyArmor?: number; dummyHp?: number; art?: string;
  /** Beute in den Spielstand übernehmen (Kampagne) */
  keepLoot?: boolean;
}

/** Ein Kampf in der Arena. Verändert den Spielstand (Tränke, Munition, Meisterschaft, ggf. Beute und Erfahrung). */
export function fight(s: SaveData, p: Profile, o: FightOpts): FightRes {
  mathRng = new Rng(o.seed ^ 0x2545f491);
  arena ??= generate(ARENA);
  const clock = { time: NOON };
  const w = new World(arena, o.seed, clock);
  w.foes = FOES; w.brain = new AiBrain(); w.diff = o.diff; w.ng = o.ng;
  const h = new Actor();
  h.kind = 'hero'; h.team = 0; h.set = 'hero'; h.name = 'Taren'; h.x = 18; h.y = 25; h.r = 0.38; h.mass = 2; h.face = -Math.PI / 2;
  w.hero = h; w.add(h);
  const mastery = new Mastery(s);
  const d = derive(s);
  const hc = new HeroCtl(w, h, d.stats, d.load, mastery);
  hc.cat = p.main;
  h.hp = h.hpMax; h.mp = h.mpMax; h.sta = h.staMax;
  // Gegner
  const mains: Actor[] = [];
  if (o.kind === 'dummy') {
    const a = w.spawn('dummy', 18, 22.2);
    // Leben wie der Boss des Kapitels (Brand und Gift rechnen in Prozent des Lebens), wird jeden Schritt aufgefüllt
    a.hpMax = a.hp = o.dummyHp ?? 3000; a.armor = o.dummyArmor ?? 0; a.aggro = true;
    mains.push(a);
  } else {
    o.foes.forEach((g, gi) => {
      const n = g.n, r = g.r ?? 1.5, gx = 18, gy = o.kind === 'group' ? 16 : 15;
      for (let i = 0; i < n; i++) {
        const a0 = (i / n) * Math.PI * 2 + gi, rr = n > 1 ? r * (0.4 + ((i * 7919) % 10) / 16) : 0;
        let fx = gx + Math.cos(a0) * rr, fy = gy + Math.sin(a0) * rr;
        if (!arena!.free(fx, fy, FOES[g.id].r)) { fx = gx; fy = gy; }
        const a = w.spawn(g.id, fx, fy);
        a.aggro = true;
        if (g.elite) makeElite(a);
        mains.push(a);
      }
    });
  }
  const bot = o.kind === 'dummy' ? new DummyBot(w, hc, s, o.art ?? p.main) : new Bot(w, hc, s, p, new Rng(o.seed * 7 + 3));
  const res: FightRes = { win: false, timeout: false, t: 0, hpLeft: 0, potHp: 0, potMp: 0, hits: 0, taken: 0, parries: 0, blocks: 0, dodges: 0, dmg: {}, mxp: 0, xp: 0, gold: 0, kills: 0 };
  // Schaden je Quelle mitschreiben (Kategorie der Aktion, Beschwörung, Zone, Brand/Gift)
  const origHit = w.hit.bind(w), origRaw = w.damageRaw.bind(w);
  const add = (k: string, v: number): void => { if (v > 0) res.dmg[k] = (res.dmg[k] ?? 0) + v; };
  w.hit = (src, t, ho) => {
    const before = t.hp;
    const r = origHit(src, t, ho);
    if (t.team === 1 && (src.team === 0)) {
      add(ho.cat || (src.kind === 'summon' ? 'summon' : src.kind === 'hero' ? 'zone' : 'ally'), before - Math.max(0, t.hp));
      if (SIM.trace) console.log(`${w.t.toFixed(2)} ${src.kind}/${ho.cat ?? ''} → ${t.def?.id} ${r} ${Math.round(before - Math.max(0, t.hp))} base=${ho.base?.toFixed(1)} mult=${(ho.mult ?? 1).toFixed(2)} elem=${ho.elem ?? ''} act=${src.act?.id ?? ''} magic=${!!ho.magic}`);
    } else if (SIM.trace && t.kind === 'hero') console.log(`${w.t.toFixed(2)} ${src.def?.id}/${src.atk?.id ?? (ho.proj ? 'proj' : '?')} ⇒ HERO ${r} ${Math.round(before - Math.max(0, t.hp))} hp=${Math.round(t.hp)}/${t.hpMax} act=${t.act?.id ?? ''} block=${t.blockT.toFixed(2)} hold=${hc.hold ?? ''}`);
    return r;
  };
  w.damageRaw = (a, dd, color, src) => { const before = a.hp; origRaw(a, dd, color, src); if (a.team === 1) add('dot', before - Math.max(0, a.hp)); };
  if (SIM.debug) { const op = w.fx.push.bind(w.fx); w.fx.push = ((...args: Parameters<typeof op>) => { if (args[0] === 'text') console.log(w.t.toFixed(2), 'TEXT', String(args[7] ?? args[8])); return op(...args); }) as typeof op; }
  const lootRng = new Rng(o.seed ^ 0x77aa);
  const ex = d.extra;
  const maxSteps = Math.round(o.limit / STEP);
  let steps = 0;
  for (; steps < maxSteps; steps++) {
    bot.tick();
    if (SIM.debug && steps % 30 === 0) console.log(w.t.toFixed(2), hc.cat, hc.hold ?? '-', h.act?.id ?? '-', 'mp', Math.round(h.mp), 'sta', Math.round(h.sta), 'hp', Math.round(h.hp), `@${h.x.toFixed(1)},${h.y.toFixed(1)}`);
    w.step();
    clock.time = NOON;
    if (o.kind === 'dummy') { const a = mains[0]; a.x = 18; a.y = 22.2; a.vx = a.vy = 0; a.hp = a.hpMax; }
    if (w.events.length) {
      for (const e of w.events.splice(0)) {
        if (e.type === 'kill' && e.a && e.a.team === 1) {
          res.kills++;
          const a = e.a, def = a.def!;
          const xp = Math.round(Math.round(e.n * (a.elite ? 2 : 1)) * (1 + (ex.xp ?? 0)));
          res.xp += xp;
          const drops = rollLoot(lootRng, def.loot ?? lootTableFor(def.rank, def.ch ?? s.story.ch, a.elite), Math.max(1, Math.min(3, def.ch ?? s.story.ch)), o.diff, o.ng, 0, s, { lvl: s.hero.lvl, pity: s.pity });
          for (const dr of drops) if (dr.kind === 'gold') { dr.n = Math.round(dr.n * (1 + (ex.gold ?? 0))); res.gold += dr.n; }
          if (o.keepLoot) { gainXp(s, xp); grant(s, drops); }
        } else if (e.type === 'heroHit') res.hits++;
      }
    }
    for (const c of CATS) { const n = hc.xp[c] ?? 0; if (n > 0) { hc.xp[c] = 0; res.mxp += n; mastery.addXp(c, n); } }
    if (!h.alive) break;
    if (mains.every((a) => !a.alive)) { res.win = o.kind !== 'dummy'; break; }
  }
  res.t = (steps + 1) * STEP;
  if (steps >= maxSteps) { res.timeout = o.kind !== 'dummy'; res.t = o.limit; }
  res.hpLeft = h.alive ? h.hp / h.hpMax : 0;
  res.potHp = bot.potHp; res.potMp = bot.potMp; res.dodges = bot.dodges;
  res.taken = w.stats.heroTaken; res.parries = w.stats.parries; res.blocks = w.stats.blocks;
  return res;
}

// ================================================================================================
// Bot: ein einfacher, aber vernünftiger Spieler
const dist = (a: Actor, b: Actor): number => Math.hypot(a.x - b.x, a.y - b.y);
const MELEE_KINDS = new Set(['melee', 'cone', 'charge', 'leap', 'nova']);
const AMMO_ELEM = new Set(['fire', 'frost', 'venom', 'thunder']);

interface Plan { react: boolean; lead: number; done: boolean; }
interface Threat { foe: Actor; kind: string; tti: number; impact: number; red: boolean; key: string; }

class BotBase {
  hold: { until: number; half: Half; dir: Dir | null; cross: boolean; after?: () => void } | null = null;
  lastSend = -1;
  potHp = 0; potMp = 0; dodges = 0;
  potT = 0;
  constructor(public w: World, public hc: HeroCtl, public s: SaveData) {}
  get h(): Actor { return this.w.hero; }
  free(): boolean {
    const a = this.h;
    if (!a.alive || a.stagger > 0 || a.has('freeze') || a.has('stagger')) return false;
    if (!a.act) return true;
    return a.actT / a.actDur >= (a.act.cancel ?? 1);
  }
  send(kind: 'tap' | 'swipe' | 'hold' | 'release' | 'half' | 'cancel', half: Half, dir: Dir | null = null): void {
    this.hc.gesture({ kind, dir, half, held: 0, t: this.w.t * 1000 });
    this.lastSend = this.w.t;
  }
  ready(): boolean { return this.free() && !this.hold && this.w.t - this.lastSend > 0.05; }
  startHold(half: Half, dur: number, dir: Dir | null = null, cross = false, after?: () => void): void {
    this.send('hold', half);
    this.hold = { until: this.w.t + dur, half, dir, cross, after };
  }
  /** nach dem Loslassen erst im nächsten Schritt ausführen (die Geste wird im Weltschritt verarbeitet) */
  later: (() => void) | null = null;
  tickHold(): boolean {
    if (this.later) { const f = this.later; this.later = null; f(); return true; }
    if (!this.hold) return false;
    if (this.w.t >= this.hold.until) {
      const hd = this.hold;
      if (hd.cross) this.send('half', hd.half === 'L' ? 'R' : 'L');
      this.send('release', hd.half, hd.dir);
      this.hold = null;
      this.later = hd.after ?? null;
    }
    return true;
  }
  select(c: Cat): void { if (this.hc.cat !== c) this.hc.selectCat(c); }
  /** Trank (wie Session.quaff) */
  quaff(kind: 'hp' | 'mp'): boolean {
    if (this.potT > this.w.t) return false;
    const ids = kind === 'hp' ? ['potion_big_hp', 'potion_hp', 'elixir'] : ['potion_mp', 'elixir'];
    const id = ids.find((x) => count(this.s, x) > 0);
    if (!id) return false;
    const u = usePotion(this.s, id);
    if (!u) return false;
    const h = this.h;
    if (u.hp) h.hp = Math.min(h.hpMax, h.hp + (u.hp <= 1 ? h.hpMax * u.hp : u.hp));
    if (u.mp) h.mp = Math.min(h.mpMax, h.mp + (u.mp <= 1 ? h.mpMax * u.mp : u.mp));
    if (u.sta) h.sta = Math.min(h.staMax, h.sta + (u.sta <= 1 ? h.staMax * u.sta : u.sta));
    this.potT = this.w.t + 0.8;
    if (kind === 'hp') this.potHp++; else this.potMp++;
    return true;
  }
  foes(): Actor[] { return this.w.actors.filter((a) => a.alive && a.team === 1 && a.kind !== 'npc'); }
  nearest(): Actor | null {
    let best: Actor | null = null, bd = 1e9;
    for (const a of this.w.actors) { if (!a.alive || a.team !== 1 || a.kind === 'npc') continue; const d = dist(a, this.h); if (d < bd) { bd = d; best = a; } }
    return best;
  }
  move(x: number, y: number): void { const l = Math.hypot(x, y); if (l < 1e-6) { this.hc.mx = this.hc.my = 0; return; } this.hc.mx = x / l; this.hc.my = y / l; }
  stop(): void { this.hc.mx = this.hc.my = 0; }
  toward(t: Actor): void { this.move(t.x - this.h.x, t.y - this.h.y); }
  /** Abstand halten (lo..hi), dabei seitlich kreisen und von der Arenawand weg */
  closeSince = -1;
  kite(t: Actor, lo: number, hi: number, side: number): boolean {
    const h = this.h, dx = h.x - t.x, dy = h.y - t.y, d = Math.hypot(dx, dy) || 1;
    if (d > hi) { this.closeSince = -1; this.toward(t); return true; }
    if (d >= lo) { this.closeSince = -1; this.stop(); return false; }
    // Abstand lässt sich nicht halten (schneller Gegner): nach 1,2 s stehen bleiben und trotzdem angreifen
    if (this.closeSince < 0) this.closeSince = this.w.t;
    if (this.w.t - this.closeSince > 1.2) { this.stop(); if (this.w.t - this.closeSince > 2.4) this.closeSince = this.w.t; return false; }
    let mx = dx / d + (-dy / d) * 0.7 * side, my = dy / d + (dx / d) * 0.7 * side;
    const cx = CX - h.x, cy = CY - h.y, dc = Math.hypot(cx, cy);
    if (dc > 9) { mx += (cx / dc) * (dc - 9) * 0.6; my += (cy / dc) * (dc - 9) * 0.6; }
    this.move(mx, my);
    return true;
  }
  facing(t: Actor, tol = 0.35): boolean { return angDiff(this.h.face, Math.atan2(t.y - this.h.y, t.x - this.h.x)) < tol; }
  /** Beste Elementwahl gegen die anwesenden Gegner */
  bestElem(list: readonly Elem[]): Elem {
    let best = list[0], bv = -1;
    for (const e of list) {
      let v = 0, n = 0;
      for (const f of this.foes()) { let m = f.def?.elem?.[e] ?? 1; if (e === 'light' && (f.traits & T_UNDEAD)) m *= LIGHT_VS_UNDEAD; v += m * f.hp; n += f.hp; }
      const avg = n ? v / n : 1;
      if (avg > bv + 0.01) { bv = avg; best = e; }
    }
    return best;
  }
}

/** Kampf-Bot je Profil */
class Bot extends BotBase {
  /** ein Entschluss je Gegner-Angriff: reagieren ja/nein und mit welchem Vorlauf */
  plans = new Map<number, { atk: object; at: number; plan: Plan }>();
  strafeUntil = 0; strafeX = 0; strafeY = 0;
  blockUntil = 0;
  rest = false;
  side = 1; sideT = 0;
  pattern = 0;
  seq: { half: Half; kind: 'tap' | 'swipe' | 'hold'; dir: Dir | null; dur?: number }[] = [];
  nextImpact = 99;
  lastDef = -9;
  /** Anteil erkannter Angriffe (ein durchschnittlich geübter Spieler) */
  skill = 0.75;
  constructor(w: World, hc: HeroCtl, s: SaveData, public p: Profile, public rng: Rng) {
    super(w, hc, s);
    // Element der Kugeln nach Schwäche der Gegner (wie ein Spieler, der den Kodex kennt)
    if (p.main === 'orb' || p.id === 'misch') hc.load.orb = this.bestElem(hc.load.orbs);
  }

  /** Der nächste angekündigte Gegner-Angriff (Actor.atk, atkPhase 0) auf den Helden */
  threat(): Threat | null {
    const h = this.h;
    let best: Threat | null = null;
    for (const f of this.w.actors) {
      if (!f.alive || f.team !== 1 || !f.atk || f.atkPhase !== 0) continue;
      if (f.target && f.target !== h) continue;
      const k = f.atk, d = dist(f, h), gap = d - f.r - h.r;
      let rel = false, travel = 0;
      switch (k.kind) {
        case 'melee': rel = gap <= (k.reach ?? 1.6) + 1.2; break;
        case 'cone': rel = gap <= (k.reach ?? 2.6) + 1.2; break;
        case 'charge': rel = gap <= (k.max ?? 8) + 1.5; travel = Math.max(0, gap - 0.5) / ((k.max ?? 8) / Math.max(0.1, k.act)); break;
        case 'leap': rel = gap <= (k.max ?? 7) + 1; break;
        case 'nova': rel = gap <= (k.radius ?? 2.5) + 1; break;
        case 'shot': case 'cast': rel = d <= 14; travel = Math.max(0, gap) / (k.proj?.speed ?? 12); break;
        case 'beam': rel = d <= (k.reach ?? 9) + 1; break;
        case 'rain': rel = d <= 13; travel = 0.6; break;
        default: rel = false;
      }
      if (!rel) continue;
      const sp = f.has('chill') ? 1 - f.pow('chill') * 0.6 : 1;
      const tti = Math.max(0, k.tell - f.atkT) / sp;
      const th: Threat = { foe: f, kind: k.kind, tti, impact: tti + travel, red: !!k.unblockable, key: '' };
      if (!best || th.impact < best.impact) best = th;
    }
    return best;
  }
  planFor(th: Threat): Plan {
    const f = th.foe, cur = this.plans.get(f.id);
    if (cur && cur.atk === f.atk && f.atkT >= cur.at) { cur.at = f.atkT; return cur.plan; }
    const parry = !th.red && this.p.parry && MELEE_KINDS.has(th.kind);
    // Parade: Tippen 0,03–0,30 s vor dem Treffer (das Fenster hängt am Schild und an der Schwierigkeit).
    // Ausweichen: Rolle 0–0,3 s vorher (unverwundbar etwa 0,02–0,25 s nach Beginn).
    const plan: Plan = { react: this.rng.chance(this.skill), lead: parry ? this.rng.range(0.03, 0.3) : this.rng.range(0.0, 0.3), done: false };
    this.plans.set(f.id, { atk: f.atk!, at: f.atkT, plan });
    return plan;
  }

  tick(): void {
    const h = this.h, w = this.w;
    if (!h.alive) return;
    // Heiltrank unter 35 %, Manatrank bei leerem Mana
    if (h.hp < h.hpMax * 0.35) this.quaff('hp');
    if (this.p.caster && h.mp < h.mpMax * 0.15 && h.hp > h.hpMax * 0.5) this.quaff('mp');
    const t = this.target();
    if (!t) { this.stop(); return; }
    this.hc.aim = { x: t.x, y: t.y };
    // Abwehr zuerst (auch während des Haltens)
    const th = this.threat();
    this.nextImpact = th ? th.impact : 99;
    if (th && this.defend(th)) return;
    if (this.tickHold()) return;
    // Ausdauer: bei leerem Atem kurz verschnaufen
    if (h.sta < 10) this.rest = true;
    if (this.rest && h.sta >= h.staMax * 0.45) this.rest = false;
    if (w.t > this.sideT) { this.side = this.rng.chance(0.5) ? 1 : -1; this.sideT = w.t + this.rng.range(1.5, 3.5); }
    if (w.t < this.strafeUntil) { this.move(this.strafeX, this.strafeY); return; }
    if (w.t < this.blockUntil) { this.stop(); return; }
    if (this.hc.hold === 'block' && !this.hold) this.send('release', 'L');
    // Kombo-Folge abarbeiten
    if (this.seq.length) {
      if (this.ready()) { const g = this.seq.shift()!; if (g.kind === 'hold') this.startHold(g.half, g.dur ?? 0.5); else this.send(g.kind, g.half, g.dir); }
      return;
    }
    switch (this.p.id) {
      case 'klinge': return this.melee(t);
      case 'misch': return this.mixed(t);
      case 'rune': return this.rune(t);
      case 'fern': return this.ranged(t);
      case 'kugel': return this.orb(t);
      case 'ruf': return this.summoner(t);
    }
  }

  /**
   * Ziel: der nächste Gegner. Steht ein Boss oder Häscher im Kampf, bleibt der Bot auf ihm, solange kein
   * gewöhnlicher Gegner direkt neben ihm steht (ätherische Helfer ohne Magie ignoriert er).
   */
  target(): Actor | null {
    const h = this.h, n = this.nearest();
    if (!n) return null;
    const big = this.foes().find((f) => f.def && (f.def.rank === 'boss' || f.def.rank === 'mini' || f.def.rank === 'final'));
    if (!big || n === big) return n;
    const magic = this.p.caster;
    if (dist(n, h) < 2.0 && !(n.ghost && !magic)) return n;
    return big;
  }

  /** Abwehr: Parade, Block, Ausweichen, Seitschritt. true = dieser Schritt ist verbraucht */
  defend(th: Threat): boolean {
    const h = this.h, w = this.w, f = th.foe;
    const pl = this.planFor(th);
    if (!pl.react || pl.done) return false;
    // Fußvolk: höchstens eine Abwehr je Sekunde, sonst kommt man im Gedränge nie zum Angriff
    const small = f.def?.rank === 'minion' || f.def?.rank === 'elite' || f.kind === 'summon';
    if (small && w.t - this.lastDef < 1.0) return false;
    const melee = MELEE_KINDS.has(th.kind);
    if (th.impact > pl.lead) {
      // kurz vor dem Treffer keine neue Aktion beginnen, Angreifer anschauen
      if (melee && th.impact < pl.lead + 0.45) { if (!this.hold) { this.hc.aim = { x: f.x, y: f.y }; this.stop(); } return !this.hold; }
      if ((th.kind === 'shot' || th.kind === 'cast') && this.p.parry && !th.red && th.impact < 0.6 && !this.hold && this.free()) {
        // Schild hoch gegen Geschosse
        this.hc.aim = { x: f.x, y: f.y };
        this.select('blade'); this.send('hold', 'L'); this.blockUntil = w.t + th.impact + 0.35; pl.done = true; return true;
      }
      return false;
    }
    pl.done = true;
    this.lastDef = w.t;
    this.hc.aim = { x: f.x, y: f.y };
    if (melee && !th.red && this.p.parry) {
      // Parade: Tippen links mit Klinge oder Schild (bricht ein Aufladen ab)
      if (!this.free()) return false;
      if (this.hc.cat !== 'blade' && this.hc.cat !== 'shield') this.select('blade');
      if (this.hold || this.hc.hold) { this.send('cancel', this.hold?.half ?? 'L'); this.hold = null; }
      this.seq.length = 0;
      this.send('tap', 'L');
      return true;
    }
    if (melee) { this.dodge(); return true; }
    if (th.kind === 'shot' || th.kind === 'cast' || th.kind === 'beam') {
      if (this.p.parry && !th.red && th.kind !== 'beam') return false;
      // Seitschritt aus der Schusslinie
      const a = Math.atan2(h.y - f.y, h.x - f.x) + (Math.PI / 2) * this.side;
      this.strafeX = Math.cos(a); this.strafeY = Math.sin(a);
      this.strafeUntil = w.t + (th.kind === 'beam' ? (f.atk?.act ?? 1) + 0.3 : 0.6);
      if (this.hold) { this.send('cancel', this.hold.half); this.hold = null; }
      if (th.red && th.kind !== 'beam') this.dodge();
      return true;
    }
    if (th.kind === 'rain') {
      const dx = h.x - (f.atkX || f.x), dy = h.y - (f.atkY || f.y), l = Math.hypot(dx, dy) || 1;
      this.strafeX = dx / l; this.strafeY = dy / l; this.strafeUntil = w.t + 1.4;
      if (this.hold) { this.send('cancel', this.hold.half); this.hold = null; }
      return true;
    }
    return false;
  }
  dodge(): void {
    if (!this.free() || this.h.sta < 8) return;
    if (this.hold) { this.send('cancel', this.hold.half); this.hold = null; }
    this.seq.length = 0;
    this.dodges++;
    const side: Dir = this.side > 0 ? 'R' : 'L';
    if (this.hc.cat === 'blade' || this.hc.cat === 'shield' || this.hc.cat === 'ranged' || this.hc.cat === 'ammo') this.send('swipe', 'L', side);
    else if (this.hc.cat === 'orb' && this.h.mp >= ELEMENTS[this.hc.load.orb].self[0].mp) this.send('swipe', 'R', side);
    else this.hc.doAction('dodge', null, { tap: true });
  }

  // --------------------------------------------------------------------------------------------
  /** Nahkampf mit Klinge (und Schild) */
  melee(t: Actor): void {
    const h = this.h;
    const gap = dist(t, h) - t.r - h.r;
    if (gap > 1.0) { this.toward(t); return; }
    this.stop();
    if (this.rest || !this.ready() || !this.facing(t)) return;
    this.select('blade');
    const ml = this.s.mastery.blade.lvl;
    const near = this.foes().filter((f) => dist(f, h) < 2.6).length;
    const guarded = (t.traits & T_GUARD) && t.stagger <= 0 && angDiff(t.face, Math.atan2(h.y - t.y, h.x - t.x)) < 1.15;
    const opening = t.stagger > 0.3 || h.riposte > 0 || (t.atkPhase === 2 && this.rng.chance(0.3));
    if ((t.traits & T_PARRYONLY) && t.stagger <= 0 && !t.has('freeze')) { if (this.rng.chance(0.3) && h.sta > 30) this.startHold('R', this.rng.range(0.5, 1.0)); return; }
    if (guarded && this.nextImpact > 1.2) {
      if (this.s.unlocked.shields.length && this.hc.load.shield && this.rng.chance(0.5)) { this.select('shield'); this.send('tap', 'R'); return; }
      this.startHold('R', this.rng.range(0.5, 1.0)); return;
    }
    if (opening && h.sta > 25 && this.nextImpact > 1.3) {
      // Hinrichtung (L, R, Halten) ab Meisterschaft 7
      if (ml >= 7 && this.rng.chance(0.4)) { this.seq = [{ half: 'R', kind: 'swipe', dir: 'L' }, { half: 'R', kind: 'swipe', dir: 'R' }, { half: 'R', kind: 'hold', dir: null, dur: 0.3 }]; return; }
      this.startHold('R', this.rng.range(0.55, 1.1)); return;
    }
    if (near >= 3) { if (ml >= 3) this.seq = [{ half: 'R', kind: 'swipe', dir: 'D' }, { half: 'R', kind: 'swipe', dir: 'D' }]; else this.send('swipe', 'R', 'D'); return; }
    this.pattern++;
    if (ml >= 2 && this.pattern % 5 === 0) { this.seq = [{ half: 'R', kind: 'swipe', dir: 'U' }, { half: 'R', kind: 'swipe', dir: 'L' }, { half: 'R', kind: 'swipe', dir: 'R' }]; return; }
    const k = this.pattern % 4;
    if (k === 3) this.send('swipe', 'R', this.side > 0 ? 'R' : 'L');
    else if (k === 2) this.send('swipe', 'R', 'U');
    else this.send('tap', 'R');
  }

  /** Gemischt: Klinge nah, Kugel auf Abstand, Knochenwächter zu Beginn */
  mixed(t: Actor): void {
    const h = this.h, d = dist(t, h);
    if (this.summonNeeded() && h.mp >= 28 && this.ready()) { this.select('summon'); this.hc.load.summon = 'boneguard'; this.startHold('L', 0.3, 'U', false, () => this.select('blade')); return; }
    const orbCost = ELEMENTS[this.hc.load.orb].fire[1].mp * (1 - this.s.mastery.orb.lvl * MASTERY_COST);
    if (d > 4.5 && h.mp >= orbCost + 10 && this.ready() && this.facing(t)) { this.stop(); this.select('orb'); this.startHold('L', 0.7, null, false, () => this.select('blade')); return; }
    this.melee(t);
  }
  summonNeeded(): boolean {
    return !this.w.actors.some((a) => a.alive && a.kind === 'summon' && a.owner === this.h && a.def?.id !== 'sum_mirror');
  }

  /** Runenwaffe: Waffenzauber, Nahkampf, Verbundangriff, Runenbolzen, Ausbruch */
  rune(t: Actor): void {
    const h = this.h, hc = this.hc;
    const d = dist(t, h), gap = d - t.r - h.r;
    this.select('rune');
    if (!hc.enchant && h.mp >= 14 && this.ready()) {
      const en = hc.load.enchants, e = this.bestElem(en);
      this.send('swipe', 'L', (['U', 'L', 'R', 'D'] as Dir[])[en.indexOf(e)]); return;
    }
    const cm = 1 - this.s.mastery.rune.lvl * MASTERY_COST;
    if (gap > 3.2 && h.mp >= 6 * cm + 4) {
      if (!this.facing(t)) { this.stop(); return; }
      this.stop(); if (this.ready()) this.startHold('R', 0.3); return;
    }
    if (gap > 1.1) { this.toward(t); return; }
    this.stop();
    if (this.rest || !this.ready() || !this.facing(t)) return;
    // Verbundangriff: Runenbolzen direkt nach einem Treffer
    if (this.w.t - hc.lastHitT < 0.15 && h.mp >= 10 * cm) { this.startHold('R', 0.2); return; }
    const near = this.foes().filter((f) => dist(f, h) < 3.2).length;
    if (near >= 2 && h.mp >= 8 * cm + 10 && this.rng.chance(0.3)) { this.startHold('L', 0.25); return; }
    if (this.s.mastery.rune.lvl >= 3 && h.mp >= 14 * cm + 10 && this.rng.chance(0.15)) { this.seq = [{ half: 'R', kind: 'swipe', dir: 'U' }, { half: 'R', kind: 'tap', dir: null }, { half: 'R', kind: 'swipe', dir: 'U' }]; return; }
    this.pattern++;
    if (this.pattern % 3 === 2) this.send('swipe', 'R', 'U'); else this.send('tap', 'R');
  }

  /** Fernwaffe: Abstand halten, Zielschüsse, gespannte Schüsse, Salven mit Sonderpfeilen */
  ranged(t: Actor): void {
    const h = this.h, d = dist(t, h);
    if (this.special(t)) return;
    if (this.kite(t, 4.5, 9, this.side)) {
      // im Laufen gelegentlich aus der Rolle schießen, wenn ein Gegner sehr nah ist
      if (d < 2.5 && this.ready() && h.sta > 20) { this.select('ranged'); this.send('swipe', 'L', this.side > 0 ? 'R' : 'L'); }
      return;
    }
    if (this.rest || !this.ready() || !this.facing(t, 0.25)) return;
    const near = this.foes().filter((f) => dist(f, t) < 3).length;
    const ammo = this.hc.load.ammoCount[this.hc.load.ammo] ?? 0;
    if (near >= 2 && ammo >= 3 && this.rng.chance(0.3)) { this.select('ammo'); this.startHold('R', 0.6, null, false, () => this.select('ranged')); return; }
    this.select('ranged');
    if (this.s.mastery.ranged.lvl >= 4 && this.rng.chance(0.12)) { this.seq = [{ half: 'R', kind: 'swipe', dir: 'U' }, { half: 'R', kind: 'swipe', dir: 'U' }]; return; }
    if (d > 6.5 && this.rng.chance(0.3)) { this.startHold('R', this.rng.range(0.7, 1.1)); return; }
    this.send('tap', 'R');
  }

  /**
   * Gegner, gegen die Pfeile nicht wirken: Schildträger von vorn und Duellanten (nur nach Parade verwundbar)
   * mit der Klinge (schwere Hiebe, Schildstoß); Ätherische mit Element-Pfeilen.
   */
  special(t: Actor): boolean {
    const h = this.h;
    const guarded = (t.traits & T_GUARD) && t.stagger <= 0 && angDiff(t.face, Math.atan2(h.y - t.y, h.x - t.x)) < 1.15;
    const parryOnly = (t.traits & T_PARRYONLY) && t.stagger <= 0 && !t.has('freeze');
    if (guarded || parryOnly) { this.melee(t); return true; }
    if (t.ghost && (this.hc.load.ammoCount[this.hc.load.ammo] ?? 0) > 0 && AMMO_ELEM.has(this.hc.load.ammo)) {
      if (this.kite(t, 4.5, 8.5, this.side)) return true;
      if (this.rest || !this.ready() || !this.facing(t, 0.25)) return true;
      this.select('ammo'); this.send('tap', 'R'); return true;
    }
    return false;
  }

  /** Magiekugeln: Abstand halten, Kugeln aufladen, Stärkung */
  orb(t: Actor): void {
    const h = this.h, d = dist(t, h), hc = this.hc;
    const e0 = ELEMENTS[hc.load.orb];
    if (h.mp < e0.fire[0].mp && count(this.s, 'potion_mp') + count(this.s, 'elixir') === 0) { this.rune(t); return; }
    this.select('orb');
    if (this.kite(t, 4.5, 8.5, this.side)) return;
    if (!this.ready() || !this.facing(t, 0.25)) return;
    const e = ELEMENTS[hc.load.orb], cm = 1 - this.s.mastery.orb.lvl * MASTERY_COST;
    const c1 = e.fire[0].mp * cm, c2 = e.fire[1].mp * cm, c3 = e.fire[2].mp * cm;
    const near = this.foes().filter((f) => dist(f, t) < 3).length;
    // Gegenzauber: erst eine billige Kugel als Köder, die großen erst während der Abklingzeit
    if ((t.traits & T_COUNTER) && (t.cds.counter ?? 0) <= 0.4) { if (h.mp >= c1) this.send('tap', 'L'); else this.rune(t); return; }
    if (near >= 3 && h.mp >= c3 + 10) { this.startHold('L', 1.45); return; }
    if (h.mp >= c2 + 15 && (d > 5.5 || near >= 2) && this.rng.chance(0.5)) { this.startHold('L', 0.7); return; }
    if (h.mp >= h.mpMax * 0.8 && hc.load.orb === 'fire' && !h.has('haste')) { this.send('tap', 'R'); return; }
    if (h.mp >= c1) { this.send('tap', 'L'); return; }
    // kein Mana und kein Trank mehr: mit der Runenwaffe weiter
    if (!this.quaff('mp')) this.rune(t);
  }

  /** Beschwörungen: Knochenwächter halten, Zonen auf Gruppen, sonst Bogen auf Abstand */
  summoner(t: Actor): void {
    const h = this.h, hc = this.hc, d = dist(t, h);
    const cm = 1 - this.s.mastery.summon.lvl * MASTERY_COST;
    const U = this.s.unlocked.summons;
    if (this.summonNeeded() && this.ready()) {
      const strong = SUMMONS.boneguard.mp * 1.4 * cm, weak = SUMMONS.boneguard.mp * cm;
      if (h.mp >= strong) { this.stop(); this.select('summon'); hc.load.summon = 'boneguard'; this.startHold('L', 0.3, 'U'); return; }
      if (h.mp >= weak) { this.stop(); this.select('summon'); hc.load.summon = 'boneguard'; this.send('swipe', 'L', 'U'); return; }
    }
    const near = this.foes().filter((f) => dist(f, t) < 2.6).length;
    const zone = U.includes('gravehand') && near >= 1 && t.def?.rank !== 'minion' ? 'gravehand' : U.includes('thorns') && near >= 2 ? 'thorns' : U.includes('ward') && near >= 2 ? 'ward' : '';
    if (zone && d > 2 && d < 5 && h.mp >= SUMMONS[zone].mp * cm + 20 && this.ready() && this.facing(t) && this.rng.chance(0.4)) {
      this.stop(); this.select('summon'); hc.load.summon = zone; this.send('swipe', 'L', 'U'); return;
    }
    if (this.special(t)) return;
    if (this.kite(t, 4.5, 8.5, this.side)) return;
    if (this.rest || !this.ready() || !this.facing(t, 0.25)) return;
    this.select('ranged');
    this.send('tap', 'R');
  }
}

/** Übungspuppe: reine Ausgabe einer Kunst, ohne Abwehr und ohne Tränke */
class DummyBot extends BotBase {
  n = 0; zoneT = 0;
  constructor(w: World, hc: HeroCtl, s: SaveData, public art: string) { super(w, hc, s); }
  tick(): void {
    const h = this.h, hc = this.hc, t = this.nearest();
    if (!t || this.tickHold()) return;
    hc.aim = { x: t.x, y: t.y };
    const d = dist(t, h);
    const melee = this.art === 'blade' || this.art === 'shield' || this.art === 'rune' || this.art === 'form';
    if (melee && d - t.r - h.r > 1.0) { this.toward(t); return; }
    if (!melee && d < 5) { this.move(h.x - t.x, h.y - t.y); return; }
    this.stop();
    if (!this.ready() || !this.facing(t, 0.25)) return;
    if (h.sta < 10 && this.art !== 'orb' && this.art !== 'summon') return;
    this.n++;
    const ml = (c: Cat): number => this.s.mastery[c].lvl;
    switch (this.art) {
      case 'blade':
        this.select('blade');
        if (this.n % 6 === 0) { this.startHold('R', 0.8); return; }
        if (ml('blade') >= 2 && this.n % 6 === 3) { this.send('swipe', 'R', 'U'); this.queue = ['L', 'R']; return; }
        this.send(this.n % 3 === 2 ? 'swipe' : 'tap', 'R', this.n % 3 === 2 ? 'U' : null); return;
      case 'shield':
        this.select('shield');
        if (this.n % 4 === 0) { this.startHold('R', 0.6); return; }
        this.send(this.n % 2 ? 'tap' : 'swipe', 'R', this.n % 2 ? null : 'U'); return;
      case 'rune':
        this.select('rune');
        if (!hc.enchant && h.mp >= 14) { this.send('swipe', 'L', 'U'); return; }
        if (this.w.t - hc.lastHitT < 0.15 && h.mp >= 12) { this.startHold('R', 0.2); return; }
        this.send(this.n % 3 === 2 ? 'swipe' : 'tap', 'R', this.n % 3 === 2 ? 'U' : null); return;
      case 'ranged':
        this.select('ranged');
        if (ml('ranged') >= 4 && this.n % 8 === 0) { this.send('swipe', 'R', 'U'); this.queue = ['U']; return; }
        this.send('tap', 'R'); return;
      case 'ammo':
        this.select('ammo');
        if (this.n % 4 === 0) { this.startHold('R', 0.7); return; }
        this.send('tap', 'R'); return;
      case 'orb': {
        this.select('orb');
        const e = ELEMENTS[hc.load.orb], cm = 1 - ml('orb') * MASTERY_COST;
        if (h.mp >= e.fire[1].mp * cm + 30) { this.startHold('L', 0.7); return; }
        if (h.mp >= e.fire[0].mp * cm) this.send('tap', 'L');
        return;
      }
      case 'summon': {
        this.select('summon');
        // Knochenwächter halten, dazu die stärkste freigeschaltete Zone, sobald Mana da ist
        const cm = 1 - ml('summon') * MASTERY_COST;
        const alive = this.w.actors.some((a) => a.alive && a.kind === 'summon' && a.owner === h && a.def?.id === 'sum_boneguard');
        if (!alive && h.mp >= SUMMONS.boneguard.mp * 1.4 * cm) { hc.load.summon = 'boneguard'; this.startHold('L', 0.3, 'U'); return; }
        const U = this.s.unlocked.summons;
        const zone = ['gravehand', 'thorns'].find((z) => U.includes(z));
        if (zone && h.mp >= SUMMONS[zone].mp * cm + SUMMONS.boneguard.mp * 1.4 * cm && this.w.t > this.zoneT) { hc.load.summon = zone; this.send('swipe', 'L', 'U'); this.zoneT = this.w.t + SUMMONS[zone].dur; }
        return;
      }
      case 'form':
        if (!hc.transformed) { if (h.mp >= 20) hc.selectCat('form'); return; }
        if (this.n % 5 === 0) { this.startHold('R', 0.7); return; }
        this.send(this.n % 2 ? 'tap' : 'swipe', 'R', this.n % 2 ? null : 'U'); return;
    }
  }
  queue: Dir[] = [];
  override ready(): boolean {
    if (this.queue.length && this.free() && !this.hold && this.w.t - this.lastSend > 0.05) { this.send('swipe', 'R', this.queue.shift()!); return false; }
    return super.ready();
  }
}

// ================================================================================================
// Kampagne: Stufen-Kurve, Ausrüstung, Schnappschüsse
const LAST_MAIN: Record<number, string[]> = { 1: ['mq_bellmother'], 2: ['m2_shepherd'], 3: ['m3_bride', 'm4_throne'] };
/** Belohnungen aus Gesprächen (nicht in Quests): fast jeder Spieler bekommt sie */
const DIALOG_EXTRA: Record<number, string[]> = { 1: ['unlock:orb:ice', 'unlock:orb:light', 'unlock:summon:wisp', 'give:art_tidebreaker', 'give:art_sister_ring'], 2: [], 3: ['give:art_ilyra_locket'] };
const SHOPS_CH: Record<number, string[]> = { 1: ['shop_grauhafen', 'shop_moor'], 2: ['shop_hohenast', 'shop_still'], 3: ['shop_lichtwacht'] };
const POTS: Record<number, { hp: number; big: number; mp: number }> = { 1: { hp: 5, big: 0, mp: 3 }, 2: { hp: 4, big: 3, mp: 4 }, 3: { hp: 4, big: 5, mp: 5 } };
const LIMIT: Record<Exclude<FightKind, 'dummy'>, number> = { group: 180, mini: 420, boss: 600, final: 900 };

interface GroupDef { map: string; ch: number; foes: FoeSpec[]; xp: number; label: string; kind: 'group' | 'mini' | 'boss' | 'final'; }
/** Alle Kämpfe eines Kapitels aus den Karten (MAPS foes) */
export function chapterFights(ch: number): GroupDef[] {
  const out: GroupDef[] = [];
  for (const m of Object.values(MAPS)) {
    if (m.ch !== ch || (m.kind !== 'wild' && m.kind !== 'dungeon' && m.kind !== 'arena')) continue;
    for (const g of m.foes ?? []) {
      const f = FOES[g.id]; if (!f) continue;
      const kind = f.rank === 'final' ? 'final' : f.rank === 'boss' ? 'boss' : f.rank === 'mini' ? 'mini' : 'group';
      const n = g.n ?? 1;
      out.push({ map: m.id, ch, foes: [{ id: g.id, n, elite: g.elite, r: g.r }], xp: f.xp * n * (g.elite ? 2 : 1), label: `${g.id} ×${n}${g.elite ? ' (Elite)' : ''}`, kind });
    }
  }
  return out;
}

function questEffects(q: (typeof QUESTS)[string]): { xp?: number; gold?: number; give?: string; n?: number; unlock?: string }[] {
  const out: { xp?: number; gold?: number; give?: string; n?: number; unlock?: string }[] = [];
  for (const st of q.stages ?? []) for (const e of (st as { fx?: unknown[] }).fx ?? []) out.push(e as never);
  for (const e of (q as { reward?: unknown[] }).reward ?? []) out.push(e as never);
  return out;
}
function unlock(s: SaveData, u: string): void {
  const [k, id] = u.split(':');
  const L = s.unlocked;
  const list = k === 'form' ? L.forms : k === 'summon' ? L.summons : k === 'orb' ? (L.orbs as string[]) : k === 'ammo' ? L.ammo : k === 'shield' ? L.shields : null;
  if (!list || list.includes(id)) return;
  list.push(id);
  if (k === 'ammo') s.ammo[id] = (s.ammo[id] ?? 0) + 15;
}
function applyQuest(s: SaveData, qid: string, rng: Rng): number {
  const q = QUESTS[qid]; if (!q) return 0;
  let xp = 0;
  for (const e of questEffects(q)) {
    if (e.xp) { const n = Math.round(e.xp * (1 + (derive(s).extra.xp ?? 0))); gainXp(s, n); xp += n; }
    if (e.gold) s.gold = Math.max(0, s.gold + e.gold);
    if (e.give && ITEMS[e.give] && ITEMS[e.give].slot !== 'key') give(s, e.give, e.n ?? 1, rng, Math.max(1, s.hero.lvl));
    if (e.unlock) unlock(s, e.unlock);
  }
  return xp;
}

function statScore(st: Partial<Record<StatKey, number>>, p: Profile): number {
  let v = 0;
  for (const a of ['str', 'dex', 'wil', 'end'] as Attr[]) v += (st[a] ?? 0) * (6 * (p.attr[a] ?? 0) + (a === 'end' ? 2 : 0.4));
  v += (st.hp ?? 0) * 0.3 + (st.mp ?? 0) * (p.caster ? 0.25 : 0.03) + (st.sta ?? 0) * 0.1 + (st.armor ?? 0) * 1.2 + (st.dmg ?? 0) * 140 + (st.crit ?? 0) * 90;
  v += (st.lifesteal ?? 0) * 300 + (st.regen ?? 0) * 8 + (st.mregen ?? 0) * (p.caster ? 12 : 1) + (st.res ?? 0) * 30 + (st.parry ?? 0) * (p.parry ? 150 : 0) + (st.block ?? 0) * (p.parry ? 40 : 0) + (st.speed ?? 0) * 60;
  for (const e of ELEMS) v += (st[e] ?? 0) * 20;
  return v;
}
function itemScore(it: ItemInst, key: EquipKey, p: Profile): number {
  const pw = itemPower(it), b = ITEMS[it.base];
  let v = statScore(pw.stats, p) + pw.armor * 1.3;
  if (b.slot === 'weapon') v += pw.dmg * pw.speed * (1 + pw.crit) * (key === p.weapon ? 8 : 1.5) + (key === 'rune' && p.caster ? pw.dmg * 0.6 : 0);
  if (b.slot === 'shield') v += pw.block * 25 + (p.parry && b.kind === 'buckler' ? 25 : 0) + (b.kind === 'ward' && p.caster ? 8 : 0);
  return v;
}
/** Ausrüsten, wenn besser (Ringe: schwächerer Ring wird ersetzt) */
function autoEquip(s: SaveData, p: Profile): void {
  for (const it of s.bag) {
    const b = ITEMS[it.base];
    if (!b || !isGear(b) || isEquipped(s, it.uid)) continue;
    let key = equipKeyFor(s, b); if (!key) continue;
    if (b.slot === 'ring') {
      const r1 = equipped(s, 'ring'), r2 = equipped(s, 'ring2');
      key = !r1 ? 'ring' : !r2 ? 'ring2' : itemScore(r1, 'ring', p) <= itemScore(r2, 'ring2', p) ? 'ring' : 'ring2';
    }
    const cur = equipped(s, key);
    if (!cur || itemScore(it, key, p) > itemScore(cur, key, p) * 1.02) equip(s, it.uid, key);
  }
}
function spendPoints(s: SaveData, p: Profile): void {
  while (s.hero.points > 0) {
    const A = s.hero.attr;
    const spent = (['str', 'dex', 'wil', 'end'] as Attr[]).reduce((n, a) => n + A[a] - 5, 0) + 1;
    let best: Attr = 'end', bv = -1e9;
    for (const a of ['str', 'dex', 'wil', 'end'] as Attr[]) { const v = (p.attr[a] ?? 0) * spent - (A[a] - 5); if (v > bv) { bv = v; best = a; } }
    spendPoint(s, best);
  }
}
/** Ladenbesuch: Altes verkaufen, Tränke auffüllen, bessere Ausrüstung kaufen, Hauptwaffe aufwerten */
function shopVisit(s: SaveData, p: Profile, ch: number, rng: Rng): void {
  const shops = SHOPS_CH[ch];
  for (const it of [...s.bag]) { const b = ITEMS[it.base]; if (b && isGear(b) && !b.artifact && !isEquipped(s, it.uid)) sell(s, it.uid, shops[0]); }
  const lines = shops.flatMap((sh) => shopList(sh, ch).map((l) => ({ sh, l })));
  const buyN = (id: string, want: number): void => {
    for (const { sh, l } of lines) if (l.base?.id === id) { while (count(s, id) < want && s.gold >= l.price) buy(s, sh, l.idx, rng, ch); return; }
  };
  const P = POTS[ch];
  buyN('potion_big_hp', P.big); buyN('potion_hp', P.hp);
  if (p.caster) buyN('potion_mp', P.mp);
  if (p.id === 'fern') for (const { sh, l } of lines) if (l.ammo === 'fire') while ((s.ammo.fire ?? 0) < 30 && s.gold >= l.price) buy(s, sh, l.idx, rng, ch);
  // Ausrüstung: je Platz die beste Verbesserung, wenn bezahlbar (Reserve für Tränke bleibt)
  for (let pass = 0; pass < 3; pass++) {
    let best: { sh: string; idx: number; gain: number; price: number; key: EquipKey } | null = null;
    for (const { sh, l } of lines) {
      const b = l.base; if (!b || !isGear(b) || l.price > s.gold - 40 * ch) continue;
      const tmp = makeItem(new Rng(hashStr(b.id)), b.id, b.level, l.entry.rarity ?? 0, { nextUid: 0 });
      let key = equipKeyFor(s, b); if (!key) continue;
      if (b.slot === 'ring') { const r1 = equipped(s, 'ring'), r2 = equipped(s, 'ring2'); key = !r1 ? 'ring' : !r2 ? 'ring2' : itemScore(r1, 'ring', p) <= itemScore(r2, 'ring2', p) ? 'ring' : 'ring2'; }
      const cur = equipped(s, key);
      const gain = itemScore(tmp, key, p) - (cur ? itemScore(cur, key, p) : 0);
      const weight = gain / Math.max(10, l.price);
      if (gain > 5 && (!best || weight > best.gain / Math.max(10, best.price))) best = { sh, idx: l.idx, gain, price: l.price, key };
    }
    if (!best) break;
    const r = buy(s, best.sh, best.idx, rng, ch);
    if (r.ok && r.item) equip(s, r.item.uid, best.key);
  }
  // Hauptwaffe beim Schmied aufwerten
  const main = equipped(s, p.weapon);
  if (main) for (let i = 0; i < 10; i++) {
    const inf = upgradeInfo(s, main.uid);
    if (!inf || inf.max || s.gold - inf.gold < 60 * ch) break;
    if (!upgrade(s, main.uid).ok) break;
  }
}

export interface CurvePoint { tag: string; ch: number; fights: number; lvl: number; xp: number; questXp: number; fightXp: number; gold: number; deaths: number; mastery: Record<string, number>; weapon: string; armor: number; hp: number; potions: number; }
export interface Campaign { profile: string; snaps: Record<string, SaveData>; curve: CurvePoint[]; groups: { ch: number; kind: string; label: string; t: number; win: boolean; tries: number; hpLeft: number; pots: number }[]; }

export function campaign(p: Profile, seed: number): Campaign {
  const s = fresh('normal');
  const rng = new Rng(seed);
  for (const [key, id] of Object.entries(STARTER.equip)) { const it = give(s, id, 1); if (it) equip(s, it.uid, key as EquipKey); }
  for (const [id, n] of STARTER.bag) give(s, id, n);
  s.pick.cat = p.main;
  const out: Campaign = { profile: p.id, snaps: {}, curve: [], groups: [] };
  let fights = 0, deaths = 0, questXp = 0, fightXp = 0;
  const snap = (tag: string, ch: number): void => {
    out.snaps[tag] = JSON.parse(JSON.stringify(s)) as SaveData;
    const d = derive(s);
    const wp = equipped(s, p.weapon);
    const mastery: Record<string, number> = {}; for (const c of CATS) if (s.mastery[c].lvl) mastery[c] = s.mastery[c].lvl;
    out.curve.push({ tag, ch, fights, lvl: s.hero.lvl, xp: questXp + fightXp, questXp, fightXp, gold: s.gold, deaths, mastery, weapon: wp ? `${wp.base} St.${wp.lvl}${wp.plus ? ' +' + wp.plus : ''}${wp.rarity ? ' R' + wp.rarity : ''}` : '-', armor: d.stats.armor, hp: d.stats.hpMax, potions: count(s, 'potion_hp') + count(s, 'potion_big_hp') });
  };
  const run = (g: GroupDef, ch: number): FightRes => {
    let r: FightRes | null = null, tries = 0;
    for (; tries < 3; tries++) {
      const lvl0 = s.hero.lvl;
      r = fight(s, p, { foes: g.foes, diff: 'normal', ng: 0, seed: seed * 1000 + fights * 7 + tries, limit: LIMIT[g.kind], kind: g.kind, keepLoot: true });
      fights++;
      fightXp += r.xp;
      void lvl0;
      autoEquip(s, p); spendPoints(s, p);
      if (r.win) break;
      deaths++;
      // nach dem Tod: Tränke für den nächsten Versuch nachkaufen (Rückkehr in die Stadt)
      shopVisit(s, p, ch, rng);
    }
    out.groups.push({ ch, kind: g.kind, label: g.label, t: r!.t, win: r!.win, tries: tries + (r!.win ? 1 : 0), hpLeft: r!.hpLeft, pots: r!.potHp });
    return r!;
  };
  for (const ch of [1, 2, 3]) {
    s.story.ch = ch;
    const all = chapterFights(ch);
    const groups = all.filter((g) => g.kind === 'group');
    const minis = all.filter((g) => g.kind === 'mini');
    const bosses = all.filter((g) => g.kind === 'boss');
    // erst die Hauptquests und die Hälfte der Nebenquests, Begleiter-Quests (c_, cq_) erst gegen Ende des Kapitels
    const qs = Object.values(QUESTS).filter((q) => q.ch === ch && !LAST_MAIN[ch].includes(q.id));
    const side = qs.filter((q) => !q.main && !/^c/.test(q.id)), comp = qs.filter((q) => !q.main && /^c/.test(q.id));
    const quests = [...qs.filter((q) => q.main), ...side.slice(0, Math.ceil(side.length / 2)), ...side.slice(Math.ceil(side.length / 2)), ...comp].map((q) => q.id);
    const firstHalf = qs.filter((q) => q.main).length + Math.ceil(side.length / 2);
    for (const x of DIALOG_EXTRA[ch]) { const [k, ...rest] = x.split(':'); if (k === 'unlock') unlock(s, rest.join(':')); else give(s, rest[0], 1, rng, Math.max(1, s.hero.lvl)); }
    autoEquip(s, p); spendPoints(s, p);
    shopVisit(s, p, ch, rng);
    const half = Math.ceil(groups.length / 2);
    groups.forEach((g, i) => {
      if (i === half) {
        for (const q of quests.slice(0, firstHalf)) questXp += applyQuest(s, q, rng);
        autoEquip(s, p); spendPoints(s, p); shopVisit(s, p, ch, rng);
        snap(`${ch}_mid`, ch);
      }
      run(g, ch);
    });
    for (const q of quests.slice(firstHalf)) questXp += applyQuest(s, q, rng);
    autoEquip(s, p); spendPoints(s, p); shopVisit(s, p, ch, rng);
    snap(`${ch}_late`, ch);
    for (const g of minis) run(g, ch);
    autoEquip(s, p); spendPoints(s, p); shopVisit(s, p, ch, rng);
    snap(`${ch}_boss`, ch);
    for (const g of bosses) run(g, ch);
    questXp += applyQuest(s, LAST_MAIN[ch][0], rng);
    autoEquip(s, p); spendPoints(s, p);
    if (ch === 3) {
      shopVisit(s, p, ch, rng);
      snap('final', 3);
      run({ map: 'thron', ch: 3, foes: [{ id: 'morvath', n: 1 }], xp: FOES.morvath.xp, label: 'Morvath', kind: 'final' }, 3);
      questXp += applyQuest(s, 'm4_throne', rng);
      autoEquip(s, p); spendPoints(s, p); shopVisit(s, p, 3, rng);
      snap('end', 3);
    }
  }
  return out;
}

// ================================================================================================
// Szenarien
export interface Scenario { id: string; label: string; ch: number; kind: 'group' | 'mini' | 'boss' | 'final'; foes: FoeSpec[]; snap: string; }
export function scenarios(quick: boolean): Scenario[] {
  const out: Scenario[] = [];
  for (const ch of [1, 2, 3]) {
    const all = chapterFights(ch);
    // je Karte die Gruppe mit der meisten Erfahrung (die härteste gewöhnliche Gruppe dort)
    const byMap = new Map<string, GroupDef>();
    for (const g of all) if (g.kind === 'group') { const b = byMap.get(g.map); if (!b || g.xp > b.xp) byMap.set(g.map, g); }
    let groups = [...byMap.values()];
    if (quick) groups = groups.slice(0, 1);
    for (const g of groups) out.push({ id: `g${ch}_${g.map}`, label: `${g.label} (${g.map})`, ch, kind: 'group', foes: g.foes, snap: `${ch}_mid` });
    for (const g of all) if (g.kind === 'mini' && (!quick || ch === 2)) out.push({ id: `m_${g.foes[0].id}`, label: g.foes[0].id, ch, kind: 'mini', foes: g.foes, snap: `${ch}_late` });
    for (const g of all) if (g.kind === 'boss') out.push({ id: `b_${g.foes[0].id}`, label: g.foes[0].id, ch, kind: 'boss', foes: g.foes, snap: `${ch}_boss` });
  }
  out.push({ id: 'f_morvath', label: 'morvath', ch: 4, kind: 'final', foes: [{ id: 'morvath', n: 1 }], snap: 'final' });
  return out;
}
export const SETTINGS: { id: string; diff: Difficulty; ng: number }[] = [
  { id: 'story', diff: 'story', ng: 0 }, { id: 'normal', diff: 'normal', ng: 0 }, { id: 'nightmare', diff: 'nightmare', ng: 0 }, { id: 'ng1', diff: 'normal', ng: 1 },
];
export const ARTS = ['blade', 'shield', 'rune', 'ranged', 'ammo', 'orb', 'summon', 'form'] as const;

// ================================================================================================
// Kindprozess: Jobs abarbeiten
type Job =
  | { t: 'camp'; profile: string; seed: number }
  | { t: 'fight'; profile: string; scen: string; set: string; run: number; seed: number }
  | { t: 'dummy'; ch: number; art: string; seed: number };
interface JobIn { jobs: Job[]; snaps?: Record<string, Record<string, SaveData>>; quick: boolean; }
type JobOut = { job: Job; camp?: Campaign; res?: FightRes; lvl?: number };

export function runJobs(inp: JobIn): JobOut[] {
  const out: JobOut[] = [];
  const scen = new Map(scenarios(inp.quick).map((x) => [x.id, x]));
  for (const job of inp.jobs) {
    if (job.t === 'camp') { out.push({ job, camp: campaign(PROFILES.find((p) => p.id === job.profile)!, job.seed) }); continue; }
    if (job.t === 'fight') {
      const p = PROFILES.find((q) => q.id === job.profile)!, sc = scen.get(job.scen)!, set = SETTINGS.find((x) => x.id === job.set)!;
      const src = inp.snaps![p.id][set.id === 'ng1' ? 'end' : sc.snap];
      const s = JSON.parse(JSON.stringify(src)) as SaveData;
      s.diff = set.diff; s.ng = set.ng;
      const res = fight(s, p, { foes: sc.foes, diff: set.diff, ng: set.ng, seed: job.seed, limit: LIMIT[sc.kind], kind: sc.kind });
      out.push({ job, res, lvl: s.hero.lvl });
      continue;
    }
    // Übungspuppe: gemischtes Profil (ausgewogene Attribute), gleiche Waffenstufe, gleiche Meisterschaft für alle Künste
    const src = inp.snaps!.misch[`${job.ch}_late`];
    const s = JSON.parse(JSON.stringify(src)) as SaveData;
    const lvl = Math.round((CH_LVL[job.ch][0] + CH_LVL[job.ch][1]) / 2);
    const rng = new Rng(job.seed);
    for (const [key, id] of [['blade', `blade_sword_${job.ch}`], ['rune', `rune_runeblade_${job.ch}`], ['ranged', `ranged_bow_${job.ch}`]] as [EquipKey, string][]) {
      const it = give(s, id, 1, rng, lvl, 0); if (it) equip(s, it.uid, key);
    }
    const ml = DUMMY_MASTERY[job.ch];
    for (const c of CATS) s.mastery[c] = { lvl: ml, xp: 0 };
    s.unlocked.summons = Object.values(SUMMONS).filter((x) => x.unlock <= ml).map((x) => x.id);
    s.unlocked.forms = ['wolf']; s.pick.form = 'wolf'; s.pick.orb = 'fire'; s.pick.ammo = 'fire'; s.ammo.fire = 999;
    const p = PROFILES.find((q) => q.id === 'misch')!;
    const res = fight(s, p, { foes: [], diff: 'normal', ng: 0, seed: job.seed, limit: DUMMY_T, kind: 'dummy', dummyArmor: DUMMY_ARMOR(job.ch), dummyHp: FOES[DUMMY_BOSS[job.ch]].hp, art: job.art });
    out.push({ job, res, lvl: s.hero.lvl });
  }
  return out;
}
const DUMMY_T = 60;
const DUMMY_MASTERY: Record<number, number> = { 1: 2, 2: 4, 3: 6 };
const DUMMY_BOSS: Record<number, string> = { 1: 'bell_mother', 2: 'iron_shepherd', 3: 'moon_bride' };
/** mittlere Rüstung der Gegner des Kapitels */
function DUMMY_ARMOR(ch: number): number {
  const l = Object.values(FOES).filter((f) => f.ch === ch && (f.rank === 'minion' || f.rank === 'elite'));
  return Math.round(l.reduce((n, f) => n + f.armor, 0) / Math.max(1, l.length));
}


// ================================================================================================
// Steuerung
async function parallel(jobs: Job[], extra: Omit<JobIn, 'jobs'>): Promise<JobOut[]> {
  const nproc = Math.max(1, Math.min(cpus().length, jobs.length));
  // schwere Jobs zuerst, reihum verteilt
  const chunks: Job[][] = Array.from({ length: nproc }, () => []);
  jobs.forEach((j, i) => chunks[i % nproc].push(j));
  const self = fileURLToPath(import.meta.url);
  const parts = await Promise.all(chunks.filter((c) => c.length).map((c) => new Promise<JobOut[]>((res, rej) => {
    const pr = spawn(process.execPath, ['--import', 'tsx', self, '--worker'], { stdio: ['pipe', 'pipe', 'inherit'] });
    let buf = '';
    pr.stdout.on('data', (d) => (buf += d));
    pr.on('close', (code) => (code === 0 ? res(JSON.parse(buf) as JobOut[]) : rej(new Error('Kindprozess fehlgeschlagen: ' + code))));
    pr.stdin.end(JSON.stringify({ jobs: c, ...extra }));
  })));
  return parts.flat();
}

const arg = (k: string, d: string): string => { const i = process.argv.indexOf('--' + k); return i >= 0 ? process.argv[i + 1] : d; };

async function main(): Promise<void> {
  const t0 = Date.now();
  const runs = Number(arg('runs', '6'));
  const quick = process.argv.includes('--quick');
  const outFile = arg('out', 'docs/BALANCE.md');
  const jsonFile = arg('json', '');
  const profIds = arg('profiles', PROFILES.map((p) => p.id).join(',')).split(',');
  if (!profIds.includes('misch')) profIds.push('misch');
  const profs = PROFILES.filter((p) => profIds.includes(p.id));
  console.log(`Kampagne: ${profs.length} Profile …`);
  const camps = (await parallel(profs.map((p, i) => ({ t: 'camp', profile: p.id, seed: 101 + i })), { quick })).map((o) => o.camp!);
  const snaps: Record<string, Record<string, SaveData>> = {};
  for (const c of camps) snaps[c.profile] = c.snaps;
  console.log(`  fertig nach ${((Date.now() - t0) / 1000).toFixed(1)} s`);
  const scs = scenarios(quick);
  const jobs: Job[] = [];
  let seed = 5000;
  // schwere Kämpfe zuerst (bessere Verteilung auf die Prozesse)
  const order = [...scs].sort((a, b) => ['final', 'boss', 'mini', 'group'].indexOf(a.kind) - ['final', 'boss', 'mini', 'group'].indexOf(b.kind));
  for (const sc of order) for (const set of SETTINGS) for (const p of profs) for (let r = 0; r < runs; r++) jobs.push({ t: 'fight', profile: p.id, scen: sc.id, set: set.id, run: r, seed: seed++ });
  for (const ch of [1, 2, 3]) for (const art of ARTS) jobs.push({ t: 'dummy', ch, art, seed: seed++ });
  console.log(`Szenarien: ${jobs.length} Kämpfe …`);
  const res = await parallel(jobs, { snaps, quick });
  const secs = (Date.now() - t0) / 1000;
  console.log(`  fertig nach ${secs.toFixed(1)} s`);
  const md = report({ camps, res, scs, profs, runs });
  writeFileSync(outFile, mergeManual(md, existsSync(outFile) ? readFileSync(outFile, 'utf8') : ''));
  if (jsonFile) writeFileSync(jsonFile, JSON.stringify({ camps: camps.map((c) => ({ ...c, snaps: undefined })), res }));
  console.log(`Bericht: ${outFile}`);
}


// ================================================================================================
// Bericht (docs/BALANCE.md). Der Abschnitt zwischen den Markierungen „manuell“ bleibt bei jedem Lauf erhalten.
const MAN_A = '<!-- manuell:start -->', MAN_B = '<!-- manuell:end -->';
function mergeManual(md: string, old: string): string {
  const a = old.indexOf(MAN_A), b = old.indexOf(MAN_B);
  if (a < 0 || b < a) return md;
  const keep = old.slice(a, b + MAN_B.length);
  const na = md.indexOf(MAN_A), nb = md.indexOf(MAN_B);
  return md.slice(0, na) + keep + md.slice(nb + MAN_B.length);
}

const med = (xs: number[]): number => { if (!xs.length) return NaN; const v = [...xs].sort((a, b) => a - b), m = v.length >> 1; return v.length % 2 ? v[m] : (v[m - 1] + v[m]) / 2; };
const pct = (xs: number[], q: number): number => { if (!xs.length) return NaN; const v = [...xs].sort((a, b) => a - b); return v[Math.min(v.length - 1, Math.floor(q * v.length))]; };
const avg = (xs: number[]): number => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : NaN);
const f0 = (x: number): string => (Number.isFinite(x) ? Math.round(x).toString() : '–');
const f1 = (x: number): string => (Number.isFinite(x) ? x.toFixed(1) : '–');
const pc = (x: number): string => (Number.isFinite(x) ? Math.round(x * 100) + ' %' : '–');
const mmss = (x: number): string => (Number.isFinite(x) ? (x >= 60 ? `${Math.floor(x / 60)}:${String(Math.round(x % 60)).padStart(2, '0')} min` : `${Math.round(x)} s`) : '–');
const tbl = (head: string[], rows: string[][]): string => [`| ${head.join(' | ')} |`, `|${head.map((_, i) => (i ? '---:' : '---')).join('|')}|`, ...rows.map((r) => `| ${r.join(' | ')} |`)].join('\n');
const SET_NAME: Record<string, string> = { story: 'Geschichte', normal: 'Normal', nightmare: 'Albtraum', ng1: 'NG+ 1' };
const KIND_NAME: Record<string, string> = { group: 'Gruppe', mini: 'Häscher', boss: 'Boss', final: 'Finale' };
const ART_NAME: Record<string, string> = { blade: 'Klinge', shield: 'Schild', rune: 'Runen', ranged: 'Fernwaffe', ammo: 'Sondermunition', orb: 'Magiekugeln', summon: 'Beschwörung', form: 'Gestalt (Wolf)' };
const foeName = (id: string): string => FOES[id]?.name?.[0] ?? id;

interface Agg { n: number; win: number; t: number; tWin: number; hp: number; pot: number; potMp: number; hits: number; parries: number; dodges: number; dps: number; xpm: number; goldm: number; mxpm: number; timeouts: number; }
function agg(rs: FightRes[]): Agg {
  const won = rs.filter((r) => r.win);
  const tot = (r: FightRes): number => Object.values(r.dmg).reduce((a, b) => a + b, 0);
  return {
    n: rs.length, win: rs.length ? won.length / rs.length : NaN, t: med(rs.map((r) => r.t)), tWin: med(won.map((r) => r.t)),
    hp: avg(won.map((r) => r.hpLeft)), pot: avg(rs.map((r) => r.potHp)), potMp: avg(rs.map((r) => r.potMp)), hits: avg(rs.map((r) => r.hits)),
    parries: avg(rs.map((r) => r.parries)), dodges: avg(rs.map((r) => r.dodges)), dps: med(rs.map((r) => tot(r) / r.t)),
    xpm: med(won.map((r) => (r.xp / r.t) * 60)), goldm: med(won.map((r) => (r.gold / r.t) * 60)), mxpm: med(rs.map((r) => (r.mxp / r.t) * 60)),
    timeouts: rs.filter((r) => r.timeout).length,
  };
}

function report(o: { camps: Campaign[]; res: JobOut[]; scs: Scenario[]; profs: Profile[]; runs: number }): string {
  const { camps, res, scs, profs, runs } = o;
  const fights = res.filter((r) => r.job.t === 'fight') as (JobOut & { job: Extract<Job, { t: 'fight' }>; res: FightRes })[];
  const sel = (f: (j: Extract<Job, { t: 'fight' }>) => boolean): FightRes[] => fights.filter((x) => f(x.job)).map((x) => x.res);
  const scBy = new Map(scs.map((x) => [x.id, x]));
  const kindOf = (id: string): string => scBy.get(id)!.kind;
  const L: string[] = [];
  const P = (...x: string[]): void => { L.push(...x); };

  // ---------- Ziele
  const ok = (b: boolean): string => (b ? 'erfüllt' : '**verfehlt**');
  const goals: string[][] = [];
  for (const ch of [1, 2, 3]) {
    const t = med(sel((j) => j.set === 'normal' && scBy.get(j.scen)!.ch === ch && kindOf(j.scen) === 'group').map((r) => r.t));
    goals.push([`Gruppen Kapitel ${ch} (Normal): 5–30 s (Fußvolk stirbt in 3–6 Treffern)`, `Median ${mmss(t)}`, ok(t >= 5 && t <= 30)]);
  }
  for (const sc of scs.filter((x) => x.kind === 'mini')) {
    const t = med(sel((j) => j.set === 'normal' && j.scen === sc.id).map((r) => r.t));
    goals.push([`Häscher ${foeName(sc.foes[0].id)}: 45–120 s`, `Median ${mmss(t)}`, ok(t >= 45 && t <= 120)]);
  }
  for (const sc of scs.filter((x) => x.kind === 'boss')) {
    const a = agg(sel((j) => j.set === 'normal' && j.scen === sc.id));
    goals.push([`Boss ${foeName(sc.foes[0].id)}: 90–240 s, ≥ 60 % Siege (Normal)`, `${mmss(a.t)}, ${pc(a.win)} Siege`, ok(a.t >= 90 && a.t <= 240 && a.win >= 0.6)]);
  }
  {
    const a = agg(sel((j) => j.set === 'normal' && kindOf(j.scen) === 'final'));
    goals.push(['Morvath: 3–6 min (Normal)', `${mmss(a.t)}, ${pc(a.win)} Siege`, ok(a.t >= 180 && a.t <= 360)]);
  }
  const hard = (j: Extract<Job, { t: 'fight' }>): boolean => kindOf(j.scen) !== 'group';
  const wStory = agg(sel((j) => j.set === 'story' && hard(j))).win, wStoryAll = agg(sel((j) => j.set === 'story')).win;
  goals.push(['Geschichte deutlich leichter: ≥ 90 % Siege', `${pc(wStoryAll)} (Bosse/Häscher: ${pc(wStory)})`, ok(wStoryAll >= 0.9)]);
  const wNm = agg(sel((j) => j.set === 'nightmare' && hard(j))).win;
  goals.push(['Albtraum fordernd: 20–60 % Siege (Häscher, Bosse, Morvath)', pc(wNm), ok(wNm >= 0.2 && wNm <= 0.6)]);
  const dummies = res.filter((r) => r.job.t === 'dummy') as (JobOut & { job: Extract<Job, { t: 'dummy' }>; res: FightRes })[];
  /** DPS an der Puppe; dot = mit Brand und Gift (rechnen in Prozent des Lebens, siehe Bericht) */
  const dps = (ch: number, art: string, dot = true): number => { const d = dummies.find((x) => x.job.ch === ch && x.job.art === art); return d ? Object.entries(d.res.dmg).reduce((a, [k, v]) => a + (dot || k !== 'dot' ? v : 0), 0) / d.res.t : NaN; };
  const MAIN_ARTS = ['blade', 'rune', 'ranged', 'orb', 'summon'];
  const ratio = (ch: number, dot: boolean): number => { const v = MAIN_ARTS.map((a) => dps(ch, a, dot)); return Math.max(...v) / Math.min(...v); };
  const rDirect = [1, 2, 3].map((ch) => ratio(ch, false)), rAll = [1, 2, 3].map((ch) => ratio(ch, true));
  goals.push(['Keine Kunst mehr als 2× DPS der schwächsten (Übungspuppe, Hauptkünste, direkter Schaden)', rDirect.map((r, i) => `K${i + 1}: ${r.toFixed(2)}×`).join(', ') + ` (mit Brand/Gift: ${rAll.map((r) => r.toFixed(1) + '×').join(', ')})`, ok(rDirect.every((r) => r <= 2))]);
  const wNg = agg(sel((j) => j.set === 'ng1' && hard(j))).win;
  goals.push(['NG+ 1 etwa so schwer wie Albtraum (Siegquote ± 20 Punkte)', `NG+ 1 ${pc(wNg)}, Albtraum ${pc(wNm)}`, ok(Math.abs(wNg - wNm) <= 0.2)]);

  P('# Balance-Bericht', '',
    `Erzeugt von \`npm run sim\` (scripts/sim.ts) mit ${runs} Läufen je Szenario, Einstellung und Profil, feste Saat. ` +
    'Ein Bot spielt mit der echten Spiellogik aus `src/core` und den Daten aus `src/data`, ohne Grafik. Die Tabellen unten werden bei jedem Lauf neu geschrieben; ' +
    'nur der Abschnitt „Anpassungen und Verlauf“ bleibt erhalten.', '',
    '## Ziele', '', tbl(['Ziel', 'Gemessen', 'Stand'], goals), '');

  // ---------- Annahmen
  P('## Annahmen', '',
    '- **Bot:** läuft zum nächsten Gegner, greift mit der Hauptkunst seines Profils an (Tippen, Wischen, Halten und Loslassen gemischt, Kombos je nach Meisterschaft), ' +
    'erkennt 75 % der angekündigten Angriffe und reagiert mit zufälligem Vorlauf: Parade (Tippen links, 0,03–0,30 s vor dem Treffer) mit Klinge oder Schild, sonst Ausweichrolle oder Seitschritt aus der Schusslinie. ' +
    'Gegen Fußvolk höchstens eine Abwehr je Sekunde. Heiltrank unter 35 % Leben, Manatrank bei leerem Mana. Bei leerem Atem kurz verschnaufen.',
    '- **Profile:** ' + profs.map((p) => `${p.name} (\`${p.id}\`, Attribute ${Object.entries(p.attr).map(([k, v]) => `${k} ${Math.round(v * 100)} %`).join(', ')})`).join('; ') + '.',
    '- **Gegen Sonderfälle:** Fernkampf und Beschwörer greifen Schildträger (von vorn) und Duellanten mit der Klinge an, Ätherische mit Element-Munition. Kugeln locken den Gegenzauber mit einer kleinen Kugel. Wer keinen Abstand halten kann, bleibt nach 1,2 s stehen und schießt.',
    '- **Kampagne (Normal):** jede Gegnergruppe aus `MAPS[].foes` der Wildnis-, Verlies- und Arena-Karten einmal, dann die Häscher, dann der Boss, nach Kapitel 3 Morvath. ' +
    'Erfahrung und Beute wie im Spiel (`rollLoot`, Elite doppelt). Quest-Belohnungen (`src/data/story/*/quests.ts`): Hauptquests und die Hälfte der Nebenquests zur Kapitelmitte, der Rest und die Begleiter-Quests vor den Häschern, die letzte Hauptquest nach dem Boss. ' +
    'Dialog-Gaben (Gezeitenbrecher, Schwesternring, Ilyras Medaillon, Kugeln Eis und Licht, Irrlicht) zu Kapitelbeginn. Bis zu drei Versuche je Kampf, nach einem Tod Einkauf in der Stadt.',
    '- **Einkauf:** Bei jedem Stadtbesuch Tränke auffüllen (Kapitel 1: 5 Heil, 3 Mana; Kapitel 2: 4 + 3 große Heil, 4 Mana; Kapitel 3: 4 + 5 große Heil, 5 Mana), nicht getragene Ausrüstung verkaufen, ' +
    'bessere Ausrüstung aus den Läden des Kapitels kaufen (Reserve 40 Gold je Kapitel), Hauptwaffe beim Schmied verbessern (Reserve 60 Gold je Kapitel). Attributpunkte nach Profil, Ausrüstung nach Profil-Wertung.',
    '- **Szenarien:** Spielstände aus der Kampagne: Gruppen mit dem Stand zur Kapitelmitte, Häscher mit dem Stand vor den Häschern, Bosse mit dem Stand vor dem Boss, Morvath mit dem Stand vor dem Finale, NG+ 1 mit dem Stand am Spielende (Stufe und Ausrüstung bleiben, wie im Spiel). ' +
    'Je Karte die gewöhnliche Gruppe mit der meisten Erfahrung. Arena 36 × 36 Felder, Gegner etwa 9 Felder entfernt, alle sofort aufmerksam. Mittag (Mondphase neutral). Zeitlimit: Gruppe 3 min, Häscher 7 min, Boss 10 min, Morvath 15 min.',
    '- **Übungspuppe:** gemischter Held vom Stand vor den Häschern, frische Waffen der Kapitelstufe (Schwert, Runenklinge, Bogen), alle Künste auf gleicher Meisterschaft (Kapitel 1: 2, Kapitel 2: 4, Kapitel 3: 6), Puppe mit der mittleren Rüstung des Fußvolks im Kapitel, 60 s ohne Abwehr.',
    '- **Nicht abgebildet:** Erkundung, Rätsel, Mondphasen, Tageszeit, Gelände (Engstellen, Fallen), Begleiter, Ausweichen hinter Deckung, Ermüdung des Spielers.', '');

  // ---------- Stufen-Kurve
  P('## Stufen-Kurve (Kampagne, Normal)', '');
  const tags = camps[0].curve.map((c) => c.tag);
  const TAG_NAME: Record<string, string> = { final: 'vor Morvath', end: 'Spielende' };
  const tagName = (t: string): string => TAG_NAME[t] ?? `Kapitel ${t[0]}, ${t.endsWith('mid') ? 'Mitte' : t.endsWith('late') ? 'vor Häschern' : 'vor Boss'}`;
  P(tbl(['Abschnitt', ...camps.map((c) => profs.find((p) => p.id === c.profile)!.name)], tags.map((tg) => [tagName(tg), ...camps.map((c) => { const k = c.curve.find((x) => x.tag === tg)!; return `St. ${k.lvl} (${k.fights} K.)`; })])), '');
  P('Stufe und Anzahl Kämpfe bis dahin. Erfahrung am Spielende:', '');
  P(tbl(['Profil', 'aus Kämpfen', 'aus Quests', 'Tode', 'Waffe am Ende', 'Leben', 'Rüstung', 'Meisterschaft'], camps.map((c) => {
    const k = c.curve[c.curve.length - 1];
    return [profs.find((p) => p.id === c.profile)!.name, f0(k.fightXp), f0(k.questXp), f0(k.deaths), k.weapon, f0(k.hp), f0(k.armor), Object.entries(k.mastery).map(([a, b]) => `${ART_NAME[a] ?? a} ${b}`).join(', ')];
  })), '');
  P('Kampfdauer in der Kampagne (alle Gruppen, Normal):', '');
  P(tbl(['Profil', ...[1, 2, 3].map((c) => `K${c} Median`), ...[1, 2, 3].map((c) => `K${c} 90 %`), 'Häscher Median', 'Bosse', 'Morvath'], camps.map((c) => {
    const g = (ch: number): number[] => c.groups.filter((x) => x.ch === ch && x.kind === 'group').map((x) => x.t);
    const bs = c.groups.filter((x) => x.kind === 'boss').map((x) => `${mmss(x.t)}${x.win ? '' : ' ✗'}`).join(', ');
    const fin = c.groups.find((x) => x.kind === 'final');
    return [profs.find((p) => p.id === c.profile)!.name, ...[1, 2, 3].map((ch) => mmss(med(g(ch)))), ...[1, 2, 3].map((ch) => mmss(pct(g(ch), 0.9))), mmss(med(c.groups.filter((x) => x.kind === 'mini').map((x) => x.t))), bs, fin ? `${mmss(fin.t)}${fin.win ? '' : ' ✗'} (${fin.tries} Vers.)` : '–'];
  })), '');

  // ---------- Szenarien
  P('## Szenarien', '', 'Je Zelle: Siegquote / Median der Kampfdauer (alle Läufe, Niederlagen mit ihrer Dauer bis zum Tod).', '');
  for (const set of SETTINGS) {
    P(`### ${SET_NAME[set.id]}`, '');
    P(tbl(['Szenario', 'Art', ...profs.map((p) => p.name), 'Alle: Siege', 'Dauer', 'Leben übrig', 'Heiltränke', 'Treffer kassiert', 'Paraden'], scs.map((sc) => {
      const all = agg(sel((j) => j.set === set.id && j.scen === sc.id));
      return [sc.kind === 'group' ? sc.label : foeName(sc.foes[0].id), KIND_NAME[sc.kind], ...profs.map((p) => { const a = agg(sel((j) => j.set === set.id && j.scen === sc.id && j.profile === p.id)); return `${pc(a.win)} / ${mmss(a.t)}`; }),
        pc(all.win), mmss(all.t), pc(all.hp), f1(all.pot), f1(all.hits), f1(all.parries)];
    })), '');
  }

  // ---------- DPS
  P('## Schaden je Kunst', '', '### Übungspuppe (gleiche Stufe und Meisterschaft)', '');
  P(tbl(['Kunst', ...[1, 2, 3].map((c) => `K${c} direkt`), ...[1, 2, 3].map((c) => `K${c} relativ`), ...[1, 2, 3].map((c) => `K${c} mit Brand/Gift`)], ARTS.map((art) => {
    const rel = (ch: number): string => { const mn = Math.min(...MAIN_ARTS.map((a) => dps(ch, a, false))); return (dps(ch, art, false) / mn).toFixed(2) + '×'; };
    return [ART_NAME[art], ...[1, 2, 3].map((ch) => f1(dps(ch, art, false))), ...[1, 2, 3].map(rel), ...[1, 2, 3].map((ch) => f1(dps(ch, art)))];
  })), '', 'Relativ = direkter Schaden gegen die schwächste Hauptkunst (Klinge, Runen, Fernwaffe, Kugeln, Beschwörung). Schild, Sondermunition und Gestalt sind Ergänzungen und zählen nicht zum Ziel. ' +
    'Die Puppe hat das Leben des Kapitel-Bosses (' + [1, 2, 3].map((ch) => `${foeName(DUMMY_BOSS[ch])} ${FOES[DUMMY_BOSS[ch]].hp}`).join(', ') + '). Brand und Gift ziehen je halbe Sekunde 1,2 % des Lebens (mal 1 + Stärke) ab, auch bei Bossen, deshalb wächst ihr Anteil mit dem Leben des Ziels.', '');
  P('### Im Kampf (Normal, Bosse und Häscher, Median)', '');
  P(tbl(['Profil', 'DPS gesamt', 'Anteile'], profs.map((p) => {
    const rs = sel((j) => j.set === 'normal' && j.profile === p.id && hard(j));
    const tot: Record<string, number> = {}; for (const r of rs) for (const [k, v] of Object.entries(r.dmg)) tot[k] = (tot[k] ?? 0) + v;
    const sum = Object.values(tot).reduce((a, b) => a + b, 0) || 1;
    return [p.name, f1(agg(rs).dps), Object.entries(tot).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${ART_NAME[k] ?? k} ${Math.round((v / sum) * 100)} %`).join(', ')];
  })), '');

  // ---------- Ertrag
  P('## Ertrag je Minute (Normal, gewonnene Gruppenkämpfe)', '');
  P(tbl(['Profil', ...[1, 2, 3].flatMap((c) => [`K${c} EP`, `K${c} Gold`, `K${c} Meist.`])], profs.map((p) => [p.name, ...[1, 2, 3].flatMap((ch) => {
    const a = agg(sel((j) => j.set === 'normal' && j.profile === p.id && kindOf(j.scen) === 'group' && scBy.get(j.scen)!.ch === ch));
    return [f0(a.xpm), f0(a.goldm), f0(a.mxpm)];
  })])), '', 'EP und Gold nur aus Kämpfen (ohne Quests), Meisterschaft = Meisterschafts-Erfahrung aller Künste. Laufwege zwischen den Gruppen sind nicht eingerechnet.', '');
  const curveRows = camps.map((c) => [profs.find((p) => p.id === c.profile)!.name, ...[1, 2, 3].map((ch) => { const a = c.curve.find((x) => x.tag === `${ch}_mid`)!, b = c.curve.find((x) => x.tag === (ch === 3 ? 'end' : `${ch + 1}_mid`))!; return `${b.lvl - a.lvl} St. in ${b.fights - a.fights} K.`; })]);
  P('Stufen je Abschnitt (Kapitelmitte bis nächste Kapitelmitte):', '', tbl(['Profil', 'K1 → K2', 'K2 → K3', 'K3 → Ende'], curveRows), '');

  P('## Anpassungen und Verlauf', '', MAN_A, '_(wird von Hand gepflegt und bei jedem Lauf übernommen)_', MAN_B, '');
  return L.join('\n');
}

// ================================================================================================
// Einstieg: Hauptprozess oder Kindprozess
if (process.argv[2] === '--worker') {
  let buf = '';
  process.stdin.setEncoding('utf8');
  process.stdin.on('data', (d) => (buf += d));
  process.stdin.on('end', () => { process.stdout.write(JSON.stringify(runJobs(JSON.parse(buf) as JobIn)), () => process.exit(0)); });
} else if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  await main();
}
