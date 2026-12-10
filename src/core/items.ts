/**
 * Gegenstands-Logik: erzeugen, benennen, Werte berechnen, vergleichen, Beute würfeln, Rucksack,
 * Ausrüsten, Läden und Schmied. Ohne Phaser/DOM; verändert nur den übergebenen Spielstand.
 */
import type { Difficulty, Elem, ItemBase, ItemInst, StatKey } from './types';
import { ELEMS } from './types';
import { Rng, hashStr } from './rng';
import type { SaveData } from './save';
import type { WeaponStats } from './hero';
import type { Txt } from '../i18n';
import { AFFIXES, ITEMS, RARITIES, type AffixDef } from '../data/items';
import { CH_LVL, LOOT, PITY, type LootTable } from '../data/loot';
import { AMMO_BUNDLE, SHOPS, type ShopEntry } from '../data/shops';
import { CRAFT_GOLD, CRAFT_YIELD, ENCHANT_MAT, MAX_PLUS, PLUS_MUL, enchantCost, salvageYield, socketCost, upgradeCost } from '../data/smith';
import { AMMO } from '../data/arsenal';

export type Rarity = ItemInst['rarity'];
export type EquipKey = 'blade' | 'rune' | 'ranged' | 'shield' | 'head' | 'body' | 'hands' | 'feet' | 'ring' | 'ring2' | 'amulet';
export const EQUIP_KEYS: readonly EquipKey[] = ['blade', 'rune', 'ranged', 'shield', 'head', 'body', 'hands', 'feet', 'ring', 'ring2', 'amulet'];
/** Zähler für eindeutige Nummern (SaveData erfüllt das) */
export interface UidCtr { nextUid: number; }
/** Ergebnis einer Handlung: msg ist ein Schlüssel für t() (src/i18n/items.ts) */
export interface Result { ok: boolean; msg: string; gold?: number; mats?: [string, number][]; item?: ItemInst; n?: number; }

export const baseOf = (id: string): ItemBase | undefined => ITEMS[id];
const STACK_SLOTS = new Set(['potion', 'material', 'rune', 'key', 'ammo']);
export const isStack = (b: ItemBase): boolean => STACK_SLOTS.has(b.slot);
export const isGear = (b: ItemBase): boolean => !isStack(b);

// ------------------------------------------------------------------------------------------------
// Erzeugen

const r2 = (v: number): number => (Math.abs(v) < 1 ? Math.round(v * 1000) / 1000 : Math.round(v));
export function affixValue(a: AffixDef, lvl: number, roll: number): number { return r2((a.min + (a.max - a.min) * roll) * (1 + lvl * a.scale)); }
const slotGroup = (b: ItemBase): string => b.slot;

/** Neuen Gegenstand erzeugen. Artefakte haben immer Seltenheit 4 und keine Zufalls-Affixe. */
export function makeItem(rng: Rng, baseId: string, lvl: number, rarity: Rarity = 0, ctr: UidCtr = { nextUid: 1 }): ItemInst {
  const b = ITEMS[baseId];
  if (!b) throw new Error('Unbekannter Gegenstand: ' + baseId);
  const inst: ItemInst = { uid: ctr.nextUid++, base: baseId, rarity: b.artifact ? 4 : isStack(b) ? 0 : rarity, lvl: Math.max(b.level, Math.round(lvl)), plus: 0, affix: [] };
  if (isStack(b)) { inst.n = 1; return inst; }
  const count = RARITIES[inst.rarity].affixes;
  const pool = AFFIXES.filter((a) => a.slots.includes(slotGroup(b)));
  const used = new Set<StatKey>();
  for (let i = 0; i < count && pool.length; i++) {
    const cand = pool.filter((a) => !used.has(a.stat));
    let tot = 0; for (const a of cand) tot += a.weight;
    let r = rng.next() * tot, pick = cand[0];
    for (const a of cand) { r -= a.weight; if (r <= 0) { pick = a; break; } }
    used.add(pick.stat);
    inst.affix.push([pick.stat, affixValue(pick, inst.lvl, rng.next())]);
  }
  return inst;
}

