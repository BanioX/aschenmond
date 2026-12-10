/**
 * Alle Story-Daten an einem Ort: Karten, Personen, Dialoge, Quests, Begleiter, Szenen, Enden, Kodex.
 * Kapitel 1 liegt in ch1.ts, Kapitel 2/3 und Finale in ch2.ts, ch3.ts, final.ts.
 */
import type { MapDef } from '../../core/gen';
import type { CompanionDef, Dialog, EndingDef, NpcDef, QuestDef, SceneDef } from '../../core/story';
import type { Txt } from '../../i18n';

export interface LoreEntry { id: string; ch: number; title: Txt; text: Txt; kind: 'world' | 'faction' | 'person' | 'place' | 'book'; }
export interface Chapter {
  maps: MapDef[]; npcs: NpcDef[]; dialogs: Dialog[]; quests: QuestDef[]; scenes: SceneDef[];
  lore: LoreEntry[]; companions?: CompanionDef[]; endings?: EndingDef[];
}
const EMPTY: Chapter = { maps: [], npcs: [], dialogs: [], quests: [], scenes: [], lore: [] };
import { CH1 } from './ch1';
import { CH2 } from './ch2';
import { CH3 } from './ch3';
import { FINAL } from './final';

const parts: Chapter[] = [CH1, CH2, CH3, FINAL, EMPTY];
const byId = <T extends { id: string }>(xs: T[]): Record<string, T> => Object.fromEntries(xs.map((x) => [x.id, x]));
export const MAPS = byId(parts.flatMap((p) => p.maps));
export const NPCS = byId(parts.flatMap((p) => p.npcs));
export const DIALOGS = byId(parts.flatMap((p) => p.dialogs));
export const QUESTS = byId(parts.flatMap((p) => p.quests));
export const SCENES = byId(parts.flatMap((p) => p.scenes));
export const LORE = byId(parts.flatMap((p) => p.lore));
export const COMPANIONS = byId(parts.flatMap((p) => p.companions ?? []));
export const ENDINGS = parts.flatMap((p) => p.endings ?? []);

/** Gnade-Gespräche mitten im Bosskampf: wenn `flag` gesetzt ist und der Boss unter `hp` Leben fällt */
export interface MercyDef { foe: string; hp: number; flag: string; dialog: string }
export const MERCY: MercyDef[] = [
  { foe: 'iron_shepherd', hp: 0.35, flag: 'shepherd_mercy_ready', dialog: 'd2_shepherd_mercy' },
  { foe: 'moon_bride', hp: 0.25, flag: 'bride_mercy_ready', dialog: 'd3_bride_mercy' },
];
/** Ereignis- und Bossgruppen (once: 'ev_…' oder 'boss_…') erscheinen erst über { fight } */
export const isEventTag = (tag: string): boolean => tag.startsWith('ev_') || tag.startsWith('boss_');
