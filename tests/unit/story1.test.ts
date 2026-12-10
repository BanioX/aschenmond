/**
 * Kapitel 1: Verweise prüfen (Dialoge, Quests, Personen, Gegner, Karten, Gegenstände) und jede Karte
 * erzeugen: Alle wichtigen Punkte müssen vom Start erreichbar sein.
 */
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { CH1 } from '../../src/data/story/ch1';
import { QUEST_ITEMS } from '../../src/data/story/questitems';
import { generate } from '../../src/core/gen';
import type { GameMap } from '../../src/core/map';
import type { Cond, Dialog, Effect } from '../../src/core/story';

const root = join(__dirname, '..', '..');
const roster = new Set([...readFileSync(join(root, 'docs/ROSTER.md'), 'utf8').matchAll(/`([a-z_0-9]+)`/g)].map((m) => m[1]));
const api = readFileSync(join(root, 'src/audio/api.ts'), 'utf8');
const union = (name: string): Set<string> => {
  const m = api.match(new RegExp(`export type ${name} =([^;]+);`));
  return new Set([...(m?.[1] ?? '').matchAll(/'([a-z0-9_]+)'/g)].map((x) => x[1]));
};
const TRACKS = union('Track'), AMBIENCE = union('Ambience');

/** Karten, Gegenstände, Läden anderer Teile (andere Helfer) */
const EXTERNAL_MAPS: Record<string, string[]> = { hohenast: ['south'] };
const EXTERNAL_ITEMS = new Set(['potion_hp', 'potion_mp', 'potion_sta', 'ember', 'hide', 'bone', 'silver',
  'art_tidebreaker', 'art_bellrune', 'art_abbey_door', 'art_ferry_cloak', 'art_sister_ring', 'art_edda_medal']);
const SHOPS = new Set(['shop_grauhafen', 'shop_moor']);
const UNLOCKS = new Set(['orb:ice', 'orb:light', 'summon:wisp', 'ammo:net', 'ammo:silver', 'shield:tower']);
/** Merker, die das Spiel selbst setzt (Übungshof-Lektionen) */
const GAME_FLAGS = new Set(['yard_done']);

const maps = Object.fromEntries(CH1.maps.map((m) => [m.id, m]));
const npcs = Object.fromEntries(CH1.npcs.map((n) => [n.id, n]));
const dialogs = Object.fromEntries(CH1.dialogs.map((d) => [d.id, d]));
const quests = Object.fromEntries(CH1.quests.map((q) => [q.id, q]));
const scenes = Object.fromEntries(CH1.scenes.map((s) => [s.id, s]));
const lore = Object.fromEntries(CH1.lore.map((l) => [l.id, l]));
const comps = Object.fromEntries((CH1.companions ?? []).map((c) => [c.id, c]));

// Alle Wirkungen und Bedingungen einsammeln
const effects: { where: string; e: Effect }[] = [];
const conds: { where: string; c: Cond }[] = [];
const addC = (where: string, cs?: Cond[]) => { for (const c of cs ?? []) { conds.push({ where, c }); if (c.not) conds.push({ where, c: c.not }); for (const a of c.any ?? []) conds.push({ where, c: a }); } };
const addE = (where: string, es?: Effect[]) => { for (const e of es ?? []) effects.push({ where, e }); };
for (const d of CH1.dialogs) for (const nd of d.nodes) {
  addE(`${d.id}:${nd.id}`, nd.fx); addC(`${d.id}:${nd.id}`, nd.if);
  for (const op of nd.opts ?? []) { addE(`${d.id}:${nd.id}:opt`, op.fx); addC(`${d.id}:${nd.id}:opt`, op.if); }
}
for (const q of CH1.quests) { addE(q.id + ':reward', q.reward); q.stages.forEach((s, i) => addE(`${q.id}:${i}`, s.fx)); }
for (const s of CH1.scenes) for (const st of s.steps) if ('fx' in st) addE(s.id, st.fx);
for (const n of CH1.npcs) addC(n.id, n.if);

const pickups = new Set<string>();
for (const m of CH1.maps) for (const p of m.props ?? []) if (p.use?.startsWith('pickup:')) pickups.add(p.use.slice(7));
const evGroups = new Set(CH1.maps.flatMap((m) => (m.foes ?? []).filter((f) => f.once?.startsWith('ev_')).map((f) => f.once!)));
const itemKnown = (id: string) => id in QUEST_ITEMS || EXTERNAL_ITEMS.has(id);
const speakers = new Set([...Object.keys(npcs), ...roster, ...Object.keys(comps), 'hero', '']);

