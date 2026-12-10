/**
 * Gemeinsames für Wiki (scripts/wiki.ts) und Design-Dokument (scripts/design-doc.ts): Sprache wählen ohne die
 * globale Sprache umzuschalten, Zahlen formatieren, Namen für Dinge, die in den Spieldaten keinen eigenen Text
 * haben (Aktionen des Helden, KI-Arten, Angriffsarten, Tasten …).
 *
 * Wo ein Name schon im Spiel steht, kommt er von dort: Oberflächen-Texte aus src/i18n (t-Schlüssel),
 * Element- und Pfeilnamen aus src/play/session.ts. Gestalten und Beschwörungen haben ihre Namen nur in
 * src/ui/app.ts (nicht exportiert), deshalb stehen sie hier noch einmal.
 */
import { table, type Txt } from '../src/i18n';
import type { Cat, Elem, FoeAttack, FoeDef } from '../src/core/types';
import { ELEM_NAMES, AMMO_NAMES } from '../src/play/session';
import { COMBOS } from '../src/data/categories';

export type Lang = 'de' | 'en';
export const LANGS: readonly Lang[] = ['de', 'en'];

/** Paar nach Sprache */
export const pick = (x: Txt | readonly [string, string] | undefined, lang: Lang): string => (x ? (lang === 'en' && x[1] ? x[1] : x[0]) : '');
/** Oberflächen-Text aus den Tabellen in src/i18n, ohne Platzhalter; fehlt der Schlüssel, erscheint er selbst */
export function T(key: string, lang: Lang, p?: Record<string, string | number>): string {
  const e = table()[key];
  let s = e ? pick(e, lang) : key;
  if (p) for (const k in p) s = s.split('{' + k + '}').join(String(p[k]));
  return s;
}

/** Zahl mit höchstens `digits` Nachkommastellen, Deutsch mit Komma */
export function num(v: number, lang: Lang, digits = 2): string {
  const r = Math.round(v * 10 ** digits) / 10 ** digits;
  const s = String(Object.is(r, -0) ? 0 : r);
  return lang === 'de' ? s.replace('.', ',') : s;
}
/** Anteil als Prozent: 0.25 → 25 % */
export const pct = (v: number, lang: Lang, digits = 1): string => `${num(v * 100, lang, digits)} %`;
/** Vorzeichen-Prozent: +25 % / −10 % */
export const spct = (v: number, lang: Lang, digits = 1): string => `${v > 0 ? '+' : v < 0 ? '−' : '±'}${num(Math.abs(v) * 100, lang, digits)} %`;
/** Faktor: ×1,5 */
export const mul = (v: number, lang: Lang): string => `×${num(v, lang)}`;
/** Sekunden */
export const sec = (v: number, lang: Lang): string => `${num(v, lang)} s`;
/** Tabellen-Zelle: | und Zeilenumbrüche entschärfen */
export const cell = (s: string): string => s.replace(/\|/g, '\\|').replace(/\n/g, ' ');
/** Markdown-Tabelle aus Kopf, Ausrichtung (l/r) und Zeilen */
export function mdTable(head: string[], rows: string[][], align?: string): string[] {
  const al = (align ?? '').padEnd(head.length, 'l');
  return [`| ${head.join(' | ')} |`, `|${head.map((_, i) => (al[i] === 'r' ? '---:' : al[i] === 'c' ? ':---:' : '---')).join('|')}|`, ...rows.map((r) => `| ${r.map((c) => (c === '' ? ' ' : c)).join(' | ')} |`)];
}
/** Anker wie GitHub: klein, Satzzeichen weg, Leerzeichen zu - */
export const anchor = (s: string): string => s.toLowerCase().replace(/<[^>]+>/g, '').replace(/[^\p{L}\p{N}\s_-]/gu, '').trim().replace(/\s/g, '-');

// ------------------------------------------------------------------------------------------------
// Namen

export const catName = (c: Cat, lang: Lang): string => T('cat.' + c, lang);
export const elemName = (e: Elem, lang: Lang): string => pick(ELEM_NAMES[e], lang);
export const ammoName = (id: string, lang: Lang): string => pick(AMMO_NAMES[id] ?? [id, id], lang);

export const FORM_NAMES: Record<string, Txt> = { wolf: ['Schattenwolf', 'Shadow Wolf'], crow: ['Aschenkrähe', 'Ash Crow'], golem: ['Steinwächter', 'Stone Warden'], spirit: ['Mondgeist', 'Moon Spirit'] };
export const SUMMON_NAMES: Record<string, Txt> = { boneguard: ['Knochenwächter', 'Bone Guard'], wisp: ['Irrlicht', 'Wisp'], ward: ['Bannkreis', 'Warding Circle'], thorns: ['Dornenranke', 'Thorn Vine'], mirror: ['Spiegelbild', 'Mirror Image'], gravehand: ['Grabeshand', 'Grave Hand'] };

