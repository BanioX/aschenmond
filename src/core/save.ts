/**
 * Spielstand (versioniert). Neue Felder bekommen einen Standardwert in fresh(), Umzüge alter Stände
 * passieren in migrate(). Einstellungen liegen getrennt (src/core/settings.ts), gelten für alle Plätze.
 */
import type { Attr, Cat, Difficulty, Elem, ItemInst, Slot } from './types';
import { CATS } from './types';
import { freshStory, type StoryState } from './story';

export const SAVE_VERSION = 1;

export interface SaveData {
  v: number;
  /** Anzeige im Platz-Menü */
  created: number; saved: number; playTime: number;
  diff: Difficulty;
  /** Neues Spiel+: Durchgang (0 = erster) */
  ng: number;
  map: string; x: number; y: number;
  /** Uhrzeit der Welt (s) */
  clock: number;
  hero: {
    lvl: number; xp: number; points: number;
    attr: Record<Attr, number>;
    hp: number; mp: number;
  };
  mastery: Record<Cat, { lvl: number; xp: number }>;
  gold: number;
  /** Rucksack (Gegenstände, auch Tränke/Materialien als Stapel) */
  bag: ItemInst[];
  equip: Partial<Record<Slot | 'ring2' | 'blade' | 'rune' | 'ranged', number>>;
  nextUid: number;
  /** Auswahl in den Kategorien */
  pick: { orb: Elem; summon: string; form: string; ammo: string; shield: string; enchants: [Elem, Elem, Elem, Elem]; cat: Cat };
  /** Freigeschaltet */
  unlocked: { forms: string[]; summons: string[]; orbs: Elem[]; ammo: string[]; shields: string[] };
  ammo: Record<string, number>;
  story: StoryState;
  party: { joined: string[]; active: string[]; orders: Record<string, string> };
  fog: Record<string, string>;
  /** Kodex: gesehen/entdeckt */
  codex: { foes: string[]; items: string[]; lore: string[]; combos: string[]; places: string[]; kills: Record<string, number> };
  /** Gefallene Einmal-Gegner, geöffnete Truhen, benutzte Dinge je Karte */
  done: string[];
  /** Schnellzugriff: Tränke im Ringmenü */
  belt: string[];
  /** Pech-Schutz der Beute: Würfe ohne Seltenes */
  pity: { dry: number };
  /** Endungen gesehen (für NG+) */
  endings: string[];
  stats: { kills: number; deaths: number; parries: number; maxCombo: number; bosses: string[] };
}

export function fresh(diff: Difficulty = 'normal'): SaveData {
  const now = Date.now();
  return {
    v: SAVE_VERSION, created: now, saved: now, playTime: 0, diff, ng: 0,
    map: 'grauhafen_yard', x: 0, y: 0, clock: 60 * 4,
    hero: { lvl: 1, xp: 0, points: 0, attr: { str: 5, dex: 5, wil: 5, end: 5 }, hp: -1, mp: -1 },
    mastery: Object.fromEntries(CATS.map((c) => [c, { lvl: 0, xp: 0 }])) as SaveData['mastery'],
    gold: 30,
    bag: [], equip: {}, nextUid: 1,
    pick: { orb: 'fire', summon: 'boneguard', form: 'wolf', ammo: 'fire', shield: 'buckler', enchants: ['fire', 'ice', 'storm', 'light'], cat: 'blade' },
    unlocked: { forms: ['wolf'], summons: ['boneguard'], orbs: ['fire'], ammo: ['fire'], shields: ['buckler'] },
    ammo: { fire: 20 },
    story: freshStory(),
    party: { joined: [], active: [], orders: {} },
    fog: {},
    codex: { foes: [], items: [], lore: [], combos: [], places: [], kills: {} },
    done: [], belt: ['potion_hp', 'potion_mp'], endings: [], pity: { dry: 0 },
    stats: { kills: 0, deaths: 0, parries: 0, maxCombo: 0, bosses: [] },
  };
}

/** Beliebigen (alten, unvollständigen) Stand auf die aktuelle Form bringen */
export function migrate(raw: unknown): SaveData {
  const base = fresh();
  if (!raw || typeof raw !== 'object') return base;
  const r = raw as Partial<SaveData> & Record<string, unknown>;
  const v = typeof r.v === 'number' ? r.v : 0;
  // v0 → v1: (Vorabversion ohne Versionsfeld) Felder ergänzen, gleiche Namen übernehmen
  const out = deepFill(base, r) as SaveData;
  if (v < 1) { out.v = 1; }
  out.v = SAVE_VERSION;
  return out;
}

/** Fehlende Felder aus der Vorlage ergänzen; vorhandene Werte gleichen Typs behalten */
function deepFill(tpl: unknown, val: unknown): unknown {
  if (val === undefined || val === null) return structuredCloneSafe(tpl);
  if (Array.isArray(tpl)) return Array.isArray(val) ? val : structuredCloneSafe(tpl);
  if (typeof tpl === 'object' && tpl !== null) {
    if (typeof val !== 'object' || Array.isArray(val)) return structuredCloneSafe(tpl);
    const o: Record<string, unknown> = { ...(val as Record<string, unknown>) };
    for (const k of Object.keys(tpl as object)) o[k] = deepFill((tpl as Record<string, unknown>)[k], (val as Record<string, unknown>)[k]);
    return o;
  }
  return typeof val === typeof tpl ? val : tpl;
}
const structuredCloneSafe = <T>(x: T): T => JSON.parse(JSON.stringify(x)) as T;

/** Kurzinfo für die Platz-Auswahl */
export interface SlotInfo { slot: number; empty: boolean; lvl?: number; map?: string; ch?: number; playTime?: number; saved?: number; diff?: Difficulty; ng?: number; }
export function slotInfo(slot: number, s: SaveData | null): SlotInfo {
  if (!s) return { slot, empty: true };
  return { slot, empty: false, lvl: s.hero.lvl, map: s.map, ch: s.story.ch, playTime: s.playTime, saved: s.saved, diff: s.diff, ng: s.ng };
}

/**
 * Neues Spiel+: Held, Meisterschaft, Ausrüstung, Kodex und Freischaltungen bleiben,
 * die Geschichte beginnt von vorn (ohne Übungshof), die Gegner werden stärker (`ng`).
 */
export function newGamePlusData(old: SaveData, map: string, x: number, y: number): SaveData {
  const s = fresh(old.diff);
  s.ng = old.ng + 1;
  s.hero = { ...old.hero, hp: -1, mp: -1 };
  s.mastery = old.mastery; s.bag = old.bag; s.equip = old.equip; s.nextUid = old.nextUid; s.gold = old.gold;
  s.unlocked = old.unlocked; s.ammo = old.ammo; s.pick = old.pick; s.codex = old.codex; s.endings = old.endings; s.stats = old.stats; s.playTime = old.playTime;
  s.map = map; s.x = x; s.y = y;
  s.story.flags = { met_edda: 1, yard_done: 1, edda_done: 1, ng_plus: 1 };
  return s;
}