// Erreichbarkeit
const genCache: Record<string, GameMap> = {};
const gen = (id: string): GameMap => (genCache[id] ??= generate(maps[id]));
const reachCache: Record<string, Uint8Array> = {};
function reachable(id: string): Uint8Array {
  if (reachCache[id]) return reachCache[id];
  const m = gen(id), def = maps[id];
  const st = def.spawns.start ?? Object.values(def.spawns)[0];
  const seen = new Uint8Array(m.w * m.h), q: number[] = [];
  const s0 = (st[1] | 0) * m.w + (st[0] | 0);
  seen[s0] = 1; q.push(s0);
  while (q.length) {
    const c = q.pop()!, x = c % m.w, y = (c / m.w) | 0;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, ny = y + dy;
      if (!m.inside(nx, ny)) continue;
      const k = ny * m.w + nx;
      if (seen[k] || m.solid[k] !== 0) continue;
      seen[k] = 1; q.push(k);
    }
  }
  return (reachCache[id] = seen);
}
/** Punkt oder ein Nachbarfeld erreichbar (Interaktion auf Armlänge) */
function canReach(id: string, x: number, y: number): boolean {
  const m = gen(id), seen = reachable(id);
  for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
    const tx = (x | 0) + i, ty = (y | 0) + j;
    if (m.inside(tx, ty) && seen[ty * m.w + tx]) return true;
  }
  return false;
}

describe('Kapitel 1: Umfang', () => {
  it('hat genug Inhalt', () => {
    expect(CH1.quests.filter((q) => q.main).length).toBeGreaterThanOrEqual(4);
    expect(CH1.quests.filter((q) => !q.main && !q.companion).length).toBeGreaterThanOrEqual(8);
    expect(CH1.quests.some((q) => q.companion === 'mirela')).toBe(true);
    expect(CH1.lore.length).toBeGreaterThanOrEqual(10);
    expect(CH1.maps.map((m) => m.id).sort()).toEqual(['abtei', 'fluesterwald', 'grauhafen', 'grauhafen_yard', 'sturmklippen', 'weidenmoor']);
  });
  it('IDs sind eindeutig', () => {
    for (const list of [CH1.maps, CH1.npcs, CH1.dialogs, CH1.quests, CH1.scenes, CH1.lore]) {
      const ids = list.map((x) => x.id);
      expect(new Set(ids).size, ids.join(',')).toBe(ids.length);
    }
  });
});

describe('Kapitel 1: Karten', () => {
  for (const m of CH1.maps) {
    it(`${m.id}: Verweise`, () => {
      expect(TRACKS.has(m.music), m.music).toBe(true);
      if (m.ambient) expect(AMBIENCE.has(m.ambient), m.ambient).toBe(true);
      for (const e of m.exits) {
        const target = maps[e.to];
        if (target) expect(target.spawns[e.spawn], `${m.id} → ${e.to}:${e.spawn}`).toBeDefined();
        else expect(EXTERNAL_MAPS[e.to]?.includes(e.spawn), `${m.id} → ${e.to}`).toBe(true);
      }
      for (const n of m.npcs ?? []) expect(npcs[n.id], n.id).toBeDefined();
      for (const f of m.foes ?? []) expect(roster.has(f.id), f.id).toBe(true);
      for (const p of m.props ?? []) {
        if (p.use?.startsWith('read:')) expect(lore[p.use.slice(5)], p.use).toBeDefined();
        if (p.use?.startsWith('pickup:')) expect(itemKnown(p.use.slice(7)), p.use).toBe(true);
      }
    });
    it(`${m.id}: alles erreichbar`, () => {
      const pts: [string, number, number][] = [];
      for (const k in m.spawns) pts.push(['spawn ' + k, ...m.spawns[k]]);
      for (const e of m.exits) pts.push(['exit ' + e.to, e.x, e.y]);
      for (const n of m.npcs ?? []) pts.push(['npc ' + n.id, n.x, n.y]);
      for (const a of m.altars ?? []) pts.push(['altar', a[0], a[1]]);
      for (const c of m.chests ?? []) pts.push(['chest ' + c.id, c.x, c.y]);
      for (const f of m.foes ?? []) pts.push(['foe ' + f.id, f.x, f.y]);
      for (const p of m.props ?? []) if (p.use) pts.push(['prop ' + p.use, p.x, p.y]);
      for (const q of CH1.quests) for (const s of q.stages) if (s.goal?.reach === m.id) pts.push(['reach ' + q.id, s.goal.x!, s.goal.y!]);
      const bad = pts.filter(([, x, y]) => !canReach(m.id, x, y)).map((p) => `${p[0]} (${p[1]},${p[2]})`);
      expect(bad, m.id).toEqual([]);
    });
  }
  it('Ausgänge führen hin und zurück', () => {
    for (const m of CH1.maps) for (const e of m.exits) {
      const t = maps[e.to];
      if (!t) continue;
      expect(t.exits.some((b) => b.to === m.id), `${e.to} hat keinen Weg zurück nach ${m.id}`).toBe(true);
    }
  });
});

