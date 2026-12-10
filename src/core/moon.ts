/**
 * Tag, Nacht und Mondphasen. Ein Spieltag dauert DAY_LEN Sekunden; jede Nacht rückt der Mond eine Phase weiter.
 * Phase 0 = Neumond, 4 = Vollmond. Der Mond stirbt: In Kapitel 3 bleibt er bleich (Phase fest auf „Bleichmond“).
 */
import type { Elem } from './types';
import { ELEMENTS } from '../data/elements';

export const DAY_LEN = 720;
export const PHASES = 8;
export interface Clock { time: number; }
/** Tageszeit 0..1 (0 = Mitternacht, 0.5 = Mittag) */
export const dayTime = (c: Clock): number => ((c.time / DAY_LEN) % 1 + 1) % 1;
export const dayIndex = (c: Clock): number => Math.floor(c.time / DAY_LEN);
export const moonPhase = (c: Clock): number => ((dayIndex(c) % PHASES) + PHASES) % PHASES;
/** Helligkeit 0 (tiefe Nacht) .. 1 (Mittag), weich */
export function daylight(c: Clock): number {
  const t = dayTime(c);
  return Math.max(0, Math.min(1, 0.5 - Math.cos(t * Math.PI * 2) * 0.75));
}
export const isNight = (c: Clock): boolean => daylight(c) < 0.35;
/** Mondstärke 0 (neu) .. 1 (voll) */
export const moonFull = (phase: number): number => 1 - Math.abs(phase - 4) / 4;
/** Faktor eines Elements in dieser Nacht (tags: 1) */
export function moonElemMul(elem: Elem | undefined, c: Clock): number {
  if (!elem || !isNight(c)) return 1;
  const e = ELEMENTS[elem], f = moonFull(moonPhase(c));
  return e.nw + (e.full - e.nw) * f;
}
/** Gegner mit Mondbindung: stärker bei Vollmond (Bestien) oder Neumond (Schatten, Untote) */
export function foeMoonMul(bind: 'full' | 'new' | undefined, c: Clock): number {
  if (!bind || !isNight(c)) return 1;
  const f = moonFull(moonPhase(c));
  return bind === 'full' ? 1 + f * 0.35 : 1 + (1 - f) * 0.35;
}
