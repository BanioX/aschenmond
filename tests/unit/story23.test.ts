/**
 * Prüft Kapitel 2, Kapitel 3 und das Finale: Verweise, Erreichbarkeit der Karten, Dialoge ohne Sackgassen,
 * Quests startbar und abschließbar, Enden erreichbar.
 */
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { generate } from '../../src/core/gen';
import type { Cond, Dialog, Effect, SceneStep } from '../../src/core/story';
import type { Chapter } from '../../src/data/story/index';
import { CH2 } from '../../src/data/story/ch2';
import { CH3 } from '../../src/data/story/ch3';
import { FINAL, EPILOGUES } from '../../src/data/story/final';
import { QUEST_ITEMS } from '../../src/data/story/questitems';
import type { StoryMap } from '../../src/data/story/ch2/kit';

const PARTS: Chapter[] = [CH2, CH3, FINAL];
const roster = new Set([...readFileSync(join(__dirname, '../../docs/ROSTER.md'), 'utf8').matchAll(/`([a-z0-9_]+)`/g)].map((m) => m[1]));
const CH1_MAPS = new Set(['grauhafen_yard', 'grauhafen', 'sturmklippen', 'fluesterwald', 'weidenmoor', 'abtei']);
const maps = PARTS.flatMap((p) => p.maps) as StoryMap[];
const mapById = new Map(maps.map((m) => [m.id, m]));
const npcs = PARTS.flatMap((p) => p.npcs);
const npcIds = new Set(npcs.map((n) => n.id));
const dialogs = PARTS.flatMap((p) => p.dialogs);
const dlgIds = new Set(dialogs.map((d) => d.id));
const quests = PARTS.flatMap((p) => p.quests);
const questIds = new Set(quests.map((q) => q.id));
const scenes = PARTS.flatMap((p) => p.scenes);
const sceneIds = new Set(scenes.map((s) => s.id));
const lore = PARTS.flatMap((p) => p.lore);
const loreIds = new Set(lore.map((l) => l.id));
const companions = PARTS.flatMap((p) => p.companions ?? []);
const endings = PARTS.flatMap((p) => p.endings ?? []);
const SPEAKERS = new Set(['', 'hero', 'mirela', 'brannoc', 'vesna', ...npcIds, ...roster]);

// ---- alle Wirkungen und Bedingungen einsammeln
const effects: Effect[] = [];
const conds: Cond[] = [];
const stepFx = (steps: SceneStep[]) => { for (const s of steps) if ('fx' in s) effects.push(...s.fx); };
for (const d of dialogs) for (const n of d.nodes) {
  effects.push(...(n.fx ?? [])); conds.push(...(n.if ?? []));
  for (const o of n.opts ?? []) { effects.push(...(o.fx ?? [])); conds.push(...(o.if ?? [])); }
}
for (const q of quests) { effects.push(...(q.reward ?? [])); for (const s of q.stages) effects.push(...(s.fx ?? [])); }
for (const s of scenes) stepFx(s.steps);
for (const e of endings) { stepFx(e.steps); conds.push(...e.if); }
for (const e of EPILOGUES) { stepFx(e.steps); conds.push(...e.if); }
for (const m of maps) for (const en of m.enter ?? []) { effects.push(...en.fx); conds.push(...(en.if ?? [])); effects.push({ set: en.once }); }
for (const n of npcs) conds.push(...(n.if ?? []));
const flagsSet = new Map<string, Set<number>>();
for (const e of effects) for (const f of [e.set, e.add]) if (f !== undefined) { if (!flagsSet.has(f)) flagsSet.set(f, new Set()); flagsSet.get(f)!.add(e.v ?? 1); }
const given = new Set(effects.filter((e) => e.give).map((e) => e.give!));
const started = new Set(effects.filter((e) => e.quest && e.to === 'active').map((e) => e.quest!));
const onceIds = new Set(maps.flatMap((m) => (m.foes ?? []).filter((f) => f.once).map((f) => f.once!)));
const flatConds = (c: Cond): Cond[] => [c, ...(c.not ? flatConds(c.not) : []), ...(c.any ?? []).flatMap(flatConds)];
const allConds = conds.flatMap(flatConds);
/** Gegenstände, die von anderswo kommen (Händler, Beute, Kapitel 1) */
const EXTERNAL_ITEM = (id: string) => /^(potion_|art_)/.test(id);

describe('Kapitel 2, 3, Finale: Umfang', () => {
  it('genug Quests, Kodex, Begleiter, Enden', () => {
    expect(quests.filter((q) => q.main).length).toBeGreaterThanOrEqual(8);
    expect(quests.filter((q) => !q.main && !q.companion).length).toBeGreaterThanOrEqual(12);
    expect(quests.filter((q) => q.companion).length).toBe(2);
    expect(lore.length).toBeGreaterThanOrEqual(14);
    expect(companions.map((c) => c.id).sort()).toEqual(['brannoc', 'vesna']);
    expect(endings.length).toBe(3);
  });
  it('IDs sind eindeutig', () => {
    for (const xs of [maps, npcs, dialogs, quests, scenes, lore]) {
      const ids = (xs as { id: string }[]).map((x) => x.id);
      expect(new Set(ids).size, ids.join(',')).toBe(ids.length);
    }
  });
});

