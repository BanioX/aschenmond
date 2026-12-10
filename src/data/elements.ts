/**
 * Die 8 Elemente der Magiekugeln: Wirkung beim Feuern und beim Selbstwirken in 3 Ladestufen,
 * Statuseffekte, Wechselwirkungen und Mondphasen-Einfluss.
 */
import type { Elem, ProjSpec, StatusApply, StatusId } from '../core/types';

/** Ladezeiten (s) für Stufe 1, 2, 3 */
export const CHARGE_AT: readonly [number, number, number] = [0, 0.6, 1.3];
export interface ZoneSpec {
  kind: 'burn' | 'frost' | 'storm' | 'quake' | 'cyclone' | 'miasma' | 'radiance' | 'void' | 'ward' | 'thorns' | 'heal';
  r: number; dur: number;
  /** Schaden je Sekunde als Faktor auf den Zauberschaden */
  dps?: number;
  status?: StatusApply;
  pull?: number; slow?: number;
  /** wer betroffen ist */
  hits?: 'foe' | 'ally' | 'all';
  heal?: number;
  /** Blitze: Einschläge je Sekunde */
  strikes?: number;
}
export interface OrbLevel { mp: number; dmg: number; proj: ProjSpec; zone?: ZoneSpec; shake: number; chain?: number; }
export interface SelfLevel { mp: number; status?: StatusApply; heal?: number; allies?: boolean; zone?: ZoneSpec; cleanse?: boolean; }
export interface ElemDef {
  id: Elem;
  color: string; cb: string; light: string;
  status: StatusApply;
  fire: [OrbLevel, OrbLevel, OrbLevel];
  self: [SelfLevel, SelfLevel, SelfLevel];
  /** Stärke bei Vollmond (Faktor) und bei Neumond */
  full: number; nw: number;
}
const P = (kind: ProjSpec['kind'], speed: number, r: number, range: number, extra: Partial<ProjSpec> = {}): ProjSpec => ({ kind, speed, r, range, ...extra });

