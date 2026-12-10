/**
 * Die laufende Partie: verbindet Spielstand, Gebiet (Karte + Welt), Held, Begleiter, KI, Geschichte,
 * Beute, Meisterschaft, Uhr und Speichern. Die Szene ruft tick() jedes Bild; die Oberfläche (src/ui)
 * liest den Zustand und schickt Befehle.
 */
import { Actor, SI } from '../core/actor';
import { AiBrain } from '../core/ai';
import { generate, type MapDef } from '../core/gen';
import { HeroCtl } from '../core/hero';
import type { GameMap, PropInst } from '../core/map';
import { screenToWorldDir } from '../core/math';
import { daylight, isNight, moonFull, moonPhase, type Clock } from '../core/moon';
import { Rng, hashStr } from '../core/rng';
import type { SaveData } from '../core/save';
import type { Settings } from '../core/settings';
import { apply, checkAll, progress as storyProgress, type Effect, type StoryHost, type NpcDef } from '../core/story';
import { derive, gainXp, type Derived } from '../core/stats';
import { Mastery } from '../core/mastery';
import { count as itemCount, give, grant, rollLoot, take, usePotion, equip as equipItem, type Drop } from '../core/items';
import { World, type GameEvent } from '../core/world';
import type { Attr, Cat, Elem } from '../core/types';
import { CATS } from '../core/types';
import { FOES } from '../data/foes';
import { ITEMS, STARTER } from '../data/items';
import { lootTableFor } from '../data/loot';
import { COMPANIONS, DIALOGS, MAPS, MERCY, NPCS, QUESTS, SCENES, isEventTag } from '../data/story';
import { input } from '../input/input';
import { audio } from '../audio/audio';
import type { Track, Ambience } from '../audio/api';
import type { WorldScene, ViewHost, LookReq, LightState } from '../render/scene';
import type { Gear } from '../render/actors';
import type { Theme } from '../render/paint/themes';
import { heroGear, heroLook, heroLookKey, formLook } from './look';
import { ELEMENTS } from '../data/elements';
import { tx, type Txt } from '../i18n';
import { FORMS, SUMMONS } from '../data/arsenal';
import { GuideCtl } from './guide';
import type { GuideView } from '../core/route';

export type Mode = 'none' | 'loading' | 'play' | 'dialog' | 'scene' | 'menu' | 'dead' | 'ring';

/** Was die Oberfläche von der Session hört */
export interface SessionUi {
  toast(text: string, kind?: 'quest' | 'loot' | 'info' | 'warn' | 'level'): void;
  talk(npc: string, dialogId: string): void;
  cutscene(id: string): void;
  shop(id: string): void;
  smith(): void;
  rest(): void;
  dead(): void;
  boss(a: Actor | null, name: string): void;
  ending(id: string): void;
  loading(p: number, label: string): void;
  areaTitle(name: string, sub: string): void;
  changed(): void;
  train(): void;
}

const STEP = 1 / 60;
export interface Interactable { kind: 'npc' | 'altar' | 'chest' | 'use'; x: number; y: number; label: string; id: string; actor?: Actor; prop?: PropInst; }

export class Session implements ViewHost, StoryHost {
  world: World | null = null;
  def: MapDef | null = null;
  map: GameMap | null = null;
  hero: HeroCtl | null = null;
  brain = new AiBrain();
  mastery: Mastery;
  derived: Derived;
  clock: Clock;
  mode: Mode = 'none';
  camOverride: { x: number; y: number; zoom: number } | null = null;
  showBars = true;
  heroLight = 0;
  slow = 1;
  private acc = 0;
  private rng: Rng;
  private npcActors = new Map<number, string>();
  private boss: Actor | null = null;
  near: Interactable | null = null;
  /** Gesten aus dem Touch-Kreis */
  readonly touchGestures: import('../core/gesture').Gesture[] = [];
  private exitLock = 0;
  private combatT = 0;
  private saveT = 0;
  private lastLookKey = '';
  autoTarget = true;
  dbg = { fps: 0 };

  constructor(public save: SaveData, public slot: number, public settings: Settings, public scene: WorldScene, public ui: SessionUi, public persist: (s: SaveData) => void) {
    this.clock = { time: save.clock };
    this.mastery = new Mastery(save);
    this.derived = derive(save);
    this.rng = new Rng((Date.now() ^ hashStr(String(slot))) >>> 0);
  }

  get st() { return this.save.story; }

  // ================================================================= Neues Spiel
  static newSave(s: SaveData): void {
    for (const [key, id] of Object.entries(STARTER.equip)) { const it = give(s, id, 1); if (it) equipItem(s, it.uid, key as never); }
    for (const [id, n] of STARTER.bag) give(s, id, n);
    const first = MAPS[s.map] ?? Object.values(MAPS)[0];
    if (first) { s.map = first.id; const sp = first.spawns.start ?? Object.values(first.spawns)[0]; s.x = sp[0]; s.y = sp[1]; }
  }