// ------------------------------------------------------------------------------------------------
// Name und Werte

/** Name aus Grundname, Affix-Namen und Aufwertung. Deutsch nur mit Nachsatz (keine Beugung nötig). */
export function itemName(inst: ItemInst): Txt {
  const b = ITEMS[inst.base];
  const base: Txt = b?.name ?? [inst.base, inst.base];
  let de = base[0], en = base[1];
  if (inst.rarity >= 1 && inst.rarity <= 3 && inst.affix.length) {
    const a1 = AFFIXES.find((a) => a.stat === inst.affix[0][0]);
    const a2 = inst.affix[1] ? AFFIXES.find((a) => a.stat === inst.affix[1][0]) : undefined;
    if (a1) { de += ' ' + a1.suf[0]; en += ' ' + a1.suf[1]; }
    if (a2 && inst.rarity >= 2) { en = a2.pre[1] + ' ' + en; if (inst.rarity >= 3) de += ' und ' + a2.suf[0]; }
  }
  if (inst.plus > 0) { de += ' +' + inst.plus; en += ' +' + inst.plus; }
  return [de, en];
}

export interface ItemPower {
  dmg: number; armor: number; block: number; speed: number; reach: number; crit: number;
  elem?: Elem;
  stats: Partial<Record<StatKey, number>>;
}
/** Faktor aus Gegenstandsstufe über der Grundstufe */
const lvlMul = (b: ItemBase, inst: ItemInst): number => b.artifact ? 1 + (inst.lvl - b.level) * 0.015 : 1 + Math.max(0, inst.lvl - b.level) * 0.03;

/** Alle Werte eines Gegenstands (Grundwerte × Stufe × Seltenheit × Aufwertung, plus Affixe und Rune) */
export function itemPower(inst: ItemInst): ItemPower {
  const b = ITEMS[inst.base];
  const p: ItemPower = { dmg: 0, armor: 0, block: 0, speed: 1, reach: 1, crit: 0, stats: {} };
  if (!b) return p;
  const m = lvlMul(b, inst) * RARITIES[inst.rarity].mul * (1 + inst.plus * PLUS_MUL);
  p.dmg = r2((b.dmg ?? 0) * m);
  p.armor = Math.round((b.armor ?? 0) * m);
  p.block = Math.min(0.99, (b.block ?? 0) * (1 + inst.plus * 0.01));
  p.speed = b.speed ?? 1; p.reach = b.reach ?? 1;
  p.elem = inst.ench ?? b.elem;
  const add = (k: StatKey, v: number): void => { p.stats[k] = r2((p.stats[k] ?? 0) + v); };
  for (const k in b.stats ?? {}) {
    const v = b.stats![k as StatKey] ?? 0;
    if (k === 'crit' && b.slot === 'weapon') { p.crit = v; continue; }
    add(k as StatKey, v);
  }
  for (const [k, v] of inst.affix) add(k, v);
  if (inst.rune) { const rb = ITEMS[inst.rune]; for (const k in rb?.stats ?? {}) add(k as StatKey, rb!.stats![k as StatKey] ?? 0); }
  if (p.stats.crit && b.slot === 'weapon') { p.crit += p.stats.crit; delete p.stats.crit; }
  // Verzauberung: zusätzlich Elementbonus auf das gewählte Element
  if (inst.ench) add(inst.ench, 0.1);
  return p;
}
/** Nur die Zusatzwerte (für Summen) */
export const itemStats = (inst: ItemInst): Partial<Record<StatKey, number>> => itemPower(inst).stats;