export const ELEMENTS: Record<Elem, ElemDef> = {
  fire: {
    id: 'fire', color: '#ff7a2a', cb: '#e69f00', light: '#ff9a40', full: 1, nw: 1, status: { id: 'burn', dur: 3, pow: 0.25 },
    fire: [
      { mp: 8, dmg: 1.2, shake: 0.1, proj: P('orb', 14, 0.3, 11, { elem: 'fire', status: { id: 'burn', dur: 3, pow: 0.25 } }) },
      { mp: 18, dmg: 2.2, shake: 0.3, proj: P('orb', 12, 0.45, 11, { elem: 'fire', blast: 1.8, status: { id: 'burn', dur: 4, pow: 0.3 } }) },
      { mp: 34, dmg: 3.8, shake: 0.7, proj: P('orb', 10, 0.65, 11, { elem: 'fire', blast: 3.2, status: { id: 'burn', dur: 5, pow: 0.35 } }), zone: { kind: 'burn', r: 2.6, dur: 4, dps: 0.5, hits: 'foe', status: { id: 'burn', dur: 2, pow: 0.3 } } },
    ],
    self: [
      { mp: 8, status: { id: 'haste', dur: 5, pow: 0.15 } },
      { mp: 18, status: { id: 'haste', dur: 8, pow: 0.25 }, zone: { kind: 'burn', r: 1.6, dur: 6, dps: 0.35, hits: 'foe' } },
      { mp: 34, status: { id: 'haste', dur: 10, pow: 0.35 }, allies: true, zone: { kind: 'burn', r: 2.4, dur: 8, dps: 0.5, hits: 'foe' } },
    ],
  },
  ice: {
    id: 'ice', color: '#8fdcff', cb: '#56b4e9', light: '#9fe0ff', full: 1.1, nw: 0.95, status: { id: 'chill', dur: 3, pow: 0.35 },
    fire: [
      { mp: 8, dmg: 1.0, shake: 0.08, proj: P('shard', 17, 0.25, 12, { elem: 'ice', status: { id: 'chill', dur: 3, pow: 0.35 } }) },
      { mp: 18, dmg: 1.8, shake: 0.25, proj: P('orb', 13, 0.4, 11, { elem: 'ice', blast: 1.8, status: { id: 'freeze', dur: 1.4 } }) },
      { mp: 34, dmg: 2.8, shake: 0.6, proj: P('orb', 11, 0.6, 11, { elem: 'ice', blast: 3.2, status: { id: 'freeze', dur: 2.6 } }), zone: { kind: 'frost', r: 3, dur: 5, dps: 0.2, slow: 0.5, hits: 'foe', status: { id: 'chill', dur: 1.5, pow: 0.5 } } },
    ],
    self: [
      { mp: 8, status: { id: 'ward', dur: 4, pow: 0.15 } },
      { mp: 18, status: { id: 'ward', dur: 6, pow: 0.3 } },
      { mp: 34, status: { id: 'ward', dur: 8, pow: 0.45 }, allies: true, zone: { kind: 'frost', r: 2.5, dur: 5, slow: 0.5, hits: 'foe' } },
    ],
  },
  storm: {
    id: 'storm', color: '#d9d2ff', cb: '#f0e442', light: '#c8c0ff', full: 1, nw: 1, status: { id: 'shock', dur: 2, pow: 0.2 },
    fire: [
      { mp: 8, dmg: 1.0, shake: 0.1, chain: 1, proj: P('orb', 24, 0.22, 12, { elem: 'storm', status: { id: 'shock', dur: 2, pow: 0.2 } }) },
      { mp: 18, dmg: 1.6, shake: 0.3, chain: 4, proj: P('orb', 26, 0.3, 13, { elem: 'storm', status: { id: 'shock', dur: 2.5, pow: 0.25 } }) },
      { mp: 34, dmg: 1.8, shake: 0.6, chain: 3, proj: P('orb', 22, 0.4, 13, { elem: 'storm', blast: 2, status: { id: 'shock', dur: 3, pow: 0.3 } }), zone: { kind: 'storm', r: 5, dur: 4, strikes: 3, dps: 1.4, hits: 'foe', status: { id: 'shock', dur: 2, pow: 0.3 } } },
    ],
    self: [
      { mp: 8, status: { id: 'haste', dur: 4, pow: 0.3 } },
      { mp: 18, status: { id: 'haste', dur: 6, pow: 0.45 }, cleanse: true },
      { mp: 34, status: { id: 'haste', dur: 8, pow: 0.6 }, allies: true, zone: { kind: 'storm', r: 3, dur: 6, strikes: 2, dps: 0.8, hits: 'foe' } },
    ],
  },
  earth: {
    id: 'earth', color: '#b08a55', cb: '#8c6d3f', light: '#d0a060', full: 1, nw: 1, status: { id: 'stagger', dur: 0.5 },
    fire: [
      { mp: 8, dmg: 1.3, shake: 0.15, proj: P('shard', 13, 0.32, 10, { elem: 'earth' }) },
      { mp: 18, dmg: 2.0, shake: 0.4, proj: P('orb', 9, 0.55, 12, { elem: 'earth', pierce: 99, status: { id: 'stagger', dur: 0.6 } }) },
      { mp: 34, dmg: 3.2, shake: 0.9, proj: P('orb', 9, 0.6, 9, { elem: 'earth', blast: 3.6, status: { id: 'stagger', dur: 1.2 } }), zone: { kind: 'quake', r: 3.6, dur: 2.5, dps: 0.6, slow: 0.4, hits: 'foe' } },
    ],
    self: [
      { mp: 8, status: { id: 'stoneskin', dur: 4, pow: 0.25 } },
      { mp: 18, status: { id: 'stoneskin', dur: 6, pow: 0.4 } },
      { mp: 34, status: { id: 'stoneskin', dur: 8, pow: 0.55 }, allies: true },
    ],
  },
  wind: {
    id: 'wind', color: '#a8e6c0', cb: '#009e73', light: '#c0ffe0', full: 1, nw: 1, status: { id: 'slow', dur: 2, pow: 0.3 },
    fire: [
      { mp: 8, dmg: 0.9, shake: 0.08, proj: P('wave', 18, 0.35, 10, { elem: 'wind', pierce: 3 }) },
      { mp: 18, dmg: 1.5, shake: 0.25, proj: P('wave', 8, 0.6, 12, { elem: 'wind', pierce: 99 }), zone: { kind: 'cyclone', r: 1.6, dur: 1.5, pull: 3, dps: 0.4, hits: 'foe' } },
      { mp: 34, dmg: 2.2, shake: 0.6, proj: P('orb', 10, 0.5, 9, { elem: 'wind', blast: 2 }), zone: { kind: 'cyclone', r: 3.4, dur: 4, pull: 6, dps: 0.8, hits: 'foe', status: { id: 'slow', dur: 1, pow: 0.4 } } },
    ],
    self: [
      { mp: 8, status: { id: 'haste', dur: 4, pow: 0.2 } },
      { mp: 18, status: { id: 'ward', dur: 5, pow: 0.2 }, zone: { kind: 'cyclone', r: 2, dur: 3, pull: -4, hits: 'foe' } },
      { mp: 34, status: { id: 'haste', dur: 8, pow: 0.4 }, allies: true, zone: { kind: 'cyclone', r: 3, dur: 3, pull: -6, hits: 'foe' } },
    ],
  },
  poison: {
    id: 'poison', color: '#8ccf3a', cb: '#cc79a7', light: '#a0e050', full: 0.95, nw: 1.1, status: { id: 'poison', dur: 5, pow: 0.2 },
    fire: [
      { mp: 8, dmg: 0.7, shake: 0.05, proj: P('spit', 15, 0.26, 11, { elem: 'poison', status: { id: 'poison', dur: 5, pow: 0.2 } }) },
      { mp: 18, dmg: 1.0, shake: 0.2, proj: P('orb', 11, 0.4, 10, { elem: 'poison', blast: 1.5 }), zone: { kind: 'miasma', r: 2.4, dur: 5, dps: 0.35, hits: 'foe', status: { id: 'poison', dur: 3, pow: 0.25 } } },
      { mp: 34, dmg: 1.5, shake: 0.5, proj: P('orb', 10, 0.55, 10, { elem: 'poison', blast: 2.4, status: { id: 'weaken', dur: 6 } }), zone: { kind: 'miasma', r: 3.6, dur: 7, dps: 0.5, hits: 'foe', status: { id: 'poison', dur: 4, pow: 0.3 } } },
    ],
    self: [
      { mp: 8, cleanse: true, status: { id: 'regen', dur: 4, pow: 0.01 } },
      { mp: 18, cleanse: true, status: { id: 'regen', dur: 6, pow: 0.015 }, zone: { kind: 'miasma', r: 1.8, dur: 5, dps: 0.3, hits: 'foe' } },
      { mp: 34, cleanse: true, allies: true, status: { id: 'regen', dur: 8, pow: 0.02 }, zone: { kind: 'miasma', r: 2.8, dur: 6, dps: 0.45, hits: 'foe' } },
    ],
  },
  light: {
    id: 'light', color: '#fff1b0', cb: '#ffffff', light: '#fff0c0', full: 1.25, nw: 0.85, status: { id: 'blind', dur: 2 },
    fire: [
      { mp: 8, dmg: 1.0, shake: 0.06, proj: P('orb', 22, 0.24, 12, { elem: 'light' }) },
      { mp: 18, dmg: 1.7, shake: 0.25, proj: P('orb', 16, 0.42, 11, { elem: 'light', blast: 2, status: { id: 'blind', dur: 2.5 } }) },
      { mp: 34, dmg: 3.0, shake: 0.6, proj: P('orb', 14, 0.6, 11, { elem: 'light', blast: 3, status: { id: 'blind', dur: 3.5 } }), zone: { kind: 'radiance', r: 3, dur: 4, dps: 0.4, heal: 0.02, hits: 'all' } },
    ],
    self: [
      { mp: 8, heal: 0.18 },
      { mp: 18, heal: 0.32, cleanse: true },
      { mp: 34, heal: 0.45, cleanse: true, allies: true, zone: { kind: 'radiance', r: 3, dur: 5, heal: 0.03, hits: 'ally' } },
    ],
  },
  shadow: {
    id: 'shadow', color: '#8a5ad6', cb: '#0072b2', light: '#7040c0', full: 0.8, nw: 1.5, status: { id: 'weaken', dur: 4 },
    fire: [
      { mp: 8, dmg: 1.1, shake: 0.08, proj: P('orb', 15, 0.28, 11, { elem: 'shadow', homing: 2, status: { id: 'weaken', dur: 3 } }) },
      { mp: 18, dmg: 1.8, shake: 0.3, proj: P('orb', 12, 0.42, 11, { elem: 'shadow', homing: 2, blast: 1.8, status: { id: 'drain', dur: 3, pow: 0.2 } }) },
      { mp: 34, dmg: 2.6, shake: 0.7, proj: P('orb', 9, 0.6, 10, { elem: 'shadow', blast: 2.8, status: { id: 'curse', dur: 6, pow: 0.3 } }), zone: { kind: 'void', r: 3, dur: 3.5, pull: 4, dps: 0.7, hits: 'foe' } },
    ],
    self: [
      { mp: 8, status: { id: 'drain', dur: 5, pow: 0.08 } },
      { mp: 18, status: { id: 'drain', dur: 7, pow: 0.12 } },
      { mp: 34, status: { id: 'drain', dur: 9, pow: 0.18 }, allies: true },
    ],
  },
};

