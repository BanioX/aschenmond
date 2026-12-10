/**
 * Schadensformel, Rüstung, kritische Treffer, Element-Faktoren und Parade-Prüfung (rein, testbar).
 */
import type { Difficulty, Elem } from './types';

export interface DamageIn {
  base: number;
  /** Faktor der Aktion (z. B. 1.3 beim Ausfall, Ladestufe) */
  mult: number;
  /** Bonus aus Attributen/Meisterschaft/Gegenständen (additiv, 0.2 = +20 %) */
  bonus: number;
  crit: boolean; critMul: number;
  /** Element-Faktor des Ziels (Schwäche > 1, Resistenz < 1) */
  elemMul: number;
  /** Rüstung des Ziels */
  armor: number;
  /** Schwierigkeit/Seite */
  diff: number;
  /** verwundbar, geschwächt usw. */
  extra?: number;
}
/** Rüstung: Abzug = armor / (armor + 60), höchstens 75 % */
export function armorReduction(armor: number): number { return Math.min(0.75, Math.max(0, armor) / (Math.max(0, armor) + 60)); }
export function computeDamage(d: DamageIn): number {
  let v = d.base * d.mult * (1 + d.bonus);
  if (d.crit) v *= d.critMul;
  v *= d.elemMul * (d.extra ?? 1);
  v *= 1 - armorReduction(d.armor);
  v *= d.diff;
  return Math.max(1, Math.round(v));
}

/** Schwierigkeit: [Schaden der Gegner, Leben der Gegner, Schaden des Helden] */
export const DIFF: Record<Difficulty, { foeDmg: number; foeHp: number; heroDmg: number; parry: number }> = {
  story: { foeDmg: 0.55, foeHp: 0.75, heroDmg: 1.15, parry: 1.5 },
  normal: { foeDmg: 1, foeHp: 1, heroDmg: 1, parry: 1 },
  nightmare: { foeDmg: 1.5, foeHp: 1.4, heroDmg: 0.95, parry: 0.8 },
};
/** Neues Spiel+: je Durchgang stärkere Gegner */
export const ngScale = (ng: number): { hp: number; dmg: number } => ({ hp: 1 + ng * 0.6, dmg: 1 + ng * 0.35 });

/**
 * Block oder Parade? blockAge = Sekunden seit Blockbeginn (oder < 0 = kein Block).
 * angleOff = Abweichung Angreifer von der Blickrichtung (rad), arcDeg = abgedeckter Bogen.
 */
export type GuardResult = 'none' | 'parry' | 'block';
export function guardCheck(blockAge: number, window: number, angleOff: number, arcDeg: number, unblockable = false): GuardResult {
  if (blockAge < 0 || unblockable) return 'none';
  if (angleOff > (arcDeg * Math.PI) / 360) return 'none';
  return blockAge <= window ? 'parry' : 'block';
}

/** Element-Faktor: Schwäche/Resistenz × Mondphase */
export function elemFactor(elem: Elem | undefined, table: Partial<Record<Elem, number>> | undefined, moonMul = 1): number {
  if (!elem) return 1;
  return (table?.[elem] ?? 1) * moonMul;
}
