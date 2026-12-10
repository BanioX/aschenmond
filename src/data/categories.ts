/**
 * Die 8 Kampfkategorien: Farbe (Edelstein im Ringmenü), Gesten je Kreishälfte, Kombos, Meisterschaft.
 * Gesten: tap, U (oben = vorwärts), D (unten = hinten), L, R (Seiten), hold (Halten), release (Loslassen nach Halten).
 */
import type { Cat } from '../core/types';
import type { ComboToken } from '../core/gesture';

export interface HalfMap {
  tap?: string; U?: string; D?: string; L?: string; R?: string;
  /** Was Halten tut */
  hold?: 'charge' | 'block' | 'draw' | 'gather' | 'none';
  /** Aktion beim Loslassen nach dem Halten */
  release?: string;
  /** Halten in dieser Hälfte, in die andere gleiten und loslassen */
  cross?: string;
}
export interface CatDef {
  id: Cat;
  /** Edelsteinfarbe (normal / farbenblindenfreundlich) */
  gem: string; gemCb: string;
  inner: boolean;
  /** Bedeutung der Hälften für die Anzeige (Schlüssel für t()) */
  halves: { L: string; R: string };
  map: { L: HalfMap; R: HalfMap };
}

export const CATEGORIES: Record<Cat, CatDef> = {
  blade: {
    id: 'blade', gem: '#c8423a', gemCb: '#d55e00', inner: true, halves: { L: 'half.block', R: 'half.strike' },
    map: {
      R: { tap: 'b_tap', U: 'b_thrust', D: 'b_spin', L: 'b_side_l', R: 'b_side_r', hold: 'charge', release: 'b_heavy' },
      L: { tap: 'b_parry', U: 'b_step', D: 'b_step', L: 'b_step', R: 'b_step', hold: 'block', release: 'none', cross: 'b_counter' },
    },
  },
  shield: {
    id: 'shield', gem: '#9aa3ad', gemCb: '#bbbbbb', inner: false, halves: { L: 'half.guard', R: 'half.bash' },
    map: {
      R: { tap: 's_bash', U: 's_rush', D: 's_turn', L: 's_sweep_l', R: 's_sweep_r', hold: 'block', release: 's_slam' },
      L: { tap: 'b_parry', U: 'b_step', D: 'b_step', L: 'b_step', R: 'b_step', hold: 'block', release: 's_slam', cross: 's_bash' },
    },
  },
  rune: {
    id: 'rune', gem: '#7a5cd6', gemCb: '#cc79a7', inner: true, halves: { L: 'half.enchant', R: 'half.weapon' },
    map: {
      R: { tap: 'r_tap', U: 'r_thrust', D: 'r_spin', L: 'r_side_l', R: 'r_side_r', hold: 'charge', release: 'r_bolt' },
      L: { tap: 'r_enchant', U: 'r_enchant', D: 'r_enchant', L: 'r_enchant', R: 'r_enchant', hold: 'charge', release: 'r_burst' },
    },
  },
  form: {
    id: 'form', gem: '#4f8a5b', gemCb: '#009e73', inner: false, halves: { L: 'half.special', R: 'half.attack' },
    // Gestalt-Aktionen stehen in forms.ts; hier nur die Struktur
    map: { R: { hold: 'charge' }, L: { hold: 'none' } },
  },
  ranged: {
    id: 'ranged', gem: '#c99a3e', gemCb: '#e69f00', inner: true, halves: { L: 'half.roll', R: 'half.shoot' },
    map: {
      R: { tap: 'f_aimed', U: 'f_shot', D: 'f_shot', L: 'f_shot', R: 'f_shot', hold: 'draw', release: 'f_full' },
      L: { tap: 'f_roll', U: 'f_roll', D: 'f_roll', L: 'f_roll', R: 'f_roll', hold: 'draw', release: 'f_full' },
    },
  },
  ammo: {
    id: 'ammo', gem: '#d97a2b', gemCb: '#f0e442', inner: false, halves: { L: 'half.roll', R: 'half.shoot' },
    map: {
      R: { tap: 'g_aimed', U: 'g_shot', D: 'g_shot', L: 'g_shot', R: 'g_shot', hold: 'draw', release: 'g_volley' },
      L: { tap: 'g_roll', U: 'g_roll', D: 'g_roll', L: 'g_roll', R: 'g_roll', hold: 'draw', release: 'g_volley' },
    },
  },
  orb: {
    id: 'orb', gem: '#3a8fd0', gemCb: '#56b4e9', inner: true, halves: { L: 'half.cast', R: 'half.self' },
    map: {
      L: { tap: 'o_fire', U: 'o_fire', D: 'o_fire', L: 'o_fire', R: 'o_fire', hold: 'gather', release: 'o_fire' },
      R: { tap: 'o_self', U: 'o_step', D: 'o_step', L: 'o_step', R: 'o_step', hold: 'gather', release: 'o_self' },
    },
  },
  summon: {
    id: 'summon', gem: '#b9b36a', gemCb: '#0072b2', inner: false, halves: { L: 'half.place', R: 'half.place' },
    map: {
      L: { tap: 'z_cast', U: 'z_cast', D: 'z_cast', L: 'z_cast', R: 'z_cast', hold: 'gather', release: 'z_cast' },
      R: { tap: 'z_cast', U: 'z_cast', D: 'z_cast', L: 'z_cast', R: 'z_cast', hold: 'gather', release: 'z_cast' },
    },
  },
};