/** Aktionen des Helden (Kombo-Aktionen heißen wie ihre Kombo) */
export const ACT_NAMES: Record<string, Txt> = {
  b_tap: ['Hieb', 'Strike'], b_thrust: ['Ausfall', 'Lunge'], b_spin: ['Drehschlag', 'Spinning strike'], b_side_l: ['Seitenhieb links', 'Side strike left'],
  b_side_r: ['Seitenhieb rechts', 'Side strike right'], b_heavy: ['Schwerer Hieb', 'Heavy strike'], b_parry: ['Parade', 'Parry'], b_counter: ['Konter', 'Counter'],
  b_step: ['Ausweichschritt', 'Sidestep'],
  s_bash: ['Schildstoß', 'Shield bash'], s_rush: ['Ansturm', 'Charge'], s_sweep_l: ['Schildschwung links', 'Shield sweep left'], s_sweep_r: ['Schildschwung rechts', 'Shield sweep right'],
  s_turn: ['Schilddrehung', 'Shield spin'], s_slam: ['Schildschlag', 'Shield slam'],
  r_tap: ['Runenhieb', 'Rune strike'], r_thrust: ['Runenstich', 'Rune thrust'], r_spin: ['Runendrehung', 'Rune spin'], r_side_l: ['Runenschwung links', 'Rune sweep left'],
  r_side_r: ['Runenschwung rechts', 'Rune sweep right'], r_bolt: ['Runenblitz', 'Rune bolt'], r_fusion: ['Runenverbund', 'Rune fusion'], r_enchant: ['Verzaubern', 'Enchant'],
  r_burst: ['Runenstoß', 'Rune burst'],
  f_shot: ['Schuss', 'Shot'], f_aimed: ['Gezielter Schuss', 'Aimed shot'], f_full: ['Voll gespannt', 'Full draw'], f_roll: ['Rolle mit Schuss', 'Roll and shoot'],
  g_shot: ['Sonderpfeil', 'Special arrow'], g_aimed: ['Gezielter Sonderpfeil', 'Aimed special arrow'], g_volley: ['Salve', 'Volley'], g_roll: ['Rolle mit Sonderpfeil', 'Roll with special arrow'],
  o_fire: ['Kugel werfen', 'Hurl orb'], o_self: ['Kugel auf dich', 'Orb on yourself'], o_step: ['Schritt mit Kugel', 'Orb step'],
  z_cast: ['Rufen', 'Call'],
  dodge: ['Ausweichen', 'Dodge'], potion: ['Trank', 'Potion'], transform: ['Verwandeln', 'Shift'],
  w_bite: ['Biss', 'Bite'], w_lunge: ['Sprung', 'Lunge'], w_pounce: ['Anspringen', 'Pounce'], w_howl: ['Heulen', 'Howl'], w_dash: ['Hetzen', 'Dash'],
  c_peck: ['Hacken', 'Peck'], c_feathers: ['Federwurf', 'Feather throw'], c_dive: ['Sturzflug', 'Dive'], c_gust: ['Windstoß', 'Gust'], c_glide: ['Gleiten', 'Glide'],
  g_punch: ['Faustschlag', 'Punch'], g_slam: ['Hammerschlag', 'Slam'], g_quake: ['Erdbeben', 'Quake'], g_skin: ['Steinhaut', 'Stoneskin'], g_rock: ['Felswurf', 'Rock throw'],
  m_touch: ['Geisterhand', 'Ghost touch'], m_rend: ['Zerreißen', 'Rend'], m_nova: ['Seelennova', 'Soul nova'], m_phase: ['Entrücken', 'Phase'], m_blink: ['Entgleiten', 'Blink'],
};
export function actName(id: string, lang: Lang): string {
  if (ACT_NAMES[id]) return pick(ACT_NAMES[id], lang);
  const c = COMBOS.find((k) => k.action === id);
  return c ? T('combo.' + c.id, lang) : id;
}

export const HOLD_NAMES: Record<string, Txt> = { charge: ['Aufladen', 'Charge'], block: ['Blocken', 'Block'], draw: ['Spannen', 'Draw'], gather: ['Sammeln (3 Stufen)', 'Gather (3 levels)'], none: ['–', '–'] };