  // ================================================================= Gebiet betreten
  async enter(mapId: string, spawn?: string): Promise<void> {
    const def = MAPS[mapId];
    if (!def) throw new Error('Karte fehlt: ' + mapId);
    this.mode = 'loading';
    this.ui.loading(0, tx(def.name));
    // Nebel der alten Karte merken
    if (this.map && this.def) this.save.fog[this.def.id] = this.map.fogString();
    const map = generate(def);
    map.loadFog(this.save.fog[def.id]);
    const w = new World(map, hashStr(def.id) ^ 0x51, this.clock);
    w.foes = FOES; w.brain = this.brain; w.diff = this.save.diff; w.ng = this.save.ng;
    this.def = def; this.map = map; this.world = null; this.boss = null;
    // Held
    let x = this.save.x, y = this.save.y;
    if (spawn && def.spawns[spawn]) [x, y] = def.spawns[spawn];
    else if (!spawn && (this.save.map !== def.id || !map.free(x, y, 0.4))) [x, y] = def.spawns.start ?? Object.values(def.spawns)[0];
    const h = new Actor();
    h.kind = 'hero'; h.team = 0; h.set = 'hero'; h.name = 'Taren'; h.x = x; h.y = y; h.r = 0.38; h.mass = 2; h.face = Math.PI * 0.25;
    w.hero = h; w.add(h);
    this.derived = derive(this.save);
    const hc = new HeroCtl(w, h, this.derived.stats, this.derived.load, this.mastery);
    hc.cat = this.save.pick.cat;
    h.hp = this.save.hero.hp > 0 ? Math.min(this.save.hero.hp, h.hpMax) : h.hpMax;
    h.mp = this.save.hero.mp >= 0 ? Math.min(this.save.hero.mp, h.mpMax) : h.mpMax;
    h.sta = h.staMax;
    this.hero = hc;
    this.applyExtra();
    // Begleiter
    for (const id of this.save.party.active) this.spawnCompanion(w, id, x, y);
    // Personen
    this.npcActors.clear();
    for (const n of def.npcs ?? []) this.spawnNpc(w, n.id, n.x, n.y);
    // Gegner
    for (const [gi, g] of (def.foes ?? []).entries()) {
      const tag = g.once ?? '';
      if (tag && this.save.done.includes(def.id + ':' + tag)) continue;
      // Ereignis- und Bossgruppen erscheinen erst, wenn die Geschichte sie ruft ({ fight: tag })
      const armed = !isEventTag(tag) || (this.st.flags['fight_' + tag] ?? 0) !== 0;
      if (!armed) continue;
      if (!FOES[g.id]) continue;
      const n = g.n ?? 1, r = g.r ?? 1.5;
      for (let i = 0; i < n; i++) {
        const a0 = (i / n) * Math.PI * 2 + gi, rr = n > 1 ? r * (0.4 + ((i * 7919) % 10) / 16) : 0;
        let fx = g.x + Math.cos(a0) * rr, fy = g.y + Math.sin(a0) * rr;
        if (!map.free(fx, fy, FOES[g.id].r)) { fx = g.x; fy = g.y; }
        const a = w.spawn(g.id, fx, fy);
        a.tag = tag;
        if (g.elite) this.makeElite(a);
        if (a.def?.rank === 'boss' || a.def?.rank === 'final') a.aggro = isEventTag(tag);
      }
    }
    // Truhen-Zustand
    for (const p of map.props) {
      if (p.type === 'chest' && p.id && this.save.done.includes(def.id + ':chest:' + p.id)) p.v = 1;
      if (p.use?.startsWith('pickup:') && this.save.done.includes(def.id + ':pick:' + (p.id ?? p.use))) p.use = undefined;
    }
    // Figuren backen
    const reqs: LookReq[] = [{ key: heroLookKey(this.save), look: heroLook(this.save) }];
    this.lastLookKey = reqs[0].key;
    const seen = new Set<string>();
    for (const a of w.actors) {
      if (a.kind === 'hero' || seen.has(a.set)) continue;
      seen.add(a.set);
      const r = this.lookFor(a.set); if (r) reqs.push(r);
    }
    for (const f of this.save.unlocked.forms) { const lk = formLook(f); if (lk) reqs.push({ key: 'form_' + f, look: lk, scale: 1 }); }
    for (const sid of this.save.unlocked.summons) { const s = SUMMONS[sid]; if (s?.ally && FOES[s.ally]) { const r = this.lookFor(s.ally); if (r && !seen.has(s.ally)) { seen.add(s.ally); reqs.push(r); } } }
    for (const a of w.actors) for (const atk of a.def?.attacks ?? []) if (atk.summon && FOES[atk.summon] && !seen.has(atk.summon)) { seen.add(atk.summon); const r = this.lookFor(atk.summon); if (r) reqs.push(r); }
    await this.scene.bakeAll(reqs, (p) => this.ui.loading(p, tx(def.name)));
    this.scene.alias('hero', this.lastLookKey);
    this.scene.setMap(map, def);
    this.world = w;
    this.save.map = def.id; this.save.x = x; this.save.y = y;
    if (!this.save.codex.places.includes(def.id)) this.save.codex.places.push(def.id);
    this.exitLock = 1.2;
    this.mode = 'play';
    audio.music((def.music as Track) ?? 'none');
    audio.ambience((def.ambient as Ambience) ?? 'none');
    this.ui.areaTitle(tx(def.name), def.desc ? tx(def.desc) : '');
    this.storyEvent({ reach: def.id, x, y });
    for (const en of def.enter ?? []) {
      const key = def.id + ':enter:' + en.once;
      if (this.save.done.includes(key) || !checkAll(en.if, this)) continue;
      this.save.done.push(key);
      this.applyFx(en.fx);
      this.storyEvent(null);
    }
    this.autosave();
    this.ui.changed();
  }

  lookFor(set: string): LookReq | null {
    if (set.startsWith('npc|')) { const n = NPCS[set.slice(4)]; return n ? { key: set, look: n.look, anims: n.look.t === 'human' ? ['idle', 'walk', 'talk', 'kneel'] : undefined } : null; }
    if (set.startsWith('form_')) { const lk = formLook(set.slice(5)); return lk ? { key: set, look: lk } : null; }
    const d = FOES[set];
    if (!d) return null;
    const sc = d.scale ?? 1;
    return { key: set, look: d.look, scale: sc, anims: d.anims ?? (d.look.t === 'human' ? ['idle', 'walk', 'tap', 'thrust', 'heavy', 'spin', 'cast', 'shoot', 'hit', 'die', 'block', 'summon', 'stagger', 'charge'] : undefined) };
  }

