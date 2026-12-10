/**
 * Kleine Bauhilfen für Story-Daten (Kapitel 2, 3, Finale): Dialogknoten, Antworten, Looks.
 * Erweiterungen der Formen, die das Spiel noch übernehmen soll, stehen hier als lokale Typen:
 *  - StoryMap.enter: Wirkungen beim Betreten einer Karte (einmalig über den Merker `once`).
 */
import type { MapDef } from '../../../core/gen';
import type { Cond, DlgNode, DlgOpt, Effect, SceneStep } from '../../../core/story';
import type { HumanLook, Look } from '../../../art/rig';
import type { Txt } from '../../../i18n';

/** Wirkungen beim Betreten der Karte (once = Merker, der danach gesetzt wird) */
export interface MapEnter { once: string; if?: Cond[]; fx: Effect[]; }
export type StoryMap = MapDef & { enter?: MapEnter[] };

/** Epilog eines Begleiters/Ortes nach dem Ende: spielt, wenn alle Bedingungen gelten */
export interface Epilogue { id: string; if: Cond[]; steps: SceneStep[]; }

export const N = (id: string, who: string, de: string, en: string, x: Partial<DlgNode> = {}): DlgNode => ({ id, who, text: [de, en], ...x });
export const O = (de: string, en: string, to?: string, x: Partial<DlgOpt> = {}): DlgOpt => (to ? { text: [de, en], to, ...x } : { text: [de, en], ...x });
export const T = (de: string, en: string): Txt => [de, en];
export const say = (who: string, de: string, en: string, mood?: DlgNode['mood']): SceneStep => (mood ? { say: who, text: [de, en], mood } : { say: who, text: [de, en] });

const BASE: HumanLook = { skin: '#c9a184', hair: '#3a2a20', hairStyle: 'short', torso: '#4a4038', legs: '#2e2a26', boots: '#241c16' };
export const human = (l: Partial<HumanLook>): Look => ({ t: 'human', ...BASE, ...l });
