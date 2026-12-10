import { describe, expect, it } from 'vitest';
import { Rng } from '../../src/core/rng';
import { fresh } from '../../src/core/save';
import { STARTER } from '../../src/data/items';
import { addItem, equip, give, makeItem } from '../../src/core/items';
import { derive, gainXp, spendPoint, xpNeed, LEVEL_CAP } from '../../src/core/stats';
import { Mastery, unlocksAt } from '../../src/core/mastery';
import { masteryNeed } from '../../src/data/categories';

function starter() {
  const s = fresh();
  for (const id of Object.values(STARTER.equip)) { const it = give(s, id, 1)!; equip(s, it.uid); }
  return s;
}

describe('derive', () => {
  it('frischer Stand: sinnvolle Grundwerte', () => {
    const { stats, load } = derive(fresh());
    expect(stats.hpMax).toBeGreaterThan(80); expect(stats.hpMax).toBeLessThan(140);
    expect(stats.mpMax).toBeGreaterThanOrEqual(40); expect(stats.staMax).toBeGreaterThan(60);
    expect(stats.speed).toBeGreaterThan(2.5); expect(stats.speed).toBeLessThan(4);
    expect(stats.bonus.blade).toBe(0); expect(stats.spell).toBeGreaterThan(8);
    expect(load.blade).toBeNull(); expect(load.orb).toBe('fire'); expect(load.form).toBe('wolf'); expect(load.summon).toBe('boneguard');
  });
  it('Startausrüstung: Waffen, Schild, Rüstung', () => {
    const s = starter();
    const { stats, load } = derive(s);
    expect(load.blade?.kind).toBe('sword'); expect(load.rune?.kind).toBe('runeblade'); expect(load.ranged?.kind).toBe('bow');
    expect(load.shield).toBe('buckler');
    expect(stats.armor).toBeGreaterThan(derive(fresh()).stats.armor);
    expect(load.ammoCount).toBe(s.ammo);
  });
  it('Attribute und Ausrüstung wirken', () => {
    const s = starter();
    const a = derive(s).stats;
    s.hero.attr.str += 5; s.hero.attr.wil += 5;
    const b = derive(s).stats;
    expect(b.bonus.blade).toBeCloseTo(0.15); expect(b.bonus.orb).toBeCloseTo(0.15); expect(b.mpMax).toBeGreaterThan(a.mpMax); expect(b.spell).toBeGreaterThan(a.spell);
    const ring = addItem(s, makeItem(new Rng(1), 'ring_grace_3', 30, 0, s));
    equip(s, ring.uid);
    expect(derive(s).extra.attr.dex).toBeGreaterThan(s.hero.attr.dex);
    const art = give(s, 'art_moon_ring', 1)!; equip(s, art.uid);
    expect(s.equip.ring2).toBe(art.uid);
  });
});

describe('Stufen', () => {
  it('Aufstieg gibt 3 Punkte, Grenze 40', () => {
    const s = fresh();
    expect(gainXp(s, xpNeed(1) - 1)).toEqual([]);
    expect(gainXp(s, 1)).toEqual([2]);
    expect(s.hero.points).toBe(3);
    expect(spendPoint(s, 'str')).toBe(true); expect(s.hero.attr.str).toBe(6);
    gainXp(s, 10_000_000);
    expect(s.hero.lvl).toBe(LEVEL_CAP); expect(s.hero.xp).toBe(0);
    expect(s.hero.points).toBe(3 * (LEVEL_CAP - 1) - 1);
  });
});

describe('Meisterschaft', () => {
  it('steigt, schaltet Kombos, Perks und Gestalten frei', () => {
    const s = fresh();
    const m = new Mastery(s);
    expect(m.level('blade')).toBe(0);
    const ups = m.addXp('blade', masteryNeed(1) + masteryNeed(2));
    expect(ups.map((u) => u.lvl)).toEqual([1, 2]);
    expect(ups[1].combos).toContain('cross');
    expect(m.combos()).toContain('cross'); expect(s.codex.combos).toContain('cross');
    m.addXp('blade', 1e6);
    expect(m.level('blade')).toBe(10); expect(m.perk('bladeMaster')).toBe(true); expect(m.perk('aegis')).toBe(false);
    const f = m.addXp('form', masteryNeed(1) + masteryNeed(2) + masteryNeed(3));
    expect(f.flatMap((u) => u.forms)).toContain('crow'); expect(s.unlocked.forms).toContain('crow');
    expect(unlocksAt('summon', 5).summons).toContain('mirror');
    expect(new Mastery(s).perk('bladeMaster')).toBe(true);
  });
});
