/**
 * Sprache: Deutsch (Standard) und Englisch.
 * - Oberflächen-Texte über t('schluessel') aus den Tabellen in diesem Ordner (je Bereich eine Datei,
 *   jeder Eintrag [Deutsch, Englisch]).
 * - Inhalte in src/data (Dialoge, Quests, Gegner, Gegenstände) tragen ihre Texte direkt als Paar
 *   Txt = [Deutsch, Englisch] und werden mit tx() angezeigt.
 */
import { UI } from './ui';
import { COMBAT } from './combat';
import { WORLD } from './world';
import { STORY } from './story';
import { ITEMS } from './items';

export type Lang = 'de' | 'en';
export type Txt = readonly [de: string, en: string];
export type Table = Record<string, Txt>;
const ALL: Table = { ...UI, ...COMBAT, ...WORLD, ...STORY, ...ITEMS };
let lang: Lang = 'de';

export function detectLang(): Lang {
  const nav = typeof navigator !== 'undefined' ? navigator.languages?.[0] ?? navigator.language ?? 'de' : 'de';
  return nav.toLowerCase().startsWith('de') ? 'de' : 'en';
}
export function setLang(l: Lang | 'auto'): void { lang = l === 'auto' ? detectLang() : l; if (typeof document !== 'undefined') document.documentElement.lang = lang; }
export const getLang = (): Lang => lang;
const fill = (s: string, p?: Record<string, string | number>): string => { if (p) for (const k in p) s = s.split('{' + k + '}').join(String(p[k])); return s; };

/** Oberflächen-Text; {n} usw. werden ersetzt. Fehlt der Schlüssel, erscheint er selbst (fällt im Test auf). */
export function t(key: string, p?: Record<string, string | number>): string {
  const e = ALL[key];
  if (!e) return key;
  return fill(lang === 'en' && e[1] ? e[1] : e[0], p);
}
/** Inhalts-Text (Paar) in der aktuellen Sprache */
export function tx(x: Txt | string | undefined, p?: Record<string, string | number>): string {
  if (x === undefined) return '';
  if (typeof x === 'string') return t(x, p);
  return fill(lang === 'en' && x[1] ? x[1] : x[0], p);
}
export const has = (key: string): boolean => key in ALL;
export const allKeys = (): string[] => Object.keys(ALL);
export const table = (): Table => ALL;