/** Waffenwerte für den Helden (src/core/hero.ts) */
export function weaponStats(inst: ItemInst): WeaponStats {
  const b = ITEMS[inst.base], p = itemPower(inst);
  const glow = inst.ench ? ELEM_GLOW[inst.ench] : b?.look?.glow;
  return { dmg: p.dmg, speed: p.speed, reach: p.reach, elem: p.elem, kind: b?.kind ?? 'sword', crit: p.crit, name: inst.base, c: b?.look?.c, c2: b?.look?.c2, glow };
}
const ELEM_GLOW: Record<Elem, string> = { fire: '#ff7a2a', ice: '#8fdcff', storm: '#d9d2ff', earth: '#c0a060', wind: '#b0e0c0', poison: '#8ccf3a', light: '#fff0b0', shadow: '#9a7cff' };

export interface Diff { key: string; a: number; b: number; d: number; }
/** Vergleich a (neu) gegen b (angelegt); d > 0 heißt besser */
export function compare(a: ItemInst, b: ItemInst | null): Diff[] {
  const pa = itemPower(a), pb = b ? itemPower(b) : null;
  const out: Diff[] = [];
  const push = (key: string, x: number, y: number): void => { if (x || y) out.push({ key, a: x, b: y, d: r2(x - y) }); };
  const base = ITEMS[a.base];
  if (base?.slot === 'weapon') { push('dmg', pa.dmg, pb?.dmg ?? 0); push('crit', pa.crit, pb?.crit ?? 0); push('speed', pa.speed, pb?.speed ?? 0); push('reach', pa.reach, pb?.reach ?? 0); }
  if (pa.armor || pb?.armor) push('armor', pa.armor, pb?.armor ?? 0);
  if (pa.block || pb?.block) push('block', pa.block, pb?.block ?? 0);
  const keys = new Set<string>([...Object.keys(pa.stats), ...Object.keys(pb?.stats ?? {})]);
  for (const k of keys) push('stat.' + k, pa.stats[k as StatKey] ?? 0, pb?.stats[k as StatKey] ?? 0);
  return out;
}

/** Wert beim Kauf (ohne Ladenfaktor) */
export function price(inst: ItemInst): number {
  const b = ITEMS[inst.base];
  if (!b) return 0;
  if (isStack(b)) return b.price;
  return Math.round(b.price * [1, 1.6, 2.5, 4, 1][inst.rarity] * lvlMul(b, inst) * (1 + inst.plus * 0.15) + inst.affix.length * 5);
}
export const sellPrice = (inst: ItemInst, factor = 0.3): number => Math.max(1, Math.floor(price(inst) * factor));

// ------------------------------------------------------------------------------------------------
// Rucksack

export const count = (s: SaveData, id: string): number => s.bag.reduce((n, it) => n + (it.base === id ? (it.n ?? 1) : 0), 0);
export const findItem = (s: SaveData, uid: number): ItemInst | undefined => s.bag.find((i) => i.uid === uid);
export const isEquipped = (s: SaveData, uid: number): boolean => Object.values(s.equip).includes(uid);

/** Gegenstand in den Rucksack (Stapel werden zusammengelegt). Gibt das abgelegte Stück zurück. */
export function addItem(s: SaveData, item: ItemInst): ItemInst {
  const b = ITEMS[item.base];
  if (b && isStack(b)) {
    const have = s.bag.find((i) => i.base === item.base);
    if (have) { have.n = (have.n ?? 1) + (item.n ?? 1); return have; }
  }
  s.bag.push(item);
  if (!s.codex.items.includes(item.base)) s.codex.items.push(item.base);
  return item;
}
/** n Stück eines Stapel-Gegenstands (oder ein Ausrüstungsstück der Stufe lvl) geben */
export function give(s: SaveData, id: string, n = 1, rng?: Rng, lvl?: number, rarity: Rarity = 0): ItemInst | null {
  const b = ITEMS[id];
  if (!b) return null;
  if (isStack(b)) return addItem(s, { uid: s.nextUid++, base: id, rarity: 0, lvl: b.level, plus: 0, affix: [], n });
  let last: ItemInst | null = null;
  for (let i = 0; i < n; i++) last = addItem(s, makeItem(rng ?? new Rng(hashStr(id) + s.nextUid), id, lvl ?? b.level, rarity, s));
  return last;
}
/** n Stück wegnehmen (Stapel oder einzelne, nicht angelegte Stücke). false, wenn nicht genug. */
export function take(s: SaveData, id: string, n = 1): boolean {
  if (count(s, id) < n) return false;
  for (let i = s.bag.length - 1; i >= 0 && n > 0; i--) {
    const it = s.bag[i];
    if (it.base !== id || isEquipped(s, it.uid)) continue;
    const have = it.n ?? 1;
    if (have > n) { it.n = have - n; n = 0; } else { s.bag.splice(i, 1); n -= have; }
  }
  return n === 0;
}
/** Trank benutzen: nimmt einen weg und liefert die Wirkung */
export function usePotion(s: SaveData, id: string): ItemBase['use'] | null {
  const b = ITEMS[id];
  if (!b?.use || !take(s, id, 1)) return null;
  return b.use;
}