/** Statuseffekte: Art, Wirkung je Stärke, Farbe für Anzeige */
export interface StatusDef { id: StatusId; bad: boolean; color: string; tick?: number; slow?: number; }
export const STATUSES: Record<StatusId, StatusDef> = {
  burn: { id: 'burn', bad: true, color: '#ff7a2a', tick: 0.5 },
  chill: { id: 'chill', bad: true, color: '#8fdcff', slow: 0.35 },
  freeze: { id: 'freeze', bad: true, color: '#c8f0ff' },
  shock: { id: 'shock', bad: true, color: '#d9d2ff', tick: 0.5 },
  root: { id: 'root', bad: true, color: '#7a9a3a' },
  bleed: { id: 'bleed', bad: true, color: '#b01e2a', tick: 0.5 },
  poison: { id: 'poison', bad: true, color: '#8ccf3a', tick: 0.5 },
  blind: { id: 'blind', bad: true, color: '#fff1b0' },
  curse: { id: 'curse', bad: true, color: '#8a5ad6' },
  stagger: { id: 'stagger', bad: true, color: '#e0d0a0' },
  slow: { id: 'slow', bad: true, color: '#a8e6c0', slow: 0.3 },
  weaken: { id: 'weaken', bad: true, color: '#6a5080' },
  vulnerable: { id: 'vulnerable', bad: true, color: '#ff4060' },
  silence: { id: 'silence', bad: true, color: '#9090a0' },
  haste: { id: 'haste', bad: false, color: '#ffd060' },
  regen: { id: 'regen', bad: false, color: '#7fe07f', tick: 0.5 },
  ward: { id: 'ward', bad: false, color: '#8fdcff' },
  stoneskin: { id: 'stoneskin', bad: false, color: '#b08a55' },
  drain: { id: 'drain', bad: false, color: '#8a5ad6' },
};