  private makeElite(a: Actor): void {
    a.elite = true; a.hpMax = a.hp = Math.round(a.hpMax * 2.2); a.dmg *= 1.35; a.armor += 6; a.speed *= 1.08;
  }
  private spawnNpc(w: World, id: string, x: number, y: number): void {
    const n: NpcDef | undefined = NPCS[id];
    if (!n) return;
    if (n.if && !checkAll(n.if, this)) return;
    if (this.st.hidden.includes(id)) return;
    const a = new Actor();
    a.kind = 'npc'; a.team = 0; a.npc = id; a.set = 'npc|' + id; a.name = tx(n.name); a.x = a.homeX = x; a.y = a.homeY = y; a.r = 0.4; a.mass = 50;
    a.face = Math.PI * 0.75; a.speed = 1.2;
    w.add(a);
    this.npcActors.set(a.id, id);
  }
  spawnCompanion(w: World, id: string, x: number, y: number): Actor | null {
    const c = COMPANIONS[id];
    if (!c || !FOES[c.foe]) return null;
    const a = w.spawn(c.foe, x - 1, y + 1, 0, 'ally');
    a.order = this.save.party.orders[id] ?? 'follow';
    a.name = id;
    // mit der Heldenstufe wachsen
    const lv = this.save.hero.lvl;
    a.hpMax = a.hp = Math.round(a.hpMax * (1 + lv * 0.09)); a.dmg *= 1 + lv * 0.07;
    return a;
  }
  companions(): Actor[] { return this.world ? this.world.actors.filter((a) => a.kind === 'ally') : []; }

  // ================================================================= Werte
  /** Werte neu berechnen (nach Ausrüsten, Stufe, Meisterschaft) */
  refreshStats(): void {
    const hc = this.hero;
    this.derived = derive(this.save);
    if (hc) { hc.stats = this.derived.stats; const ac = hc.load.ammoCount; hc.load = this.derived.load; hc.load.ammoCount = ac; hc.applyStats(); this.applyExtra(); }
    const key = heroLookKey(this.save);
    if (key !== this.lastLookKey) {
      this.lastLookKey = key;
      const look = heroLook(this.save);
      void this.scene.bakeAll([{ key, look }]).then(() => this.scene.alias('hero', key));
    }
    this.ui.changed();
  }
  private applyExtra(): void {
    const hc = this.hero; if (!hc) return;
    const ex = this.derived.extra;
    (hc as unknown as { extra?: typeof ex }).extra = ex;
  }

  // ================================================================= ViewHost
  heroGear(): Gear {
    const hc = this.hero;
    if (!hc) return { r: null, l: null, shield: null };
    if (hc.transformed) return { r: null, l: null, shield: null };
    return heroGear(this.save, hc.cat, hc.enchant ? ELEMENTS[hc.enchant.elem].color : undefined);
  }
  ambient(theme: Theme): LightState {
    const def = this.def;
    const day = def?.light === 'outdoor' ? daylight(this.clock) : 0;
    const indoor = def?.light === 'indoor', eternal = def?.light === 'eternal-night';
    const moon = moonFull(moonPhase(this.clock));
    const night = mix(theme.night, '#7a86b8', moon * 0.25);
    const c = indoor ? shade(theme.night, 0.75) : eternal ? shade(theme.night, 0.9) : mix(night, theme.day, day);
    this.heroLight = indoor ? 1 : eternal ? 0.8 : Math.max(0, 1 - day * 1.6);
    return { amb: c, dark: 1 - day };
  }
  labels(): { id: number; text: string }[] {
    const out: { id: number; text: string }[] = [];
    for (const [id, npc] of this.npcActors) { const n = NPCS[npc]; if (n) out.push({ id, text: tx(n.name) }); }
    return out;
  }

