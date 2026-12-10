/**
 * Wiki aus den Spieldaten: Deutsch in wiki/, Englisch in wiki/en/, Bilder gemeinsam in wiki/img/.
 * Namen und Texte kommen als Paar [de, en] aus src/data und src/i18n, Zahlen aus src/data und src/core.
 * Bilder macht `npm run wiki:img` (scripts/wiki-img.mjs); eingebunden wird nur, was in wiki/img liegt.
 *
 *   npm run wiki          Seiten schreiben (veraltete .md-Dateien im Wiki werden entfernt, Bilder bleiben)
 *   npm run wiki:check    nichts schreiben; Exit-Code 1, wenn das Wiki auf der Platte nicht dem Stand entspricht (CI)
 */
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { Txt } from '../src/i18n';
import { CATS, INNER, OUTER_OF, type ActionDef, type Cat, type Elem, type FoeAttack, type FoeDef, type ItemBase, type StatKey } from '../src/core/types';
import { DEFAULT_GESTURE, ComboTracker } from '../src/core/gesture';
import { DEFAULT_KEYS, DEFAULT_PAD, DEFAULT_SETTINGS } from '../src/core/settings';
import { DAY_LEN, PHASES, moonFull } from '../src/core/moon';
import { DIFF, ngScale } from '../src/core/combat';
import { LEVEL_CAP, POINTS_PER_LEVEL } from '../src/core/stats';
import { fresh } from '../src/core/save';
import { shopList } from '../src/core/items';
import type { HalfMap } from '../src/data/categories';
import { CATEGORIES, COMBOS, MASTERY_COST, MASTERY_DMG, MASTERY_MAX, MASTERY_PERKS, masteryNeed } from '../src/data/categories';
import { ACTIONS, FORM_ACTIONS } from '../src/data/actions';
import { AMMO, BLADE_BLOCK, FORMS, SHIELD_KINDS, SUMMONS, type ShieldKind } from '../src/data/arsenal';
import { CHARGE_AT, ELEMENTS, LIGHT_VS_UNDEAD, REACTIONS, SILVER_VS_BEAST, STATUSES, type ZoneSpec } from '../src/data/elements';
import { FOES, BOSS_LINES } from '../src/data/foes';
import { AFFIXES, ITEMS, PCT_STATS, RARITIES } from '../src/data/items';
import { CH_LVL, LOOT, PITY, lootTableFor } from '../src/data/loot';
import { AMMO_BUNDLE, SHOPS } from '../src/data/shops';
import { CRAFT_GOLD, CRAFT_YIELD, ENCHANT_MAT, MAX_PLUS, PLUS_MUL, enchantCost, socketCost, upgradeCost } from '../src/data/smith';
import { COMPANIONS, DIALOGS, ENDINGS, LORE, MAPS, NPCS, QUESTS, SCENES } from '../src/data/story';
import type { Effect } from '../src/core/story';
import {
  AI_NAMES, ATK_KIND, DIR_ARROW, FORM_NAMES, HOLD_NAMES, KEY_ACTIONS, MOON_BIND, PAD_ACTIONS, PAD_BUTTONS, RANK_NAMES, STATUS_DESC, SUMMON_NAMES,
  TRAIT_DESC, TRAIT_NAMES, actName, ammoName, anchor, catName, cell, elemName, keyName, mdTable, num, pct, pick, sec, spct, T, type Lang,
} from './wiki-lib';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const CHECK = process.argv.includes('--check');
const files = new Map<string, string>();
const IMG = join(root, 'wiki/img');
const images = new Set(existsSync(IMG) ? readdirSync(IMG).filter((f) => f.endsWith('.png')).map((f) => f.slice(0, -4)) : []);
const usedImages = new Set<string>();

// ================================================================================================
// Kontext je Sprache

interface Ctx {
  lang: Lang;
  /** Text nach Sprache */
  x: (de: string, en: string) => string;
  /** Paar nach Sprache */
  p: (t: Txt | readonly [string, string] | undefined) => string;
  /** Oberflächen-Text */
  t: (key: string, params?: Record<string, string | number>) => string;
  n: (v: number, digits?: number) => string;
  link: (id: string, text?: string, hash?: string) => string;
  /** Bild aus wiki/img, wenn vorhanden */
  img: (name: string, alt: string, width: number) => string;
}
interface Page { id: string; file: [string, string]; title: Txt; build: (c: Ctx) => string[] }

// ================================================================================================
// Hilfen

const foeName = (id: string, c: Ctx): string => c.p(FOES[id]?.name) || id;
const itemName = (id: string, c: Ctx): string => c.p(ITEMS[id]?.name) || id;
const mapName = (id: string, c: Ctx): string => c.p(MAPS[id]?.name) || id;
const npcName = (id: string, c: Ctx): string => c.p(NPCS[id]?.name) || c.p(COMPANIONS[id]?.name) || id;
const statusName = (id: string, c: Ctx): string => c.t('st.' + id);
const formName = (id: string, c: Ctx): string => c.p(FORM_NAMES[id]) || id;
const summonName = (id: string, c: Ctx): string => c.p(SUMMON_NAMES[id]) || id;
const shieldName = (id: string, c: Ctx): string => c.t('kind.' + id);
const factionName = (f: string, c: Ctx): string => c.p(LORE['lore_' + f]?.title) || f;
const isAlly = (d: FoeDef): boolean => d.ch === undefined;

/** Wert eines Gegenstands lesbar: +2 Kraft, +5 % Krit, +0,3/s Mana-Erholung */
function statStr(k: StatKey, v: number, c: Ctx): string {
  const sign = v >= 0 ? '+' : '−', a = Math.abs(v);
  const val = PCT_STATS.has(k) ? `${c.n(a * 100, 1)} %` : k === 'parry' ? `${c.n(a)} s` : k === 'regen' || k === 'mregen' ? `${c.n(a)}/s` : c.n(a);
  return `${sign}${val} ${c.t('stat.' + k)}`;
}
const statsStr = (s: Partial<Record<StatKey, number>> | undefined, c: Ctx, skip: StatKey[] = []): string =>
  Object.entries(s ?? {}).filter(([k, v]) => v && !skip.includes(k as StatKey)).map(([k, v]) => statStr(k as StatKey, v as number, c)).join(', ');

/** Zustand mit Dauer und Stärke */
function statusStr(s: { id: string; dur: number; pow?: number; chance?: number } | undefined, c: Ctx): string {
  if (!s) return '';
  const bits = [sec(s.dur, c.lang)];
  if (s.pow !== undefined) bits.push(c.x(`Stärke ${c.n(s.pow)}`, `power ${c.n(s.pow)}`));
  if (s.chance !== undefined) bits.push(c.x(`Chance ${pct(s.chance, c.lang, 0)}`, `chance ${pct(s.chance, c.lang, 0)}`));
  return `${c.link('status', statusName(s.id, c), anchor(statusName(s.id, c)))} (${bits.join(', ')})`;
}

/** Wo eine Freischaltung herkommt: Auftrags-Belohnung, Auftrags-Stufe oder Gespräch */
function unlockSources(key: string, c: Ctx): string[] {
  const out: string[] = [];
  const has = (fx: Effect[] | undefined): boolean => !!fx?.some((e) => e.unlock === key);
  for (const q of Object.values(QUESTS)) if (has(q.reward) || q.stages.some((s) => has(s.fx))) out.push(c.x(`Auftrag „${c.p(q.name)}“`, `quest “${c.p(q.name)}”`));
  for (const d of Object.values(DIALOGS)) if (d.nodes.some((n) => has(n.fx) || n.opts?.some((o) => has(o.fx)))) {
    const npc = Object.values(NPCS).find((n) => n.dialog === d.id);
    out.push(npc ? c.x(`Gespräch mit ${c.p(npc.name)}`, `talking to ${c.p(npc.name)}`) : c.x('ein Gespräch', 'a conversation'));
  }
  return [...new Set(out)];
}
const START = fresh('normal').unlocked;

/** Gesten-Bezeichnung */
const swipeLabel = (keys: string[], c: Ctx): string => {
  const dirs = keys.filter((k) => k.length === 1);
  const out: string[] = [];
  if (keys.includes('tap')) out.push(c.x('Tippen', 'Tap'));
  if (dirs.length === 4) out.push(c.x('Wischen (alle Richtungen)', 'Swipe (any direction)'));
  else if (dirs.length) out.push(c.x('Wischen ', 'Swipe ') + dirs.map((d) => DIR_ARROW[d]).join(' '));
  return out.join(', ');
};

/** Zellen für eine Heldenaktion: Schaden, Dauer, Kosten, Reichweite, Besonderes */
function actionCells(a: ActionDef | undefined, c: Ctx): string[] {
  if (!a) return ['–', '–', '–', '–', ''];
  const hits = a.hitAt?.length ?? 0, cnt = a.proj?.count ?? 1;
  let dmg = a.dmg ? `×${c.n(a.dmg)}` : '–';
  if (a.dmg && hits > 1) dmg += c.x(` (${hits} Treffer)`, ` (${hits} hits)`);
  if (a.dmg && cnt > 1) dmg += c.x(` (${cnt} Geschosse)`, ` (${cnt} projectiles)`);
  const cost = [a.sta ? c.x(`${a.sta} Ausdauer`, `${a.sta} stamina`) : '', a.mp ? `${a.mp} Mana` : ''].filter(Boolean).join(', ') || '–';
  let reach = '–';
  if (a.proj) reach = c.x(`Geschoss ${c.n(a.proj.range)} m`, `projectile ${c.n(a.proj.range)} m`);
  else if (a.reach) reach = `${c.n(a.reach)} m · ${a.arc ?? 0}°`;
  if (a.aoe) reach += c.x(`, Fläche ${c.n(a.aoe)} m`, `, area ${c.n(a.aoe)} m`);
  const sp: string[] = [];
  if (a.iframes) sp.push(c.x(`unverwundbar ${c.n((a.iframes[1] - a.iframes[0]) * a.dur)} s`, `invulnerable ${c.n((a.iframes[1] - a.iframes[0]) * a.dur)} s`));
  if (a.step) sp.push(c.x(`Schritt ${c.n(a.step)} m`, `step ${c.n(a.step)} m`));
  if (a.stagger) sp.push(c.x(`lässt taumeln ${c.n(a.stagger)} s`, `staggers ${c.n(a.stagger)} s`));
  if (a.status) sp.push(statusStr(a.status, c));
  const pr = a.proj;
  if (pr?.pierce) sp.push(pr.pierce >= 99 ? c.x('durchschlägt alle', 'pierces all') : c.x(`durchschlägt ${pr.pierce}`, `pierces ${pr.pierce}`));
  if (pr?.blast) sp.push(c.x(`Explosion ${c.n(pr.blast)} m`, `blast ${c.n(pr.blast)} m`));
  if (pr?.lob) sp.push(c.x('Bogenwurf', 'lobbed'));
  if (pr?.homing) sp.push(c.x('zielsuchend', 'homing'));
  const el = a.elem ?? pr?.elem;
  if (el) sp.push(elemName(el, c.lang));
  const tags = a.tags ?? [];
  if (tags.includes('parry')) sp.push(c.x('Parade-Fenster des Schilds', 'parry window of the shield'));
  if (tags.includes('drain')) sp.push(c.x('Lebensentzug', 'life drain'));
  if (tags.includes('auto')) sp.push(c.x('zielt selbst', 'auto-aim'));
  if (tags.includes('bulwark')) sp.push(c.x('Block rundum', 'all-round block'));
  if (a.id === 'r_fusion') sp.push(c.x('Runenblitz direkt nach einem Treffer', 'rune bolt right after a hit'));
  if (a.id === 'r_enchant') sp.push(c.x('Waffe nimmt das Element der Richtung an', 'weapon takes the element of the direction'));
  if (a.id === 'o_fire' || a.id === 'o_self' || a.id === 'o_step') sp.push(c.link('arsenal', c.x('Wirkung je Element', 'effect by element'), anchor(c.x('Magiekugeln', 'Orbs'))));
  if (a.id === 'z_cast') sp.push(c.link('arsenal', c.x('Wirkung je Beschwörung', 'effect by summon'), anchor(c.x('Beschwörungen', 'Summons'))));
  return [dmg, sec(a.dur, c.lang), cost, reach, sp.join(', ')];
}