export const RANK_NAMES: Record<FoeDef['rank'], Txt> = {
  minion: ['Fußvolk', 'Minion'], elite: ['Elite', 'Elite'], mini: ['Häscher', 'Hunter'], boss: ['Mondverderber', 'Moon Blight'], final: ['Endgegner', 'Final boss'],
};
export const AI_NAMES: Record<FoeDef['ai'], Txt> = {
  melee: ['Nahkämpfer', 'Melee'], ranged: ['Schütze', 'Marksman'], caster: ['Zauberer', 'Caster'], swarm: ['Schwarm', 'Swarm'], shield: ['Schildträger', 'Shield bearer'],
  brute: ['Wüterich', 'Brute'], skirmish: ['Plänkler', 'Skirmisher'], summoner: ['Beschwörer', 'Summoner'], boss: ['Boss', 'Boss'], dummy: ['Puppe', 'Dummy'],
  turret: ['Standgeschütz', 'Turret'], flyer: ['Flieger', 'Flyer'],
};
export const ATK_KIND: Record<FoeAttack['kind'], Txt> = {
  melee: ['Nahkampf', 'Melee'], cone: ['Fächerhieb', 'Cone'], shot: ['Schuss', 'Shot'], cast: ['Zauber', 'Spell'], nova: ['Nova', 'Nova'], leap: ['Sprung', 'Leap'],
  charge: ['Ansturm', 'Charge'], beam: ['Strahl', 'Beam'], rain: ['Regen von oben', 'Rain'], summon: ['Ruft Hilfe', 'Summon'], heal: ['Heilung', 'Heal'], counter: ['Bannhaltung', 'Counter stance'],
};
export const TRAIT_NAMES: Record<string, Txt> = {
  undead: ['Untot', 'Undead'], guardFront: ['Deckung vorn', 'Front guard'], parryOnly: ['Nur nach Parade verwundbar', 'Vulnerable only after a parry'],
  counterspell: ['Zauberbann', 'Counterspell'], flying: ['Fliegt', 'Flying'], ethereal: ['Geisterhaft', 'Ethereal'], swarm: ['Schwarm', 'Swarm'], beast: ['Bestie', 'Beast'], heavy: ['Schwer', 'Heavy'],
};
export const TRAIT_DESC: Record<string, Txt> = {
  undead: ['Licht trifft doppelt, Silber ×1,4', 'light hits twice as hard, silver ×1.4'],
  guardFront: ['von vorn nur mit schweren Hieben, Schildstößen oder Zaubern zu treffen', 'from the front only heavy blows, bashes or spells get through'],
  parryOnly: ['nur nach einer Parade verwundbar', 'only vulnerable after a parry'],
  counterspell: ['wirft Zauber des Helden in der Nähe zurück', 'throws the hero’s spells back when close'],
  flying: ['fliegt über Hindernisse', 'flies over obstacles'],
  ethereal: ['Stahl ohne Element macht nur 35 % Schaden', 'plain steel only does 35% damage'],
  beast: ['Silber ×1,8 bei Nacht, ×1,4 am Tag', 'silver ×1.8 at night, ×1.4 by day'],
  heavy: ['Rückstoß nur 30 %, Taumeln halb so lang', 'knockback only 30%, stagger half as long'],
  swarm: ['+10 % Schaden je weiterem Schwarm-Gegner in der Nähe (bis +30 %)', '+10% damage per other swarm foe nearby (up to +30%)'],
};
export const MOON_BIND: Record<'full' | 'new', Txt> = { full: ['stärker bei Vollmond', 'stronger at full moon'], new: ['stärker bei Neumond', 'stronger at new moon'] };

/** Zustände: Wirkung im Kampf (nach src/core/world.ts und src/core/hero.ts) */
export const STATUS_DESC: Record<string, Txt> = {
  burn: ['Schaden über Zeit: alle 0,5 s 1,2 % des Lebens × (1 + Stärke) + 2', 'Damage over time: every 0.5 s 1.2% of max life × (1 + power) + 2'],
  chill: ['Bewegung und Angriffe langsamer (um die Stärke)', 'Movement and attacks slowed (by the power)'],
  freeze: ['Kann sich nicht bewegen und nicht handeln. Bosse nur 35 % der Dauer', 'Cannot move or act. Bosses only 35% of the duration'],
  shock: ['Schaden über Zeit: alle 0,5 s 1,2 % des Lebens × (1 + Stärke) + 1', 'Damage over time: every 0.5 s 1.2% of max life × (1 + power) + 1'],
  root: ['Kann sich nicht bewegen. Bosse nur 35 % der Dauer', 'Cannot move. Bosses only 35% of the duration'],
  bleed: ['Schaden über Zeit: alle 0,5 s 1,2 % des Lebens × (1 + Stärke) + 1', 'Damage over time: every 0.5 s 1.2% of max life × (1 + power) + 1'],
  poison: ['Schaden über Zeit: alle 0,5 s 80 % des Werts von Blutung', 'Damage over time: every 0.5 s 80% of bleeding'],
  blind: ['40 % der Nahkampf-Angriffe gehen daneben; Auslöser für die Reaktion Finsternis', '40% of melee attacks miss; trigger for the Eclipse reaction'],
  curse: ['Erlittener Schaden steigt um die Stärke', 'Damage taken rises by the power'],
  stagger: ['Unterbricht und hält fest. Bosse nur 35 % der Dauer', 'Interrupts and holds in place. Bosses only 35% of the duration'],
  slow: ['Bewegung langsamer (um die Stärke), Schritte kürzer', 'Movement slowed (by the power), shorter steps'],
  weaken: ['Verursachter Schaden −30 %', 'Damage dealt −30%'],
  vulnerable: ['Erlittener Schaden +30 %; jeder schwere Treffer macht Gegner 2,5 s verwundbar', 'Damage taken +30%; every heavy hit makes foes vulnerable for 2.5 s'],
  silence: ['Keine Aktionen, die Mana kosten; Gegner zaubern, heilen und rufen nicht', 'No actions that cost mana; foes cannot cast, heal or summon'],
  haste: ['Schneller in Bewegung und Aktionen (um die Stärke)', 'Faster movement and actions (by the power)'],
  regen: ['Heilt alle 0,5 s die halbe Stärke als Anteil vom Leben', 'Heals half the power as a share of max life every 0.5 s'],
  ward: ['Fängt Schaden bis Stärke × Leben ab, schädliche Zustände halten halb so lang', 'Absorbs damage up to power × max life; harmful states last half as long'],
  stoneskin: ['Erlittener Schaden sinkt um die Stärke', 'Damage taken drops by the power'],
  drain: ['Treffer geben die Stärke als Leben zurück', 'Hits return the power as life'],
};