  // ================================================================= StoryHost
  count(item: string): number { return itemCount(this.save, item); }
  itemBase(id: string) { return ITEMS[id]; }
  /** Kategorie nutzbar? (Gestalt braucht eine erlernte Verwandlung) */
  unlockedCat(c: Cat): boolean { return c !== 'form' || this.save.unlocked.forms.length > 0; }
  /** Ziel der verfolgten Quest auf der Karte */
  questMarker(): { map: string; x: number; y: number } | null {
    const t = this.questTarget();
    return t ? { map: t.map, x: t.x, y: t.y } : null;
  }
  /** Wie questMarker, dazu Quest, Stufe und Gesprächspartner (für den Wegweiser) */
  questTarget(): { map: string; x: number; y: number; quest: string; stage: number; talk?: string } | null {
    const qs = this.save.story.quests;
    let best: string | null = null;
    for (const id in qs) { if (qs[id].st !== 'active' || !QUESTS[id]) continue; if (!best || (QUESTS[id].main && !QUESTS[best].main)) best = id; }
    if (!best) return null;
    const q = QUESTS[best], stage = qs[best].stage, st = q.stages[Math.min(stage, q.stages.length - 1)];
    const g = st?.goal;
    if (st?.map && st.x !== undefined && st.y !== undefined) return { map: st.map, x: st.x, y: st.y, quest: best, stage, talk: g?.talk };
    if (g?.reach && g.x !== undefined && g.y !== undefined) return { map: g.reach, x: g.x, y: g.y, quest: best, stage };
    return null;
  }
  private guideCtl = new GuideCtl(this);
  /** Wegweiser für die Szene (jedes Bild) */
  guide(dt: number): GuideView | null { return this.guideCtl.frame(dt); }
  debug = false;
  addMasteryXp(c: Cat, n: number): void { const hc = this.hero; if (hc) hc.xp[c] = (hc.xp[c] ?? 0) + n; }
  gold(): number { return this.save.gold; }
  attr(a: Attr): number { return this.derived.extra.attr[a] ?? this.save.hero.attr[a]; }
  inParty(id: string): boolean { return this.save.party.active.includes(id); }
  joined(id: string): boolean { return this.save.party.joined.includes(id); }
  moon(): 'full' | 'new' | 'other' { const p = moonPhase(this.clock); return p === 4 ? 'full' : p === 0 ? 'new' : 'other'; }
  night(): boolean { return isNight(this.clock); }
  /** Wirkung aus Dialog/Quest ausführen */
  run(e: Effect): void {
    const s = this.save;
    if (e.give) { const b = ITEMS[e.give]; if (b) { give(s, e.give, e.n ?? 1, this.rng, Math.max(1, s.hero.lvl)); this.ui.toast(tx(b.name ?? [e.give, e.give]) + (e.n && e.n > 1 ? ' ×' + e.n : ''), 'loot'); this.codexItem(e.give); } }
    if (e.take) take(s, e.take, e.n ?? 1);
    if (e.gold) { s.gold = Math.max(0, s.gold + e.gold); if (e.gold > 0) this.ui.toast('+' + e.gold + ' ◈', 'loot'); }
    if (e.xp) this.addXp(e.xp);
    if (e.join) this.join(e.join);
    if (e.leave) { s.party.active = s.party.active.filter((x) => x !== e.leave); const a = this.companions().find((q) => q.name === e.leave); if (a) this.world?.remove(a); }
    if (e.unlock) this.unlock(e.unlock);
    if (e.codex && !s.codex.lore.includes(e.codex)) { s.codex.lore.push(e.codex); this.ui.toast(tx(['Kodex: neuer Eintrag', 'Codex: new entry']), 'info'); }
    if (e.toast) this.ui.toast(tx(e.toast), e.quest ? 'quest' : 'info');
    if (e.quest && e.to === 'done') { this.ui.toast(tx(['Quest abgeschlossen: ', 'Quest complete: ']) + tx(QUESTS[e.quest]?.name ?? [e.quest, e.quest]), 'quest'); audio.sfx('quest_done'); }
    else if (e.quest && e.toStage !== undefined) audio.sfx('quest');
    if (e.shop) this.ui.shop(e.shop);
    if (e.smith) this.ui.smith();
    if (e.rest) this.rest();
    if (e.scene) this.ui.cutscene(e.scene);
    if (e.ending) this.ui.ending(e.ending);
    if (e.goto) { const [to, sp0] = e.goto.split(':'); const sp = e.spawn ?? sp0; setTimeout(() => void this.enter(to, sp), 50); }
    if (e.fight) this.fight(e.fight);
    if (e.hide) { const a = this.world?.actors.find((q) => q.npc === e.hide); if (a) this.world!.remove(a); }
    if (e.show && this.world && this.def) { const n = this.def.npcs?.find((q) => q.id === e.show); if (n && !this.world.actors.some((q) => q.npc === e.show)) this.spawnNpc(this.world, n.id, n.x, n.y); }
    if (e.train) this.ui.train();
    this.ui.changed();
  }
  private unlock(u: string): void {
    const [k, id] = u.split(':');
    const L = this.save.unlocked;
    const list = k === 'form' ? L.forms : k === 'summon' ? L.summons : k === 'orb' ? (L.orbs as string[]) : k === 'ammo' ? L.ammo : k === 'shield' ? L.shields : null;
    if (!list || list.includes(id)) return;
    list.push(id);
    if (k === 'ammo') this.save.ammo[id] = (this.save.ammo[id] ?? 0) + 15;
    this.ui.toast(tx(['Neu: ', 'New: ']) + tx(unlockName(k, id)), 'level');
    audio.sfx('discover');
    if (k === 'form' || k === 'summon') { const r = k === 'form' ? this.lookFor('form_' + id) : SUMMONS[id]?.ally ? this.lookFor(SUMMONS[id].ally!) : null; if (r) void this.scene.bakeAll([r]); }
    this.refreshStats();
  }
  join(id: string): void {
    const p = this.save.party;
    if (!p.joined.includes(id)) p.joined.push(id);
    if (!p.active.includes(id)) {
      if (p.active.length >= 2) p.active.shift();
      p.active.push(id);
    }
    const w = this.world;
    if (w && !this.companions().some((a) => a.name === id)) {
      const c = COMPANIONS[id];
      if (c) { const r = this.lookFor(c.foe); if (r) this.scene.bakeNow(r); this.spawnCompanion(w, id, w.hero.x, w.hero.y); }
      // NPC-Figur ausblenden, solange sie in der Gruppe ist
      const npc = w.actors.find((q) => q.npc === (c?.npc ?? id)); if (npc) w.remove(npc);
    }
    this.ui.toast(tx(COMPANIONS[id]?.name ?? [id, id]) + tx([' schließt sich dir an', ' joins you']), 'level');
  }
  /** Gruppe ändern (Ringmenü) */
  setParty(active: string[]): void {
    this.save.party.active = active.slice(0, 2);
    const w = this.world; if (!w) return;
    for (const a of this.companions()) if (!active.includes(a.name)) w.remove(a);
    for (const id of active) if (!this.companions().some((a) => a.name === id)) { const c = COMPANIONS[id]; if (c) { const r = this.lookFor(c.foe); if (r) this.scene.bakeNow(r); this.spawnCompanion(w, id, w.hero.x, w.hero.y); } }
  }
  order(id: string | null, ord: 'follow' | 'attack' | 'hold' | 'retreat' | 'ability'): void {
    for (const a of this.companions()) {
      if (id && a.name !== id) continue;
      if (ord === 'ability') { a.aiMode = 9; continue; }
      a.order = ord; a.homeX = a.x; a.homeY = a.y;
      this.save.party.orders[a.name] = ord;
    }
  }
  /**
   * Kampf aus der Geschichte: `tag` ruft die Gruppe mit diesem once-Merker herbei,
   * `yield:<foe>` lässt den Gegner aufgeben (zählt als besiegt), `resume` setzt den Kampf nach einem Gnade-Gespräch fort.
   */
  private fight(tag: string): void {
    const w = this.world, def = this.def;
    if (tag === 'resume') { if (w) for (const a of w.actors) if (a.team === 1 && a.alive && a.tag) a.aggro = true; return; }
    if (tag.startsWith('yield:')) { this.yieldFoe(tag.slice(6)); return; }
    this.st.flags['fight_' + tag] = 1;
    if (!w || !def) return;
    const npcA = w.actors.find((q) => q.npc === tag);
    if (npcA) w.remove(npcA);
    if (!w.actors.some((a) => a.tag === tag)) {
      if (this.save.done.includes(def.id + ':' + tag)) return;
      const reqs: LookReq[] = [];
      for (const g of def.foes ?? []) {
        if (g.once !== tag || !FOES[g.id]) continue;
        const n = g.n ?? 1, r = g.r ?? 1.5;
        for (let i = 0; i < n; i++) {
          const a0 = (i / n) * Math.PI * 2, rr = n > 1 ? r * 0.7 : 0;
          let fx = g.x + Math.cos(a0) * rr, fy = g.y + Math.sin(a0) * rr;
          if (!w.map.free(fx, fy, FOES[g.id].r)) { fx = g.x; fy = g.y; }
          const a = w.spawn(g.id, fx, fy);
          a.tag = tag; a.aggro = true;
          if (g.elite) this.makeElite(a);
          w.fx.push('summon', fx, fy, 0);
        }
        const rq = this.lookFor(g.id); if (rq) reqs.push(rq);
      }
      if (reqs.length) void this.scene.bakeAll(reqs);
    }
    for (const a of w.actors) if (a.tag === tag && a.team === 1) a.aggro = true;
  }
  /** Gegner gibt auf: verschwindet ohne Tod, zählt aber für Quests und Kodex */
  private yieldFoe(id: string): void {
    const w = this.world; if (!w) return;
    const a = w.actors.find((q) => q.alive && q.def?.id === id);
    if (!a) return;
    w.fx.push('summon', a.x, a.y, 0);
    w.remove(a);
    this.events([{ type: 'kill', id, n: a.def?.xp ?? 0, x: a.x, y: a.y, a }]);
  }
  /** Gnade-Gespräch mitten im Bosskampf, wenn der Boss wankt */
  private mercyCheck(): void {
    const w = this.world; if (!w || this.mode !== 'play') return;
    for (const m of MERCY) {
      if ((this.st.flags[m.flag] ?? 0) === 0 || (this.st.flags['mercy_' + m.foe] ?? 0) !== 0) continue;
      const a = w.actors.find((q) => q.alive && q.def?.id === m.foe);
      if (!a || a.hp > a.hpMax * m.hp) continue;
      this.st.flags['mercy_' + m.foe] = 1;
      for (const q of w.actors) if (q.team === 1) { q.aggro = false; q.state = 'idle'; }
      this.ui.talk(m.foe, m.dialog);
      return;
    }
  }