/** Wohin gehört das Stück? (Ringe: erster freier Ringplatz) */
export function equipKeyFor(s: SaveData, b: ItemBase): EquipKey | null {
  if (b.slot === 'weapon') return b.cat === 'rune' ? 'rune' : b.cat === 'ranged' ? 'ranged' : 'blade';
  if (b.slot === 'ring') return s.equip.ring === undefined ? 'ring' : s.equip.ring2 === undefined ? 'ring2' : 'ring';
  if (b.slot === 'shield' || b.slot === 'head' || b.slot === 'body' || b.slot === 'hands' || b.slot === 'feet' || b.slot === 'amulet') return b.slot;
  return null;
}
export function equip(s: SaveData, uid: number, key?: EquipKey): Result {
  const it = findItem(s, uid), b = it && ITEMS[it.base];
  if (!it || !b) return { ok: false, msg: 'item.missing' };
  const k = key ?? equipKeyFor(s, b);
  if (!k) return { ok: false, msg: 'item.cantEquip' };
  if ((k === 'ring' || k === 'ring2') !== (b.slot === 'ring')) return { ok: false, msg: 'item.cantEquip' };
  for (const e of EQUIP_KEYS) if (s.equip[e] === uid) delete s.equip[e];
  s.equip[k] = uid;
  if (b.slot === 'shield' && b.kind && !s.unlocked.shields.includes(b.kind)) s.unlocked.shields.push(b.kind);
  return { ok: true, msg: 'item.equipped', item: it };
}
export function unequip(s: SaveData, key: EquipKey): void { delete s.equip[key]; }
export const equipped = (s: SaveData, key: EquipKey): ItemInst | undefined => { const u = s.equip[key]; return u === undefined ? undefined : findItem(s, u); };

// ------------------------------------------------------------------------------------------------
// Beute

export type Drop = { kind: 'item'; item: ItemInst } | { kind: 'stack'; id: string; n: number } | { kind: 'gold'; n: number } | { kind: 'ammo'; id: string; n: number };
export interface LootOpts {
  /** Stufe des Helden (zentriert die Gegenstandsstufe in der Kapitel-Spanne) */
  lvl?: number;
  /** Pity-Zähler (wird verändert); ohne Angabe kein Pity */
  pity?: { dry: number };
  /** erlaubte Munitionsarten (freigeschaltet); ohne Angabe nach Kapitel */
  ammo?: string[];
}
const AMMO_BY_CH: Record<number, string[]> = { 1: ['fire', 'net', 'splinter', 'silver'], 2: ['fire', 'net', 'splinter', 'silver', 'frost'], 3: ['fire', 'net', 'splinter', 'silver', 'frost', 'venom', 'thunder'] };
const DIFF_LOOT: Record<Difficulty, { gold: number; rare: number }> = { story: { gold: 1, rare: 0.9 }, normal: { gold: 1, rare: 1 }, nightmare: { gold: 1.3, rare: 1.35 } };