// ------------------------------------------------------------------------------------------------
// Eingabe

/** Taste (KeyboardEvent.code) lesbar */
export function keyName(code: string, lang: Lang): string {
  const fixed: Record<string, Txt> = {
    Space: ['Leertaste', 'Space'], Escape: ['Esc', 'Esc'], Backspace: ['Rücktaste', 'Backspace'], Enter: ['Enter', 'Enter'], Tab: ['Tab', 'Tab'],
    ArrowUp: ['↑', '↑'], ArrowDown: ['↓', '↓'], ArrowLeft: ['←', '←'], ArrowRight: ['→', '→'], Backquote: ['^', '`'],
  };
  if (fixed[code]) return pick(fixed[code], lang);
  if (code.startsWith('Key')) return code.slice(3);
  if (code.startsWith('Digit')) return code.slice(5);
  return code;
}
/** Gamepad-Knopf (Standard-Belegung, Xbox-Bezeichnung) */
export const PAD_BUTTONS = ['A', 'B', 'X', 'Y', 'LB', 'RB', 'LT', 'RT', 'Back', 'Start', 'L3', 'R3', '↑', '↓', '←', '→'];
export const KEY_ACTIONS: Record<string, Txt> = {
  up: ['Laufen nach oben', 'Move up'], down: ['Laufen nach unten', 'Move down'], left: ['Laufen nach links', 'Move left'], right: ['Laufen nach rechts', 'Move right'],
  confirm: ['Bestätigen', 'Confirm'], back: ['Zurück', 'Back'], pause: ['Pause', 'Pause'], ring: ['Ringmenü (halten)', 'Ring menu (hold)'], interact: ['Sprechen, benutzen', 'Talk, use'],
  dodge: ['Ausweichen', 'Dodge'], map: ['Karte', 'Map'], quests: ['Aufträge', 'Quests'], debug: ['Debug-Anzeige', 'Debug display'],
  cat1: ['Klingen (mit Umschalt: Schilde)', 'Blades (with Shift: shields)'], cat2: ['Runenwaffen (mit Umschalt: Verwandlungen)', 'Rune weapons (with Shift: shapes)'],
  cat3: ['Fernwaffen (mit Umschalt: Geschossarten)', 'Ranged (with Shift: ammunition)'], cat4: ['Magiekugeln (mit Umschalt: Beschwörungen)', 'Orbs (with Shift: summons)'],
  potion: ['Heiltrank', 'Healing potion'],
};
export const PAD_ACTIONS: Record<string, Txt> = {
  tap: ['Tippen (halten = Halten)', 'Tap (hold = hold)'], dodge: ['Ausweichen; im Menü bestätigen', 'Dodge; confirm in menus'], interact: ['Sprechen, benutzen', 'Talk, use'],
  ring: ['Ringmenü (halten)', 'Ring menu (hold)'], prev: ['Vorige Kategorie', 'Previous category'], next: ['Nächste Kategorie', 'Next category'],
  block: ['Linke Kreishälfte (Block), dazu RT = Konter', 'Left half of the circle (block), plus RT = counter'], pause: ['Pause', 'Pause'], map: ['Karte', 'Map'], potion: ['Heiltrank; im Menü zurück', 'Healing potion; back in menus'],
};
export const DIR_ARROW: Record<string, string> = { U: '↑', D: '↓', L: '←', R: '→', T: '•', H: '◎' };