/** Zeilen der Gestenbelegung (eine Zeile je Aktion und Hälfte) */
function gestureRows(map: { L: HalfMap; R: HalfMap }, halves: { L: string; R: string } | null, acts: Record<string, ActionDef>, c: Ctx): string[][] {
  const rows: string[][] = [];
  for (const h of ['R', 'L'] as const) {
    const m = map[h];
    const hn = halves ? `${h === 'R' ? c.x('rechts', 'right') : c.x('links', 'left')}: ${c.t(halves[h])}` : h === 'R' ? c.x('rechts', 'right') : c.x('links', 'left');
    const groups = new Map<string, string[]>();
    for (const k of ['tap', 'U', 'D', 'L', 'R'] as const) {
      const a = m[k];
      if (!a || a === 'none') continue;
      if (!groups.has(a)) groups.set(a, []);
      groups.get(a)!.push(k);
    }
    for (const [a, keys] of groups) rows.push([hn, swipeLabel(keys, c), `**${actName(a, c.lang)}**`, ...actionCells(acts[a], c)]);
    if (m.hold && m.hold !== 'none') {
      const rel = m.release && m.release !== 'none' ? m.release : '';
      rows.push([hn, c.x(`Halten (${c.p(HOLD_NAMES[m.hold])})`, `Hold (${c.p(HOLD_NAMES[m.hold])})`) + (rel ? c.x(', loslassen', ', release') : ''), rel ? `**${actName(rel, c.lang)}**` : c.p(HOLD_NAMES[m.hold]), ...(rel ? actionCells(acts[rel], c) : ['–', '–', '–', '–', ''])]);
    }
    if (m.cross) rows.push([hn, c.x('Halten, in die andere Hälfte gleiten, loslassen', 'Hold, slide into the other half, release'), `**${actName(m.cross, c.lang)}**`, ...actionCells(acts[m.cross], c)]);
  }
  return rows;
}
const gestureHead = (c: Ctx): string[] => [c.x('Hälfte', 'Half'), c.x('Geste', 'Gesture'), c.x('Aktion', 'Action'), c.x('Schaden', 'Damage'), c.x('Dauer', 'Time'), c.x('Kosten', 'Cost'), c.x('Reichweite', 'Reach'), c.x('Besonderes', 'Notes')];

/** Schwächen und Resistenzen aus den Element-Faktoren */
function elemFactors(d: FoeDef, c: Ctx): { weak: string; strong: string } {
  const weak: string[] = [], strong: string[] = [];
  for (const [e, v] of Object.entries(d.elem ?? {}) as [Elem, number][]) {
    if (v > 1) weak.push(`${elemName(e, c.lang)} ×${c.n(v)}`);
    else if (v === 0) strong.push(c.x(`${elemName(e, c.lang)} immun`, `${elemName(e, c.lang)} immune`));
    else if (v < 1) strong.push(`${elemName(e, c.lang)} ×${c.n(v)}`);
  }
  if (d.traits?.includes('undead')) weak.push(c.x(`Licht zusätzlich ×${c.n(LIGHT_VS_UNDEAD)}`, `light additionally ×${c.n(LIGHT_VS_UNDEAD)}`));
  if (d.traits?.includes('beast')) weak.push(c.x(`Silberpfeile ×${c.n(SILVER_VS_BEAST)} bei Nacht`, `silver arrows ×${c.n(SILVER_VS_BEAST)} at night`));
  else if (d.traits?.includes('undead')) weak.push(c.x(`Silberpfeile ×${c.n(1 + (SILVER_VS_BEAST - 1) / 2)}`, `silver arrows ×${c.n(1 + (SILVER_VS_BEAST - 1) / 2)}`));
  if (d.traits?.includes('ethereal')) strong.push(c.x('Stahl ohne Element ×0,35', 'plain steel ×0.35'));
  return { weak: weak.join(', ') || '–', strong: strong.join(', ') || '–' };
}

/** Ein Gegner-Angriff in einer Zeile */
function attackLine(d: FoeDef, a: FoeAttack, c: Ctx): string {
  const bits: string[] = [];
  if (a.kind === 'summon') bits.push(c.x(`ruft ${a.count ?? 1}× ${foeName(a.summon ?? '', c)}`, `calls ${a.count ?? 1}× ${foeName(a.summon ?? '', c)}`));
  else if (a.kind === 'heal') bits.push(c.x(`heilt ${pct(a.dmg, c.lang, 0)} des Lebens im Umkreis ${c.n(a.radius ?? 0)} m`, `heals ${pct(a.dmg, c.lang, 0)} of life within ${c.n(a.radius ?? 0)} m`));
  else if (a.kind === 'counter') bits.push(c.x(`hält ${sec(a.act, c.lang)} einen Bann, der Zauber zurückwirft`, `holds a ward for ${sec(a.act, c.lang)} that throws spells back`));
  else if (a.dmg > 0) bits.push(c.x(`Schaden ${Math.round(d.dmg * a.dmg)}`, `damage ${Math.round(d.dmg * a.dmg)}`));
  if (a.dmg > 0 && a.kind !== 'heal') bits.push(a.unblockable ? c.x('**rot: nur ausweichen**', '**red: dodge only**') : c.x('gelb: parierbar', 'yellow: parryable'));
  bits.push(c.x(`Ankündigung ${sec(a.tell, c.lang)}`, `tell ${sec(a.tell, c.lang)}`));
  if ((a.kind === 'melee' || a.kind === 'cone') && a.reach) bits.push(`${c.n(a.reach)} m · ${a.arc ?? 90}°`);
  if (a.kind === 'beam' && a.reach) bits.push(c.x(`Länge ${c.n(a.reach)} m`, `length ${c.n(a.reach)} m`));
  if ((a.kind === 'nova' || a.kind === 'leap') && a.radius) bits.push(c.x(`Radius ${c.n(a.radius)} m`, `radius ${c.n(a.radius)} m`));
  if (a.proj) {
    const pr = a.proj;
    if ((pr.count ?? 1) > 1) bits.push(c.x(`${pr.count} Geschosse`, `${pr.count} projectiles`));
    if (pr.blast) bits.push(c.x(`Explosion ${c.n(pr.blast)} m`, `blast ${c.n(pr.blast)} m`));
    if (pr.homing) bits.push(c.x('zielsuchend', 'homing'));
    if (pr.net) bits.push(c.x('Netz', 'net'));
  }
  const el = a.elem ?? a.proj?.elem;
  if (el) bits.push(elemName(el, c.lang));
  const st = a.status ?? a.proj?.status;
  if (st) bits.push(statusStr(st, c));
  if (a.cd) bits.push(c.x(`frühestens alle ${sec(a.cd, c.lang)}`, `at most every ${sec(a.cd, c.lang)}`));
  return `- \`${a.id}\` **${c.p(ATK_KIND[a.kind])}**: ${bits.join(', ')}`;
}

/** Karten, auf denen ein Gegner steht, und wer ihn ruft */
function foeWhere(id: string, c: Ctx): string {
  const maps = Object.values(MAPS).filter((m) => m.foes?.some((f) => f.id === id)).map((m) => c.link('world', mapName(m.id, c), anchor(mapName(m.id, c))));
  const callers = Object.values(FOES).filter((f) => f.id !== id && (f.attacks.some((a) => a.summon === id) || f.phases?.some((p) => p.summon === id))).map((f) => foeName(f.id, c));
  const out = [...maps];
  if (callers.length) out.push(c.x(`gerufen von ${callers.join(', ')}`, `called by ${callers.join(', ')}`));
  return out.join(', ') || '–';
}
const CH_NAMES: Record<number, Txt> = {};
for (const s of Object.values(SCENES)) for (const st of s.steps) if ('title' in st && st.sub && /^Kapitel \d+$/.test(st.title[0])) CH_NAMES[Number(st.title[0].slice(8))] = st.sub;
const chapterTitle = (ch: number, c: Ctx): string =>
  ch === 0 ? c.x('Übungshof', 'Training Yard') : ch === 4 ? c.x('Finale', 'Finale') : `${c.x('Kapitel', 'Chapter')} ${ch}${CH_NAMES[ch] ? ': ' + c.p(CH_NAMES[ch]) : ''}`;

// ================================================================================================
// Seiten