describe('Kapitel 1: Dialoge', () => {
  const ends = (d: Dialog): boolean => {
    const ids = new Set(d.nodes.map((x) => x.id));
    // Jedes Ziel existiert
    for (const nd of d.nodes) {
      if (nd.next) expect(ids.has(nd.next), `${d.id}:${nd.id} next ${nd.next}`).toBe(true);
      for (const op of nd.opts ?? []) if (op.to) expect(ids.has(op.to), `${d.id}:${nd.id} → ${op.to}`).toBe(true);
      expect(speakers.has(nd.who), `${d.id}:${nd.id} Sprecher ${nd.who}`).toBe(true);
    }
    // Erreichbar von Einstiegen
    const byId = Object.fromEntries(d.nodes.map((x) => [x.id, x]));
    const start = d.nodes.filter((x) => x.entry).map((x) => x.id);
    if (!start.length) start.push(d.nodes[0].id);
    const seen = new Set<string>(start), stack = [...start];
    while (stack.length) {
      const nd = byId[stack.pop()!];
      const outs = [nd.next, ...(nd.opts ?? []).map((x) => x.to)].filter((x): x is string => !!x);
      for (const t of outs) if (!seen.has(t)) { seen.add(t); stack.push(t); }
    }
    const unreached = d.nodes.filter((x) => !seen.has(x.id)).map((x) => x.id);
    expect(unreached, `${d.id}: unerreichbare Knoten`).toEqual([]);
    // Jeder Knoten kann enden (Knoten ohne Antworten/Weiter oder Antwort ohne Ziel)
    const canEnd = new Set<string>();
    let changed = true;
    while (changed) {
      changed = false;
      for (const nd of d.nodes) {
        if (canEnd.has(nd.id)) continue;
        const opts = nd.opts ?? [];
        const ok = (!nd.next && !opts.length) || opts.some((x) => !x.to || canEnd.has(x.to)) || (!!nd.next && canEnd.has(nd.next));
        if (ok) { canEnd.add(nd.id); changed = true; }
      }
    }
    const stuck = d.nodes.filter((x) => !canEnd.has(x.id)).map((x) => x.id);
    expect(stuck, `${d.id}: Sackgassen`).toEqual([]);
    return true;
  };
  for (const d of CH1.dialogs) it(d.id, () => expect(ends(d)).toBe(true));
  it('jede Person hat einen gültigen Dialog, jeder Dialog eine Person', () => {
    for (const n of CH1.npcs) if (n.dialog) expect(dialogs[n.dialog], n.id).toBeDefined();
    const used = new Set(CH1.npcs.map((n) => n.dialog));
    for (const d of CH1.dialogs) expect(used.has(d.id), d.id).toBe(true);
  });
});

