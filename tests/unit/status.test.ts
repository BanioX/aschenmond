/** Zustände und Gegner-Eigenschaften wirken so, wie Daten und Wiki es beschreiben. */
import { describe, expect, it } from 'vitest';
import { FOES } from '../../src/data/foes';
import { World } from '../../src/core/world';
import { Actor, SI } from '../../src/core/actor';
import { AiBrain } from '../../src/core/ai';
import { generate, type MapDef } from '../../src/core/gen';
import { BLIND_MISS } from '../../src/data/elements';

const ARENA: MapDef = { id: 'test_arena', name: ['Arena', 'Arena'], ch: 1, kind: 'arena', layout: 'arena', w: 34, h: 34, theme: 'stone', music: 'boss', light: 'outdoor', spawns: { start: [17, 17] }, exits: [] };

function makeWorld(): { w: World; hero: Actor } {
  const w = new World(generate(ARENA), 99, { time: 300 });
  w.foes = FOES;
  w.brain = new AiBrain();
  const hero = new Actor();
  hero.kind = 'hero'; hero.team = 0; hero.x = 17; hero.y = 17; hero.hp = hero.hpMax = 1e7; hero.r = 0.4; hero.crit = 0;
  w.hero = hero; w.add(hero);
  return { w, hero };
}

describe('Zustände', () => {
  it('Geblendete verfehlen etwa so oft wie angegeben', () => {
    const { w, hero } = makeWorld();
    const foe = w.spawn('ash_ghoul', 18, 17);
    hero.st[SI.blind] = 999;
    let miss = 0;
    for (let i = 0; i < 400; i++) { foe.hp = foe.hpMax = 1e7; if (w.hit(hero, foe, { base: 1, quiet: true }) === 'miss') miss++; }
    expect(miss / 400).toBeGreaterThan(BLIND_MISS - 0.1);
    expect(miss / 400).toBeLessThan(BLIND_MISS + 0.1);
  });
  it('Schwere Treffer machen Gegner verwundbar', () => {
    const { w, hero } = makeWorld();
    const foe = w.spawn('drowned', 18, 17);
    foe.hp = foe.hpMax = 1e7;
    w.hit(hero, foe, { base: 5, heavy: true, quiet: true });
    expect(foe.has('vulnerable')).toBe(true);
  });
  it('Schwarm-Gegner treffen in der Gruppe härter', () => {
    const { w, hero } = makeWorld();
    const a = w.spawn('ash_ghoul', 18, 17);
    a.crit = 0;
    const before = hero.hp; w.hit(a, hero, { base: 10, quiet: true, crit: false });
    const alone = before - hero.hp;
    w.spawn('ash_ghoul', 18.5, 17.5); w.spawn('ash_ghoul', 18.5, 16.5);
    const b2 = hero.hp; w.hit(a, hero, { base: 10, quiet: true, crit: false });
    expect(b2 - hero.hp).toBeGreaterThan(alone);
  });
});
