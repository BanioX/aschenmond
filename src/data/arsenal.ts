/**
 * Verwandlungen (Gestalten), Beschwörungen, Geschossarten und Schildarten.
 */
import type { Look } from '../art/rig';
import type { Elem, ProjSpec, StatusApply } from '../core/types';
import type { HalfMap } from './categories';
import type { ZoneSpec } from './elements';

export interface FormDef {
  id: 'wolf' | 'crow' | 'golem' | 'spirit';
  look: Look;
  /** Mana zum Verwandeln und je Sekunde */
  mp: number; drain: number;
  speed: number; armor: number;
  /** durch Gegner/Hindernisse */
  fly?: boolean; ghost?: boolean;
  map: { L: HalfMap; R: HalfMap };
  unlock: number;
}
export const FORMS: Record<FormDef['id'], FormDef> = {
  wolf: {
    id: 'wolf', mp: 12, drain: 2.2, speed: 1.55, armor: 0, unlock: 1,
    look: { t: 'beast', rig: 'quad', size: 1.05, c: '#2e2b36', c2: '#1f1d26', c3: '#4a4658', mane: '#17151c', eyes: '#9fd8ff', eyeGlow: true },
    map: { R: { tap: 'w_bite', U: 'w_lunge', D: 'w_lunge', L: 'w_lunge', R: 'w_lunge', hold: 'charge', release: 'w_pounce' }, L: { tap: 'w_howl', U: 'w_dash', D: 'w_dash', L: 'w_dash', R: 'w_dash', hold: 'none' } },
  },
  crow: {
    id: 'crow', mp: 14, drain: 2.6, speed: 1.3, armor: -0.2, fly: true, unlock: 3,
    look: { t: 'beast', rig: 'bird', size: 1.6, c: '#3a3640', c2: '#26222c', c3: '#d9b45a', eyes: '#ff7a3a', eyeGlow: true },
    map: { R: { tap: 'c_peck', U: 'c_feathers', D: 'c_feathers', L: 'c_feathers', R: 'c_feathers', hold: 'charge', release: 'c_dive' }, L: { tap: 'c_gust', U: 'c_glide', D: 'c_glide', L: 'c_glide', R: 'c_glide', hold: 'none' } },
  },
  golem: {
    id: 'golem', mp: 18, drain: 2.8, speed: 0.72, armor: 0.6, unlock: 5,
    look: { t: 'beast', rig: 'golem', size: 1.25, c: '#6a6258', c2: '#4e4840', c3: '#8a8174', glow: '#ff9a40', spikes: '#4a443e' },
    map: { R: { tap: 'g_punch', U: 'g_slam', D: 'g_slam', L: 'g_slam', R: 'g_slam', hold: 'charge', release: 'g_quake' }, L: { tap: 'g_skin', U: 'g_rock', D: 'g_rock', L: 'g_rock', R: 'g_rock', hold: 'none' } },
  },
  spirit: {
    id: 'spirit', mp: 16, drain: 3, speed: 1.15, armor: 0, ghost: true, unlock: 7,
    look: { t: 'human', skin: '#bcd8f0', torso: '#8fb8e0', legs: '#8fb8e0', boots: '#8fb8e0', floating: '#a8c8f0', head: 'hood', headC: '#7aa0d0', eyes: '#e8f6ff', eyeGlow: true, aura: '#6a9ad0', weaponR: { kind: 'claw', c: '#e0f0ff' } },
    map: { R: { tap: 'm_touch', U: 'm_rend', D: 'm_rend', L: 'm_rend', R: 'm_rend', hold: 'charge', release: 'm_nova' }, L: { tap: 'm_phase', U: 'm_blink', D: 'm_blink', L: 'm_blink', R: 'm_blink', hold: 'none' } },
  },
};