  // ================================================================= Erfahrung, Beute
  addXp(n: number): void {
    const mul = 1 + (this.derived.extra.xp ?? 0);
    const ups = gainXp(this.save, Math.round(n * mul));
    if (ups.length && this.world) {
      this.world.fx.push('levelup', this.world.hero.x, this.world.hero.y, 0);
      this.ui.toast(tx(['Stufe ', 'Level ']) + this.save.hero.lvl + tx([' – Attributpunkte verteilen', ' – assign attribute points']), 'level');
      this.refreshStats();
      const h = this.world.hero; h.hp = h.hpMax; h.mp = h.mpMax;
    }
  }
  private drops(a: Actor): void {
    const def = a.def!;
    const ch = def.ch ?? this.st.ch;
    const table = def.loot ?? lootTableFor(def.rank, ch, a.elite);
    const s = this.save;
    const drops = rollLoot(this.rng, table, ch, s.diff, s.ng, 0, s, { lvl: s.hero.lvl, pity: s.pity } as never);
    this.takeDrops(drops, a.x, a.y);
  }
  takeDrops(drops: Drop[], x: number, y: number): void {
    const s = this.save, w = this.world;
    const gmul = 1 + (this.derived.extra.gold ?? 0);
    for (const d of drops) if (d.kind === 'gold') d.n = Math.round(d.n * gmul);
    grant(s, drops);
    for (const d of drops) {
      if (d.kind === 'gold') { w?.fx.push('pickup', x, y, 0.5, 0, 0, '#ffd060', 'gold'); continue; }
      if (d.kind === 'item') { this.codexItem(d.item.base); this.ui.toast(itemLabel(d.item.base, d.item.rarity), 'loot'); w?.fx.push('pickup', x, y, 0.5, 0, 0, '#ffffff', 'item'); }
      if (d.kind === 'stack') { this.codexItem(d.id); this.ui.toast(tx(ITEMS[d.id]?.name ?? [d.id, d.id]) + ' ×' + d.n, 'loot'); }
      if (d.kind === 'ammo') this.ui.toast(tx(['Munition ', 'Ammo ']) + '×' + d.n, 'loot');
    }
    this.ui.changed();
  }
  private codexItem(id: string): void { if (!this.save.codex.items.includes(id)) this.save.codex.items.push(id); }

  // ================================================================= Geschichte
  storyEvent(ev: { kill?: string; talk?: string; reach?: string; x?: number; y?: number } | null): void {
    if (storyProgress(this, QUESTS, ev)) { this.ui.changed(); this.refreshNpcs(); }
  }
  applyFx(fx: Effect[] | undefined): void { apply(fx, this, QUESTS); if (fx?.length) this.refreshNpcs(); }
  /** Personen mit Bedingung (`if`) kommen und gehen, sobald sich die Geschichte ändert */
  refreshNpcs(): void {
    const w = this.world, def = this.def;
    if (!w || !def) return;
    const bake: LookReq[] = [];
    for (const n of def.npcs ?? []) {
      const nd = NPCS[n.id]; if (!nd?.if) continue;
      const ok = checkAll(nd.if, this) && !this.st.hidden.includes(n.id);
      const a = w.actors.find((q) => q.npc === n.id);
      if (ok && !a) { this.spawnNpc(w, n.id, n.x, n.y); const r = this.lookFor('npc|' + n.id); if (r) bake.push(r); }
      else if (!ok && a && this.mode === 'play') w.remove(a);
    }
    if (bake.length) void this.scene.bakeAll(bake);
  }