describe('Verweise', () => {
  it('Personen: Dialoge vorhanden, jede Person steht auf einer Karte', () => {
    const placed = new Set(maps.flatMap((m) => (m.npcs ?? []).map((n) => n.id)));
    for (const n of npcs) {
      if (n.dialog) expect(dlgIds.has(n.dialog), n.id + ' → ' + n.dialog).toBe(true);
      if (n.role !== 'villain') expect(placed.has(n.id), 'nicht platziert: ' + n.id).toBe(true);
    }
    for (const id of placed) expect(npcIds.has(id), 'unbekannte Person auf Karte: ' + id).toBe(true);
  });
  it('Begleiter verweisen auf Person, Quest und Kampfwerte', () => {
    for (const c of companions) {
      expect(npcIds.has(c.npc)).toBe(true);
      expect(questIds.has(c.quest)).toBe(true);
      expect(roster.has(c.foe), c.foe).toBe(true);
    }
  });
  it('Gegner auf Karten stehen in der Gegner-Liste', () => {
    for (const m of maps) for (const f of m.foes ?? []) expect(roster.has(f.id), m.id + ': ' + f.id).toBe(true);
  });
  it('Ausgänge führen zu bekannten Karten und Spawns', () => {
    for (const m of maps) for (const e of m.exits) {
      const t = mapById.get(e.to);
      if (t) expect(t.spawns[e.spawn], `${m.id} → ${e.to}:${e.spawn}`).toBeDefined();
      else expect(CH1_MAPS.has(e.to), `${m.id} → ${e.to}`).toBe(true);
    }
  });
  it('Wirkungen verweisen auf Bekanntes', () => {
    for (const e of effects) {
      if (e.quest) expect(questIds.has(e.quest), 'Quest ' + e.quest).toBe(true);
      if (e.scene) expect(sceneIds.has(e.scene), 'Szene ' + e.scene).toBe(true);
      if (e.codex) expect(loreIds.has(e.codex), 'Kodex ' + e.codex).toBe(true);
      if (e.goto) { const t = mapById.get(e.goto); expect(t, 'Karte ' + e.goto).toBeDefined(); expect(t!.spawns[e.spawn ?? 'start'], e.goto + ':' + e.spawn).toBeDefined(); }
      if (e.give && e.give.startsWith('q_')) expect(QUEST_ITEMS[e.give], 'Quest-Gegenstand ' + e.give).toBeDefined();
      if (e.take) expect(given.has(e.take), 'nimmt nie gegebenes ' + e.take).toBe(true);
      if (e.unlock) expect(e.unlock).toMatch(/^(orb|form|summon|ammo|shield):[a-z]+$/);
      if (e.join) expect(['brannoc', 'vesna']).toContain(e.join);
      if (e.fight) {
        const ok = e.fight === 'resume' || (e.fight.startsWith('yield:') && roster.has(e.fight.slice(6))) || onceIds.has(e.fight);
        expect(ok, 'fight ' + e.fight).toBe(true);
      }
      if (e.shop) expect(['shop_hohenast', 'shop_still', 'shop_lichtwacht']).toContain(e.shop);
    }
  });
  it('Bedingungen verweisen auf Bekanntes', () => {
    for (const c of allConds) {
      if (c.quest) expect(questIds.has(c.quest), 'Quest ' + c.quest).toBe(true);
      if (c.item) expect(given.has(c.item) || EXTERNAL_ITEM(c.item), 'Gegenstand ' + c.item).toBe(true);
      if (c.flag && !c.flag.startsWith('never_')) expect(flagsSet.has(c.flag), 'Merker nie gesetzt: ' + c.flag).toBe(true);
    }
  });
});

