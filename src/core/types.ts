/**
 * Gemeinsame Typen für Spiellogik und Datentabellen. Inhalte (src/data) halten sich an diese Formen.
 */
import type { Look } from '../art/rig';
import type { Dir } from './gesture';
import type { Txt } from '../i18n';

export type Cat = 'blade' | 'shield' | 'rune' | 'form' | 'ranged' | 'ammo' | 'orb' | 'summon';
export const CATS: readonly Cat[] = ['blade', 'shield', 'rune', 'form', 'ranged', 'ammo', 'orb', 'summon'];
/** Innere Felder und ihr äußeres Nachbarfeld */
export const INNER: readonly Cat[] = ['blade', 'rune', 'ranged', 'orb'];
export const OUTER_OF: Record<string, Cat> = { blade: 'shield', rune: 'form', ranged: 'ammo', orb: 'summon' };
export type Elem = 'fire' | 'ice' | 'storm' | 'earth' | 'wind' | 'poison' | 'light' | 'shadow';
export const ELEMS: readonly Elem[] = ['fire', 'ice', 'storm', 'earth', 'wind', 'poison', 'light', 'shadow'];
export type Attr = 'str' | 'dex' | 'wil' | 'end';
export const ATTRS: readonly Attr[] = ['str', 'dex', 'wil', 'end'];
export type Difficulty = 'story' | 'normal' | 'nightmare';
export type Team = 0 | 1;

/** Geschoss-Bauart */
export interface ProjSpec {
  kind: 'arrow' | 'bolt' | 'orb' | 'rune' | 'knife' | 'spit' | 'shard' | 'wave' | 'feather';
  speed: number; r: number; range: number;
  pierce?: number; homing?: number; elem?: Elem; spread?: number; count?: number;
  /** Explosion beim Aufprall (Radius) */
  blast?: number;
  /** Bogen-Wurf (landet am Ziel) */
  lob?: boolean;
  status?: StatusApply;
  color?: string;
  /** Netz: hält fest */
  net?: boolean;
}
export interface StatusApply { id: StatusId; dur: number; pow?: number; chance?: number; }
export type StatusId = 'burn' | 'chill' | 'freeze' | 'shock' | 'root' | 'bleed' | 'poison' | 'blind' | 'curse' | 'stagger' | 'slow' | 'weaken' | 'haste' | 'regen' | 'ward' | 'stoneskin' | 'drain' | 'vulnerable' | 'silence';

/** Eine Aktion des Helden oder eines Gegners (Angriff, Zauber, Block …). Zeiten in Sekunden. */
export interface ActionDef {
  id: string;
  anim: string;
  dur: number;
  /** Zeitpunkte (Anteil 0..1) mit Treffer-Prüfung */
  hitAt?: number[];
  /** ab hier darf die nächste Aktion beginnen (Anteil) */
  cancel?: number;
  dmg?: number;
  reach?: number;
  /** Trefferbogen in Grad (360 = rundum) */
  arc?: number;
  /** Richtung des Angriffs relativ zur Blickrichtung (Grad, 0 vorne, 90 rechts, 180 hinten) */
  angle?: number;
  /** Schritt während der Aktion (Meter) und Richtung relativ */
  step?: number; stepAngle?: number;
  sta?: number; mp?: number;
  knock?: number; hitstop?: number; stagger?: number;
  proj?: ProjSpec;
  /** Geschoss zum Zeitpunkt (Anteil) */
  shootAt?: number;
  elem?: Elem;
  status?: StatusApply;
  /** unverwundbar von..bis (Anteil) */
  iframes?: [number, number];
  tags?: string[];
  /** Flächenwirkung um einen Punkt vor dem Helden (Radius) */
  aoe?: number;
  sfx?: string;
}