const PAGES: Page[] = [
  // ----------------------------------------------------------------------------------------------
  {
    id: 'home', file: ['README', 'README'], title: ['Aschenmond – Wiki', 'Aschenmond – Wiki'],
    build: (c) => {
      const foes = Object.values(FOES).filter((d) => !isAlly(d) && d.ch !== 0);
      const gear = Object.values(ITEMS).filter((b) => !['potion', 'material', 'rune', 'key', 'ammo'].includes(b.slot));
      return [
        c.img('logo', 'Aschenmond', 192),
        '',
        c.img('story_ch1_moon', 'Aschenmond', 640),
        '',
        `*${c.t('game.tagline')}*`,
        '',
        c.x('**Aschenmond** ist ein Dark-Fantasy-Action-RPG in Iso-Ansicht. Du spielst Taren, einen Rekruten der Silbernen Wacht, unter einem sterbenden Mond. Gekämpft wird mit Gesten: Tippen, Wischen und Halten in einem Kreis. Es gibt keine Klassen. Acht Kampfkünste stehen dir offen, und jede wird stärker, je öfter du sie benutzt. Waffen, Zauber und Gestalten wählst du über ein Ringmenü.',
          '**Aschenmond** is a dark fantasy action RPG in isometric view. You play Taren, a recruit of the Silver Watch, beneath a dying moon. Combat is driven by gestures: tap, swipe and hold inside a circle. There are no classes. Eight combat arts are open to you, and each grows stronger the more you use it. Weapons, spells and shapes are chosen from a ring menu.'),
        '',
        c.img('hero', 'Taren', 96),
        '',
        c.x('## Seiten', '## Pages'),
        '',
        ...PAGES.filter((q) => q.id !== 'home').map((q) => `- ${c.link(q.id)}`),
        '',
        c.x('## Auf einen Blick', '## At a glance'),
        '',
        ...mdTable(['', c.x('Anzahl', 'Count')], [
          [c.link('arts'), String(CATS.length)],
          [c.link('arts', c.x('Kombos', 'Combos'), anchor(c.x('Kombos im Überblick', 'Combos at a glance'))), String(COMBOS.length)],
          [c.link('arsenal', c.x('Gestalten', 'Shapes'), anchor(c.x('Gestalten', 'Shapes'))), String(Object.keys(FORMS).length)],
          [c.link('arsenal', c.x('Beschwörungen', 'Summons'), anchor(c.x('Beschwörungen', 'Summons'))), String(Object.keys(SUMMONS).length)],
          [c.link('arsenal', c.x('Elemente', 'Elements'), anchor(c.x('Magiekugeln', 'Orbs'))), String(Object.keys(ELEMENTS).length)],
          [c.link('foes'), String(foes.length)],
          [c.link('foes', c.x('Bosse und Häscher', 'Bosses and Hunters'), anchor(c.x('Bosse und Häscher', 'Bosses and Hunters'))), String(foes.filter((d) => ['mini', 'boss', 'final'].includes(d.rank)).length)],
          [c.link('items', c.x('Ausrüstung', 'Equipment')), String(gear.length)],
          [c.link('items', c.x('Artefakte', 'Artifacts'), anchor(c.x('Artefakte', 'Artifacts'))), String(gear.filter((b) => b.artifact).length)],
          [c.link('world', c.x('Karten', 'Maps'), anchor(c.x('Karten', 'Maps'))), String(Object.keys(MAPS).length)],
          [c.link('world', c.x('Aufträge', 'Quests'), anchor(c.x('Aufträge', 'Quests'))), String(Object.keys(QUESTS).length)],
          [c.link('world', c.x('Begleiter', 'Companions'), anchor(c.x('Begleiter', 'Companions'))), String(Object.keys(COMPANIONS).length)],
        ], 'lr'),
        '',
        c.x(`Höchste Stufe ist ${LEVEL_CAP}, je Stufe gibt es ${POINTS_PER_LEVEL} Attributpunkte. Schwierigkeitsgrade: Geschichte, Normal, Albtraum. Nach dem Ende geht es mit Neues Spiel+ weiter.`,
          `The level cap is ${LEVEL_CAP}, with ${POINTS_PER_LEVEL} attribute points per level. Difficulties: story, normal, nightmare. After the ending, New Game+ continues the journey.`),
        '',
        c.x('Das Wiki entsteht mit `npm run wiki` aus den Spieldaten, die Bilder mit `npm run wiki:img` aus dem Spiel selbst. Alle Zahlen sind die Werte im Spiel.',
          'This wiki is generated from the game data with `npm run wiki`, the images with `npm run wiki:img` from the game itself. All numbers are the values used in the game.'),
        '',
        c.x('[English version](en/README.md)', '[Deutsche Fassung](../README.md)'),
      ];
    },
  },
  // ----------------------------------------------------------------------------------------------
  {
    id: 'controls', file: ['Steuerung', 'Controls'], title: ['Steuerung', 'Controls'],
    build: (c) => {
      const G = DEFAULT_GESTURE;
      const out: string[] = [
        c.x('Aschenmond lässt sich mit Touch, Maus und Tastatur oder Gamepad spielen. Alle drei füttern dieselben Gesten: Was auf dem Handy ein Wischen im Kreis ist, ist am PC ein Ziehen mit der rechten Maustaste und am Gamepad ein Schnippen des rechten Sticks. Das Spiel erkennt selbst, womit du gerade spielst.',
          'Aschenmond plays with touch, mouse and keyboard, or a gamepad. All three feed the same gestures: what is a swipe inside the circle on a phone is a right-mouse drag on PC and a flick of the right stick on a gamepad. The game detects which device you are using.'),
        '',
        c.x('## Gesten-Kreis (Touch)', '## Gesture circle (touch)'),
        '',
        c.x('Der linke Daumen steuert einen Stick, der dort entsteht, wo du hinfasst. Unter dem rechten Daumen liegt der **Gesten-Kreis**. Um ihn liegt ein Fächer mit acht Feldern: innen die vier Hauptkünste, außen daneben ihre Partner. Ein Feld antippen wählt die Kunst, lange drücken öffnet ihr Ringmenü (ziehen und loslassen wählt). Langes Drücken im Kreis ist immer Halten und öffnet nie ein Menü. Der Linkshänder-Modus spiegelt alles.',
          'The left thumb steers a stick that appears wherever you touch. Under the right thumb lies the **gesture circle**. Around it is a fan of eight fields: the four main arts inside, their partners next to them outside. Tap a field to choose the art, long-press to open its ring menu (drag and release to choose). A long press inside the circle is always a hold and never opens a menu. Left-handed mode mirrors everything.'),
        '',
        ...mdTable([c.x('Geste', 'Gesture'), c.x('So geht es', 'How'), c.x('Erkennung', 'Detection')], [
          [c.x('Tippen', 'Tap'), c.x('kurz antippen', 'touch briefly'), c.x(`höchstens ${G.tapMaxMs} ms, kaum bewegt`, `at most ${G.tapMaxMs} ms, barely moved`)],
          [c.x('Wischen ↑ ↓ ← →', 'Swipe ↑ ↓ ← →'), c.x('aufsetzen, in eine Richtung ziehen, loslassen. ↑ ist vorwärts in Blickrichtung, ↓ nach hinten', 'touch, drag in one direction, release. ↑ is forward where you face, ↓ is behind'), c.x(`mindestens ${pct(G.swipeMin, c.lang, 0)} des Radius, höchstens ${G.angleTol}° neben der Achse`, `at least ${pct(G.swipeMin, c.lang, 0)} of the radius, at most ${G.angleTol}° off the axis`)],
          [c.x('Halten', 'Hold'), c.x('liegen lassen: lädt, blockt, spannt oder sammelt', 'keep the thumb down: charges, blocks, draws or gathers'), c.x(`ab ${G.holdMs} ms`, `from ${G.holdMs} ms`)],
          [c.x('Loslassen', 'Release'), c.x('nach dem Halten loslassen: die geladene Aktion', 'let go after holding: the charged action'), ''],
          [c.x('Gleiten', 'Slide'), c.x('halten, in die andere Kreishälfte gleiten, loslassen (zum Beispiel Block → Konter)', 'hold, slide into the other half, release (for example block → counter)'), ''],
          [c.x('Abbrechen', 'Cancel'), c.x('zurück in die Mitte ziehen und loslassen', 'drag back to the centre and release'), c.x(`Mitte = ${pct(G.cancelR, c.lang, 0)} des Radius`, `centre = ${pct(G.cancelR, c.lang, 0)} of the radius`)],
        ]),
        '',
        c.x('### Felder und Kreishälften', '### Fields and circle halves'),
        '',
        c.x('Jede Kunst gibt den beiden Kreishälften eine eigene Bedeutung. Die Hälfte zählt ab dem Aufsetzen.', 'Each art gives the two halves of the circle their own meaning. The half counts from the moment you touch down.'),
        '',
        ...mdTable(['', c.x('Kunst', 'Art'), c.x('Feld', 'Field'), c.x('linke Hälfte', 'left half'), c.x('rechte Hälfte', 'right half')],
          INNER.flatMap((ic) => [ic, OUTER_OF[ic]]).map((k) => {
            const d = CATEGORIES[k];
            return [c.img('cat_' + k, catName(k, c.lang), 24), `**${c.link('arts', catName(k, c.lang), anchor(catName(k, c.lang)))}**`, d.inner ? c.x('innen', 'inner') : c.x(`außen, neben ${catName(INNER.find((i) => OUTER_OF[i] === k)!, c.lang)}`, `outer, next to ${catName(INNER.find((i) => OUTER_OF[i] === k)!, c.lang)}`), c.t(d.halves.L), c.t(d.halves.R)];
          })),
        '',
        c.x(`Was jede Geste in jeder Kunst auslöst, steht unter ${c.link('arts')}. **Kombos** sind Gestenfolgen (die Kreishälfte ist egal), die du schnell hintereinander machst: höchstens ${new ComboTracker().gapMs} ms zwischen zwei Gesten.`,
          `What each gesture does in each art is listed under ${c.link('arts')}. **Combos** are gesture sequences (the half does not matter) made in quick succession: at most ${new ComboTracker().gapMs} ms between two gestures.`),
        '',
        c.x('## PC: Maus und Tastatur', '## PC: mouse and keyboard'),
        '',
        ...mdTable([c.x('Maus', 'Mouse'), c.x('Wirkung', 'Effect')], [
          [c.x('Maus bewegen', 'Move mouse'), c.x('Blickrichtung', 'facing')],
          [c.x('linke Maustaste', 'left button'), c.x('Tippen in der rechten Hälfte; gedrückt halten = Halten, beim Loslassen ziehen = Richtung', 'tap in the right half; keep pressed = hold, drag while releasing = direction')],
          [c.x('rechte Maustaste halten und ziehen', 'hold right button and drag'), c.x('Wischen', 'swipe')],
          [c.x('Umschalt + Maus', 'Shift + mouse'), c.x('dieselben Gesten in der linken Hälfte (Block, Parade, Werfen …)', 'the same gestures in the left half (block, parry, cast …)')],
          [c.x('Mausrad oder Tab halten', 'mouse wheel or hold Tab'), c.x('Ringmenü', 'ring menu')],
        ]),
        '',
        ...mdTable([c.x('Befehl', 'Command'), c.x('Tasten', 'Keys')], Object.entries(DEFAULT_KEYS).map(([k, v]) => [c.p(KEY_ACTIONS[k]) || k, v.map((code) => `\`${keyName(code, c.lang)}\``).join(' / ')])),
        '',
        c.x('Alle Tasten lassen sich in den Einstellungen neu belegen.', 'All keys can be rebound in the settings.'),
        '',
        '## Gamepad',
        '',
        c.x('Linker Stick: laufen. Rechter Stick: kurz schnippen = Wischen, sonst Blickrichtung. Belegung nach Xbox-Bezeichnung:', 'Left stick: move. Right stick: a quick flick = swipe, otherwise facing. Buttons in Xbox naming:'),
        '',
        ...mdTable([c.x('Knopf', 'Button'), c.x('Wirkung', 'Effect')], Object.entries(DEFAULT_PAD).sort((a, b) => a[1] - b[1]).map(([k, i]) => [`**${PAD_BUTTONS[i] ?? i}**`, c.p(PAD_ACTIONS[k]) || k])),
        '',
        c.x('Im Ringmenü wählt der Stick, A bestätigt, B bricht ab, LB/RB blättern.', 'In the ring menu the stick chooses, A confirms, B cancels, LB/RB page through.'),
        '',
        c.x('## Einstellungen', '## Settings'),
        '',
        ...mdTable([c.x('Einstellung', 'Setting'), c.x('Standard', 'Default')], [
          [c.x('Ringmenü hält das Spiel an', 'Ring menu pauses the game'), DEFAULT_SETTINGS.ringPause === 'slow' ? c.x('verlangsamt', 'slows down') : DEFAULT_SETTINGS.ringPause === 'pause' ? c.x('hält an', 'pauses') : c.x('läuft weiter', 'keeps running')],
          [c.x('Größe, Abstand, Deckkraft der Steuerung', 'Size, spacing, opacity of the controls'), `${c.n(DEFAULT_SETTINGS.ctlSize)} / ${c.n(DEFAULT_SETTINGS.ctlGap)} / ${c.n(DEFAULT_SETTINGS.ctlAlpha)}`],
          [c.x('Linkshänder-Modus', 'Left-handed mode'), DEFAULT_SETTINGS.leftHand ? c.x('an', 'on') : c.x('aus', 'off')],
          [c.x('Farbenblind-Farben für Elemente', 'Colour-blind element colours'), DEFAULT_SETTINGS.cbElem ? c.x('an', 'on') : c.x('aus', 'off')],
          [c.x('Schadenszahlen', 'Damage numbers'), DEFAULT_SETTINGS.dmgNumbers ? c.x('an', 'on') : c.x('aus', 'off')],
          [c.x('Vibration', 'Vibration'), DEFAULT_SETTINGS.vibration ? c.x('an', 'on') : c.x('aus', 'off')],
          [c.x('Schwierigkeit', 'Difficulty'), c.x('Normal', 'Normal')],
        ]),
      ];
      return out;
    },
  },
  // ----------------------------------------------------------------------------------------------
  {
    id: 'arts', file: ['Kampfkuenste', 'Combat-Arts'], title: ['Kampfkünste', 'Combat Arts'],
    build: (c) => {
      const all = { ...ACTIONS, ...FORM_ACTIONS };
      const out: string[] = [
        c.x('Es gibt keine Klassen. Taren beherrscht acht Kampfkünste, vier innere und ihre vier äußeren Partner. Jede Kunst hat eine eigene Belegung der Gesten und eine eigene **Meisterschaft**: Wer eine Kunst benutzt, wird darin besser, schaltet Kombos und Techniken frei und bekommt bei Verwandlungen und Beschwörungen neue Gestalten und Rufe.',
          'There are no classes. Taren masters eight combat arts: four inner arts and their four outer partners. Each art has its own gesture layout and its own **mastery**: using an art makes you better at it, unlocks combos and techniques, and grants new shapes and summons for shapeshifting and summoning.'),
        '',
        c.x('Schaden ist ein Faktor auf den Waffenschaden (×1 = ein normaler Treffer). Zeiten in Sekunden, Reichweite in Metern und Grad (Trefferbogen).', 'Damage is a factor on weapon damage (×1 = a normal hit). Times in seconds, reach in metres and degrees (hit arc).'),
        '',
        c.x('## Meisterschaft', '## Mastery'),
        '',
        c.x(`Jede Kunst steigt von Stufe 0 bis ${MASTERY_MAX}. Jede Stufe gibt ${spct(MASTERY_DMG, c.lang)} Schaden und ${spct(-MASTERY_COST, c.lang)} Kosten (Ausdauer, Mana) in dieser Kunst. Erfahrung gibt es durch Benutzen.`,
          `Each art rises from level 0 to ${MASTERY_MAX}. Every level gives ${spct(MASTERY_DMG, c.lang)} damage and ${spct(-MASTERY_COST, c.lang)} cost (stamina, mana) in that art. Experience comes from use.`),
        '',
        ...(() => {
          let sum = 0;
          return mdTable([c.x('Stufe', 'Level'), c.x('Erfahrung', 'Experience'), c.x('Summe', 'Total'), c.x('Schaden', 'Damage'), c.x('Kosten', 'Cost')],
            Array.from({ length: MASTERY_MAX }, (_, i) => { const l = i + 1; sum += masteryNeed(l); return [String(l), String(masteryNeed(l)), String(sum), spct(MASTERY_DMG * l, c.lang), spct(-MASTERY_COST * l, c.lang)]; }), 'rrrrr');
        })(),
        '',
      ];
      for (const k of CATS) {
        const d = CATEGORIES[k];
        const name = catName(k, c.lang);
        out.push(`## ${c.img('cat_' + k, name, 32)} ${name}`, '');
        out.push(d.inner ? c.x('Inneres Feld.', 'Inner field.') : c.x(`Äußeres Feld neben ${catName(INNER.find((i) => OUTER_OF[i] === k)!, c.lang)}.`, `Outer field next to ${catName(INNER.find((i) => OUTER_OF[i] === k)!, c.lang)}.`),
          c.x(`Linke Hälfte: ${c.t(d.halves.L)}, rechte Hälfte: ${c.t(d.halves.R)}.`, `Left half: ${c.t(d.halves.L)}, right half: ${c.t(d.halves.R)}.`), '');
        if (k === 'form') {
          out.push(c.x(`Ein Tippen auf das Feld verwandelt dich in die gewählte Gestalt, ein zweites Tippen verwandelt zurück. Die Gestalt kostet Mana beim Verwandeln und solange sie hält. Jede Gestalt hat eigene Gesten, siehe ${c.link('arsenal', 'Arsenal', anchor(c.x('Gestalten', 'Shapes')))}.`,
            `Tapping the field turns you into the chosen shape, tapping again turns you back. A shape costs mana to take and drains mana while it lasts. Each shape has its own gestures, see ${c.link('arsenal', 'Arsenal', anchor(c.x('Gestalten', 'Shapes')))}.`), '');
        } else {
          out.push(...mdTable(gestureHead(c), gestureRows(d.map, d.halves, all, c)), '');
        }
        if (k === 'rune') out.push(c.x(`Verzaubern: Jede Wischrichtung links legt ein anderes Element auf die Waffe (zu Beginn ${(fresh('normal').pick.enchants).map((e, i) => `${['↑', '←', '→', '↓'][i]} ${elemName(e, c.lang)}`).join(', ')}). Ein Runenblitz direkt nach einem Treffer wird zum **${actName('r_fusion', c.lang)}** (Schaden ×${c.n(ACTIONS.r_fusion.dmg ?? 0)}, Fläche ${c.n(ACTIONS.r_fusion.aoe ?? 0)} m).`,
          `Enchant: each swipe direction on the left lays a different element on the weapon (at the start ${(fresh('normal').pick.enchants).map((e, i) => `${['↑', '←', '→', '↓'][i]} ${elemName(e, c.lang)}`).join(', ')}). A rune bolt right after a hit becomes a **${actName('r_fusion', c.lang)}** (damage ×${c.n(ACTIONS.r_fusion.dmg ?? 0)}, area ${c.n(ACTIONS.r_fusion.aoe ?? 0)} m).`), '');
        if (k === 'orb') out.push(c.x(`Halten lädt die Kugel in drei Stufen (ab ${CHARGE_AT.map((v) => sec(v, c.lang)).join(', ')}). Wirkung und Kosten hängen vom Element ab: ${c.link('arsenal', c.x('Magiekugeln', 'Orbs'), anchor(c.x('Magiekugeln', 'Orbs')))}.`,
          `Holding charges the orb in three levels (from ${CHARGE_AT.map((v) => sec(v, c.lang)).join(', ')}). Effect and cost depend on the element: ${c.link('arsenal', c.x('Magiekugeln', 'Orbs'), anchor(c.x('Magiekugeln', 'Orbs')))}.`), '');
        if (k === 'summon') out.push(c.x(`Tippen ruft die gewählte Beschwörung, Halten und Loslassen ruft eine stärkere Form. Werte: ${c.link('arsenal', c.x('Beschwörungen', 'Summons'), anchor(c.x('Beschwörungen', 'Summons')))}.`,
          `A tap calls the chosen summon, hold and release calls a stronger form. Values: ${c.link('arsenal', c.x('Beschwörungen', 'Summons'), anchor(c.x('Beschwörungen', 'Summons')))}.`), '');
        if (k === 'ammo') out.push(c.x(`Sonderpfeile sind begrenzt und werden gekauft, gefunden oder beim Händler hergestellt. Die Pfeilsorte wählst du im Ringmenü: ${c.link('arsenal', c.x('Pfeilsorten', 'Arrow types'), anchor(c.x('Pfeilsorten', 'Arrow types')))}.`,
          `Special arrows are limited and are bought, found or crafted at a merchant. Choose the arrow type in the ring menu: ${c.link('arsenal', c.x('Pfeilsorten', 'Arrow types'), anchor(c.x('Pfeilsorten', 'Arrow types')))}.`), '');
        if (k === 'shield') out.push(c.x(`Ohne Schild blockt die Klinge selbst. Die Schildarten unterscheiden sich stark: ${c.link('arsenal', c.x('Schildarten', 'Shield types'), anchor(c.x('Schildarten', 'Shield types')))}.`,
          `Without a shield the blade blocks by itself. The shield types differ a lot: ${c.link('arsenal', c.x('Schildarten', 'Shield types'), anchor(c.x('Schildarten', 'Shield types')))}.`), '');
        const combos = COMBOS.filter((q) => q.cat === k);
        if (combos.length) {
          out.push(c.x('**Kombos**', '**Combos**'), '');
          out.push(...mdTable([c.x('Kombo', 'Combo'), c.x('Folge', 'Sequence'), c.x('ab Stufe', 'from level'), c.x('Schaden', 'Damage'), c.x('Dauer', 'Time'), c.x('Kosten', 'Cost'), c.x('Reichweite', 'Reach'), c.x('Besonderes', 'Notes')],
            combos.map((q) => {
              const act = all[q.action] ?? (q.action === 'o_twin' ? ACTIONS.o_fire : q.action === 'z_echo' ? ACTIONS.z_cast : undefined);
              const extra = q.form ? c.x(`nur als ${formName(q.form, c)}`, `only as ${formName(q.form, c)}`) : q.action === 'o_twin' ? c.x('wirft eine Kugel der Stufe 2', 'hurls a level 2 orb') : q.action === 'z_echo' ? c.x('starker Ruf ohne Halten', 'strong call without holding') : '';
              const cells = actionCells(act, c);
              cells[4] = [extra, cells[4]].filter(Boolean).join(', ');
              return [`**${c.t('combo.' + q.id)}**`, q.seq.map((s) => DIR_ARROW[s]).join(' '), String(q.mastery), ...cells];
            }), 'llr'), '');
        }
        const perks = Object.entries(MASTERY_PERKS[k] ?? {});
        const unl: string[][] = perks.map(([l, p]) => [l, c.t('perk.' + p)]);
        if (k === 'form') for (const f of Object.values(FORMS)) unl.push([String(f.unlock), c.x(`Gestalt: ${formName(f.id, c)}`, `Shape: ${formName(f.id, c)}`)]);
        if (k === 'summon') for (const s of Object.values(SUMMONS)) unl.push([String(s.unlock), c.x(`Beschwörung: ${summonName(s.id, c)}`, `Summon: ${summonName(s.id, c)}`)]);
        for (const q of combos) unl.push([String(q.mastery), c.x(`Kombo: ${c.t('combo.' + q.id)}`, `Combo: ${c.t('combo.' + q.id)}`)]);
        unl.sort((a, b) => Number(a[0]) - Number(b[0]));
        out.push(c.x('**Meisterschaft**', '**Mastery**'), '', ...mdTable([c.x('Stufe', 'Level'), c.x('Freischaltung', 'Unlock')], unl, 'rl'), '');
      }
      out.push(c.x('## Kombos im Überblick', '## Combos at a glance'), '',
        c.x('• = Tippen, ◎ = Halten, Pfeile = Wischen. Die Kreishälfte ist egal.', '• = tap, ◎ = hold, arrows = swipe. The half of the circle does not matter.'), '',
        ...mdTable([c.x('Kombo', 'Combo'), c.x('Kunst', 'Art'), c.x('Folge', 'Sequence'), c.x('Meisterschaft', 'Mastery')],
          COMBOS.map((q) => [`**${c.t('combo.' + q.id)}**`, catName(q.cat, c.lang) + (q.form ? ` (${formName(q.form, c)})` : ''), q.seq.map((s) => DIR_ARROW[s]).join(' '), String(q.mastery)]), 'lllr'), '',
        c.x('## Allgemeine Aktionen', '## General actions'), '',
        ...mdTable([c.x('Aktion', 'Action'), c.x('Schaden', 'Damage'), c.x('Dauer', 'Time'), c.x('Kosten', 'Cost'), c.x('Reichweite', 'Reach'), c.x('Besonderes', 'Notes')],
          ['dodge', 'potion', 'transform'].map((id) => [`**${actName(id, c.lang)}**`, ...actionCells(ACTIONS[id], c)])));
      return out;
    },
  },
  // ----------------------------------------------------------------------------------------------
  {
    id: 'arsenal', file: ['Arsenal', 'Arsenal'], title: ['Arsenal', 'Arsenal'],
    build: (c) => {
      const out: string[] = [
        c.x('Was du außer Klinge, Runenwaffe und Bogen mitführst: Gestalten, Beschwörungen, die acht Elemente der Magiekugeln, Pfeilsorten und Schildarten. Gewählt wird im Ringmenü der jeweiligen Kunst.',
          'What you carry besides blade, rune weapon and bow: shapes, summons, the eight elements of the orbs, arrow types and shield types. Each is chosen in the ring menu of its art.'),
        '',
      ];
      const unlockText = (kind: string, id: string, start: string[], level?: [string, number]): string => {
        const src: string[] = [];
        if (start.includes(id)) src.push(c.x('von Anfang an', 'from the start'));
        if (level) src.push(c.x(`${level[0]}-Meisterschaft Stufe ${level[1]}`, `${level[0]} mastery level ${level[1]}`));
        src.push(...unlockSources(`${kind}:${id}`, c));
        return src.join(c.x(' oder ', ' or ')) || '–';
      };
      // Gestalten
      out.push(c.x('## Gestalten', '## Shapes'), '',
        c.x(`Verwandeln kostet einmal Mana und danach Mana je Sekunde. Während der Verwandlung gelten die Gesten der Gestalt. Tempo und Rüstung sind Faktoren auf deine eigenen Werte.`,
          'Shifting costs mana once and then mana per second. While shifted, the gestures of the shape apply. Speed and armour are factors on your own values.'), '');
      for (const f of Object.values(FORMS)) {
        const nm = formName(f.id, c);
        out.push(`### ${c.img('form_' + f.id, nm, 32)} ${nm}`, '', c.img('shape_' + f.id, nm, 96), '',
          ...mdTable(['', ''], [
            [c.x('Mana zum Verwandeln', 'Mana to shift'), String(f.mp)],
            [c.x('Mana je Sekunde', 'Mana per second'), c.n(f.drain)],
            [c.x('Tempo', 'Speed'), `×${c.n(f.speed)}`],
            [c.x('Rüstung', 'Armour'), f.armor ? spct(f.armor, c.lang, 0) : '±0'],
            [c.x('Besonderheit', 'Special'), [f.fly ? c.x('fliegt über Hindernisse', 'flies over obstacles') : '', f.ghost ? c.x('geht durch Gegner hindurch', 'passes through foes') : ''].filter(Boolean).join(', ') || '–'],
            [c.x('Freischaltung', 'Unlock'), unlockText('form', f.id, START.forms, [catName('form', c.lang), f.unlock])],
          ]), '',
          ...mdTable(gestureHead(c), gestureRows(f.map, null, FORM_ACTIONS, c)), '');
      }
      // Beschwörungen
      out.push(c.x('## Beschwörungen', '## Summons'), '',
        c.x('Beschwörungen kämpfen eine Weile für dich oder legen ein Zeichen auf den Boden. Halten und Loslassen ruft eine stärkere Form (Faktor auf Dauer und Wirkung). Flächen-Schaden ist ein Faktor auf deinen Zauberschaden je Sekunde.',
          'Summons fight for you for a while or lay a sign on the ground. Hold and release calls a stronger form (factor on duration and effect). Area damage is a factor on your spell damage per second.'), '');
      for (const s of Object.values(SUMMONS)) {
        const nm = summonName(s.id, c);
        out.push(`### ${c.img('sum_' + s.id, nm, 32)} ${nm}`, '');
        const rows: string[][] = [
          ['Mana', String(s.mp)], [c.x('Dauer', 'Duration'), sec(s.dur, c.lang)], [c.x('Starke Form', 'Strong form'), `×${c.n(s.strong)}`],
          [c.x('Freischaltung', 'Unlock'), unlockText('summon', s.id, START.summons, [catName('summon', c.lang), s.unlock])],
        ];
        if (s.ally && FOES[s.ally]) {
          const a = FOES[s.ally];
          out.push(c.img('foe_' + s.ally, nm, 72), '', `*${c.p(a.desc)}*`, '');
          rows.push([c.x('Leben', 'Life'), String(a.hp)], [c.x('Schaden', 'Damage'), String(a.dmg)], [c.x('Rüstung', 'Armour'), String(a.armor)]);
          if (a.attacks.length) rows.push([c.x('Angriffe', 'Attacks'), a.attacks.map((k) => `${c.p(ATK_KIND[k.kind])}${k.dmg ? ' ' + Math.round(a.dmg * k.dmg) : ''}`).join(', ')]);
          else rows.push([c.x('Angriffe', 'Attacks'), c.x('keine – lenkt nur ab', 'none – only distracts')]);
        }
        if (s.zone) rows.push([c.x('Fläche', 'Area'), zoneStr(s.zone, c)]);
        out.push(...mdTable(['', ''], rows), '');
      }
      // Elemente
      out.push(c.x('## Magiekugeln', '## Orbs'), '',
        c.x(`Acht Elemente, je in drei Ladestufen (Halten ab ${CHARGE_AT.map((v) => sec(v, c.lang)).join(', ')}). **Werfen** (linke Hälfte) trifft Gegner, **auf dich** (rechte Hälfte) stärkt dich. Schaden ist ein Faktor auf deinen Zauberschaden. Nachts ändert der Mond die Stärke mancher Elemente (siehe ${c.link('status', c.x('Mond und Tageszeit', 'Moon and time of day'), anchor(c.x('Mond und Tageszeit', 'Moon and time of day')))}).`,
          `Eight elements, each with three charge levels (hold from ${CHARGE_AT.map((v) => sec(v, c.lang)).join(', ')}). **Hurl** (left half) hits foes, **on yourself** (right half) strengthens you. Damage is a factor on your spell damage. At night the moon changes the strength of some elements (see ${c.link('status', c.x('Mond und Tageszeit', 'Moon and time of day'), anchor(c.x('Mond und Tageszeit', 'Moon and time of day')))}).`), '');
      for (const e of Object.values(ELEMENTS)) {
        const nm = elemName(e.id, c.lang);
        out.push(`### ${c.img('el_' + e.id, nm, 32)} ${nm}`, '',
          `${c.x('Zustand', 'State')}: ${statusStr(e.status, c)} · ${c.x('Vollmond', 'Full moon')} ×${c.n(e.full)} · ${c.x('Neumond', 'New moon')} ×${c.n(e.nw)} · ${c.x('Freischaltung', 'Unlock')}: ${unlockText('orb', e.id, START.orbs)}`, '',
          ...mdTable([c.x('Werfen', 'Hurl'), 'Mana', c.x('Schaden', 'Damage'), c.x('Geschoss', 'Projectile'), c.x('Wirkung', 'Effect')], e.fire.map((L, i) => {
            const pr = L.proj;
            const fx = [pr.blast ? c.x(`Explosion ${c.n(pr.blast)} m`, `blast ${c.n(pr.blast)} m`) : '', pr.pierce ? (pr.pierce >= 99 ? c.x('durchschlägt alle', 'pierces all') : c.x(`durchschlägt ${pr.pierce}`, `pierces ${pr.pierce}`)) : '', pr.homing ? c.x('zielsuchend', 'homing') : '',
              L.chain ? c.x(`springt auf ${L.chain} weitere`, `chains to ${L.chain} more`) : '', pr.status ? statusStr(pr.status, c) : '', L.zone ? c.x('Fläche: ', 'area: ') + zoneStr(L.zone, c) : ''].filter(Boolean).join(', ');
            return [c.x(`Stufe ${i + 1}`, `Level ${i + 1}`), String(L.mp), `×${c.n(L.dmg)}`, c.x(`${c.n(pr.speed)} m/s, ${c.n(pr.range)} m`, `${c.n(pr.speed)} m/s, ${c.n(pr.range)} m`), fx || '–'];
          }), 'lrr'), '',
          ...mdTable([c.x('Auf dich', 'On yourself'), 'Mana', c.x('Wirkung', 'Effect')], e.self.map((L, i) => {
            const fx = [L.heal ? c.x(`heilt ${pct(L.heal, c.lang, 0)} des Lebens`, `heals ${pct(L.heal, c.lang, 0)} of life`) : '', L.status ? statusStr(L.status, c) : '', L.cleanse ? c.x('löst schädliche Zustände', 'removes harmful states') : '',
              L.allies ? c.x('wirkt auch auf Begleiter', 'also affects companions') : '', L.zone ? c.x('Fläche: ', 'area: ') + zoneStr(L.zone, c) : ''].filter(Boolean).join(', ');
            return [c.x(`Stufe ${i + 1}`, `Level ${i + 1}`), String(L.mp), fx || '–'];
          }), 'lr'), '');
      }
      // Pfeilsorten
      out.push(c.x('## Pfeilsorten', '## Arrow types'), '',
        c.x(`Sonderpfeile für die Kunst ${catName('ammo', c.lang)}. Der Faktor gilt auf den Bogenschaden. Im Laden gibt es sie im Bündel zu ${AMMO_BUNDLE}; beim Händler mit Werkbank stellst du aus einem Material ${CRAFT_YIELD} Pfeile her (plus ${CRAFT_GOLD} Gold).`,
          `Special arrows for the art ${catName('ammo', c.lang)}. The factor applies to bow damage. Shops sell them in bundles of ${AMMO_BUNDLE}; at a merchant with a workbench one material makes ${CRAFT_YIELD} arrows (plus ${CRAFT_GOLD} gold).`), '',
        ...mdTable(['', c.x('Pfeil', 'Arrow'), c.x('Schaden', 'Damage'), c.x('Wirkung', 'Effect'), c.x('Preis je Pfeil', 'Price per arrow'), c.x('Herstellen aus', 'Crafted from'), c.x('Freischaltung', 'Unlock')],
          Object.values(AMMO).map((a) => {
            const fx = [a.elem ? elemName(a.elem, c.lang) : '', a.proj.blast ? c.x(`Explosion ${c.n(a.proj.blast)} m`, `blast ${c.n(a.proj.blast)} m`) : '', a.proj.net ? c.x('Netz', 'net') : '',
              a.status ? statusStr(a.status, c) : '', a.id === 'silver' ? c.x(`×${c.n(SILVER_VS_BEAST)} gegen Bestien bei Nacht, sonst halb so viel Bonus`, `×${c.n(SILVER_VS_BEAST)} against beasts at night, otherwise half the bonus`) : ''].filter(Boolean).join(', ');
            return [c.img('ammo_' + a.id, ammoName(a.id, c.lang), 24), `**${ammoName(a.id, c.lang)}**`, `×${c.n(a.mult)}`, fx || '–', String(a.price), (a.craft ?? []).map(([m, n]) => `${n}× ${c.link('items', itemName(m, c), anchor(c.x('Materialien', 'Materials')))}`).join(', ') || '–', unlockText('ammo', a.id, START.ammo)];
          }), 'llr'), '');
      // Schildarten
      const shieldRow = (k: ShieldKind, nm: string, icon: string): string[] => [icon, `**${nm}**`, sec(k.parry, c.lang), pct(k.block, c.lang, 0), `${k.arc}°`, pct(k.magic, c.lang, 0), k.reflect ? c.x('ja', 'yes') : c.x('nein', 'no'), `×${c.n(k.moveMul)}`, `×${c.n(k.staMul)}`];
      out.push(c.x('## Schildarten', '## Shield types'), '',
        c.x('Parade-Fenster: so lange nach Blockbeginn zählt ein Treffer als Parade. Block: Anteil des abgefangenen Schadens. Magie: Anteil, der auch gegen Zauber hält. Tempo und Ausdauer gelten beim Blocken.',
          'Parry window: how long after starting a block a hit counts as a parry. Block: share of damage stopped. Magic: share that also holds against spells. Speed and stamina apply while blocking.'), '',
        ...mdTable(['', c.x('Art', 'Type'), c.x('Parade', 'Parry'), 'Block', c.x('Bogen', 'Arc'), c.x('Magie', 'Magic'), c.x('Rückwurf', 'Reflect'), c.x('Tempo', 'Speed'), c.x('Ausdauer', 'Stamina')],
          [...Object.values(SHIELD_KINDS).map((k) => shieldRow(k, shieldName(k.id, c), c.img('sh_' + k.id, shieldName(k.id, c), 24))), shieldRow(BLADE_BLOCK, c.x('ohne Schild (Klinge)', 'no shield (blade)'), '')], 'llrrrrlrr'), '',
        c.x(`Freischaltung: ${Object.keys(SHIELD_KINDS).map((id) => `${shieldName(id, c)}: ${unlockText('shield', id, START.shields)}`).join('; ')}.`, `Unlock: ${Object.keys(SHIELD_KINDS).map((id) => `${shieldName(id, c)}: ${unlockText('shield', id, START.shields)}`).join('; ')}.`));
      return out;
    },
  },
  // ----------------------------------------------------------------------------------------------
  {
    id: 'foes', file: ['Gegner', 'Foes'], title: ['Gegner', 'Foes'],
    build: (c) => {
      const out: string[] = [
        c.x(`Jeder Angriff wird angekündigt. **Gelbe** Angriffe kannst du parieren oder blocken, **rote** nur ausweichen. Nach schweren Angriffen bleibt ein Fenster zum Zurückschlagen. Schaden ist der Wert auf Normal; die Schwierigkeit ändert Leben und Schaden (Geschichte ×${c.n(DIFF.story.foeHp)}/×${c.n(DIFF.story.foeDmg)}, Albtraum ×${c.n(DIFF.nightmare.foeHp)}/×${c.n(DIFF.nightmare.foeDmg)}), Neues Spiel+ je Durchgang Leben ×${c.n(ngScale(1).hp)} und Schaden ×${c.n(ngScale(1).dmg)}.`,
          `Every attack is telegraphed. **Yellow** attacks can be parried or blocked, **red** ones only dodged. Heavy attacks leave a window to strike back. Damage is the value on normal; difficulty changes life and damage (story ×${c.n(DIFF.story.foeHp)}/×${c.n(DIFF.story.foeDmg)}, nightmare ×${c.n(DIFF.nightmare.foeHp)}/×${c.n(DIFF.nightmare.foeDmg)}), New Game+ multiplies life by ${c.n(ngScale(1).hp)} and damage by ${c.n(ngScale(1).dmg)} per cycle.`),
        '',
        c.x('Schwächen und Resistenzen sind Faktoren auf den Schaden des Elements (×0 = immun). **Häscher** sind Zwischenbosse, **Mondverderber** die Bosse der Kapitel.', 'Weaknesses and resistances are factors on that element’s damage (×0 = immune). **Hunters** are mid-bosses, **Moon Blights** the chapter bosses.'),
        '',
      ];
      const foes = Object.values(FOES).filter((d) => !isAlly(d));
      const bosses = foes.filter((d) => ['mini', 'boss', 'final'].includes(d.rank));
      // Übersicht
      out.push(c.x('## Übersicht', '## Overview'), '');
      for (const ch of [...new Set(foes.map((d) => d.ch ?? 0))].sort((a, b) => a - b)) {
        out.push(`**${chapterTitle(ch, c)}:** ` + foes.filter((d) => (d.ch ?? 0) === ch).map((d) => {
          const nm = foeName(d.id, c);
          return ['mini', 'boss', 'final'].includes(d.rank) ? `**[${nm}](#${anchor(nm)})**` : `[${nm}](#${anchor(nm)})`;
        }).join(' · '), '');
      }
      const statTable = (d: FoeDef): string[] => {
        const ef = elemFactors(d, c);
        const rows: string[][] = [
          [c.x('Rang', 'Rank'), `${c.p(RANK_NAMES[d.rank])} · ${c.p(AI_NAMES[d.ai])}`],
          [c.x('Leben', 'Life'), String(d.hp)], [c.x('Schaden', 'Damage'), String(d.dmg)], [c.x('Rüstung', 'Armour'), String(d.armor)], [c.x('Tempo', 'Speed'), c.n(d.speed)],
          [c.x('Schwächen', 'Weaknesses'), ef.weak], [c.x('Resistenzen', 'Resistances'), ef.strong],
        ];
        const tr = (d.traits ?? []).map((k) => (TRAIT_DESC[k] ? `${c.p(TRAIT_NAMES[k])} (${c.p(TRAIT_DESC[k])})` : c.p(TRAIT_NAMES[k]) || k));
        if (d.moon) tr.push(c.p(MOON_BIND[d.moon]));
        if (tr.length) rows.push([c.x('Eigenschaften', 'Traits'), tr.join(', ')]);
        const lt = LOOT[d.loot ?? lootTableFor(d.rank, d.ch ?? 1)];
        rows.push([c.x('Erfahrung, Gold', 'Experience, gold'), `${d.xp}${lt ? `, ${lt.gold[0]}–${lt.gold[1]}${lt.goldChance < 1 ? c.x(` (Chance ${pct(lt.goldChance, c.lang, 0)})`, ` (chance ${pct(lt.goldChance, c.lang, 0)})`) : ''}` : ''}`]);
        rows.push([c.x('Wo', 'Where'), foeWhere(d.id, c)]);
        return mdTable(['', ''], rows);
      };
      // Bosse
      out.push(c.x('## Bosse und Häscher', '## Bosses and Hunters'), '');
      for (const d of bosses) {
        const nm = foeName(d.id, c);
        const intro = BOSS_LINES[d.id + '_intro'];
        out.push(`### ${nm}`, '', `> **${c.p(RANK_NAMES[d.rank])}** · ${chapterTitle(d.ch ?? 0, c)}`, '', c.img('foe_' + d.id, nm, 160), '', c.p(d.desc), '');
        if (intro) out.push(`> *„${c.p(intro)}“*`.replace('„', c.lang === 'de' ? '„' : '“').replace('“*', c.lang === 'de' ? '“*' : '”*'), '');
        out.push(...statTable(d), '', c.x('**Angriffe**', '**Attacks**'), '', ...d.attacks.map((a) => attackLine(d, a, c)), '');
        if (d.phases?.length) {
          out.push(c.x('**Phasen**', '**Phases**'), '');
          for (const ph of d.phases) {
            const bits = [ph.attacks.map((a) => `\`${a}\``).join(', ')];
            if (ph.speed) bits.push(c.x(`Tempo ×${c.n(ph.speed)}`, `speed ×${c.n(ph.speed)}`));
            if (ph.summon) bits.push(c.x(`ruft 3× ${foeName(ph.summon, c)}`, `calls 3× ${foeName(ph.summon, c)}`));
            out.push(`- ${ph.below >= 1 ? c.x('zu Beginn', 'at the start') : c.x(`ab ${pct(ph.below, c.lang, 0)} Leben`, `from ${pct(ph.below, c.lang, 0)} life`)}: ${bits.join('; ')}`);
          }
          out.push('');
        }
      }
      // übrige je Kapitel
      for (const ch of [...new Set(foes.map((d) => d.ch ?? 0))].sort((a, b) => a - b)) {
        const list = foes.filter((d) => (d.ch ?? 0) === ch && !bosses.includes(d));
        if (!list.length) continue;
        out.push(`## ${chapterTitle(ch, c)}`, '');
        for (const d of list) {
          const nm = foeName(d.id, c);
          out.push(`### ${nm}`, '', c.img('foe_' + d.id, nm, 96), '', c.p(d.desc), '', ...statTable(d), '');
          if (d.attacks.length) out.push(c.x('**Angriffe**', '**Attacks**'), '', ...d.attacks.map((a) => attackLine(d, a, c)), '');
        }
      }
      return out;
    },
  },
  // ----------------------------------------------------------------------------------------------
  {
    id: 'items', file: ['Gegenstaende', 'Items'], title: ['Gegenstände', 'Items'],
    build: (c) => {
      const I = Object.values(ITEMS);
      const icon = (b: ItemBase): string => c.img(b.icon, c.p(b.name), 24);
      const nameDesc = (b: ItemBase): string => `**${c.p(b.name)}**${b.desc ? `<br>*${cell(c.p(b.desc))}*` : ''}`;
      const tierStr = (b: ItemBase): string => (b.tier ? String(b.tier) : c.x('Start', 'start'));
      const out: string[] = [
        c.x(`Ausrüstung hat eine Grundstufe; gefundene Stücke tragen eine Gegenstandsstufe (1–${CH_LVL[4][1]}) und werden damit etwas stärker. Die Seltenheit gibt zufällige Eigenschaften und einen Faktor auf die Grundwerte. Preise sind Grundpreise; Läden rechnen ihren Faktor darauf.`,
          `Equipment has a base level; items you find carry an item level (1–${CH_LVL[4][1]}) and grow a little stronger with it. Rarity adds random properties and a factor on base values. Prices are base prices; shops apply their own factor.`),
        '',
        c.x('## Seltenheiten', '## Rarities'), '',
        ...mdTable(['', c.x('Seltenheit', 'Rarity'), c.x('Zufällige Eigenschaften', 'Random properties'), c.x('Grundwerte', 'Base values')],
          RARITIES.map((r) => [r.mark || ' ', `**${c.p(r.name)}**`, r.id === 4 ? c.x('feste Werte', 'fixed values') : String(r.affixes), `×${c.n(r.mul)}`]), 'llrr'),
        '',
      ];
      // Waffen
      out.push(c.x('## Waffen', '## Weapons'), '', c.x('Tempo und Reichweite sind Faktoren auf die Aktionen der Kunst. Stufe: Kapitel, in dem die Waffe auftaucht.', 'Speed and reach are factors on the actions of the art. Tier: the chapter in which the weapon appears.'), '');
      for (const cat of ['blade', 'rune', 'ranged'] as Cat[]) {
        out.push(`### ${c.img('cat_' + cat, catName(cat, c.lang), 24)} ${catName(cat, c.lang)}`, '',
          ...mdTable(['', c.x('Waffe', 'Weapon'), c.x('Art', 'Type'), c.x('Stufe', 'Tier'), c.x('ab Stufe', 'Level'), c.x('Schaden', 'Damage'), c.x('Tempo', 'Speed'), c.x('Reichweite', 'Reach'), c.x('Krit', 'Crit'), c.x('Werte', 'Stats'), c.x('Preis', 'Price')],
            I.filter((b) => b.slot === 'weapon' && b.cat === cat && !b.artifact).map((b) => [icon(b), nameDesc(b), c.t('kind.' + b.kind), tierStr(b), String(b.level), c.n(b.dmg ?? 0, 1), `×${c.n(b.speed ?? 1)}`, `×${c.n(b.reach ?? 1)}`, pct(b.stats?.crit ?? 0, c.lang, 0), statsStr(b.stats, c, ['crit']) || '–', String(b.price)]), 'lllrrrrrrlr'), '');
      }
      out.push(c.x('## Schilde', '## Shields'), '', c.x(`Block: Anteil des abgefangenen Schadens. Die Schildart bestimmt Parade-Fenster und Bewegung beim Blocken (${c.link('arsenal', c.x('Schildarten', 'Shield types'), anchor(c.x('Schildarten', 'Shield types')))}).`, `Block: share of damage stopped. The shield type sets the parry window and movement while blocking (${c.link('arsenal', c.x('Schildarten', 'Shield types'), anchor(c.x('Schildarten', 'Shield types')))}).`), '',
        ...mdTable(['', c.x('Schild', 'Shield'), c.x('Art', 'Type'), c.x('Stufe', 'Tier'), c.x('ab Stufe', 'Level'), 'Block', c.x('Rüstung', 'Armour'), c.x('Werte', 'Stats'), c.x('Preis', 'Price')],
          I.filter((b) => b.slot === 'shield' && !b.artifact).map((b) => [icon(b), nameDesc(b), c.t('kind.' + b.kind), tierStr(b), String(b.level), pct(b.block ?? 0, c.lang, 0), String(b.armor ?? 0), statsStr(b.stats, c) || '–', String(b.price)]), 'lllrrrrlr'), '');
      out.push(c.x('## Rüstung', '## Armour'), '',
        c.x('Drei Arten: **schwer** (viel Rüstung, Ausdauer, etwas langsamer), **mittel** (Geschick) und **leicht** (Wille und Mana).', 'Three kinds: **heavy** (much armour, endurance, a little slower), **medium** (dexterity) and **light** (will and mana).'), '');
      for (const slot of ['head', 'body', 'hands', 'feet'] as const) {
        out.push(`### ${c.t('slot.' + slot)}`, '',
          ...mdTable(['', c.x('Name', 'Name'), c.x('Gewicht', 'Weight'), c.x('Stufe', 'Tier'), c.x('ab Stufe', 'Level'), c.x('Rüstung', 'Armour'), c.x('Werte', 'Stats'), c.x('Preis', 'Price')],
            I.filter((b) => b.slot === slot && !b.artifact).map((b) => [icon(b), `**${c.p(b.name)}**`, b.weight ? c.t('weight.' + b.weight) : '–', tierStr(b), String(b.level), String(b.armor ?? 0), statsStr(b.stats, c) || '–', String(b.price)]), 'lllrrrlr'), '');
      }
      out.push(c.x('## Schmuck', '## Jewellery'), '',
        ...mdTable(['', c.x('Name', 'Name'), c.x('Platz', 'Slot'), c.x('Stufe', 'Tier'), c.x('ab Stufe', 'Level'), c.x('Werte', 'Stats'), c.x('Preis', 'Price')],
          I.filter((b) => (b.slot === 'ring' || b.slot === 'amulet') && !b.artifact).map((b) => [icon(b), nameDesc(b), c.t('slot.' + b.slot), tierStr(b), String(b.level), statsStr(b.stats, c) || '–', String(b.price)]), 'lllrrlr'), '');
      out.push(c.x('## Artefakte', '## Artifacts'), '',
        c.x('Vierzehn einzigartige Stücke mit festen Werten. Sie fallen nie zufällig, sondern gehören zu Personen, Orten und Bossen der Geschichte.', 'Fourteen unique pieces with fixed values. They never drop at random but belong to people, places and bosses of the story.'), '',
        ...mdTable(['', c.x('Artefakt', 'Artifact'), c.x('Platz', 'Slot'), c.x('ab Stufe', 'Level'), c.x('Grundwerte', 'Base'), c.x('Werte', 'Stats')],
          I.filter((b) => b.artifact).map((b) => {
            const base = [b.dmg ? c.x(`Schaden ${b.dmg}`, `damage ${b.dmg}`) : '', b.block ? `Block ${pct(b.block, c.lang, 0)}` : '', b.armor ? c.x(`Rüstung ${b.armor}`, `armour ${b.armor}`) : '', b.elem ? elemName(b.elem, c.lang) : ''].filter(Boolean).join(', ');
            return [icon(b), nameDesc(b), b.slot === 'weapon' ? `${c.t('kind.' + b.kind)}` : b.slot === 'shield' ? c.t('kind.' + b.kind) : c.t('slot.' + b.slot), String(b.level), base || '–', statsStr(b.stats, c) || '–'];
          }), 'lllr'), '');
      const useStr = (b: ItemBase): string => {
        const u = b.use ?? {};
        return [u.hp ? c.x(`${pct(u.hp, c.lang, 0)} Leben`, `${pct(u.hp, c.lang, 0)} life`) : '', u.mp ? c.x(`${pct(u.mp, c.lang, 0)} Mana`, `${pct(u.mp, c.lang, 0)} mana`) : '', u.sta ? c.x(`${pct(u.sta, c.lang, 0)} Ausdauer`, `${pct(u.sta, c.lang, 0)} stamina`) : '',
          u.cure ? c.x('heilt ', 'cures ') + u.cure.map((s) => statusName(s, c)).join(', ') : '', u.buff ? statusStr(u.buff, c) : ''].filter(Boolean).join(', ');
      };
      out.push(c.x('## Tränke', '## Potions'), '',
        ...mdTable(['', c.x('Trank', 'Potion'), c.x('Wirkung', 'Effect'), c.x('Preis', 'Price')], I.filter((b) => b.slot === 'potion').map((b) => [icon(b), nameDesc(b), useStr(b), String(b.price)]), 'lllr'), '');
      out.push(c.x('## Materialien', '## Materials'), '', c.x('Für den Schmied und für Sonderpfeile.', 'For the smith and for special arrows.'), '',
        ...mdTable(['', c.x('Material', 'Material'), c.x('Verwendung', 'Use'), c.x('Preis', 'Price')], I.filter((b) => b.slot === 'material').map((b) => {
          const uses: string[] = [];
          for (const a of Object.values(AMMO)) if (a.craft?.some(([m]) => m === b.id)) uses.push(c.x(`Pfeile: ${ammoName(a.id, c.lang)}`, `arrows: ${ammoName(a.id, c.lang)}`));
          for (const [e, m] of Object.entries(ENCHANT_MAT)) if (m === b.id) uses.push(c.x(`Verzaubern: ${elemName(e as Elem, c.lang)}`, `enchant: ${elemName(e as Elem, c.lang)}`));
          if (['iron', 'silver', 'moonglass', 'hide', 'ashsilk'].includes(b.id)) uses.push(c.x('Aufwerten', 'upgrades'));
          return [icon(b), nameDesc(b), uses.join(', ') || '–', String(b.price)];
        }), 'lllr'), '');
      out.push(c.x('## Runen', '## Runes'), '', c.x(`Runen setzt der Schmied in Waffen, Rüstung oder Schmuck ein (eine je Stück, Kosten ${socketCost(0)} Gold + 4 je Gegenstandsstufe). Wer tauscht, verliert die alte Rune.`, `The smith sets runes into weapons, armour or jewellery (one per piece, cost ${socketCost(0)} gold + 4 per item level). Swapping destroys the old rune.`), '',
        ...mdTable(['', c.x('Rune', 'Rune'), c.x('Werte', 'Stats'), c.x('Preis', 'Price')], I.filter((b) => b.slot === 'rune').map((b) => [icon(b), `**${c.p(b.name)}**`, statsStr(b.stats, c), String(b.price)]), 'lllr'), '');
      // Affixe
      out.push(c.x('## Zufällige Eigenschaften', '## Random properties'), '',
        c.x('Magische, seltene und epische Stücke würfeln Eigenschaften aus dieser Liste (jede höchstens einmal). Der Wert liegt in der Spanne und wächst mit der Gegenstandsstufe um den Anteil „je Stufe“. Das Gewicht bestimmt, wie oft eine Eigenschaft kommt.',
          'Magic, rare and epic pieces roll properties from this list (each at most once). The value lies within the range and grows with item level by the “per level” share. The weight sets how often a property appears.'), '',
        ...mdTable([c.x('Eigenschaft', 'Property'), c.x('Vorsilbe', 'Prefix'), c.x('Nachsatz', 'Suffix'), c.x('Spanne', 'Range'), c.x('je Stufe', 'per level'), c.x('Plätze', 'Slots'), c.x('Gewicht', 'Weight')],
          AFFIXES.map((a) => [c.t('stat.' + a.stat), c.p(a.pre), c.p(a.suf), `${statStr(a.stat, a.min, c).replace(/ .*$/, '')} … ${statStr(a.stat, a.max, c).replace(/ .*$/, '')}`, spct(a.scale, c.lang), a.slots.map((s) => c.t('slot.' + s)).join(', '), String(a.weight)]), 'llllrlr'), '');
      // Beute
      out.push(c.x('## Beute', '## Loot'), '',
        c.x(`Jeder Gegner würfelt aus der Tabelle seines Kapitels und Rangs. Gefundene Ausrüstung hat eine Stufe aus dem Bereich des Kapitels (${[1, 2, 3].map((k) => `${k}: ${CH_LVL[k][0]}–${CH_LVL[k][1]}`).join(', ')}). Bleibt Seltenes zu lange aus, hilft das Glück nach: nach ${PITY.after} Würfen ohne Seltenes steigt die Chance um ${pct(PITY.step, c.lang, 0)} je Wurf, höchstens ${pct(PITY.max, c.lang, 0)}.`,
          `Every foe rolls from the table of its chapter and rank. Equipment found has a level within the chapter’s range (${[1, 2, 3].map((k) => `${k}: ${CH_LVL[k][0]}–${CH_LVL[k][1]}`).join(', ')}). If rare items stay away too long, luck helps out: after ${PITY.after} rolls without a rare item the chance rises by ${pct(PITY.step, c.lang, 0)} per roll, up to ${pct(PITY.max, c.lang, 0)}.`), '',
        ...mdTable([c.x('Rang', 'Rank'), c.x('Gold-Chance', 'Gold chance'), c.x('Ziehungen', 'Rolls'), c.x('Ausrüstung', 'Equipment'), ...[0, 1, 2, 3].map((r) => c.p(RARITIES[r].name))],
          (['minion', 'elite', 'mini', 'boss'] as const).map((r) => {
            const L = LOOT['ch1_' + r];
            const tot = L.rar.reduce((a, b) => a + b, 0);
            return [`**${c.p(RANK_NAMES[r])}**`, pct(L.goldChance, c.lang, 0), String(L.rolls), `${(L.gearRolls ?? 1)} × ${pct(L.gear, c.lang, 0)}`, ...L.rar.map((w) => pct(w / tot, c.lang, 0))];
          }), 'lrrrrrrr'), '',
        c.x('Gold je Kapitel steigt; genaue Tabellen stehen im Design-Dokument (`docs/DESIGN.md`).', 'Gold rises per chapter; the full tables are in the design document (`docs/DESIGN.md`).'), '');
      // Läden
      out.push(c.x('## Läden', '## Shops'), '',
        c.x('Ausrüstung im Laden ist gewöhnlich oder magisch und wird beim Kauf erzeugt. Manche Waren gibt es erst ab einem späteren Kapitel. Verkaufen bringt den Ankauf-Anteil vom Wert.', 'Equipment in shops is common or magic and is created when bought. Some wares appear only from a later chapter. Selling yields the buy-back share of the value.'), '');
      for (const s of Object.values(SHOPS)) {
        const who = Object.values(NPCS).filter((n) => n.shop === s.id);
        const where = [...new Set(who.flatMap((n) => Object.values(MAPS).filter((m) => m.npcs?.some((q) => q.id === n.id)).map((m) => mapName(m.id, c))))];
        out.push(`### ${c.p(s.name)}`, '',
          `${who.length ? `${who.map((n) => c.p(n.name)).join(', ')}${where.length ? ` (${where.join(', ')})` : ''} · ` : ''}${c.x('Preise', 'Prices')} ×${c.n(s.buy)} · ${c.x('Ankauf', 'Buy-back')} ${pct(s.sell, c.lang, 0)}${s.craft ? c.x(' · stellt Pfeile her', ' · crafts arrows') : ''}`, '',
          ...mdTable(['', c.x('Ware', 'Ware'), c.x('ab Kapitel', 'from chapter'), c.x('Preis', 'Price')], shopList(s.id, 99).map((l) => {
            if (l.ammo) return [c.img('ammo_' + l.ammo, ammoName(l.ammo, c.lang), 20), c.x(`${l.n}× Pfeil: ${ammoName(l.ammo, c.lang)}`, `${l.n}× arrow: ${ammoName(l.ammo, c.lang)}`), String(l.entry.ch ?? 1), String(l.price)];
            const b = l.base!;
            return [c.img(b.icon, c.p(b.name), 20), `${c.p(b.name)}${l.entry.rarity === 1 ? c.x(' (magisch)', ' (magic)') : ''}`, String(l.entry.ch ?? 1), String(l.price)];
          }), 'llrr'), '');
      }
      // Schmied
      out.push(c.x('## Schmied', '## Smith'), '',
        c.x(`Beim Schmied wird nichts verspielt: Jede Aufwertung gelingt, sie kostet nur. Aufwerten geht bis +${MAX_PLUS}, jede Stufe gibt ${spct(PLUS_MUL, c.lang, 0)} auf Schaden, Rüstung und Block. Artefakte kosten das 1,5-Fache.`,
          `Nothing is gambled at the smith: every upgrade succeeds, it only costs. Upgrades go up to +${MAX_PLUS}; each step adds ${spct(PLUS_MUL, c.lang, 0)} to damage, armour and block. Artifacts cost 1.5 times as much.`), '');
      const sample = [ITEMS.blade_sword_1, ITEMS.blade_sword_2, ITEMS.blade_sword_3];
      out.push(...mdTable([c.x('Schritt', 'Step'), ...sample.map((b) => c.x(`Waffe Stufe ${b.level}`, `Weapon level ${b.level}`)), c.x('Materialien (Waffe, Schild, schwere Rüstung)', 'Materials (weapon, shield, heavy armour)')],
        Array.from({ length: MAX_PLUS }, (_, p) => [`+${p} → +${p + 1}`, ...sample.map((b) => String(upgradeCost(b, p, b.level).gold)), upgradeCost(sample[0], p, 1).mats.map(([m, n]) => `${n}× ${itemName(m, c)}`).join(', ')]), 'lrrrl'), '',
        c.x(`Mittlere Rüstung braucht statt Eisenerz ${itemName('hide', c)}, leichte ${itemName('ashsilk', c)}.`, `Medium armour needs ${itemName('hide', c)} instead of iron ore, light armour ${itemName('ashsilk', c)}.`), '',
        c.x(`**Verzaubern** gibt einer Waffe ein Element (+10 % Elementschaden dazu). Kosten: ${enchantCost(0).gold} Gold + 8 je Gegenstandsstufe und ${enchantCost(0).n} Stück des Materials (mehr ab Stufe 12).`, `**Enchanting** gives a weapon an element (+10% elemental damage as well). Cost: ${enchantCost(0).gold} gold + 8 per item level and ${enchantCost(0).n} of the material (more from level 12).`), '',
        ...mdTable([c.x('Element', 'Element'), c.x('Material', 'Material')], (Object.entries(ENCHANT_MAT) as [Elem, string][]).map(([e, m]) => [`${c.img('el_' + e, elemName(e, c.lang), 20)} ${elemName(e, c.lang)}`, itemName(m, c)])), '',
        c.x(`**Zerlegen** gibt Materialien zurück, mehr bei höherer Seltenheit und Aufwertung. Artefakte lassen sich nicht zerlegen.`, `**Salvaging** returns materials, more for higher rarity and upgrades. Artifacts cannot be salvaged.`));
      return out;
    },
  },
  // ----------------------------------------------------------------------------------------------
  {
    id: 'world', file: ['Welt-und-Geschichte', 'World-and-Story'], title: ['Welt und Geschichte', 'World and Story'],
    build: (c) => {
      const maps = Object.values(MAPS);
      const chs = [...new Set(maps.map((m) => m.ch))].sort((a, b) => a - b);
      const KIND: Record<string, Txt> = { town: ['Stadt', 'Town'], wild: ['Wildnis', 'Wilds'], dungeon: ['Gewölbe', 'Dungeon'], arena: ['Arena', 'Arena'], yard: ['Übungshof', 'Training yard'] };
      const WEATHER: Record<string, Txt> = { rain: ['Regen', 'rain'], ash: ['Aschefall', 'ashfall'], snow: ['Schnee', 'snow'], fog: ['Nebel', 'fog'], embers: ['Glutregen', 'embers'], none: ['klar', 'clear'] };
      const LIGHT: Record<string, Txt> = { outdoor: ['Tag und Nacht', 'day and night'], indoor: ['drinnen, Fackeln', 'indoors, torches'], 'eternal-night': ['ewige Nacht', 'eternal night'] };
      const ROLE: Record<string, Txt> = { merchant: ['Händler', 'Merchant'], smith: ['Schmied', 'Smith'], trainer: ['Ausbilderin', 'Trainer'], quest: ['Auftraggeber', 'Quest giver'], citizen: ['Einwohner', 'Citizen'], companion: ['Begleiter', 'Companion'], villain: ['Widersacher', 'Adversary'] };
      const STORY_IMG: Record<number, string> = { 1: 'story_ch1_ashfall', 2: 'story_ch2_title', 3: 'story_ch3_title' };
      const out: string[] = [
        c.x('Velgrund stirbt mit seinem Mond. Seit Nächten fällt Asche, die Toten steigen aus dem Meer, und in den Bergen und Wüsten erheben sich die Häscher eines Mannes, der den Mond selbst verschlingen will. Taren, ein Rekrut der Silbernen Wacht mit einem Mondsplitter in der Hand, macht sich auf den Weg.',
          'Velgrund is dying with its moon. Ash has been falling for nights, the dead climb out of the sea, and in the mountains and deserts rise the Hunters of a man who means to devour the moon itself. Taren, a recruit of the Silver Watch with a moon shard in his hand, sets out.'),
        '',
        c.x('## Kapitel', '## Chapters'), '',
      ];
      for (const ch of chs) {
        out.push(`### ${chapterTitle(ch, c)}`, '', c.img(STORY_IMG[ch] ?? '', chapterTitle(ch, c), 480), '',
          c.x('Orte: ', 'Places: ') + maps.filter((m) => m.ch === ch).map((m) => `[${mapName(m.id, c)}](#${anchor(mapName(m.id, c))})`).join(' · '), '',
          c.x('Hauptaufträge: ', 'Main quests: ') + Object.values(QUESTS).filter((q) => q.ch === ch && q.main).map((q) => c.p(q.name)).join(' → '), '');
      }
      // Karten
      out.push(c.x('## Karten', '## Maps'), '');
      for (const m of maps) {
        const nm = mapName(m.id, c);
        const foes = [...new Set((m.foes ?? []).map((f) => f.id))].filter((id) => FOES[id] && !isAlly(FOES[id]));
        const bits: string[][] = [
          [c.x('Art', 'Kind'), `${c.p(KIND[m.kind])} · ${chapterTitle(m.ch, c)}`],
          [c.x('Wetter, Licht', 'Weather, light'), `${c.p(WEATHER[m.weather ?? 'none'])}, ${c.p(LIGHT[m.light])}`],
          [c.x('Wege nach', 'Exits to'), [...new Set(m.exits.map((e) => e.to))].filter((to) => MAPS[to]).map((to) => `[${mapName(to, c)}](#${anchor(mapName(to, c))})`).join(', ') || '–'],
        ];
        if (m.npcs?.length) bits.push([c.x('Personen', 'People'), [...new Set(m.npcs.map((n) => npcName(n.id, c)))].join(', ')]);
        if (foes.length) bits.push([c.x('Gegner', 'Foes'), foes.map((id) => { const f = FOES[id]; const s = c.link('foes', foeName(id, c), anchor(foeName(id, c))); return ['mini', 'boss', 'final'].includes(f.rank) ? `**${s}**` : s; }).join(', ')]);
        const extra = [m.altars?.length ? c.x(`${m.altars.length} Mondaltar${m.altars.length > 1 ? 'e' : ''}`, `${m.altars.length} moon altar${m.altars.length > 1 ? 's' : ''}`) : '', m.chests?.length ? c.x(`${m.chests.length} Truhe${m.chests.length > 1 ? 'n' : ''}`, `${m.chests.length} chest${m.chests.length > 1 ? 's' : ''}`) : ''].filter(Boolean);
        if (extra.length) bits.push([c.x('Außerdem', 'Also'), extra.join(', ')]);
        out.push(`### ${nm}`, '', c.img('map_' + m.id, nm, 640), '', m.desc ? `*${c.p(m.desc)}*` : '', '', ...mdTable(['', ''], bits), '');
      }
      // Begleiter
      out.push(c.x('## Begleiter', '## Companions'), '',
        c.x('Bis zu drei Gefährten schließen sich Taren an. Jeder hat einen eigenen Auftrag, eine Fähigkeit und eigene Sätze im Kampf.', 'Up to three companions join Taren. Each has a personal quest, an ability and their own lines in battle.'), '');
      for (const cp of Object.values(COMPANIONS)) {
        const f = FOES[cp.foe];
        out.push(`### ${c.p(cp.name)}`, '', `*${c.p(cp.title)}*`, '', c.img('foe_' + cp.foe, c.p(cp.name), 96), '', c.p(cp.bio), '', c.p(cp.style), '',
          ...mdTable(['', ''], [
            [c.x('Element', 'Element'), cp.elem ? elemName(cp.elem, c.lang) : '–'],
            [c.x('Leben, Schaden, Rüstung', 'Life, damage, armour'), f ? `${f.hp}, ${f.dmg}, ${f.armor}` : '–'],
            [c.x('Auftrag', 'Quest'), QUESTS[cp.quest] ? c.p(QUESTS[cp.quest].name) : '–'],
            [c.x('Im Kampf', 'In battle'), `„${c.p(cp.barks.ability)}“`],
          ]), '');
      }
      // Personen
      out.push(c.x('## Personen', '## People'), '');
      for (const ch of chs) {
        const list = Object.values(NPCS).filter((n) => !COMPANIONS[n.id] && maps.some((m) => m.ch === ch && m.npcs?.some((q) => q.id === n.id)) && !maps.some((m) => m.ch < ch && m.npcs?.some((q) => q.id === n.id)));
        if (!list.length) continue;
        out.push(`### ${chapterTitle(ch, c)}`, '',
          ...mdTable(['', c.x('Name', 'Name'), c.x('Rolle', 'Role'), c.x('Ort', 'Place'), c.x('Gruppe', 'Faction')], list.map((n) => [
            c.img('npc_' + n.id, c.p(n.name), 40), `**${c.p(n.name)}**${n.title ? `<br>*${c.p(n.title)}*` : ''}`, c.p(ROLE[n.role ?? 'citizen']),
            maps.filter((m) => m.npcs?.some((q) => q.id === n.id)).map((m) => mapName(m.id, c)).join(', '), n.faction ? factionName(n.faction, c) : '–',
          ])), '');
      }
      // Aufträge
      out.push(c.x('## Aufträge', '## Quests'), '');
      for (const ch of chs) {
        const qs = Object.values(QUESTS).filter((q) => q.ch === ch);
        out.push(`### ${chapterTitle(ch, c)}`, '');
        for (const main of [true, false]) {
          const list = qs.filter((q) => q.main === main);
          if (!list.length) continue;
          out.push(main ? c.x('**Hauptaufträge**', '**Main quests**') : c.x('**Nebenaufträge**', '**Side quests**'), '',
            ...mdTable([c.x('Auftrag', 'Quest'), c.x('Worum es geht', 'What it is about'), c.x('von', 'From'), c.x('Ort', 'Place')], list.map((q) => [
              `**${c.p(q.name)}**${q.companion ? c.x(' (Begleiter)', ' (companion)') : ''}`, cell(c.p(q.desc)), q.giver ? npcName(q.giver, c) : '–', q.where ? mapName(q.where, c) : '–',
            ])), '');
        }
      }
      // Enden
      out.push(c.x('## Enden', '## Endings'), '',
        c.x(`Die Geschichte hat ${ENDINGS.length} Enden. Welches du siehst, entscheidest du selbst – wie, wird hier nicht verraten. Danach erzählen Nachspiele, was aus den Menschen und Orten wurde, denen du begegnet bist.`,
          `The story has ${ENDINGS.length} endings. Which one you see is up to you – how is not revealed here. Afterwards, epilogues tell what became of the people and places you met.`), '',
        ...ENDINGS.map((e) => `- **${c.p(e.name)}**`));
      return out;
    },
  },
  // ----------------------------------------------------------------------------------------------
  {
    id: 'status', file: ['Zustaende-und-Reaktionen', 'States-and-Reactions'], title: ['Zustände und Reaktionen', 'States and Reactions'],
    build: (c) => {
      const out: string[] = [
        c.x('Treffer mit Elementen hinterlassen Zustände. Trifft ein zweites Element auf einen passenden Zustand, gibt es eine **Reaktion** mit Extraschaden. Die Stärke eines Zustands steht bei seiner Quelle (Element, Pfeil, Angriff).',
          'Elemental hits leave states. When a second element hits a matching state, a **reaction** deals extra damage. The power of a state is given at its source (element, arrow, attack).'),
        '',
        c.x('## Zustände', '## States'), '',
      ];
      const sources = (id: string): string[] => {
        const s: string[] = [];
        for (const e of Object.values(ELEMENTS)) if (e.status.id === id || e.fire.some((L) => L.proj.status?.id === id || L.zone?.status?.id === id) || e.self.some((L) => L.status?.id === id)) s.push(elemName(e.id, c.lang));
        for (const a of Object.values(AMMO)) if (a.status?.id === id) s.push(c.x(`Pfeil ${ammoName(a.id, c.lang)}`, `${ammoName(a.id, c.lang)} arrow`));
        for (const a of [...Object.values(ACTIONS), ...Object.values(FORM_ACTIONS)]) if (a.status?.id === id) s.push(actName(a.id, c.lang));
        for (const b of Object.values(ITEMS)) if (b.use?.buff?.id === id) s.push(c.p(b.name));
        return [...new Set(s)];
      };
      const foeCount = (id: string): number => Object.values(FOES).filter((f) => !isAlly(f) && f.attacks.some((a) => (a.status ?? a.proj?.status)?.id === id)).length;
      for (const bad of [true, false]) {
        out.push(bad ? c.x('### Schädlich', '### Harmful') : c.x('### Nützlich', '### Helpful'), '',
          ...mdTable(['', c.x('Zustand', 'State'), c.x('Wirkung', 'Effect'), c.x('Quellen beim Helden', 'Hero sources'), c.x('Gegner damit', 'Foes using it')],
            Object.values(STATUSES).filter((s) => s.bad === bad).map((s) => {
              const nm = statusName(s.id, c);
              return [c.img('st_' + s.id, nm, 24), `<a id="${anchor(nm)}"></a>**${nm}**`, c.p(STATUS_DESC[s.id]), sources(s.id).join(', ') || '–', String(foeCount(s.id) || '–')];
            }), 'lllr'), '');
      }
      out.push(c.x('Bosse, Häscher und der Endgegner werden nur 35 % der Dauer eingefroren, gefesselt oder ins Taumeln gebracht. Tränke und manche Zauber (Gift, Licht, Sturm auf dich) lösen schädliche Zustände.', 'Bosses, Hunters and the final boss stay frozen, rooted or staggered for only 35% of the duration. Potions and some spells (poison, light, storm on yourself) remove harmful states.'), '');
      out.push(c.x('## Reaktionen', '## Reactions'), '',
        ...mdTable([c.x('Reaktion', 'Reaction'), c.x('Ziel hat', 'Target has'), c.x('Treffer mit', 'Hit with'), c.x('Schaden', 'Damage'), c.x('Radius', 'Radius'), c.x('Zustand danach', 'State afterwards'), c.x('Folge', 'Follow-up')],
          REACTIONS.map((r) => [`**${c.t('react.' + r.id).replace(/!$/, '')}**`, r.on.map((s) => statusName(s, c)).join(c.x(' oder ', ' or ')), r.hit.map((e) => elemName(e, c.lang)).join(c.x(' oder ', ' or ')), `×${c.n(r.mult)} (${elemName(r.elem, c.lang)})`, `${c.n(r.radius)} m`, r.consume ? c.x('verbraucht', 'consumed') : c.x('bleibt', 'remains'), r.spawn ? c.x('Fläche: ', 'area: ') + zoneStr(r.spawn, c) : '–']), 'lllrrll'), '',
        c.x('## Besondere Treffer', '## Special hits'), '',
        `- ${c.x(`**Licht gegen Untote:** ×${c.n(LIGHT_VS_UNDEAD)} zusätzlich zu den Schwächen.`, `**Light against undead:** ×${c.n(LIGHT_VS_UNDEAD)} on top of weaknesses.`)}`,
        `- ${c.x(`**Silberpfeile** gegen Bestien bei Nacht: ×${c.n(SILVER_VS_BEAST)}; am Tag und gegen Untote die Hälfte des Bonus.`, `**Silver arrows** against beasts at night: ×${c.n(SILVER_VS_BEAST)}; by day and against undead half the bonus.`)}`,
        `- ${c.x('**Geisterhafte** Gegner nehmen von Stahl ohne Element nur 35 % Schaden.', '**Ethereal** foes take only 35% damage from plain steel.')}`, '');
      // Mond
      out.push(c.x('## Mond und Tageszeit', '## Moon and time of day'), '',
        c.x(`Ein Spieltag dauert ${DAY_LEN / 60} Minuten. Jede Nacht rückt der Mond eine Phase weiter, ein Umlauf hat ${PHASES} Phasen. Nur nachts zählt der Mond: Er stärkt oder schwächt Elemente, und an den Mond gebundene Gegner werden bis zu 35 % stärker (Bestien bei Vollmond, Schatten und Untote bei Neumond).`,
          `A game day lasts ${DAY_LEN / 60} minutes. Each night the moon moves one phase on; a cycle has ${PHASES} phases. The moon only counts at night: it strengthens or weakens elements, and moon-bound foes become up to 35% stronger (beasts at full moon, shadows and undead at new moon).`), '');
      const moving = Object.values(ELEMENTS).filter((e) => e.full !== e.nw || e.full !== 1);
      out.push(...mdTable(['', c.x('Phase', 'Phase'), c.x('Mondlicht', 'Moonlight'), ...moving.map((e) => elemName(e.id, c.lang)), c.x('Bestien', 'Beasts'), c.x('Untote, Schatten', 'Undead, shadows')],
        Array.from({ length: PHASES }, (_, p) => {
          const f = moonFull(p);
          return [c.img('ui_moon_' + p, '', 20), p === 0 ? c.x('Neumond', 'New moon') : p === 4 ? c.x('Vollmond', 'Full moon') : String(p), pct(f, c.lang, 0), ...moving.map((e) => `×${c.n(e.nw + (e.full - e.nw) * f)}`), `×${c.n(1 + f * 0.35)}`, `×${c.n(1 + (1 - f) * 0.35)}`];
        }), 'llr' + 'r'.repeat(moving.length + 2)), '',
        c.x('Gegner mit Mondbindung: ', 'Moon-bound foes: ') + Object.values(FOES).filter((f) => f.moon).map((f) => `${c.link('foes', foeName(f.id, c), anchor(foeName(f.id, c)))} (${f.moon === 'full' ? c.x('Vollmond', 'full moon') : c.x('Neumond', 'new moon')})`).join(', '));
      return out;
    },
  },
];