/** Gegenstandsstufe für Kapitel und Tabelle */
export function itemLevel(rng: Rng, t: LootTable, ch: number, ng: number, heroLvl?: number): number {
  const [lo, hi] = CH_LVL[Math.max(1, Math.min(4, ch))];
  let l = heroLvl !== undefined ? heroLvl + Math.round((t.ilvl - 0.5) * 4) + rng.int(-1, 1) : lo + (hi - lo) * t.ilvl * rng.range(0.6, 1);
  l = Math.max(lo, Math.min(hi, Math.round(l)));
  return Math.min(45, l + ng * 3);
}
/** Grundtyp für ein zufälliges Ausrüstungsstück der Stufe lvl */
export function pickGearBase(rng: Rng, lvl: number): string {
  const tier = lvl < 13 ? 1 : lvl < 26 ? 2 : 3;
  const t = tier > 1 && rng.chance(0.15) ? tier - 1 : tier;
  const cand = Object.values(ITEMS).filter((b) => isGear(b) && !b.artifact && b.tier === t);
  return rng.pick(cand).id;
}
function pickRarity(rng: Rng, w: [number, number, number, number], rareMul: number, pity?: { dry: number }): Rarity {
  const ww = [w[0], w[1], w[2] * rareMul, w[3] * rareMul];
  if (pity && pity.dry >= PITY.after) {
    const bonus = Math.min(PITY.max, (pity.dry - PITY.after + 1) * PITY.step);
    const tot = ww[0] + ww[1] + ww[2] + ww[3];
    ww[2] += tot * bonus * 0.8; ww[3] += tot * bonus * 0.2;
  }
  let r = rng.next() * (ww[0] + ww[1] + ww[2] + ww[3]);
  for (let i = 0; i < 4; i++) { r -= ww[i]; if (r <= 0) return i as Rarity; }
  return 3;
}

/** Beute würfeln (verändert den Spielstand nicht; dafür grant()). luck: 0.1 = +10 % Gold und Seltenes. */
export function rollLoot(rng: Rng, tableId: string, ch: number, diff: Difficulty, ng: number, luck: number, ctr: UidCtr, opts: LootOpts = {}): Drop[] {
  const t = LOOT[tableId];
  if (!t) throw new Error('Unbekannte Beutetabelle: ' + tableId);
  const out: Drop[] = [];
  const dl = DIFF_LOOT[diff];
  if (rng.chance(t.goldChance)) out.push({ kind: 'gold', n: Math.round(rng.int(t.gold[0], t.gold[1]) * dl.gold * (1 + luck) * (1 + ng * 0.5)) });
  for (const a of t.always ?? []) out.push({ kind: 'stack', id: a.item, n: a.n ?? 1 });
  let tot = 0; for (const e of t.pool) tot += e.w;
  for (let i = 0; i < t.rolls; i++) {
    let r = rng.next() * tot, e = t.pool[0];
    for (const x of t.pool) { r -= x.w; if (r <= 0) { e = x; break; } }
    if ('nothing' in e) continue;
    if ('ammo' in e) {
      const list = opts.ammo?.length ? opts.ammo : AMMO_BY_CH[Math.max(1, Math.min(3, ch))];
      const id = e.ammo === 'any' ? rng.pick(list) : e.ammo;
      out.push({ kind: 'ammo', id, n: rng.int(e.n[0], e.n[1]) });
    } else {
      const n = e.n ? rng.int(e.n[0], e.n[1]) : 1;
      const prev = out.find((d) => d.kind === 'stack' && d.id === e.item) as { n: number } | undefined;
      if (prev) prev.n += n; else out.push({ kind: 'stack', id: e.item, n });
    }
  }
  for (let i = 0; i < (t.gearRolls ?? 1); i++) {
    if (!rng.chance(Math.min(1, t.gear * (1 + luck * 0.5)))) continue;
    const lvl = itemLevel(rng, t, ch, ng, opts.lvl);
    const rar = pickRarity(rng, t.rar, dl.rare * (1 + luck) * (1 + ng * 0.25), opts.pity);
    if (opts.pity) opts.pity.dry = rar >= 2 ? 0 : opts.pity.dry + 1;
    out.push({ kind: 'item', item: makeItem(rng, pickGearBase(rng, lvl), lvl, rar, ctr) });
  }
  return out;
}
/** Beute in den Spielstand übernehmen */
export function grant(s: SaveData, drops: Drop[]): void {
  for (const d of drops) {
    if (d.kind === 'gold') s.gold += d.n;
    else if (d.kind === 'ammo') s.ammo[d.id] = (s.ammo[d.id] ?? 0) + d.n;
    else if (d.kind === 'stack') give(s, d.id, d.n);
    else addItem(s, d.item);
  }
}

