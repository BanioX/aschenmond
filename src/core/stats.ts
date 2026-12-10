/**
 * Heldenwerte aus Spielstand ableiten: Attribute, Stufe, Ausrüstung (mit Affixen, Aufwertung, Rune,
 * Verzauberung) und Meisterschaften → HeroStats und Loadout (src/core/hero.ts).
 *
 * Attribute (Start je 5):
 *  Kraft    – Schaden Klingen, Schilde, Gestalten (+3 %/Punkt über 5), Leben +2
 *  Geschick – Schaden Fernwaffen, Munition (+3 %), Krit +0,4 %, Krit-Faktor, Ausdauer-Erholung, etwas Tempo
 *  Wille    – Schaden Kugeln, Beschwörungen, Runen (+3 %), Zauberschaden, Mana +5, Mana-Erholung
 *  Ausdauer – Leben +6, Ausdauer +4, Rüstung +0,8
 */
import type { Attr, Cat, Elem, StatKey } from './types';
import { CATS, ELEMS } from './types';
import type { HeroStats, Loadout } from './hero';
import type { SaveData } from './save';
import { EQUIP_KEYS, equipped, itemPower, weaponStats } from './items';
import { FORMS, SUMMONS, AMMO, SHIELD_KINDS, type ShieldKind } from '../data/arsenal';
import { ITEMS } from '../data/items';

export const LEVEL_CAP = 40;
export const POINTS_PER_LEVEL = 3;
/** Erfahrung für den Schritt lvl → lvl+1 */
export const xpNeed = (lvl: number): number => Math.round(80 * Math.pow(lvl, 1.5));

/** Erfahrung geben; Rückgabe: erreichte neue Stufen (leer = keine) */
export function gainXp(s: SaveData, n: number): number[] {
  const ups: number[] = [];
  const h = s.hero;
  if (h.lvl >= LEVEL_CAP) { h.xp = 0; return ups; }
  h.xp += Math.max(0, Math.round(n));
  while (h.lvl < LEVEL_CAP && h.xp >= xpNeed(h.lvl)) {
    h.xp -= xpNeed(h.lvl);
    h.lvl++; h.points += POINTS_PER_LEVEL;
    ups.push(h.lvl);
  }
  if (h.lvl >= LEVEL_CAP) h.xp = 0;
  return ups;
}
/** Attributpunkt verteilen */
export function spendPoint(s: SaveData, a: Attr): boolean {
  if (s.hero.points <= 0) return false;
  s.hero.points--; s.hero.attr[a]++;
  return true;
}

/** Werte, die HeroStats nicht kennt, die das Spiel aber nutzen kann */
export interface ExtraStats {
  /** Attribute inklusive Ausrüstung */
  attr: Record<Attr, number>;
  /** Widerstand gegen Elementschaden (0.1 = −10 %) */
  res: number;
  /** zusätzliches Parade-Fenster (s) */
  parry: number;
  /** zusätzlicher Blockanteil */
  block: number;
  /** Abklingzeiten-Verkürzung */
  cd: number;
  xp: number; gold: number;
  /** Blockanteil des angelegten Schilds (inkl. Aufwertung) */
  shieldBlock: number;
  /** Summe aller Zusatzwerte */
  sum: Partial<Record<StatKey, number>>;
}

export interface Derived { stats: HeroStats; load: Loadout; extra: ExtraStats; }