/** Fläche lesbar */
function zoneStr(z: ZoneSpec, c: Ctx): string {
  const bits = [c.x(`Radius ${c.n(z.r)} m`, `radius ${c.n(z.r)} m`), sec(z.dur, c.lang)];
  if (z.dps) bits.push(c.x(`Schaden ×${c.n(z.dps)}/s`, `damage ×${c.n(z.dps)}/s`));
  if (z.strikes) bits.push(c.x(`${z.strikes} Blitze/s`, `${z.strikes} strikes/s`));
  if (z.slow) bits.push(c.x(`verlangsamt ${pct(z.slow, c.lang, 0)}`, `slows ${pct(z.slow, c.lang, 0)}`));
  if (z.pull) bits.push(z.pull > 0 ? c.x(`zieht an (${c.n(z.pull)})`, `pulls in (${c.n(z.pull)})`) : c.x(`stößt weg (${c.n(-z.pull)})`, `pushes away (${c.n(-z.pull)})`));
  if (z.heal) bits.push(c.x(`heilt ${pct(z.heal, c.lang, 1)}/s`, `heals ${pct(z.heal, c.lang, 1)}/s`));
  if (z.status) bits.push(statusStr(z.status, c));
  if (z.hits === 'ally') bits.push(c.x('nur Verbündete', 'allies only'));
  if (z.hits === 'all') bits.push(c.x('trifft alle', 'affects everyone'));
  return bits.join(', ');
}