  // ================================================================= Bild für Bild
  tick(dt: number): void {
    input.poll();
    const w = this.world, hc = this.hero;
    this.dbg.fps = this.scene.fps;
    if (!w || !hc) { input.cmds.length = 0; input.gestures.length = 0; this.touchGestures.length = 0; return; }
    const playing = this.mode === 'play' || this.mode === 'ring';
    // Befehle
    if (this.mode === 'play') this.commands();
    else input.cmds.length = 0;
    // Bewegung und Zielen
    if (this.mode === 'play' || this.mode === 'ring' && this.settings.ringPause !== 'pause') {
      const m = input.move;
      const tmp = { x: 0, y: 0 };
      const mag = Math.min(1, Math.hypot(m.x, m.y));
      if (mag > 0.05) { screenToWorldDir(m.x, m.y, tmp); hc.mx = tmp.x * mag; hc.my = tmp.y * mag; } else { hc.mx = 0; hc.my = 0; }
      if (input.device === 'kb' && input.mouse) { const p = this.scene.screenToWorld(input.mouse.x, input.mouse.y); hc.aim = p; }
      else if (input.device === 'pad' && input.padAim) { screenToWorldDir(input.padAim.x, input.padAim.y, tmp); hc.aim = { x: w.hero.x + tmp.x * 4, y: w.hero.y + tmp.y * 4 }; }
      else hc.aim = null;
      for (const g of input.gestures) hc.gesture(g);
      for (const g of this.touchGestures) hc.gesture(g);
    } else { hc.mx = hc.my = 0; }
    input.gestures.length = 0; this.touchGestures.length = 0;
    // Zeit
    let scale = 1;
    if (this.mode === 'ring') scale = this.settings.ringPause === 'pause' ? 0 : this.settings.ringPause === 'slow' ? 0.25 : 1;
    if (this.mode === 'menu' || this.mode === 'loading' || this.mode === 'dead') scale = 0;
    if (this.mode === 'dialog' || this.mode === 'scene') { scale = 1; w.peaceful = true; } else w.peaceful = false;
    this.slow = scale;
    audio.setSlow(scale === 0 ? 1 : Math.max(0.25, scale));
    this.acc += dt * scale;
    let n = 0;
    while (this.acc >= STEP && n < 4) {
      w.step(); this.acc -= STEP; n++;
      if (w.events.length) this.events(w.events.splice(0));
    }
    if (n === 4) this.acc = 0;
    if (scale > 0) {
      this.save.playTime += dt * scale;
      this.save.clock = this.clock.time;
    }
    if (playing) this.after(dt);
  }

  private commands(): void {
    const hc = this.hero!;
    for (const c of input.cmds.splice(0)) {
      switch (c.k) {
        case 'cat': this.selectCat(c.cat); break;
        case 'cycle': { const i = CATS.indexOf(hc.cat); this.selectCat(CATS[(i + c.d + CATS.length) % CATS.length]); break; }
        case 'interact': this.interact(); break;
        case 'dodge': hc.doAction('dodge', null, { tap: true }); break;
        case 'potion': this.quaff(); break;
        case 'ring': if (c.open) this.ringReq?.(c.cat ?? null); break;
        case 'map': this.uiReq?.('map'); break;
        case 'quests': this.uiReq?.('quests'); break;
        case 'pause': this.uiReq?.('pause'); break;
        case 'debug': this.uiReq?.('debug'); break;
        case 'catMenu': this.ringReq?.(c.cat); break;
      }
    }
  }
  ringReq: ((cat: Cat | null) => void) | null = null;
  uiReq: ((what: 'map' | 'quests' | 'pause' | 'debug') => void) | null = null;

  selectCat(c: Cat): void {
    const hc = this.hero; if (!hc) return;
    if (c === 'form' && !this.save.unlocked.forms.length) { this.ui.toast(tx(['Noch keine Gestalt erlernt', 'No form learned yet']), 'warn'); return; }
    hc.selectCat(c);
    if (c !== 'form') this.save.pick.cat = c;
    audio.sfx('ui_select', { vol: 0.5 });
    this.ui.changed();
  }
  /** Trank: zuerst Heiltrank, wenn Leben fehlt, sonst Mana */
  quaff(id?: string): void {
    const w = this.world; if (!w) return;
    const h = w.hero;
    const pick = id ?? (h.hp < h.hpMax * 0.9 ? ['potion_big_hp', 'potion_hp', 'elixir'].find((p) => this.count(p) > 0) : h.mp < h.mpMax * 0.7 ? ['potion_mp', 'elixir'].find((p) => this.count(p) > 0) : undefined);
    if (!pick) { audio.sfx('ui_error'); return; }
    const u = usePotion(this.save, pick);
    if (!u) return;
    if (u.hp) h.hp = Math.min(h.hpMax, h.hp + (u.hp <= 1 ? h.hpMax * u.hp : u.hp));
    if (u.mp) h.mp = Math.min(h.mpMax, h.mp + (u.mp <= 1 ? h.mpMax * u.mp : u.mp));
    if (u.sta) h.sta = Math.min(h.staMax, h.sta + (u.sta <= 1 ? h.staMax * u.sta : u.sta));
    if (u.cure) for (const k of u.cure) h.st[SI[k]] = 0;
    w.fx.push('heal', h.x, h.y, 1.5, 0, 0, '#9fef8f');
    audio.sfx('potion');
    this.ui.changed();
  }

  private events(evs: GameEvent[]): void {
    const w = this.world!;
    for (const e of evs) {
      if (e.type === 'kill') {
        const a = e.a;
        this.save.stats.kills++;
        const k = this.save.codex.kills; k[e.id] = (k[e.id] ?? 0) + 1;
        if (!this.save.codex.foes.includes(e.id)) this.save.codex.foes.push(e.id);
        this.addXp(Math.round(e.n * (a?.elite ? 2 : 1)));
        if (a) this.drops(a);
        if (a?.tag) { const key = this.def!.id + ':' + a.tag; if (!w.actors.some((q) => q.alive && q.tag === a.tag && q !== a) && !this.save.done.includes(key)) { this.save.done.push(key); this.applyFx([{ set: 'cleared_' + a.tag }]); } }
        if (a?.def && (a.def.rank === 'boss' || a.def.rank === 'final' || a.def.rank === 'mini')) { if (!this.save.stats.bosses.includes(a.def.id)) this.save.stats.bosses.push(a.def.id); this.applyFx([{ set: 'killed_' + a.def.id }]); }
        this.storyEvent({ kill: e.id });
      } else if (e.type === 'heroDown') {
        this.save.stats.deaths++;
        this.mode = 'dead';
        audio.music('death');
        setTimeout(() => this.ui.dead(), 1400);
      } else if (e.type === 'parry') this.save.stats.parries++;
    }
  }