// ------------------------------------------------------------------------------------------------
// Läden

export interface ShopLine { idx: number; entry: ShopEntry; price: number; base?: ItemBase; ammo?: string; n: number; }
export function shopList(shopId: string, ch: number): ShopLine[] {
  const sh = SHOPS[shopId];
  if (!sh) return [];
  const out: ShopLine[] = [];
  sh.stock.forEach((e, idx) => {
    if ((e.ch ?? 1) > ch) return;
    if (e.id.startsWith('ammo:')) {
      const a = AMMO[e.id.slice(5)];
      if (a) out.push({ idx, entry: e, ammo: a.id, n: e.n ?? AMMO_BUNDLE, price: Math.round(a.price * (e.n ?? AMMO_BUNDLE) * sh.buy) });
      return;
    }
    const b = ITEMS[e.id];
    if (b) out.push({ idx, entry: e, base: b, n: e.n ?? 1, price: Math.round(b.price * (e.rarity === 1 ? 1.6 : 1) * (e.n ?? 1) * sh.buy) });
  });
  return out;
}
export function buy(s: SaveData, shopId: string, idx: number, rng: Rng, ch = s.story.ch): Result {
  const line = shopList(shopId, ch).find((l) => l.idx === idx);
  if (!line) return { ok: false, msg: 'shop.none' };
  if (s.gold < line.price) return { ok: false, msg: 'shop.nogold', gold: line.price };
  s.gold -= line.price;
  if (line.ammo) { s.ammo[line.ammo] = (s.ammo[line.ammo] ?? 0) + line.n; return { ok: true, msg: 'shop.bought', gold: line.price, n: line.n }; }
  const b = line.base!;
  const item = isStack(b) ? give(s, b.id, line.n)! : addItem(s, makeItem(rng, b.id, b.level, line.entry.rarity ?? 0, s));
  return { ok: true, msg: 'shop.bought', gold: line.price, item };
}
/** Verkaufen (n Stück bei Stapeln). Angelegtes und Quest-Gegenstände nicht. */
export function sell(s: SaveData, uid: number, shopId: string, n = 1): Result {
  const it = findItem(s, uid), b = it && ITEMS[it.base];
  if (!it || !b) return { ok: false, msg: 'item.missing' };
  if (isEquipped(s, uid)) return { ok: false, msg: 'shop.equipped' };
  if (b.slot === 'key') return { ok: false, msg: 'shop.quest' };
  const f = SHOPS[shopId]?.sell ?? 0.3;
  const k = Math.min(n, it.n ?? 1);
  const gold = sellPrice(it, f) * k;
  if (isStack(b)) take(s, it.base, k); else s.bag.splice(s.bag.indexOf(it), 1);
  s.gold += gold;
  return { ok: true, msg: 'shop.sold', gold, n: k };
}

// ------------------------------------------------------------------------------------------------
// Schmied