describe('Kapitel 1: Wirkungen und Bedingungen', () => {
  it('Wirkungen verweisen auf Vorhandenes', () => {
    const errs: string[] = [];
    for (const { where, e } of effects) {
      if (e.quest && !quests[e.quest]) errs.push(`${where}: Quest ${e.quest}`);
      if (e.give && !itemKnown(e.give)) errs.push(`${where}: give ${e.give}`);
      if (e.take && !itemKnown(e.take)) errs.push(`${where}: take ${e.take}`);
      if (e.unlock && !UNLOCKS.has(e.unlock)) errs.push(`${where}: unlock ${e.unlock}`);
      if (e.scene && !scenes[e.scene]) errs.push(`${where}: Szene ${e.scene}`);
      if (e.codex && !lore[e.codex]) errs.push(`${where}: Kodex ${e.codex}`);
      if (e.fight && !evGroups.has(e.fight)) errs.push(`${where}: Kampf ${e.fight}`);
      if (e.shop && !SHOPS.has(e.shop)) errs.push(`${where}: Laden ${e.shop}`);
      if (e.join && !comps[e.join]) errs.push(`${where}: join ${e.join}`);
      if (e.hide && !npcs[e.hide]) errs.push(`${where}: hide ${e.hide}`);
      if (e.goto) {
        const ok = maps[e.goto] ? !!maps[e.goto].spawns[e.spawn ?? 'start'] : EXTERNAL_MAPS[e.goto]?.includes(e.spawn ?? '');
        if (!ok) errs.push(`${where}: goto ${e.goto}:${e.spawn}`);
      }
    }
    expect(errs).toEqual([]);
  });
  it('Bedingungen verweisen auf Vorhandenes', () => {
    const errs: string[] = [];
    for (const { where, c } of conds) {
      if (c.quest && !quests[c.quest]) errs.push(`${where}: Quest ${c.quest}`);
      if (c.item && !itemKnown(c.item)) errs.push(`${where}: Gegenstand ${c.item}`);
      if (c.companion && !comps[c.companion]) errs.push(`${where}: Begleiter ${c.companion}`);
    }
    expect(errs).toEqual([]);
  });
  it('jede Ereignis-Gruppe wird ausgelöst', () => {
    const fought = new Set(effects.map((x) => x.e.fight).filter(Boolean));
    for (const g of evGroups) expect(fought.has(g), g).toBe(true);
  });
  it('Szenen-Sprecher sind bekannt', () => {
    for (const s of CH1.scenes) for (const st of s.steps) if ('say' in st) expect(speakers.has(st.say), `${s.id}: ${st.say}`).toBe(true);
  });
});

describe('Kapitel 1: Quests', () => {
  const setFlags = new Set([...effects.map((x) => x.e.set), ...effects.map((x) => x.e.add)].filter((x): x is string => !!x));
  const given = new Set(effects.map((x) => x.e.give).filter((x): x is string => !!x));
  const foesOnMaps = new Set(CH1.maps.flatMap((m) => (m.foes ?? []).map((f) => f.id)));
  for (const q of CH1.quests) {
    it(`${q.id}: wird gestartet und ist abschließbar`, () => {
      const starts = effects.some(({ e, where }) => e.quest === q.id && (e.to === undefined || e.to === 'active') && !where.startsWith(q.id + ':'));
      expect(starts, `${q.id} wird nirgends gestartet`).toBe(true);
      if (q.giver) expect(npcs[q.giver] ?? comps[q.giver], q.giver).toBeDefined();
      expect(q.stages.length).toBeGreaterThan(0);
      q.stages.forEach((s, i) => {
        const g = s.goal;
        expect(g, `${q.id}:${i} ohne Ziel`).toBeDefined();
        if (!g) return;
        if (g.kill) { expect(roster.has(g.kill), g.kill).toBe(true); expect(foesOnMaps.has(g.kill), `${g.kill} steht auf keiner Karte`).toBe(true); }
        if (g.talk) expect(npcs[g.talk], g.talk).toBeDefined();
        if (g.reach) { expect(maps[g.reach], g.reach).toBeDefined(); expect(canReach(g.reach, g.x!, g.y!), `${q.id}:${i} Ziel erreichbar`).toBe(true); }
        if (g.item) expect(given.has(g.item) || pickups.has(g.item) || EXTERNAL_ITEMS.has(g.item), `${q.id}:${i} ${g.item} erhältlich`).toBe(true);
        if (g.flag) expect(setFlags.has(g.flag) || GAME_FLAGS.has(g.flag), `${q.id}:${i} Merker ${g.flag} wird nie gesetzt`).toBe(true);
        if (s.map) expect(maps[s.map], `${q.id}:${i} Markerkarte ${s.map}`).toBeDefined();
      });
    });
  }
  it('Begleiter sind vollständig', () => {
    for (const c of CH1.companions ?? []) {
      expect(npcs[c.npc]).toBeDefined();
      expect(quests[c.quest]?.companion).toBe(c.id);
      expect(roster.has(c.foe), c.foe).toBe(true);
      expect(effects.some(({ e }) => e.join === c.id)).toBe(true);
    }
  });
});
