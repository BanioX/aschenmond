/**
 * Bausteine für Gegner-Vorlagen: Angriffe mit sinnvollen Standardzeiten je Art, Geschosse, Farben.
 * Zeiten: tell = Ankündigung (gelb parierbar, rot mit unblockable), act = aktive Phase, rec = Erholung
 * (das Fenster zum Zurückschlagen).
 */
import type { FoeAttack, FoeDef, ProjSpec } from '../../core/types';

type Kind = FoeAttack['kind'];
const BASE: Record<Kind, Partial<FoeAttack>> = {
  melee: { tell: 0.5, act: 0.15, rec: 0.55, reach: 1.6, arc: 90, cd: 1.8 },
  cone: { tell: 0.6, act: 0.2, rec: 0.6, reach: 2.6, arc: 70, cd: 3.2 },
  shot: { tell: 0.55, act: 0.1, rec: 0.6, cd: 2.4, min: 2 },
  cast: { tell: 0.8, act: 0.1, rec: 0.7, cd: 3.6 },
  nova: { tell: 0.8, act: 0.15, rec: 0.9, radius: 2.5, cd: 6 },
  leap: { tell: 0.7, act: 0.2, rec: 0.9, radius: 1.8, cd: 6, min: 3, max: 7 },
  charge: { tell: 0.7, act: 0.6, rec: 0.9, max: 8, cd: 6, min: 3 },
  beam: { tell: 1.0, act: 1.4, rec: 1.0, reach: 9, cd: 9, min: 2 },
  rain: { tell: 0.9, act: 0.2, rec: 0.8, cd: 8, min: 3 },
  summon: { tell: 1.0, act: 0.2, rec: 0.8, cd: 12, count: 2 },
  heal: { tell: 0.8, act: 0.1, rec: 0.6, radius: 6, cd: 8 },
  counter: { tell: 0.2, act: 1.2, rec: 0.3, cd: 4 },
};
/** Angriff mit Standardwerten der Art */
export function atk(id: string, kind: Kind, dmg: number, o: Partial<FoeAttack> = {}): FoeAttack {
  return { id, kind, dmg, tell: 0.5, act: 0.15, rec: 0.5, ...BASE[kind], ...o };
}
/** Roter Angriff: nicht parier-/blockbar, nur ausweichen */
export const red = (a: FoeAttack): FoeAttack => ({ ...a, unblockable: true });

/** Geschosse */
export const P = {
  arrow: (o: Partial<ProjSpec> = {}): ProjSpec => ({ kind: 'arrow', speed: 13, r: 0.14, range: 13, color: '#d8cfb8', ...o }),
  bolt: (o: Partial<ProjSpec> = {}): ProjSpec => ({ kind: 'bolt', speed: 16, r: 0.14, range: 14, color: '#c8c8c8', ...o }),
  orb: (o: Partial<ProjSpec> = {}): ProjSpec => ({ kind: 'orb', speed: 7.5, r: 0.3, range: 11, ...o }),
  rune: (o: Partial<ProjSpec> = {}): ProjSpec => ({ kind: 'rune', speed: 9, r: 0.25, range: 11, ...o }),
  knife: (o: Partial<ProjSpec> = {}): ProjSpec => ({ kind: 'knife', speed: 15, r: 0.12, range: 9, color: '#d0d4dc', ...o }),
  spit: (o: Partial<ProjSpec> = {}): ProjSpec => ({ kind: 'spit', speed: 8, r: 0.25, range: 8, lob: true, ...o }),
  shard: (o: Partial<ProjSpec> = {}): ProjSpec => ({ kind: 'shard', speed: 12, r: 0.18, range: 11, ...o }),
  wave: (o: Partial<ProjSpec> = {}): ProjSpec => ({ kind: 'wave', speed: 8, r: 0.6, range: 9, pierce: 9, ...o }),
  feather: (o: Partial<ProjSpec> = {}): ProjSpec => ({ kind: 'feather', speed: 12, r: 0.13, range: 10, color: '#2a2630', ...o }),
};

/** Untote: Licht- und Feuerschwäche, Gift prallt ab (Licht ×2 regelt world.ts zusätzlich) */
export const UNDEAD = { fire: 1.25, poison: 0.4, shadow: 0.6 } as const;
export const BEAST = { fire: 1.3, poison: 1.2 } as const;

export type Def = FoeDef;
export const def = (d: FoeDef): FoeDef => d;
