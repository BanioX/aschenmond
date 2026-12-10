import { describe, expect, it } from 'vitest';
import { Rng } from '../../src/core/rng';
import { fresh } from '../../src/core/save';
import { ITEMS, ICON_KEYS, RARITIES, STARTER } from '../../src/data/items';
import { LOOT } from '../../src/data/loot';
import { SHOPS } from '../../src/data/shops';
import { addItem, buy, compare, count, craftAmmo, enchant, equip, give, grant, itemName, itemPower, makeItem, rollLoot, salvage, sell, shopList, socket, take, upgrade, usePotion, weaponStats } from '../../src/core/items';
import { table } from '../../src/i18n';

const ARTS = ['art_tidebreaker', 'art_oathkeeper', 'art_bellrune', 'art_starforged', 'art_ravenbow', 'art_silverstring', 'art_abbey_door', 'art_shepherd_ward', 'art_ferry_cloak', 'art_silent_robe', 'art_sister_ring', 'art_moon_ring', 'art_edda_medal', 'art_ilyra_locket'];

describe('Gegenstands-Daten', () => {
  it('Startausrüstung, Artefakte und Tränke existieren', () => {
    for (const id of [...Object.values(STARTER.equip), 'potion_hp', 'potion_mp', 'potion_sta', 'potion_big_hp', 'elixir', 'antidote', 'ash_salve', 'moon_tonic']) expect(ITEMS[id], id).toBeTruthy();
    for (const id of ARTS) { expect(ITEMS[id]?.artifact, id).toBe(true); }
    expect(ITEMS.blade_recruit.kind).toBe('sword');
    expect(ITEMS.rune_ashwood.kind).toBe('runeblade');
  });
  it('jede Basis hat Namen, Beschreibung und Icon; Waffen haben Kategorie und Art', () => {
    for (const b of Object.values(ITEMS)) {
      expect(b.name?.[0] && b.name?.[1], b.id).toBeTruthy();
      expect(b.desc?.[0] && b.desc?.[1], b.id).toBeTruthy();
      expect(ICON_KEYS).toContain(b.icon);
      if (b.slot === 'weapon') { expect(b.cat).toBeTruthy(); expect(b.kind).toBeTruthy(); expect(b.dmg).toBeGreaterThan(0); }
    }
    expect(Object.keys(ITEMS).length).toBeGreaterThan(150);
  });
  it('Läden verweisen nur auf bekannte Gegenstände', () => {
    for (const sh of Object.values(SHOPS)) for (const e of sh.stock) if (!e.id.startsWith('ammo:')) expect(ITEMS[e.id], sh.id + ':' + e.id).toBeTruthy();
  });
  it('Beutetabellen verweisen nur auf bekannte Gegenstände', () => {
    for (const [id, t] of Object.entries(LOOT)) for (const e of t.pool) if ('item' in e) expect(ITEMS[e.item], id + ':' + e.item).toBeTruthy();
  });
  it('Oberflächen-Begriffe zweisprachig', () => {
    const T = table();
    for (const k of ['rar.0', 'rar.4', 'slot.head', 'stat.crit', 'smith.upgrade', 'shop.nogold']) { expect(T[k]?.[0]).toBeTruthy(); expect(T[k]?.[1]).toBeTruthy(); }
  });
});

