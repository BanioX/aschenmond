/**
 * Einstellungen (gelten für alle Spielstände, je Gerät gespeichert). Neue Felder: Standard in DEFAULT_SETTINGS,
 * fehlende Felder werden beim Laden ergänzt.
 */
import type { Difficulty } from './types';
import { DEFAULT_GESTURE, type GestureCfg } from './gesture';
import type { GuideMode } from './route';

export type Action =
  | 'up' | 'down' | 'left' | 'right' | 'confirm' | 'back' | 'pause' | 'ring' | 'interact' | 'dodge' | 'map' | 'quests' | 'debug'
  | 'cat1' | 'cat2' | 'cat3' | 'cat4' | 'potion';

export const DEFAULT_KEYS: Record<Action, string[]> = {
  up: ['KeyW', 'ArrowUp'], down: ['KeyS', 'ArrowDown'], left: ['KeyA', 'ArrowLeft'], right: ['KeyD', 'ArrowRight'],
  confirm: ['Enter', 'KeyE'], back: ['Escape', 'Backspace'], pause: ['Escape', 'KeyP'], ring: ['Tab'], interact: ['KeyE', 'KeyF'],
  dodge: ['Space'], map: ['KeyM'], quests: ['KeyJ', 'KeyL'], debug: ['F3', 'Backquote'],
  cat1: ['Digit1'], cat2: ['Digit2'], cat3: ['Digit3'], cat4: ['Digit4'], potion: ['KeyQ'],
};

export interface Settings {
  v: number;
  lang: 'auto' | 'de' | 'en';
  music: number; sfx: number; ambience: number;
  /** Ringmenü: Spiel anhalten, weiterlaufen lassen oder verlangsamen */
  ringPause: 'pause' | 'run' | 'slow';
  gesture: GestureCfg;
  /** Steuerung: Größe (0.7..1.4), Deckkraft (0.2..1), Abstand (0.7..1.4), linkshändig gespiegelt */
  ctlSize: number; ctlAlpha: number; ctlGap: number; leftHand: boolean;
  vibration: boolean; shake: number; dmgNumbers: boolean; reduceFlash: boolean;
  /** Farbenblind-Farben für Elemente */
  cbElem: boolean;
  textSize: number;
  /** Wegweiser zum Quest-Ziel: Auto (nur wenn man nicht weiterweiß), Immer, Aus */
  guide: GuideMode;
  diff: Difficulty;
  keys: Record<Action, string[]>;
  /** Gamepad: Tastenbelegung (Index → Aktion) */
  pad: Record<string, number>;
  showFps: boolean;
  /** Letzter Platz */
  lastSlot: number;
  tutorialSeen: string[];
}

export const DEFAULT_PAD: Record<string, number> = { tap: 7, dodge: 0, interact: 2, ring: 3, prev: 4, next: 5, block: 6, pause: 9, map: 8, potion: 1 };

export const DEFAULT_SETTINGS: Settings = {
  v: 1, lang: 'auto', music: 0.65, sfx: 0.8, ambience: 0.6,
  ringPause: 'slow',
  gesture: { ...DEFAULT_GESTURE },
  ctlSize: 1, ctlAlpha: 0.75, ctlGap: 1, leftHand: false,
  vibration: true, shake: 1, dmgNumbers: true, reduceFlash: false, cbElem: false, textSize: 1, guide: 'auto',
  diff: 'normal',
  keys: DEFAULT_KEYS,
  pad: DEFAULT_PAD,
  showFps: false, lastSlot: 0, tutorialSeen: [],
};

export function fixSettings(raw: unknown): Settings {
  const d = JSON.parse(JSON.stringify(DEFAULT_SETTINGS)) as Settings;
  if (!raw || typeof raw !== 'object') return d;
  const r = raw as Partial<Settings>;
  const out = { ...d, ...r } as Settings;
  out.gesture = { ...d.gesture, ...(r.gesture ?? {}) };
  out.keys = { ...d.keys, ...(r.keys ?? {}) };
  out.pad = { ...d.pad, ...(r.pad ?? {}) };
  if (out.guide !== 'auto' && out.guide !== 'always' && out.guide !== 'off') out.guide = 'auto';
  out.v = 1;
  return out;
}