export function derive(s: SaveData): Derived {
  // Summe der Ausrüstungswerte
  const sum: Partial<Record<StatKey, number>> = {};
  let armorItems = 0, shieldBlock = 0;
  const addS = (k: StatKey, v: number): void => { sum[k] = (sum[k] ?? 0) + v; };
  for (const key of EQUIP_KEYS) {
    const it = equipped(s, key);
    if (!it) continue;
    const p = itemPower(it);
    if (ITEMS[it.base]?.slot !== 'weapon') armorItems += p.armor;
    if (key === 'shield') shieldBlock = p.block;
    for (const k in p.stats) addS(k as StatKey, p.stats[k as StatKey] ?? 0);
  }
  const A = s.hero.attr;
  const attr: Record<Attr, number> = { str: A.str + (sum.str ?? 0), dex: A.dex + (sum.dex ?? 0), wil: A.wil + (sum.wil ?? 0), end: A.end + (sum.end ?? 0) };
  const L = s.hero.lvl;
  const mlv = CATS.reduce((n, c) => n + (s.mastery[c]?.lvl ?? 0), 0);
  const above = (a: Attr): number => (attr[a] - 5) * 0.03;
  const dmg = sum.dmg ?? 0;
  const bonus = {} as Record<Cat, number>;
  for (const c of CATS) bonus[c] = dmg;
  bonus.blade += above('str'); bonus.shield += above('str'); bonus.form += above('str');
  bonus.ranged += above('dex'); bonus.ammo += above('dex');
  bonus.orb += above('wil'); bonus.summon += above('wil'); bonus.rune += above('wil') * 0.6 + above('str') * 0.4;
  const elemBonus: Partial<Record<Elem, number>> = {};
  for (const e of ELEMS) if (sum[e]) elemBonus[e] = sum[e];
  const rune = equipped(s, 'rune');
  const stats: HeroStats = {
    hpMax: Math.round(60 + attr.end * 6 + attr.str * 2 + L * 6 + mlv + (sum.hp ?? 0)),
    mpMax: Math.round(30 + attr.wil * 5 + L * 2 + (sum.mp ?? 0)),
    staMax: Math.round(50 + attr.end * 4 + attr.dex * 2 + L + (sum.sta ?? 0)),
    armor: Math.round(attr.end * 0.8 + armorItems + (sum.armor ?? 0)),
    speed: Math.round((3.1 + attr.dex * 0.012) * (1 + (sum.speed ?? 0)) * 1000) / 1000,
    crit: Math.min(0.6, 0.05 + attr.dex * 0.004 + (sum.crit ?? 0)),
    critMul: 1.7 + attr.dex * 0.005,
    bonus, elemBonus,
    staRegen: 14 + attr.dex * 0.6,
    mpRegen: 0.8 + attr.wil * 0.12 + (sum.mregen ?? 0),
    hpRegen: attr.end * 0.02 + (sum.regen ?? 0),
    spell: Math.round((6 + attr.wil * 0.8 + L * 0.6 + (rune ? itemPower(rune).dmg * 0.15 : 0)) * 10) / 10,
    lifesteal: Math.min(0.25, sum.lifesteal ?? 0),
  };
  const blade = equipped(s, 'blade'), ranged = equipped(s, 'ranged'), sh = equipped(s, 'shield');
  const U = s.unlocked, P = s.pick;
  const orbs = U.orbs.length ? U.orbs : (['fire'] as Elem[]);
  const load: Loadout = {
    blade: blade ? weaponStats(blade) : null,
    rune: rune ? weaponStats(rune) : null,
    ranged: ranged ? weaponStats(ranged) : null,
    shield: sh ? (ITEMS[sh.base]?.kind as ShieldKind['id'] | undefined) ?? null : null,
    orb: orbs.includes(P.orb) ? P.orb : orbs[0],
    summon: pickOf(P.summon, U.summons, Object.keys(SUMMONS)),
    form: pickOf(P.form, U.forms, Object.keys(FORMS)) as Loadout['form'],
    ammo: pickOf(P.ammo, U.ammo, Object.keys(AMMO)),
    ammoCount: s.ammo,
    enchants: P.enchants,
    forms: [...U.forms], summons: [...U.summons], orbs: [...orbs],
  };
  if (load.shield && !SHIELD_KINDS[load.shield]) load.shield = null;
  const extra: ExtraStats = {
    attr, res: Math.min(0.6, sum.res ?? 0), parry: sum.parry ?? 0, block: sum.block ?? 0, cd: Math.min(0.4, sum.cd ?? 0),
    xp: sum.xp ?? 0, gold: sum.gold ?? 0, shieldBlock, sum,
  };
  return { stats, load, extra };
}
const pickOf = (want: string, have: string[], all: string[]): string => have.includes(want) ? want : have[0] ?? all[0];
