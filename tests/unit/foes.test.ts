/**
 * Gegner-Daten: alle IDs aus docs/ROSTER.md vorhanden, Werte vollständig, und jede Vorlage kämpft
 * in einer echten World (Arena, KI) 20 s ohne Ausnahme. Bosse wechseln ihre Phasen.
 */
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { FOES, BOSS_LINES } from '../../src/data/foes';
import { World } from '../../src/core/world';
import { Actor } from '../../src/core/actor';
import { AiBrain } from '../../src/core/ai';
import { generate, type MapDef } from '../../src/core/gen';
import { HUMAN_ANIMS, BEAST_ANIMS } from '../../src/art/rig';

const roster = [...readFileSync(new URL('../../docs/ROSTER.md', import.meta.url), 'utf8').matchAll(/`([a-z][a-z0-9_]*)`/g)].map((m) => m[1]);

const ARENA: MapDef = { id: 'test_arena', name: ['Arena', 'Arena'], ch: 1, kind: 'arena', layout: 'arena', w: 34, h: 34, theme: 'stone', music: 'boss', light: 'outdoor', spawns: { start: [17, 17] }, exits: [] };

function makeWorld(): { w: World; hero: Actor } {
  const map = generate(ARENA);
  const w = new World(map, 1234, { time: 300 });
  w.foes = FOES;
  w.brain = new AiBrain();
  const hero = new Actor();
  hero.kind = 'hero'; hero.team = 0; hero.x = 17; hero.y = 17; hero.hp = hero.hpMax = 1e7; hero.r = 0.4;
  w.hero = hero; w.add(hero);
  return { w, hero };
}

describe('Gegner-Liste', () => {
  it('enthält alle IDs aus docs/ROSTER.md', () => {
    expect(roster.length).toBeGreaterThan(45);
    for (const id of roster) expect(FOES[id], id).toBeDefined();
  });
  it('mindestens 30 Gegnerarten, 6 Häscher, 3 Kapitel-Bosse, 1 Endboss', () => {
    const v = Object.values(FOES);
    expect(v.filter((d) => d.ch && d.ch >= 1 && d.ch <= 3 && (d.rank === 'minion' || d.rank === 'elite')).length).toBeGreaterThanOrEqual(30);
    expect(v.filter((d) => d.rank === 'mini').length).toBe(6);
    expect(v.filter((d) => d.rank === 'boss').length).toBe(3);
    expect(v.filter((d) => d.rank === 'final').length).toBe(1);
  });
  it('jede Vorlage ist vollständig', () => {
    for (const d of Object.values(FOES)) {
      expect(d.name?.[0], d.id).toBeTruthy(); expect(d.name?.[1], d.id).toBeTruthy();
      expect(d.desc?.[0], d.id).toBeTruthy(); expect(d.desc?.[1], d.id).toBeTruthy();
      const valid = d.look.t === 'human' ? HUMAN_ANIMS : BEAST_ANIMS;
      for (const a of d.anims ?? []) expect(valid[a], d.id + ':' + a).toBeDefined();
      for (const k of d.attacks) {
        expect(valid[k.anim!], d.id + ':' + k.id).toBeDefined();
        expect(k.tell, d.id + ':' + k.id).toBeGreaterThanOrEqual(0.2);
        if (k.kind === 'shot' || k.kind === 'cast' || k.kind === 'rain') expect(k.proj, d.id + ':' + k.id).toBeDefined();
        if (k.kind === 'summon') expect(FOES[k.summon!], d.id + ':' + k.summon).toBeDefined();
      }
      if (d.loot) expect(d.loot).toMatch(/^(ch[123]_(minion|elite|mini|boss)|final)$/);
      for (const p of d.phases ?? []) {
        for (const id of p.attacks) expect(d.attacks.some((k) => k.id === id), d.id + ':' + id).toBe(true);
        if (p.summon) expect(FOES[p.summon], p.summon).toBeDefined();
        if (p.line) expect(BOSS_LINES[p.line], p.line).toBeDefined();
      }
      if (d.phases) { expect(d.phases[0].below).toBeGreaterThanOrEqual(1); expect(BOSS_LINES[d.id + '_intro'], d.id).toBeDefined(); }
    }
  });
  it('Begleiter haben eine Fähigkeit (_special)', () => {
    for (const id of ['comp_mirela', 'comp_brannoc', 'comp_vesna']) expect(FOES[id].attacks.some((k) => k.id === id.slice(5) + '_special')).toBe(true);
  });
});

describe('Gegner im Kampf', () => {
  for (const d of Object.values(FOES)) {
    if (d.id.startsWith('sum_') || d.id.startsWith('comp_')) continue;
    it(`${d.id} kämpft 20 s`, () => {
      const { w, hero } = makeWorld();
      const a = w.spawn(d.id, 20.5, 17);
      a.aggro = true;
      let attacked = false;
      for (let i = 0; i < 1200; i++) {
        w.step();
        if (a.atk) attacked = true;
        // Held ein wenig bewegen, damit Fernkämpfer und Ansturm Gelegenheit haben
        if (i % 240 === 120) { hero.x = 17 + ((i / 240) % 2 ? 4 : -4); }
      }
      if (d.attacks.length) expect(attacked, d.id).toBe(true);
      if (d.dmg > 0 && d.attacks.some((k) => k.dmg > 0 && k.kind !== 'heal')) expect(w.stats.heroTaken, d.id + ' trifft').toBeGreaterThan(0);
      expect(Number.isFinite(a.x) && Number.isFinite(a.y)).toBe(true);
    });
  }

  for (const d of Object.values(FOES).filter((f) => f.phases)) {
    it(`${d.id} wechselt die Phasen`, () => {
      const { w } = makeWorld();
      const a = w.spawn(d.id, 21, 17);
      a.aggro = true;
      const seen = new Set<number>();
      for (let i = 0; i < 1800; i++) {
        if (i === 120) a.hp = a.hpMax * 0.55;
        if (i === 600) a.hp = a.hpMax * 0.2;
        w.step();
        for (const e of w.events) if (e.type === 'bossPhase' && e.id === d.id) seen.add(e.n);
        w.events.length = 0;
        if (!a.alive) break;
      }
      expect(a.phase).toBe(d.phases!.length - 1);
      expect(seen.size).toBe(d.phases!.length - 1);
    });
  }

  for (const id of ['sum_boneguard', 'sum_wisp', 'comp_mirela', 'comp_brannoc', 'comp_vesna']) {
    it(`${id} kämpft für den Helden und nutzt die Fähigkeit`, () => {
      const { w } = makeWorld();
      const ally = w.spawn(id, 16, 17, 0, id.startsWith('sum_') ? 'summon' : 'ally');
      ally.owner = w.hero;
      const foe = w.spawn('dummy', 21, 17);
      foe.aggro = true;
      let attacked = false, special = false;
      for (let i = 0; i < 900; i++) {
        if (i === 450 && id.startsWith('comp_')) ally.aiMode = 9;
        w.step();
        if (ally.atk) { attacked = true; if (ally.atk.id.endsWith('_special')) special = true; }
      }
      expect(attacked).toBe(true);
      if (id.startsWith('comp_')) expect(special).toBe(true);
      expect(foe.hp).toBeLessThan(foe.hpMax);
    });
  }
});