describe('Erzeugen und Werte', () => {
  it('Seltenheit bestimmt die Zahl der Affixe, Artefakte bleiben fest', () => {
    const rng = new Rng(7), ctr = { nextUid: 1 };
    for (let r = 0; r <= 3; r++) expect(makeItem(rng, 'blade_sword_2', 18, r as 0, ctr).affix.length).toBe(RARITIES[r].affixes);
    const a = makeItem(rng, 'art_tidebreaker', 10, 1, ctr);
    expect(a.rarity).toBe(4); expect(a.affix.length).toBe(0);
    expect(ctr.nextUid).toBe(6);
  });
  it('Namen haben Deutsch und Englisch, Aufwertung erscheint', () => {
    const it0 = makeItem(new Rng(3), 'body_heavy_1', 5, 2);
    it0.plus = 2;
    const n = itemName(it0);
    expect(n[0]).toContain('Kettenhemd'); expect(n[0]).toContain('+2'); expect(n[1]).toContain('Chain Shirt');
  });
  it('höhere Stufe und Seltenheit machen stärker', () => {
    const a = makeItem(new Rng(1), 'blade_sword_1', 4, 0), b = makeItem(new Rng(1), 'blade_sword_1', 12, 2);
    expect(itemPower(b).dmg).toBeGreaterThan(itemPower(a).dmg);
    expect(weaponStats(a).kind).toBe('sword');
    const d = compare(b, a).find((x) => x.key === 'dmg');
    expect(d!.d).toBeGreaterThan(0);
  });
});

describe('Beute', () => {
  it('ist mit gleicher Saat gleich', () => {
    const run = () => JSON.stringify(rollLoot(new Rng(42), 'ch2_boss', 2, 'normal', 0, 0, { nextUid: 1 }));
    expect(run()).toBe(run());
  });
  it('Bosse geben Ausrüstung, Gold und Mondglas', () => {
    const d = rollLoot(new Rng(5), 'ch1_boss', 1, 'normal', 0, 0, { nextUid: 1 });
    expect(d.some((x) => x.kind === 'gold')).toBe(true);
    expect(d.filter((x) => x.kind === 'item').length).toBe(3);
    expect(d.some((x) => x.kind === 'stack' && x.id === 'moonglass')).toBe(true);
  });
  it('Seltenheiten-Verteilung bei Fußvolk plausibel, Gegenstandsstufe im Kapitel', () => {
    const rng = new Rng(9), ctr = { nextUid: 1 }, n = [0, 0, 0, 0, 0];
    let items = 0;
    for (let i = 0; i < 4000; i++) for (const d of rollLoot(rng, 'ch2_elite', 2, 'normal', 0, 0, ctr)) if (d.kind === 'item') {
      n[d.item.rarity]++; items++;
      expect(d.item.lvl).toBeGreaterThanOrEqual(13); expect(d.item.lvl).toBeLessThanOrEqual(25);
    }
    expect(items).toBeGreaterThan(900); expect(items).toBeLessThan(1500);
    expect(n[0]).toBeGreaterThan(n[1]); expect(n[1]).toBeGreaterThan(n[2]); expect(n[2]).toBeGreaterThan(n[3]); expect(n[3]).toBeGreaterThan(0); expect(n[4]).toBe(0);
  });
  it('Pity hebt Seltenes nach Pechsträhne', () => {
    const count = (pity?: { dry: number }) => { const rng = new Rng(11); let rare = 0; for (let i = 0; i < 3000; i++) { if (pity) pity.dry = 20; for (const d of rollLoot(rng, 'ch1_elite', 1, 'normal', 0, 0, { nextUid: 1 }, { pity })) if (d.kind === 'item' && d.item.rarity >= 2) rare++; } return rare; };
    expect(count({ dry: 20 })).toBeGreaterThan(count() * 2);
  });
  it('Albtraum gibt mehr Gold', () => {
    let a = 0, b = 0;
    for (let i = 0; i < 300; i++) {
      for (const d of rollLoot(new Rng(i + 1), 'ch1_mini', 1, 'normal', 0, 0, { nextUid: 1 })) if (d.kind === 'gold') a += d.n;
      for (const d of rollLoot(new Rng(i + 1), 'ch1_mini', 1, 'nightmare', 0, 0, { nextUid: 1 })) if (d.kind === 'gold') b += d.n;
    }
    expect(b).toBeGreaterThan(a);
  });
  it('grant legt alles in den Spielstand', () => {
    const s = fresh();
    const g0 = s.gold;
    grant(s, [{ kind: 'gold', n: 10 }, { kind: 'ammo', id: 'net', n: 5 }, { kind: 'stack', id: 'bone', n: 3 }, { kind: 'item', item: makeItem(new Rng(1), 'ring_might_1', 5, 1, s) }]);
    expect(s.gold).toBe(g0 + 10); expect(s.ammo.net).toBe(5); expect(count(s, 'bone')).toBe(3); expect(s.bag.length).toBe(2);
  });
});