export interface SummonDef {
  id: string;
  /** Verbündeter (Gegner-Vorlage aus foes) oder Zeichen am Boden */
  ally?: string; zone?: ZoneSpec;
  mp: number; dur: number;
  /** Faktor der stärkeren Variante (Halten + Loslassen) */
  strong: number;
  color: string;
  unlock: number;
}
export const SUMMONS: Record<string, SummonDef> = {
  boneguard: { id: 'boneguard', ally: 'sum_boneguard', mp: 20, dur: 20, strong: 1.7, color: '#d8d0bc', unlock: 1 },
  wisp: { id: 'wisp', ally: 'sum_wisp', mp: 16, dur: 18, strong: 1.6, color: '#bfe8ff', unlock: 1 },
  ward: { id: 'ward', zone: { kind: 'ward', r: 2.8, dur: 10, dps: 0.3, slow: 0.4, heal: 0.015, hits: 'all' }, mp: 18, dur: 10, strong: 1.5, color: '#e0d090', unlock: 2 },
  thorns: { id: 'thorns', zone: { kind: 'thorns', r: 2.4, dur: 8, dps: 0.5, hits: 'foe', status: { id: 'root', dur: 1.2 } }, mp: 16, dur: 8, strong: 1.6, color: '#5a8a3a', unlock: 3 },
  mirror: { id: 'mirror', ally: 'sum_mirror', mp: 14, dur: 10, strong: 1.6, color: '#c0c8e0', unlock: 5 },
  gravehand: { id: 'gravehand', zone: { kind: 'void', r: 1.6, dur: 3, dps: 1.4, pull: 2, hits: 'foe', status: { id: 'root', dur: 3 } }, mp: 22, dur: 3, strong: 1.7, color: '#6a4a7a', unlock: 7 },
};

export interface AmmoDef { id: string; elem?: Elem; mult: number; proj: Partial<ProjSpec>; status?: StatusApply; color: string; price: number; craft?: [string, number][]; }
export const AMMO: Record<string, AmmoDef> = {
  fire: { id: 'fire', elem: 'fire', mult: 1.1, proj: { blast: 1.6, elem: 'fire' }, status: { id: 'burn', dur: 3, pow: 0.3 }, color: '#ff7a2a', price: 4, craft: [['ember', 1]] },
  net: { id: 'net', mult: 0.4, proj: { net: true }, status: { id: 'root', dur: 2.5 }, color: '#c9b98a', price: 3, craft: [['hide', 1]] },
  splinter: { id: 'splinter', mult: 0.7, proj: { count: 1 }, color: '#c0c0c0', price: 3, craft: [['bone', 1]] },
  silver: { id: 'silver', mult: 1.4, proj: {}, color: '#e8eef8', price: 7, craft: [['silver', 1]] },
  frost: { id: 'frost', elem: 'ice', mult: 1, proj: { elem: 'ice' }, status: { id: 'chill', dur: 3, pow: 0.4 }, color: '#8fdcff', price: 4, craft: [['frostsalt', 1]] },
  venom: { id: 'venom', elem: 'poison', mult: 0.9, proj: { elem: 'poison' }, status: { id: 'poison', dur: 5, pow: 0.3 }, color: '#8ccf3a', price: 4, craft: [['venomsac', 1]] },
  thunder: { id: 'thunder', elem: 'storm', mult: 1, proj: { elem: 'storm' }, status: { id: 'shock', dur: 2, pow: 0.3 }, color: '#d9d2ff', price: 5, craft: [['stormglass', 1]] },
};

/** Schildarten: Parade-Fenster (s), Blockanteil, Frontwinkel, Besonderheit */
export interface ShieldKind { id: 'buckler' | 'tower' | 'ward'; parry: number; block: number; arc: number; magic: number; reflect: boolean; moveMul: number; staMul: number; }
export const SHIELD_KINDS: Record<ShieldKind['id'], ShieldKind> = {
  buckler: { id: 'buckler', parry: 0.24, block: 0.6, arc: 120, magic: 0.3, reflect: false, moveMul: 0.75, staMul: 1 },
  tower: { id: 'tower', parry: 0.12, block: 0.95, arc: 150, magic: 0.5, reflect: false, moveMul: 0.45, staMul: 0.6 },
  ward: { id: 'ward', parry: 0.17, block: 0.55, arc: 130, magic: 1, reflect: true, moveMul: 0.65, staMul: 0.9 },
};
/** Ohne Schild blockt die Klinge selbst */
export const BLADE_BLOCK: ShieldKind = { id: 'buckler', parry: 0.16, block: 0.45, arc: 110, magic: 0, reflect: false, moveMul: 0.6, staMul: 1.3 };