/** Wechselwirkungen: Ziel hat Status `on`, Treffer mit Element `hit` → Reaktion */
export interface Reaction { id: string; on: StatusId[]; hit: Elem[]; mult: number; radius: number; consume: boolean; elem: Elem; spawn?: ZoneSpec; color: string; }
export const REACTIONS: Reaction[] = [
  { id: 'shatter', on: ['freeze', 'chill'], hit: ['storm', 'earth'], mult: 2.2, radius: 2, consume: true, elem: 'ice', color: '#c8f0ff' },
  { id: 'firestorm', on: ['burn'], hit: ['wind'], mult: 1.6, radius: 3, consume: false, elem: 'fire', color: '#ff7a2a', spawn: { kind: 'burn', r: 2.6, dur: 3, dps: 0.6, hits: 'foe', status: { id: 'burn', dur: 3, pow: 0.3 } } },
  { id: 'explosion', on: ['poison'], hit: ['fire'], mult: 2.0, radius: 2.6, consume: true, elem: 'fire', color: '#c8ff60' },
  { id: 'dawnbreak', on: ['curse', 'weaken'], hit: ['light'], mult: 1.8, radius: 2, consume: true, elem: 'light', color: '#fff6d0' },
  { id: 'eclipse', on: ['blind'], hit: ['shadow'], mult: 1.7, radius: 1.5, consume: true, elem: 'shadow', color: '#6030a0' },
  { id: 'overload', on: ['shock'], hit: ['ice', 'wind'], mult: 1.5, radius: 2.4, consume: true, elem: 'storm', color: '#e8e0ff' },
  { id: 'petrify', on: ['root'], hit: ['earth', 'ice'], mult: 1.4, radius: 1.2, consume: false, elem: 'earth', color: '#b08a55' },
];

/** Geblendet: Anteil der Nahkampf-Angriffe, die danebengehen */
export const BLIND_MISS = 0.4;
/** Schwarm: je weiterem Schwarm-Gegner im Umkreis (bis 3) mehr Schaden */
export const SWARM_R = 3;
export const SWARM_BONUS = 0.1;
/** Schwere Treffer machen Gegner so lange verwundbar (Sekunden) */
export const HEAVY_VULN = 2.5;
/** Brand und Gift: Anteil am Höchstleben je halbe Sekunde (Bosse und Häscher viel weniger) */
export const DOT_SHARE = 0.012, DOT_BOSS = 0.0025;
/** Licht gegen Untote; Silber gegen Bestien (bei Nacht voll, am Tag und gegen Untote halb) */
export const LIGHT_VS_UNDEAD = 2;
export const SILVER_VS_BEAST = 1.8;