/** Kombos: Gestenfolge (Kreishälfte egal) → Sonderaktion; freigeschaltet über Meisterschaft */
export interface ComboDef { id: string; cat: Cat; seq: ComboToken[]; action: string; mastery: number; form?: string; }
export const COMBOS: ComboDef[] = [
  { id: 'cross', cat: 'blade', seq: ['U', 'L', 'R'], action: 'b_cross', mastery: 2 },
  { id: 'whirl', cat: 'blade', seq: ['D', 'D'], action: 'b_whirl', mastery: 3 },
  { id: 'rush', cat: 'blade', seq: ['U', 'U', 'U'], action: 'b_rush', mastery: 5 },
  { id: 'execute', cat: 'blade', seq: ['L', 'R', 'H'], action: 'b_execute', mastery: 7 },
  { id: 'bulwark', cat: 'shield', seq: ['U', 'D'], action: 's_bulwark', mastery: 3 },
  { id: 'lance', cat: 'rune', seq: ['U', 'T', 'U'], action: 'r_lance', mastery: 3 },
  { id: 'fan', cat: 'ranged', seq: ['L', 'R'], action: 'f_fan', mastery: 2 },
  { id: 'pierce', cat: 'ranged', seq: ['U', 'U'], action: 'f_pierce', mastery: 4 },
  { id: 'rain', cat: 'ammo', seq: ['D', 'U'], action: 'g_rain', mastery: 3 },
  { id: 'frenzy', cat: 'form', seq: ['T', 'T', 'U'], action: 'w_pounce', mastery: 3, form: 'wolf' },
  { id: 'storm', cat: 'form', seq: ['L', 'R'], action: 'c_gust', mastery: 3, form: 'crow' },
  { id: 'tremor', cat: 'form', seq: ['D', 'D'], action: 'g_quake', mastery: 3, form: 'golem' },
  { id: 'feast', cat: 'form', seq: ['U', 'D'], action: 'm_nova', mastery: 3, form: 'spirit' },
  { id: 'twin', cat: 'orb', seq: ['T', 'T', 'T'], action: 'o_twin', mastery: 4 },
  { id: 'echo', cat: 'summon', seq: ['T', 'T'], action: 'z_echo', mastery: 4 },
];

/** Meisterschaft: Erfahrung je Stufe und was die Stufen bringen */
export const MASTERY_MAX = 10;
export const masteryNeed = (lvl: number): number => Math.round(60 * Math.pow(lvl, 1.55));
/** Bonus je Stufe: Schaden +4 %, Ausdauer-/Manakosten -2 % */
export const MASTERY_DMG = 0.04;
export const MASTERY_COST = 0.02;
/** Freischaltungen über Kombos hinaus (Stufe → Schlüssel des Effekts) */
export const MASTERY_PERKS: Partial<Record<Cat, Record<number, string>>> = {
  blade: { 4: 'parryWide', 6: 'heavyCharge', 8: 'riposteBleed', 10: 'bladeMaster' },
  shield: { 2: 'blockCheap', 5: 'reflect', 8: 'bashStun', 10: 'aegis' },
  rune: { 2: 'enchantLong', 5: 'fusionWide', 8: 'runeEcho', 10: 'runeMaster' },
  form: { 2: 'formCheap', 5: 'formSpeed', 8: 'formHeal', 10: 'formMaster' },
  ranged: { 3: 'drawFast', 5: 'headshot', 8: 'twinShot', 10: 'eagle' },
  ammo: { 2: 'salvage', 5: 'bigBlast', 8: 'ammoPlus', 10: 'ammoMaster' },
  orb: { 2: 'chargeFast', 5: 'manaThrift', 7: 'overcharge', 10: 'archmage' },
  summon: { 2: 'summonLong', 5: 'twoSummons', 8: 'summonStrong', 10: 'summonMaster' },
};