  /** Nach den Schritten: Meisterschaft abholen, Ausgänge, Nähe, Boss, Kampfmusik */
  private after(dt: number): void {
    const w = this.world!, hc = this.hero!, h = w.hero, def = this.def!;
    // Meisterschafts-Erfahrung
    for (const c in hc.xp) {
      const n = hc.xp[c as Cat] ?? 0;
      if (n <= 0) continue;
      hc.xp[c as Cat] = 0;
      for (const up of this.mastery.addXp(c as Cat, n)) {
        this.ui.toast(tx(['Meisterschaft ', 'Mastery ']) + tx(CAT_NAMES[up.cat]) + ' ' + up.lvl, 'level');
        audio.sfx('mastery');
        if (up.forms.length || up.summons.length) this.refreshStats();
        this.mastery.refresh();
      }
    }
    // Ausgänge
    this.exitLock -= dt;
    if (this.exitLock <= 0 && this.mode === 'play') {
      for (const ex of w.map.exits) if (Math.hypot(h.x - ex.x, h.y - ex.y) < ex.r) {
        if (this.boss && this.boss.alive) { this.ui.toast(tx(['Kein Entkommen.', 'No escape.']), 'warn'); this.exitLock = 1.5; break; }
        this.saveHero();
        void this.enter(ex.to, ex.spawn);
        return;
      }
    }
    // Nebel/Entdecken
    if (Math.random() < 0.05) this.storyEvent({ reach: def.id, x: h.x, y: h.y });
    this.mercyCheck();
    // Interaktion in der Nähe
    this.near = this.findNear();
    // Boss-Erkennung
    let boss: Actor | null = null, threat = 0;
    for (const a of w.actors) {
      if (!a.alive || a.team !== 1) continue;
      const d = Math.hypot(a.x - h.x, a.y - h.y);
      if (a.aggro && d < 14) threat += a.def?.rank === 'minion' ? 0.12 : 0.3;
      if ((a.def?.rank === 'boss' || a.def?.rank === 'final' || a.def?.rank === 'mini') && (a.aggro || d < 9)) { if (!a.aggro) a.aggro = true; boss = a; }
    }
    if (boss !== this.boss) {
      this.boss = boss;
      this.ui.boss(boss, boss?.def?.name ? tx(boss.def.name) : '');
      if (boss) { audio.music(boss.def?.rank === 'final' ? 'final' : 'boss'); audio.sfx('boss_roar'); }
      else audio.music((def.music as Track) ?? 'none');
    }
    this.combatT += ((Math.min(1, threat) > 0 ? 1 : 0) - this.combatT) * Math.min(1, dt * (threat > 0 ? 2 : 0.4));
    audio.setCombat(boss ? 1 : Math.min(1, threat) * this.combatT);
    // Aussehen nach Verwandlung
    // Begleiter wiederbeleben nach Kampf
    if (threat === 0) for (const a of this.companions()) if (!a.alive && a.deadT > 6) { a.alive = true; a.hp = a.hpMax * 0.5; a.state = 'idle'; a.x = h.x - 1; a.y = h.y; }
    // Autosave alle 60 s in Ruhe
    this.saveT += dt;
    if (this.saveT > 60 && threat === 0 && !boss) { this.saveT = 0; this.autosave(); }
  }

  private findNear(): Interactable | null {
    const w = this.world!, h = w.hero;
    let best: Interactable | null = null, bd = 1.9;
    for (const a of w.actors) {
      if (a.kind !== 'npc' || !a.alive) continue;
      const d = Math.hypot(a.x - h.x, a.y - h.y);
      if (d < bd) { bd = d; const n = NPCS[a.npc]; best = { kind: 'npc', x: a.x, y: a.y, label: n ? tx(n.name) : a.npc, id: a.npc, actor: a }; }
    }
    for (const p of w.map.props) {
      if (!p.use) continue;
      const d = Math.hypot(p.x - h.x, p.y - h.y);
      if (d >= bd + 0.4) continue;
      if (p.use === 'altar') { bd = d; best = { kind: 'altar', x: p.x, y: p.y, label: tx(['Mondaltar', 'Moon Altar']), id: 'altar', prop: p }; }
      else if (p.use.startsWith('chest:') && p.v !== 1) { bd = d; best = { kind: 'chest', x: p.x, y: p.y, label: tx(['Truhe', 'Chest']), id: p.use, prop: p }; }
      else if (!p.use.startsWith('chest:')) { bd = d; best = { kind: 'use', x: p.x, y: p.y, label: tx(['Untersuchen', 'Examine']), id: p.use, prop: p }; }
    }
    return best;
  }

  interact(): void {
    const it = this.near; if (!it || !this.world) return;
    const h = this.world.hero;
    h.face = Math.atan2(it.y - h.y, it.x - h.x);
    if (it.kind === 'npc') {
      const n = NPCS[it.id];
      if (it.actor) it.actor.face = Math.atan2(h.y - it.actor.y, h.x - it.actor.x);
      this.storyEvent({ talk: it.id });
      if (n?.dialog && DIALOGS[n.dialog]) { this.ui.talk(it.id, n.dialog); }
      else if (n?.bark?.length) this.ui.toast(tx(n.bark[Math.floor(Math.random() * n.bark.length)]), 'info');
      return;
    }
    if (it.kind === 'altar') { audio.sfx('altar'); this.rest(); return; }
    if (it.kind === 'chest' && it.prop) {
      const [, id, loot] = it.prop.use!.split(':');
      it.prop.v = 1;
      this.scene.refreshProp(it.prop);
      this.save.done.push(this.def!.id + ':chest:' + id);
      audio.sfx('chest');
      const drops = rollLoot(this.rng, loot || 'chest_ch1', this.st.ch, this.save.diff, this.save.ng, 0.2, this.save, { lvl: this.save.hero.lvl } as never);
      this.takeDrops(drops, it.prop.x, it.prop.y);
      return;
    }
    if (it.kind === 'use' && it.prop?.use) {
      const u = it.prop.use;
      if (u.startsWith('pickup:')) {
        const key = this.def!.id + ':pick:' + (it.prop.id ?? u);
        if (!this.save.done.includes(key)) { this.save.done.push(key); this.run({ give: u.slice(7) }); audio.sfx('pickup'); it.prop.use = undefined; this.storyEvent(null); }
      } else if (u.startsWith('read:')) { this.run({ codex: u.slice(5) }); audio.sfx('discover'); }
      else if (DIALOGS[u]) this.ui.talk('', u);
      else if (SCENES[u]) this.ui.cutscene(u);
      else this.applyFx([{ set: 'used_' + u }]);
    }
  }