describe('Dialoge', () => {
  const check = (d: Dialog) => {
    const ids = new Set(d.nodes.map((n) => n.id));
    expect(ids.size, d.id).toBe(d.nodes.length);
    expect(d.nodes.some((n) => n.entry), d.id + ' ohne Einstieg').toBe(true);
    for (const n of d.nodes) {
      expect(SPEAKERS.has(n.who), `${d.id}:${n.id} Sprecher ${n.who}`).toBe(true);
      expect(n.text[0].length > 0 && n.text[1].length > 0, `${d.id}:${n.id} Text`).toBe(true);
      if (n.next) expect(ids.has(n.next), `${d.id}:${n.id} → ${n.next}`).toBe(true);
      for (const o of n.opts ?? []) {
        if (o.to) expect(ids.has(o.to), `${d.id}:${n.id} → ${o.to}`).toBe(true);
        expect(o.text[0].length > 0 && o.text[1].length > 0).toBe(true);
      }
      if (n.opts?.length) {
        // mindestens eine Antwort ohne Bedingung und ohne „einmalig“ → nie ohne Ausweg
        expect(n.opts.some((o) => !o.if && !o.once), `${d.id}:${n.id} kann ohne Antwort enden`).toBe(true);
      }
    }
    // jeder Knoten erreichbar (Einstieg oder Ziel)
    const reach = new Set(d.nodes.filter((n) => n.entry).map((n) => n.id));
    let grew = true;
    while (grew) {
      grew = false;
      for (const n of d.nodes) if (reach.has(n.id)) for (const t of [n.next, ...(n.opts ?? []).map((o) => o.to)]) if (t && !reach.has(t)) { reach.add(t); grew = true; }
    }
    for (const n of d.nodes) expect(reach.has(n.id), `${d.id}:${n.id} unerreichbar`).toBe(true);
  };
  for (const d of dialogs) it(d.id, () => check(d));
});

describe('Quests', () => {
  for (const q of quests) it(q.id, () => {
    expect(started.has(q.id), q.id + ' wird nie begonnen').toBe(true);
    expect(q.stages.length).toBeGreaterThan(0);
    for (const s of q.stages) {
      const g = s.goal;
      if (!g) continue;
      if (g.kill) {
        expect(roster.has(g.kill), g.kill).toBe(true);
        const total = maps.flatMap((m) => m.foes ?? []).filter((f) => f.id === g.kill).reduce((a, f) => a + (f.n ?? 1), 0);
        expect(total, `${q.id}: zu wenige ${g.kill}`).toBeGreaterThanOrEqual(g.n ?? 1);
      }
      if (g.talk) expect(npcIds.has(g.talk)).toBe(true);
      if (g.reach) { const m = mapById.get(g.reach); expect(m, g.reach).toBeDefined(); expect(g.x! > 0 && g.y! > 0 && g.x! < m!.w && g.y! < m!.h).toBe(true); }
      if (g.item) expect(given.has(g.item), g.item).toBe(true);
      if (g.flag) expect(flagsSet.has(g.flag), `${q.id}: Merker ${g.flag} wird nie gesetzt`).toBe(true);
      if (s.map) expect(mapById.has(s.map) || CH1_MAPS.has(s.map)).toBe(true);
    }
  });
});

describe('Enden', () => {
  it('jedes Ende ist über die Finale-Wahl erreichbar', () => {
    for (const e of endings) for (const c of e.if) {
      if (c.flag) {
        const vals = flagsSet.get(c.flag);
        expect(vals, e.id + ': ' + c.flag).toBeDefined();
        if (c.is !== undefined) expect(vals!.has(c.is), `${e.id}: ${c.flag}=${c.is}`).toBe(true);
      }
    }
    const ids = new Set(effects.filter((x) => x.ending).map((x) => x.ending));
    for (const e of endings) expect(ids.has(e.id), 'Ende nie ausgelöst: ' + e.id).toBe(true);
  });
});

describe('Karten erzeugen und begehbar', () => {
  for (const def of maps) it(def.id, () => {
    const m = generate(def);
    const start = def.spawns.start ?? Object.values(def.spawns)[0];
    const seen = new Uint8Array(m.w * m.h);
    const q: number[] = [];
    const push = (x: number, y: number) => { if (!m.inside(x, y)) return; const i = y * m.w + x; if (seen[i] || m.solid[i] !== 0) return; seen[i] = 1; q.push(i); };
    push(start[0] | 0, start[1] | 0);
    while (q.length) { const i = q.pop()!; const x = i % m.w, y = (i / m.w) | 0; push(x + 1, y); push(x - 1, y); push(x, y + 1); push(x, y - 1); }
    const ok = (x: number, y: number) => seen[(y | 0) * m.w + (x | 0)] === 1;
    const pts: [string, number, number][] = [];
    for (const k in def.spawns) pts.push(['Spawn ' + k, ...def.spawns[k]]);
    for (const e of def.exits) pts.push(['Ausgang ' + e.to, e.x, e.y]);
    for (const n of def.npcs ?? []) pts.push(['Person ' + n.id, n.x, n.y]);
    for (const a of def.altars ?? []) pts.push(['Altar', a[0], a[1]]);
    for (const c of def.chests ?? []) pts.push(['Truhe ' + c.id, c.x, c.y]);
    for (const f of def.foes ?? []) pts.push(['Gegner ' + f.id, f.x, f.y]);
    for (const qd of quests) for (const s of qd.stages) if (s.goal?.reach === def.id) pts.push([qd.id + ' Ziel', s.goal.x!, s.goal.y!]);
    for (const [name, x, y] of pts) expect(ok(x, y), `${def.id}: ${name} (${x},${y}) nicht erreichbar`).toBe(true);
  });
});