// ================================================================================================
// Bauen

function build(lang: Lang): void {
  const dir = lang === 'de' ? 'wiki' : 'wiki/en';
  const rel = lang === 'de' ? '' : '../';
  const L = lang === 'de' ? 0 : 1;
  const file = (pg: Page): string => pg.file[L] + '.md';
  const title = (pg: Page): string => pg.title[L];
  const c: Ctx = {
    lang,
    x: (de, en) => (lang === 'de' ? de : en),
    p: (tt) => pick(tt, lang),
    t: (key, params) => T(key, lang, params),
    n: (v, digits) => num(v, lang, digits),
    link: (id, text, hash) => { const pg = PAGES.find((q) => q.id === id)!; return `[${text ?? title(pg)}](${file(pg)}${hash ? '#' + hash : ''})`; },
    img: (name, alt, width) => {
      if (!images.has(name)) return '';
      usedImages.add(name);
      return `<img src="${rel}img/${name}.png" alt="${alt.replace(/["<>]/g, '')}" width="${width}">`;
    },
  };
  for (const pg of PAGES) {
    const nav = pg.id === 'home' ? '' : `[${c.x('Wiki-Start', 'Wiki home')}](README.md) · ${PAGES.filter((q) => q.id !== 'home').map((q) => (q === pg ? `**${title(q)}**` : c.link(q.id))).join(' · ')}\n\n`;
    const head = `<!-- ${c.x('Automatisch erzeugt mit npm run wiki – nicht von Hand bearbeiten', 'Generated by npm run wiki – do not edit by hand')} -->\n\n# ${title(pg)}\n\n`;
    const body = pg.build(c).join('\n').replace(/^(#+) {2,}/gm, "$1 ").replace(/[ \t]+$/gm, '').replace(/\n{3,}/g, '\n\n').trim();
    files.set(`${dir}/${file(pg)}`, head + nav + body + '\n');
  }
}

build('de');
build('en');

// Fehlende Oberflächen-Texte erscheinen als Schlüssel – laut abbrechen
const missing: string[] = [];
for (const [p, body] of files) for (const m of body.matchAll(/\b(?:st|react|combo|perk|kind|stat|cat|half|rar|slot|weight)\.[a-zA-Z_]+\b/g)) missing.push(`${p}: ${m[0]}`);
if (missing.length) { console.error('Fehlende Texte im Wiki:\n' + [...new Set(missing)].slice(0, 20).join('\n')); process.exit(1); }

/** .md-Dateien, die auf der Platte liegen, aber nicht mehr erzeugt werden */
const stale = (): string[] => ['wiki', 'wiki/en'].flatMap((d) => (existsSync(join(root, d)) ? readdirSync(join(root, d)).filter((f) => f.endsWith('.md')).map((f) => `${d}/${f}`) : [])).filter((p) => !files.has(p));

if (CHECK) {
  const diff = [...files].filter(([p, b]) => !existsSync(join(root, p)) || readFileSync(join(root, p), 'utf8') !== b).map(([p]) => p);
  const extra = stale();
  if (diff.length || extra.length) {
    console.error(`Wiki veraltet: ${[...diff, ...extra.map((p) => p + ' (überzählig)')].slice(0, 12).join(', ')}. Bitte npm run wiki ausführen.`);
    process.exit(1);
  }
  console.log(`Wiki aktuell (${files.size} Seiten).`);
} else {
  for (const p of stale()) rmSync(join(root, p));
  for (const [p, b] of files) { mkdirSync(dirname(join(root, p)), { recursive: true }); writeFileSync(join(root, p), b); }
  const unused = [...images].filter((n) => !usedImages.has(n));
  console.log(`Wiki geschrieben: ${files.size} Seiten, ${usedImages.size} Bilder eingebunden${images.size ? '' : ' (wiki/img ist leer: npm run wiki:img)'}${unused.length ? `, ${unused.length} Bilder ungenutzt` : ''}.`);
}