  /** Am Mondaltar: speichern, heilen, Tränke ein wenig auffüllen, Gegner kehren zurück */
  rest(): void {
    const w = this.world; if (!w) return;
    const h = w.hero; h.hp = h.hpMax; h.mp = h.mpMax; h.sta = h.staMax;
    for (const a of this.companions()) { a.alive = true; a.hp = a.hpMax; a.state = 'idle'; }
    this.saveHero();
    this.persist(this.save);
    w.fx.push('heal', h.x, h.y, 1.5, 0, 0, '#a8c8ff');
    audio.sfx('save');
    this.ui.toast(tx(['Gespeichert. Der Mond wacht über dich.', 'Saved. The moon watches over you.']), 'info');
    this.ui.rest();
  }
  saveHero(): void {
    const w = this.world; if (!w || !this.def) return;
    const h = w.hero;
    this.save.hero.hp = h.alive ? h.hp : h.hpMax * 0.5; this.save.hero.mp = h.mp;
    this.save.x = h.x; this.save.y = h.y; this.save.map = this.def.id;
    if (this.map) this.save.fog[this.def.id] = this.map.fogString();
    this.save.clock = this.clock.time;
  }
  autosave(): void { this.saveHero(); this.persist(this.save); }

  /** Nach dem Tod: am letzten Altar/Eingang weiter (Stand von dort), Gold-Verlust klein */
  async respawn(): Promise<void> {
    const loss = Math.floor(this.save.gold * 0.1);
    this.save.gold -= loss;
    this.save.hero.hp = -1; this.save.hero.mp = -1;
    await this.enter(this.save.map, 'start');
    if (loss > 0) this.ui.toast(tx(['Verlorenes Gold: ', 'Gold lost: ']) + loss, 'warn');
  }
}

const CAT_NAMES: Record<Cat, Txt> = {
  blade: ['Klingen', 'Blades'], shield: ['Schilde', 'Shields'], rune: ['Runenwaffen', 'Rune Weapons'], form: ['Verwandlungen', 'Shapes'],
  ranged: ['Fernwaffen', 'Ranged'], ammo: ['Geschossarten', 'Ammunition'], orb: ['Magiekugeln', 'Orbs'], summon: ['Beschwörungen', 'Summons'],
};
export const catName = (c: Cat): string => tx(CAT_NAMES[c]);
const UNLOCK_NAMES: Record<string, Txt> = {
  'form:wolf': ['Gestalt: Schattenwolf', 'Shape: Shadow Wolf'], 'form:crow': ['Gestalt: Aschenkrähe', 'Shape: Ash Crow'], 'form:golem': ['Gestalt: Steinwächter', 'Shape: Stone Warden'], 'form:spirit': ['Gestalt: Mondgeist', 'Shape: Moon Spirit'],
  'summon:boneguard': ['Knochenwächter', 'Bone Guard'], 'summon:wisp': ['Irrlicht', 'Wisp'], 'summon:ward': ['Bannkreis', 'Warding Circle'], 'summon:thorns': ['Dornenranke', 'Thorn Vine'], 'summon:mirror': ['Spiegelbild', 'Mirror Image'], 'summon:gravehand': ['Grabeshand', 'Grave Hand'],
  'shield:tower': ['Turmschild', 'Tower Shield'], 'shield:ward': ['Bannschild', 'Ward Shield'],
};
function unlockName(k: string, id: string): Txt {
  const n = UNLOCK_NAMES[k + ':' + id];
  if (n) return n;
  if (k === 'orb') { const e = ELEM_NAMES[id as Elem]; return [`Magiekugel: ${e?.[0] ?? id}`, `Orb: ${e?.[1] ?? id}`]; }
  if (k === 'ammo') { const e = AMMO_NAMES[id]; return [`Pfeile: ${e?.[0] ?? id}`, `Arrows: ${e?.[1] ?? id}`]; }
  return [id, id];
}
export const ELEM_NAMES: Record<Elem, Txt> = { fire: ['Feuer', 'Fire'], ice: ['Eis', 'Ice'], storm: ['Blitz', 'Lightning'], earth: ['Erde', 'Earth'], wind: ['Wind', 'Wind'], poison: ['Gift', 'Poison'], light: ['Licht', 'Light'], shadow: ['Schatten', 'Shadow'] };
export const AMMO_NAMES: Record<string, Txt> = { fire: ['Feuer', 'Fire'], net: ['Netz', 'Net'], splinter: ['Splitter', 'Splinter'], silver: ['Silber', 'Silver'], frost: ['Frost', 'Frost'], venom: ['Gift', 'Venom'], thunder: ['Donner', 'Thunder'] };
function itemLabel(base: string, rarity: number): string { const b = ITEMS[base]; return (rarity >= 2 ? '★ ' : '') + tx(b?.name ?? [base, base]); }
function hexToRgb(h: string): [number, number, number] { return [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)]; }
function rgbToHex(r: number, g: number, b: number): string { return '#' + [r, g, b].map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join(''); }
function mix(a: string, b: string, t: number): string { const A = hexToRgb(a), B = hexToRgb(b); return rgbToHex(A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t, A[2] + (B[2] - A[2]) * t); }
function shade(a: string, f: number): string { const A = hexToRgb(a); return rgbToHex(A[0] * f, A[1] * f, A[2] * f); }
void FORMS;