/** Gegner-Angriff mit Ankündigung */
export interface FoeAttack {
  id: string;
  /** Ankündigung (Ausholen/Leuchten) in s */
  tell: number;
  /** aktive Phase in s */
  act: number;
  rec: number;
  kind: 'melee' | 'shot' | 'nova' | 'charge' | 'leap' | 'summon' | 'cast' | 'beam' | 'heal' | 'counter' | 'rain' | 'cone';
  dmg: number;
  reach?: number; arc?: number;
  proj?: ProjSpec;
  /** Mindest-/Höchstabstand für die Wahl */
  min?: number; max?: number;
  cd?: number; weight?: number;
  anim?: string;
  /** nur abwehrbar durch Ausweichen (rot), parierbar (gelb, Standard) */
  unblockable?: boolean;
  summon?: string; count?: number;
  status?: StatusApply;
  elem?: Elem;
  radius?: number;
}
export interface FoeDef {
  id: string;
  /** Anzeigename und Kodex-Text [Deutsch, Englisch] */
  name?: Txt; desc?: Txt;
  look: Look;
  anims?: string[];
  hp: number; dmg: number; armor: number; speed: number; r: number;
  /** Rang: Fußvolk, Elite, Zwischenboss, Kapitel-Boss, Endboss */
  rank: 'minion' | 'elite' | 'mini' | 'boss' | 'final';
  ai: 'melee' | 'ranged' | 'caster' | 'swarm' | 'shield' | 'brute' | 'skirmish' | 'summoner' | 'boss' | 'dummy' | 'turret' | 'flyer';
  attacks: FoeAttack[];
  /** Schwächen/Resistenzen: Faktor je Element (1 = normal) */
  elem?: Partial<Record<Elem, number>>;
  /** Eigenschaften: undead, guardFront (nur von hinten/Seite), parryOnly (verwundbar nach Parade), counterspell, flying, ethereal, swarm, beast */
  traits?: string[];
  xp: number; gold?: [number, number];
  loot?: string;
  /** Kapitel, in dem er auftaucht (Kodex) */
  ch?: number;
  /** Bosse: Phasen (ab Lebensanteil) */
  phases?: { below: number; attacks: string[]; speed?: number; summon?: string; line?: string }[];
  /** Mondphasen-Abhängigkeit: stärker bei voll/neu */
  moon?: 'full' | 'new';
  scale?: number;
  color?: string;
}

/** Ein Gegenstand (Vorlage) */
export type Slot = 'weapon' | 'shield' | 'head' | 'body' | 'hands' | 'feet' | 'ring' | 'amulet';
export interface ItemBase {
  id: string;
  name?: Txt; desc?: Txt; slot: Slot | 'potion' | 'ammo' | 'material' | 'key' | 'rune';
  /** Waffenklasse (Kategorie), bei Waffen */
  cat?: Cat; kind?: string;
  dmg?: number; speed?: number; reach?: number; armor?: number; block?: number;
  elem?: Elem;
  level: number; price: number;
  /** feste Eigenschaften */
  stats?: Partial<Record<StatKey, number>>;
  artifact?: boolean;
  icon: string;
  look?: { c?: string; c2?: string; glow?: string };
  stack?: number;
  /** Stufe 1..3 (Kapitel), 0 = Start-/Sondergegenstand */
  tier?: number;
  /** Rüstungsart (schwer/mittel/leicht) */
  weight?: 'heavy' | 'medium' | 'light';
  /** Verbrauchsgut: Anteile vom Maximum, Heilung von Zuständen, Stärkung */
  use?: { hp?: number; mp?: number; sta?: number; cure?: StatusId[]; buff?: StatusApply };
}
export type StatKey = 'str' | 'dex' | 'wil' | 'end' | 'hp' | 'mp' | 'sta' | 'dmg' | 'crit' | 'armor' | 'res' | 'speed' | 'regen' | 'mregen' | 'block' | 'parry' | 'lifesteal'
  | 'fire' | 'ice' | 'storm' | 'earth' | 'wind' | 'poison' | 'light' | 'shadow' | 'xp' | 'gold' | 'cd';

export interface ItemInst {
  uid: number; base: string; rarity: 0 | 1 | 2 | 3 | 4;
  lvl: number; plus: number;
  affix: [StatKey, number][];
  rune?: string; ench?: Elem;
  n?: number;
}

export type GestureDir = Dir;