describe('Rucksack, Laden, Schmied', () => {
  it('Stapel legen zusammen, take und Tränke', () => {
    const s = fresh();
    give(s, 'potion_hp', 2); give(s, 'potion_hp', 3);
    expect(s.bag.length).toBe(1); expect(count(s, 'potion_hp')).toBe(5);
    expect(usePotion(s, 'potion_hp')?.hp).toBeCloseTo(0.35);
    expect(take(s, 'potion_hp', 10)).toBe(false); expect(count(s, 'potion_hp')).toBe(4);
  });
  it('Kaufen und Verkaufen', () => {
    const s = fresh(); s.gold = 1000;
    const list = shopList('shop_grauhafen', 1);
    expect(list.find((l) => l.base?.id === 'potion_big_hp')).toBeUndefined();
    const sw = list.find((l) => l.base?.id === 'blade_sword_1')!;
    const r = buy(s, 'shop_grauhafen', sw.idx, new Rng(1));
    expect(r.ok).toBe(true); expect(s.gold).toBe(1000 - sw.price);
    const ar = list.find((l) => l.ammo === 'silver')!;
    buy(s, 'shop_grauhafen', ar.idx, new Rng(1)); expect(s.ammo.silver).toBe(10);
    equip(s, r.item!.uid);
    expect(sell(s, r.item!.uid, 'shop_grauhafen').ok).toBe(false);
    s.equip = {};
    const g = s.gold; expect(sell(s, r.item!.uid, 'shop_grauhafen').ok).toBe(true); expect(s.gold).toBeGreaterThan(g);
    s.gold = 0; expect(buy(s, 'shop_grauhafen', sw.idx, new Rng(1)).msg).toBe('shop.nogold');
  });
  it('Aufwerten kostet und wirkt, Grenze +10', () => {
    const s = fresh(); s.gold = 100000;
    const it0 = addItem(s, makeItem(new Rng(2), 'blade_sword_1', 6, 0, s));
    give(s, 'iron', 50); give(s, 'silver', 30); give(s, 'moonglass', 20);
    const d0 = itemPower(it0).dmg, g0 = s.gold;
    expect(upgrade(s, it0.uid).ok).toBe(true);
    expect(s.gold).toBeLessThan(g0); expect(itemPower(it0).dmg).toBeGreaterThan(d0);
    for (let i = 0; i < 9; i++) expect(upgrade(s, it0.uid).ok).toBe(true);
    expect(it0.plus).toBe(10); expect(upgrade(s, it0.uid).msg).toBe('smith.max');
    const s2 = fresh(); s2.gold = 1000; const it2 = addItem(s2, makeItem(new Rng(2), 'blade_sword_1', 6, 0, s2));
    expect(upgrade(s2, it2.uid).msg).toBe('smith.nomats');
  });
  it('Verzaubern, Rune, Munition, Zerlegen', () => {
    const s = fresh(); s.gold = 5000;
    const w = addItem(s, makeItem(new Rng(2), 'blade_axe_1', 6, 0, s));
    give(s, 'ember', 5); give(s, 'rune_power', 1); give(s, 'hide', 3);
    expect(enchant(s, w.uid, 'fire').ok).toBe(true); expect(weaponStats(w).elem).toBe('fire');
    expect(socket(s, w.uid, 'rune_power').ok).toBe(true); expect(itemPower(w).stats.dmg).toBeCloseTo(0.08);
    expect(craftAmmo(s, 'net', 2).ok).toBe(true); expect(s.ammo.net).toBe(20); expect(count(s, 'hide')).toBe(1);
    const r = salvage(s, w.uid); expect(r.ok).toBe(true); expect(count(s, 'iron')).toBeGreaterThan(0);
  });
});