function pay(s: SaveData, gold: number, mats: [string, number][]): Result | null {
  if (s.gold < gold) return { ok: false, msg: 'smith.nogold', gold, mats };
  for (const [m, n] of mats) if (count(s, m) < n) return { ok: false, msg: 'smith.nomats', gold, mats };
  s.gold -= gold;
  for (const [m, n] of mats) take(s, m, n);
  return null;
}
export function upgradeInfo(s: SaveData, uid: number): { gold: number; mats: [string, number][]; max: boolean } | null {
  const it = findItem(s, uid), b = it && ITEMS[it.base];
  if (!it || !b || isStack(b)) return null;
  return { ...upgradeCost(b, it.plus, it.lvl), max: it.plus >= MAX_PLUS };
}
export function upgrade(s: SaveData, uid: number): Result {
  const it = findItem(s, uid), b = it && ITEMS[it.base];
  if (!it || !b || isStack(b)) return { ok: false, msg: 'item.missing' };
  if (it.plus >= MAX_PLUS) return { ok: false, msg: 'smith.max' };
  const c = upgradeCost(b, it.plus, it.lvl);
  const fail = pay(s, c.gold, c.mats);
  if (fail) return fail;
  it.plus++;
  return { ok: true, msg: 'smith.upgraded', gold: c.gold, mats: c.mats, item: it };
}
export function enchantInfo(s: SaveData, uid: number, elem: Elem): { gold: number; mats: [string, number][] } | null {
  const it = findItem(s, uid);
  if (!it) return null;
  const c = enchantCost(it.lvl);
  return { gold: c.gold, mats: [[ENCHANT_MAT[elem], c.n]] };
}
export function enchant(s: SaveData, uid: number, elem: Elem): Result {
  const it = findItem(s, uid), b = it && ITEMS[it.base];
  if (!it || !b) return { ok: false, msg: 'item.missing' };
  if (b.slot !== 'weapon') return { ok: false, msg: 'smith.noweapon' };
  if (!ELEMS.includes(elem)) return { ok: false, msg: 'item.missing' };
  if (it.ench === elem) return { ok: false, msg: 'smith.same' };
  const c = enchantInfo(s, uid, elem)!;
  const fail = pay(s, c.gold, c.mats);
  if (fail) return fail;
  it.ench = elem;
  return { ok: true, msg: 'smith.enchanted', gold: c.gold, mats: c.mats, item: it };
}
export function socket(s: SaveData, uid: number, runeId: string): Result {
  const it = findItem(s, uid), b = it && ITEMS[it.base], rb = ITEMS[runeId];
  if (!it || !b || isStack(b)) return { ok: false, msg: 'item.missing' };
  if (!rb || rb.slot !== 'rune') return { ok: false, msg: 'smith.norune' };
  if (count(s, runeId) < 1) return { ok: false, msg: 'smith.nomats', mats: [[runeId, 1]] };
  const gold = socketCost(it.lvl);
  const fail = pay(s, gold, [[runeId, 1]]);
  if (fail) return fail;
  it.rune = runeId;
  return { ok: true, msg: 'smith.socketed', gold, item: it };
}
/** Munition herstellen (times Rezepte) */
export function craftAmmo(s: SaveData, ammoId: string, times = 1): Result {
  const a = AMMO[ammoId];
  if (!a?.craft) return { ok: false, msg: 'smith.nocraft' };
  const mats = a.craft.map(([m, n]) => [m, n * times] as [string, number]);
  const fail = pay(s, CRAFT_GOLD * times, mats);
  if (fail) return fail;
  s.ammo[ammoId] = (s.ammo[ammoId] ?? 0) + CRAFT_YIELD * times;
  return { ok: true, msg: 'smith.crafted', gold: CRAFT_GOLD * times, mats, n: CRAFT_YIELD * times };
}
export function salvage(s: SaveData, uid: number): Result {
  const it = findItem(s, uid), b = it && ITEMS[it.base];
  if (!it || !b || isStack(b)) return { ok: false, msg: 'item.missing' };
  if (isEquipped(s, uid)) return { ok: false, msg: 'shop.equipped' };
  if (b.artifact) return { ok: false, msg: 'smith.artifact' };
  const mats = salvageYield(b, it.rarity, it.plus);
  s.bag.splice(s.bag.indexOf(it), 1);
  for (const [m, n] of mats) give(s, m, n);
  return { ok: true, msg: 'smith.salvaged', mats };
}

