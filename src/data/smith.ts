/**
 * Schmied: Aufwerten (+1..+10), Runen einsetzen, Element-Verzauberung von Waffen, Munition herstellen,
 * Zerlegen. Kein Glücksspiel: Aufwerten gelingt immer, es kostet nur.
 */
import type { Elem, ItemBase } from '../core/types';

export const MAX_PLUS = 10;
/** Wirkung je Stufe: Schaden bzw. Rüstung/Block +8 % */
export const PLUS_MUL = 0.08;

/** Kosten für den Schritt plus → plus+1 */
export function upgradeCost(base: ItemBase, plus: number, lvl: number): { gold: number; mats: [string, number][] } {
  const step = plus + 1;
  const gold = Math.round((20 + lvl * 6) * Math.pow(step, 1.45) * (base.artifact ? 1.5 : 1));
  const weapon = base.slot === 'weapon';
  const metal: string = base.weight === 'light' ? 'ashsilk' : base.weight === 'medium' ? 'hide' : 'iron';
  const mats: [string, number][] = [[weapon || base.slot === 'shield' ? 'iron' : metal, 1 + Math.floor(step / 2)]];
  if (step >= 4) mats.push(['silver', Math.ceil((step - 3) / 2)]);
  if (step >= 7) mats.push(['moonglass', step - 6]);
  return { gold, mats };
}

/** Material, das eine Element-Verzauberung braucht */
export const ENCHANT_MAT: Record<Elem, string> = {
  fire: 'ember', ice: 'frostsalt', storm: 'stormglass', earth: 'iron',
  wind: 'ashsilk', poison: 'venomsac', light: 'moonglass', shadow: 'bone',
};
export function enchantCost(lvl: number): { gold: number; n: number } { return { gold: 40 + lvl * 8, n: 2 + Math.floor(lvl / 12) }; }

/** Rune einsetzen (eine Fassung je Waffe/Rüstung/Schmuck); Tauschen zerstört die alte Rune */
export function socketCost(lvl: number): number { return 25 + lvl * 4; }

/** Munition: ein Rezept ergibt so viele Pfeile, kostet zusätzlich etwas Gold */
export const CRAFT_YIELD = 10;
export const CRAFT_GOLD = 5;

/** Zerlegen: Materialien nach Platz, mehr bei höherer Seltenheit und Aufwertung */
export function salvageYield(base: ItemBase, rarity: number, plus: number): [string, number][] {
  const n = 1 + Math.floor(rarity / 2) + Math.floor(plus / 3);
  const out: [string, number][] = [];
  if (base.slot === 'weapon' || base.slot === 'shield' || base.weight === 'heavy') out.push(['iron', n + 1]);
  else if (base.weight === 'medium') out.push(['hide', n + 1]);
  else if (base.weight === 'light') out.push(['ashsilk', n]);
  else out.push(['silver', n]);
  if (base.elem) out.push([ENCHANT_MAT[base.elem], 1]);
  if (rarity >= 2) out.push(['silver', rarity - 1]);
  if (rarity >= 3 || (base.tier ?? 0) >= 3) out.push(['moonglass', 1]);
  return out;
}
