/**
 * Design-Dokument aus den Spieldaten: docs/DESIGN.md (Deutsch). Alle Werte als Tabellen, ohne Zeitstempel.
 *
 *   npm run docs
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ATTRS, CATS, type ActionDef, type Attr, type FoeDef, type StatKey } from '../src/core/types';
import { derive } from '../src/core/stats';
import { LEVEL_CAP, POINTS_PER_LEVEL, xpNeed } from '../src/core/stats';
import { DIFF, armorReduction, ngScale } from '../src/core/combat';
import { DAY_LEN, PHASES, moonFull } from '../src/core/moon';
import { fresh } from '../src/core/save';
import { shopList } from '../src/core/items';
import { CATEGORIES, COMBOS, MASTERY_COST, MASTERY_DMG, MASTERY_MAX, MASTERY_PERKS, masteryNeed } from '../src/data/categories';
import { ACTIONS, FORM_ACTIONS } from '../src/data/actions';
import { AMMO, BLADE_BLOCK, FORMS, SHIELD_KINDS, SUMMONS } from '../src/data/arsenal';
import { CHARGE_AT, ELEMENTS, LIGHT_VS_UNDEAD, REACTIONS, SILVER_VS_BEAST, STATUSES } from '../src/data/elements';
import { FOES } from '../src/data/foes';
import { AFFIXES, ITEMS, PCT_STATS, RARITIES } from '../src/data/items';
import { CH_LVL, LOOT, PITY, lootTableFor, type LootEntry } from '../src/data/loot';
import { AMMO_BUNDLE, SHOPS } from '../src/data/shops';
import { CRAFT_GOLD, CRAFT_YIELD, ENCHANT_MAT, MAX_PLUS, PLUS_MUL, enchantCost, salvageYield, socketCost, upgradeCost } from '../src/data/smith';
import { actName, catName, elemName, ammoName, FORM_NAMES, SUMMON_NAMES, RANK_NAMES, AI_NAMES, ATK_KIND, mdTable, num, pct, pick, sec, spct, T } from './wiki-lib';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const n = (v: number, d = 2): string => num(v, 'de', d);
const p = (v: number, d = 0): string => pct(v, 'de', d);
const s = (v: number): string => sec(v, 'de');
const de = (t: readonly [string, string] | undefined): string => pick(t, 'de');
const foeName = (id: string): string => de(FOES[id]?.name) || id;
const itemName = (id: string): string => de(ITEMS[id]?.name) || id;
const ALL_ACTS: Record<string, ActionDef> = { ...ACTIONS, ...FORM_ACTIONS };
const out: string[] = [];
const H = (level: number, text: string): void => { out.push('#'.repeat(level) + ' ' + text, ''); };
const P = (...lines: string[]): void => { out.push(...lines, ''); };
const TBL = (head: string[], rows: string[][], align?: string): void => { out.push(...mdTable(head, rows, align), ''); };

// ================================================================================================
out.push('<!-- Automatisch erzeugt mit npm run docs (scripts/design-doc.ts) – nicht von Hand bearbeiten -->', '');
H(1, 'Aschenmond – Design-Dokument');
P('Alle Zahlen stammen aus `src/data` und `src/core`. Wer Werte ändern will, ändert die Daten und erzeugt dieses Dokument neu.',
  'Schaden von Aktionen ist ein Faktor auf den Waffenschaden (Klinge, Runenwaffe, Bogen) bzw. auf den Zauberschaden (Kugeln, Beschwörungen). Zeiten in Sekunden, Strecken in Metern.');
P('**Inhalt:** [Kampfkünste](#kampfkünste) · [Kombos](#kombos) · [Meisterschaft](#meisterschaft) · [Arsenal](#arsenal) · [Elemente](#elemente) · [Zustände und Reaktionen](#zustände-und-reaktionen) · [Held](#held) · [Schwierigkeit und Neues Spiel+](#schwierigkeit-und-neues-spiel) · [Gegner](#gegner) · [Gegenstände](#gegenstände) · [Beute](#beute) · [Läden](#läden) · [Schmied](#schmied) · [Mond](#mond)');

// ================================================================================================
H(2, 'Kampfkünste');
const actHead = ['Aktion', 'id', 'Schaden', 'Treffer', 'Dauer', 'Treffer bei', 'Abbruch ab', 'Ausdauer', 'Mana', 'Reichweite', 'Bogen', 'Schritt', 'Taumeln', 'Rückstoß', 'Trefferstopp', 'unverwundbar', 'Geschoss', 'Besonderes'];
const actRow = (a: ActionDef): string[] => {
  const pr = a.proj;
  const projStr = pr ? [`${pr.count ?? 1}× ${n(pr.speed)} m/s, ${n(pr.range)} m`, pr.pierce ? `durchschlägt ${pr.pierce >= 99 ? 'alle' : pr.pierce}` : '', pr.blast ? `Explosion ${n(pr.blast)} m` : '', pr.homing ? 'zielsuchend' : '', pr.lob ? 'Bogenwurf' : '', pr.spread ? `Streuung ${pr.spread}°` : ''].filter(Boolean).join(', ') : '';
  const sp = [a.elem ?? pr?.elem ? elemName((a.elem ?? pr?.elem)!, 'de') : '', a.status ? `${T('st.' + a.status.id, 'de')} ${s(a.status.dur)}${a.status.pow !== undefined ? ` ×${n(a.status.pow)}` : ''}${a.status.chance !== undefined ? ` (${p(a.status.chance)})` : ''}` : '', a.aoe ? `Fläche ${n(a.aoe)} m` : '', (a.tags ?? []).join(' ')].filter(Boolean).join(', ');
  return [actName(a.id, 'de'), `\`${a.id}\``, a.dmg ? n(a.dmg) : '', a.hitAt?.length ? String(a.hitAt.length) : '', n(a.dur), a.hitAt?.length ? a.hitAt.map((h) => n(h)).join('/') : a.shootAt !== undefined ? n(a.shootAt) : '', a.cancel !== undefined ? n(a.cancel) : '',
    a.sta ? String(a.sta) : '', a.mp ? String(a.mp) : '', a.reach ? n(a.reach) : '', a.arc ? `${a.arc}°` : '', a.step ? n(a.step) : '', a.stagger ? n(a.stagger) : '', a.knock ? n(a.knock) : '', a.hitstop ? n(a.hitstop) : '',
    a.iframes ? `${n(a.iframes[0])}–${n(a.iframes[1])}` : '', projStr, sp];
};
P('Treffer bei, Abbruch ab und unverwundbar sind Anteile der Dauer (0–1). Abbruch ab: ab hier lässt sich die Aktion durch eine neue abbrechen.');
const used = new Set<string>();
for (const k of CATS) {
  const d = CATEGORIES[k];
  const ids: string[] = [];
  for (const h of ['L', 'R'] as const) for (const v of Object.values(d.map[h])) if (typeof v === 'string' && ALL_ACTS[v] && !ids.includes(v)) ids.push(v);
  for (const q of COMBOS) if (q.cat === k && ALL_ACTS[q.action] && !ids.includes(q.action)) ids.push(q.action);
  for (const id of Object.keys(ACTIONS)) if (id.startsWith(k === 'ammo' ? 'g_' : '\u0000') && !ids.includes(id)) ids.push(id);
  ids.forEach((id) => used.add(id));
  H(3, `${catName(k, 'de')} (\`${k}\`)`);
  P(`${d.inner ? 'Inneres' : 'Äußeres'} Feld. Linke Hälfte: ${T(d.halves.L, 'de')}, rechte Hälfte: ${T(d.halves.R, 'de')}.`);
  if (ids.length) TBL(actHead, ids.map((id) => actRow(ALL_ACTS[id])), 'llrrrrrrrrrrrrrrll');
}
H(3, 'Gestalten (eigene Aktionen)');
TBL(actHead, Object.values(FORM_ACTIONS).filter((a) => !used.has(a.id)).map((a) => { used.add(a.id); return actRow(a); }), 'llrrrrrrrrrrrrrrll');
const rest = Object.values(ACTIONS).filter((a) => !used.has(a.id));
if (rest.length) { H(3, 'Weitere Aktionen'); TBL(actHead, rest.map(actRow), 'llrrrrrrrrrrrrrrll'); }

H(2, 'Kombos');
P(`Höchster Abstand zwischen zwei Gesten: 650 ms (ComboTracker). Folge: U/D/L/R = Wischen, T = Tippen, H = Halten.`);
TBL(['Kombo', 'id', 'Kunst', 'Folge', 'Meisterschaft', 'Aktion', 'Gestalt'], COMBOS.map((q) => [T('combo.' + q.id, 'de'), `\`${q.id}\``, catName(q.cat, 'de'), q.seq.join(' '), String(q.mastery), `\`${q.action}\``, q.form ? de(FORM_NAMES[q.form]) : '']), 'lllllrl');

H(2, 'Meisterschaft');
P(`Stufen 0–${MASTERY_MAX}, Erfahrung je Stufe \`round(60 · l^1,55)\`. Je Stufe ${spct(MASTERY_DMG, 'de')} Schaden und ${spct(-MASTERY_COST, 'de')} Kosten in der Kunst.`);
{
  let sum = 0;
  TBL(['Stufe', 'Erfahrung', 'Summe', 'Schaden', 'Kosten'], Array.from({ length: MASTERY_MAX }, (_, i) => { const l = i + 1; sum += masteryNeed(l); return [String(l), String(masteryNeed(l)), String(sum), spct(MASTERY_DMG * l, 'de'), spct(-MASTERY_COST * l, 'de')]; }), 'rrrrr');
}
TBL(['Kunst', ...Array.from({ length: MASTERY_MAX }, (_, i) => String(i + 1))], CATS.map((k) => {
  const row = Array.from({ length: MASTERY_MAX }, () => [] as string[]);
  for (const [l, perk] of Object.entries(MASTERY_PERKS[k] ?? {})) row[Number(l) - 1]?.push(T('perk.' + perk, 'de').split(':')[0]);
  for (const q of COMBOS) if (q.cat === k) row[q.mastery - 1]?.push(`Kombo ${T('combo.' + q.id, 'de')}`);
  if (k === 'form') for (const f of Object.values(FORMS)) row[f.unlock - 1]?.push(de(FORM_NAMES[f.id]));
  if (k === 'summon') for (const z of Object.values(SUMMONS)) row[z.unlock - 1]?.push(de(SUMMON_NAMES[z.id]));
  return [catName(k, 'de'), ...row.map((r) => r.join('<br>'))];
}));

// ================================================================================================
H(2, 'Arsenal');
H(3, 'Gestalten');
TBL(['Gestalt', 'id', 'Mana', 'Mana/s', 'Tempo', 'Rüstung', 'fliegt', 'geisterhaft', 'Meisterschaft'], Object.values(FORMS).map((f) => [de(FORM_NAMES[f.id]), `\`${f.id}\``, String(f.mp), n(f.drain), `×${n(f.speed)}`, f.armor ? spct(f.armor, 'de', 0) : '0', f.fly ? 'ja' : '', f.ghost ? 'ja' : '', String(f.unlock)]), 'llrrrrllr');
H(3, 'Beschwörungen');
TBL(['Beschwörung', 'id', 'Mana', 'Dauer', 'stark ×', 'Verbündeter', 'Leben', 'Schaden', 'Rüstung', 'Fläche', 'Meisterschaft'], Object.values(SUMMONS).map((z) => {
  const a = z.ally ? FOES[z.ally] : undefined;
  const zone = z.zone ? [`r ${n(z.zone.r)} m`, s(z.zone.dur), z.zone.dps ? `${n(z.zone.dps)}/s` : '', z.zone.slow ? `langsam ${p(z.zone.slow)}` : '', z.zone.pull ? `Zug ${n(z.zone.pull)}` : '', z.zone.heal ? `Heilung ${p(z.zone.heal, 1)}/s` : '', z.zone.status ? T('st.' + z.zone.status.id, 'de') : ''].filter(Boolean).join(', ') : '';
  return [de(SUMMON_NAMES[z.id]), `\`${z.id}\``, String(z.mp), s(z.dur), n(z.strong), z.ally ? `\`${z.ally}\`` : '', a ? String(a.hp) : '', a ? String(a.dmg) : '', a ? String(a.armor) : '', zone, String(z.unlock)];
}), 'llrrrlrrrlr');
H(3, 'Pfeilsorten');
TBL(['Pfeil', 'id', 'Faktor', 'Element', 'Zustand', 'Explosion', 'Netz', 'Preis je Pfeil', 'Bündel', 'Herstellung'], Object.values(AMMO).map((a) => [ammoName(a.id, 'de'), `\`${a.id}\``, n(a.mult), a.elem ? elemName(a.elem, 'de') : '', a.status ? `${T('st.' + a.status.id, 'de')} ${s(a.status.dur)}` : '', a.proj.blast ? `${n(a.proj.blast)} m` : '', a.proj.net ? 'ja' : '', String(a.price), String(a.price * AMMO_BUNDLE), (a.craft ?? []).map(([m, k]) => `${k}× ${itemName(m)} + ${CRAFT_GOLD} Gold → ${CRAFT_YIELD}`).join(', ')]), 'llrllrlrrl');
P(`Silberpfeile gegen Bestien und Untote: ×${n(SILVER_VS_BEAST)}.`);
H(3, 'Schildarten');
TBL(['Art', 'id', 'Parade-Fenster', 'Block', 'Bogen', 'Magie', 'Rückwurf', 'Tempo beim Blocken', 'Ausdauer beim Blocken'], [...Object.values(SHIELD_KINDS), BLADE_BLOCK].map((k) => [k === BLADE_BLOCK ? 'Klinge (ohne Schild)' : T('kind.' + k.id, 'de'), `\`${k.id}\``, s(k.parry), p(k.block), `${k.arc}°`, p(k.magic), k.reflect ? 'ja' : '', `×${n(k.moveMul)}`, `×${n(k.staMul)}`]), 'llrrrrlrr');

// ================================================================================================
H(2, 'Elemente');
P(`Ladestufen der Kugeln ab ${CHARGE_AT.map(s).join(', ')} Halten. Mondfaktoren gelten nur nachts (siehe [Mond](#mond)). Licht gegen Untote zusätzlich ×${n(LIGHT_VS_UNDEAD)}.`);
TBL(['Element', 'id', 'Zustand', 'Dauer', 'Stärke', 'Vollmond', 'Neumond'], Object.values(ELEMENTS).map((e) => [elemName(e.id, 'de'), `\`${e.id}\``, T('st.' + e.status.id, 'de'), s(e.status.dur), e.status.pow !== undefined ? n(e.status.pow) : '', `×${n(e.full)}`, `×${n(e.nw)}`]), 'lllrrrr');
H(3, 'Werfen');
TBL(['Element', 'Stufe', 'Mana', 'Schaden', 'Tempo', 'Reichweite', 'Anzahl', 'Durchschlag', 'Explosion', 'zielsuchend', 'Kette', 'Zustand', 'Fläche'], Object.values(ELEMENTS).flatMap((e) => e.fire.map((L, i) => {
  const pr = L.proj, z = L.zone;
  return [i === 0 ? elemName(e.id, 'de') : '', String(i + 1), String(L.mp), n(L.dmg), n(pr.speed), n(pr.range), String(pr.count ?? 1), pr.pierce ? String(pr.pierce) : '', pr.blast ? n(pr.blast) : '', pr.homing ? 'ja' : '', L.chain ? String(L.chain) : '',
    pr.status ? `${T('st.' + pr.status.id, 'de')} ${s(pr.status.dur)}${pr.status.pow !== undefined ? ` ×${n(pr.status.pow)}` : ''}` : '',
    z ? [`r ${n(z.r)}`, s(z.dur), z.dps ? `${n(z.dps)}/s` : '', z.strikes ? `${z.strikes} Blitze/s` : '', z.slow ? `langsam ${p(z.slow)}` : '', z.pull ? `Zug ${n(z.pull)}` : '', z.status ? T('st.' + z.status.id, 'de') : ''].filter(Boolean).join(', ') : ''];
})), 'lrrrrrrrrlrll');
H(3, 'Auf sich selbst');
TBL(['Element', 'Stufe', 'Mana', 'Heilung', 'Zustand', 'Reinigt', 'Begleiter', 'Fläche'], Object.values(ELEMENTS).flatMap((e) => e.self.map((L, i) => {
  const z = L.zone;
  return [i === 0 ? elemName(e.id, 'de') : '', String(i + 1), String(L.mp), L.heal ? p(L.heal) : '', L.status ? `${T('st.' + L.status.id, 'de')} ${s(L.status.dur)}${L.status.pow !== undefined ? ` ×${n(L.status.pow)}` : ''}` : '', L.cleanse ? 'ja' : '', L.allies ? 'ja' : '',
    z ? [`r ${n(z.r)}`, s(z.dur), z.dps ? `${n(z.dps)}/s` : '', z.heal ? `Heilung ${p(z.heal, 1)}/s` : '', z.slow ? `langsam ${p(z.slow)}` : '', z.pull ? `Zug ${n(z.pull)}` : '', z.status ? T('st.' + z.status.id, 'de') : '', z.hits ? `trifft ${z.hits}` : ''].filter(Boolean).join(', ') : ''];
})), 'lrrrlllll');

H(2, 'Zustände und Reaktionen');
TBL(['Zustand', 'id', 'schädlich', 'Takt', 'Verlangsamung', 'Farbe'], Object.values(STATUSES).map((x) => [T('st.' + x.id, 'de'), `\`${x.id}\``, x.bad ? 'ja' : '', x.tick ? s(x.tick) : '', x.slow ? p(x.slow) : '', `\`${x.color}\``]), 'llllrl');
TBL(['Reaktion', 'id', 'Ziel hat', 'Treffer mit', 'Faktor', 'Element', 'Radius', 'verbraucht', 'Fläche danach'], REACTIONS.map((r) => [T('react.' + r.id, 'de').replace(/!$/, ''), `\`${r.id}\``, r.on.map((x) => T('st.' + x, 'de')).join(', '), r.hit.map((e) => elemName(e, 'de')).join(', '), n(r.mult), elemName(r.elem, 'de'), n(r.radius), r.consume ? 'ja' : '', r.spawn ? `r ${n(r.spawn.r)}, ${s(r.spawn.dur)}${r.spawn.dps ? `, ${n(r.spawn.dps)}/s` : ''}` : '']), 'llllrlrll');

// ================================================================================================
H(2, 'Held');
P(`Höchste Stufe ${LEVEL_CAP}, je Stufe ${POINTS_PER_LEVEL} Attributpunkte. Erfahrung für die nächste Stufe: \`round(80 · Stufe^1,5)\`. Alle Attribute beginnen bei 5. Leben steigt außerdem um 1 je Meisterschaftsstufe (Summe aller Künste).`);
{
  const rows: string[][] = [];
  let sum = 0;
  for (let l = 1; l < LEVEL_CAP; l++) { sum += xpNeed(l); if (l <= 10 || l % 5 === 0 || l === LEVEL_CAP - 1) rows.push([`${l} → ${l + 1}`, String(xpNeed(l)), String(sum)]); }
  TBL(['Stufe', 'Erfahrung', 'Summe'], rows, 'lrr');
}
H(3, 'Attribute');
P('Abgeleitete Werte ohne Ausrüstung (Stufe 1, alle Attribute 5) und die Änderung durch +10 Punkte in einem Attribut. Schaden: +3 % je Punkt über 5 in den Künsten des Attributs (Runenwaffen: 60 % Wille, 40 % Kraft).');
{
  const ATTR_DE: Record<Attr, string> = { str: 'Kraft', dex: 'Geschick', wil: 'Wille', end: 'Ausdauer' };
  const mk = (a?: Attr, lvl = 1): ReturnType<typeof derive> => {
    const sv = fresh('normal');
    for (const k of Object.keys(sv.equip) as (keyof typeof sv.equip)[]) delete sv.equip[k];
    sv.hero.lvl = lvl;
    if (a) sv.hero.attr[a] += 10;
    return derive(sv);
  };
  const base = mk();
  const KEYS: [string, (d: ReturnType<typeof derive>) => number, number][] = [
    ['Leben', (d) => d.stats.hpMax, 0], ['Mana', (d) => d.stats.mpMax, 0], ['Ausdauer', (d) => d.stats.staMax, 0], ['Rüstung', (d) => d.stats.armor, 0], ['Tempo (m/s)', (d) => d.stats.speed, 3],
    ['Krit (%)', (d) => d.stats.crit * 100, 1], ['Krit-Faktor', (d) => d.stats.critMul, 3], ['Ausdauer/s', (d) => d.stats.staRegen, 2], ['Mana/s', (d) => d.stats.mpRegen, 2], ['Leben/s', (d) => d.stats.hpRegen, 2], ['Zauberschaden', (d) => d.stats.spell, 1],
  ];
  const vary = ATTRS.map((a) => mk(a));
  TBL(['Wert', 'Grundwert', ...ATTRS.map((a) => `+10 ${ATTR_DE[a]}`)], KEYS.map(([name, f, d]) => [name, n(f(base), d), ...vary.map((v) => { const x = f(v) - f(base); return Math.abs(x) < 1e-9 ? '' : (x > 0 ? '+' : '') + n(x, d); })]), 'lrrrrr');
  P('Stufenaufstieg allein (ohne Punkte):');
  const lv = [1, 10, 20, 30, 40].map((l) => mk(undefined, l));
  TBL(['Wert', ...[1, 10, 20, 30, 40].map((l) => `Stufe ${l}`)], KEYS.slice(0, 4).concat([KEYS[10]]).map(([name, f, d]) => [name, ...lv.map((v) => n(f(v), d))]), 'lrrrrr');
}
P('Grenzen: Krit höchstens 60 %, Lebensentzug höchstens 25 %, Widerstand höchstens 60 %, Abklingzeit höchstens −40 %.');

H(2, 'Schwierigkeit und Neues Spiel+');
TBL(['Schwierigkeit', 'Leben der Gegner', 'Schaden der Gegner', 'Schaden des Helden', 'Parade-Fenster'], (Object.entries(DIFF) as [string, (typeof DIFF)['normal']][]).map(([k, d]) => [{ story: 'Geschichte', normal: 'Normal', nightmare: 'Albtraum' }[k] ?? k, `×${n(d.foeHp)}`, `×${n(d.foeDmg)}`, `×${n(d.heroDmg)}`, `×${n(d.parry)}`]), 'lrrrr');
TBL(['Durchgang', 'Leben der Gegner', 'Schaden der Gegner', 'Gegenstandsstufe', 'Gold'], [0, 1, 2, 3, 4].map((g) => [g === 0 ? 'erstes Spiel' : `NG+${g}`, `×${n(ngScale(g).hp)}`, `×${n(ngScale(g).dmg)}`, g ? `+${g * 3}` : '±0', `×${n(1 + g * 0.5)}`]), 'lrrrr');
P('Rüstung zieht `Rüstung / (Rüstung + 60)` vom Schaden ab, höchstens 75 %:');
TBL(['Rüstung', ...[0, 5, 10, 20, 30, 45, 60, 90, 120, 180].map(String)], [['Abzug', ...[0, 5, 10, 20, 30, 45, 60, 90, 120, 180].map((a) => p(armorReduction(a)))]], 'l' + 'r'.repeat(10));

// ================================================================================================
H(2, 'Gegner');
P('Schaden der Angriffe = Grundschaden × Faktor (auf Normal). Gold kommt aus der Beutetabelle (Spalte Beute).');
const enemies = Object.values(FOES);
const elemStr = (d: FoeDef): string => Object.entries(d.elem ?? {}).map(([e, v]) => `${elemName(e as never, 'de')} ${n(v as number)}`).join(', ');
TBL(['Gegner', 'id', 'Kap.', 'Rang', 'KI', 'Leben', 'Schaden', 'Rüstung', 'Tempo', 'Radius', 'EP', 'Beute', 'Elemente', 'Eigenschaften', 'Mond'], enemies.map((d) => [
  foeName(d.id), `\`${d.id}\``, d.ch === undefined ? 'Verb.' : String(d.ch), de(RANK_NAMES[d.rank]), de(AI_NAMES[d.ai]), String(d.hp), String(d.dmg), String(d.armor), n(d.speed), n(d.r), String(d.xp),
  d.ch === undefined ? '' : `\`${d.loot ?? lootTableFor(d.rank, d.ch || 1)}\``, elemStr(d), (d.traits ?? []).join(', '), d.moon ?? '',
]), 'llrllrrrrrrllll');
H(3, 'Angriffe');
TBL(['Gegner', 'Angriff', 'Art', 'Faktor', 'Schaden', 'Ankündigung', 'aktiv', 'Erholung', 'Abklingzeit', 'Reichweite', 'Bogen', 'Radius', 'Abstand', 'rot', 'Element', 'Zustand', 'Geschoss', 'Ruft'], enemies.flatMap((d) => d.attacks.map((a, i) => {
  const pr = a.proj, st = a.status ?? pr?.status;
  return [i === 0 ? foeName(d.id) : '', `\`${a.id}\``, de(ATK_KIND[a.kind]), a.dmg ? n(a.dmg) : '', a.dmg && a.kind !== 'heal' ? String(Math.round(d.dmg * a.dmg)) : '', n(a.tell), n(a.act), n(a.rec), a.cd ? n(a.cd) : '', a.reach ? n(a.reach) : '', a.arc ? `${a.arc}°` : '', a.radius ? n(a.radius) : '',
    a.min !== undefined || a.max !== undefined ? `${n(a.min ?? 0)}–${a.max !== undefined ? n(a.max) : '∞'}` : '', a.unblockable ? 'ja' : '', (a.elem ?? pr?.elem) ? elemName((a.elem ?? pr?.elem)!, 'de') : '',
    st ? `${T('st.' + st.id, 'de')} ${s(st.dur)}${st.pow !== undefined ? ` ×${n(st.pow)}` : ''}${st.chance !== undefined ? ` (${p(st.chance)})` : ''}` : '',
    pr ? [`${pr.count ?? 1}× ${n(pr.speed)} m/s, ${n(pr.range)} m`, pr.blast ? `Explosion ${n(pr.blast)}` : '', pr.homing ? 'zielsuchend' : '', pr.net ? 'Netz' : ''].filter(Boolean).join(', ') : '',
    a.summon ? `${a.count ?? 1}× ${foeName(a.summon)}` : ''];
})), 'lllrrrrrrrrrllllll');
H(3, 'Phasen der Bosse');
TBL(['Boss', 'ab Leben', 'Angriffe', 'Tempo', 'ruft'], enemies.filter((d) => d.phases?.length).flatMap((d) => d.phases!.map((ph, i) => [i === 0 ? foeName(d.id) : '', p(ph.below), ph.attacks.join(', '), ph.speed ? `×${n(ph.speed)}` : '', ph.summon ? foeName(ph.summon) : ''])), 'lrlrl');

// ================================================================================================
H(2, 'Gegenstände');
H(3, 'Seltenheiten');
TBL(['Seltenheit', 'Stufe', 'Zeichen', 'Eigenschaften', 'Grundwerte', 'Preis'], RARITIES.map((r) => [de(r.name), String(r.id), r.mark || '', String(r.affixes), `×${n(r.mul)}`, `×${n([1, 1.6, 2.5, 4, 1][r.id] ?? 1)}`]), 'lrlrrr');
P('Gegenstandsstufe über der Grundstufe: +3 % je Stufe auf die Grundwerte (Artefakte +1,5 %, auch nach unten). Preis = Grundpreis × Seltenheit × Stufenfaktor × (1 + 15 % je Aufwertung) + 5 je Eigenschaft. Verkauf: Ankauf-Anteil des Ladens (Standard 30 %).');
H(3, 'Zufällige Eigenschaften');
const statV = (k: StatKey, v: number): string => (PCT_STATS.has(k) ? p(v, 1) : n(v));
TBL(['Wert', 'Vorsilbe', 'Nachsatz', 'min', 'max', 'je Stufe', 'Gewicht', 'Plätze'], AFFIXES.map((a) => [T('stat.' + a.stat, 'de'), de(a.pre), de(a.suf), statV(a.stat, a.min), statV(a.stat, a.max), spct(a.scale, 'de'), String(a.weight), a.slots.join(', ')]), 'lllrrrrl');
H(3, 'Ausrüstung');
const gear = Object.values(ITEMS).filter((b) => ['weapon', 'shield', 'head', 'body', 'hands', 'feet', 'ring', 'amulet'].includes(b.slot));
TBL(['Gegenstand', 'id', 'Platz', 'Art', 'Stufe', 'ab Stufe', 'Schaden', 'Tempo', 'Reichweite', 'Block', 'Rüstung', 'Element', 'Werte', 'Preis'], gear.map((b) => [
  de(b.name) + (b.artifact ? ' (Artefakt)' : ''), `\`${b.id}\``, b.slot, b.kind ?? b.weight ?? '', String(b.tier ?? 0), String(b.level), b.dmg ? n(b.dmg, 1) : '', b.speed ? n(b.speed) : '', b.reach ? n(b.reach) : '', b.block ? p(b.block) : '', b.armor ? String(b.armor) : '', b.elem ? elemName(b.elem, 'de') : '',
  Object.entries(b.stats ?? {}).map(([k, v]) => `${k} ${statV(k as StatKey, v as number)}`).join(', '), String(b.price),
]), 'lllllrrrrrrllr');
H(3, 'Verbrauchsgüter, Materialien, Runen');
TBL(['Gegenstand', 'id', 'Platz', 'Wirkung', 'Preis'], Object.values(ITEMS).filter((b) => ['potion', 'material', 'rune', 'ammo'].includes(b.slot)).map((b) => {
  const u = b.use;
  const fx = u ? [u.hp ? `Leben ${p(u.hp)}` : '', u.mp ? `Mana ${p(u.mp)}` : '', u.sta ? `Ausdauer ${p(u.sta)}` : '', u.cure ? `heilt ${u.cure.join(', ')}` : '', u.buff ? `${u.buff.id} ${s(u.buff.dur)}` : ''].filter(Boolean).join(', ') : Object.entries(b.stats ?? {}).map(([k, v]) => `${k} ${statV(k as StatKey, v as number)}`).join(', ');
  return [de(b.name), `\`${b.id}\``, b.slot, fx, String(b.price)];
}), 'lllr');

// ================================================================================================
H(2, 'Beute');
P(`Gegenstandsstufen je Kapitel: ${Object.entries(CH_LVL).map(([k, v]) => `${k === '4' ? 'NG+' : k}: ${v[0]}–${v[1]}`).join(', ')}. Pity: nach ${PITY.after} Ausrüstungs-Würfen ohne Seltenes +${p(PITY.step)} je Wurf, höchstens ${p(PITY.max)}. Gold × (1 + Glück) × (1 + 50 % je NG+).`);
TBL(['Tabelle', 'Gold', 'Chance', 'Ziehungen', 'Ausrüstung', 'Versuche', 'Gewöhnlich', 'Magisch', 'Selten', 'Episch', 'Stufe (Anteil)', 'sicher'], Object.entries(LOOT).map(([id, t]) => {
  const tot = t.rar.reduce((a, b) => a + b, 0) || 1;
  return [`\`${id}\``, `${t.gold[0]}–${t.gold[1]}`, p(t.goldChance), String(t.rolls), p(t.gear), String(t.gearRolls ?? 1), ...t.rar.map((w) => p(w / tot)), n(t.ilvl), (t.always ?? []).map((a) => `${a.n ?? 1}× ${itemName(a.item)}`).join(', ')];
}), 'lrrrrrrrrrrl');
H(3, 'Ziehungen');
const entry = (e: LootEntry): string => ('nothing' in e ? 'nichts' : 'ammo' in e ? `Pfeile ${e.ammo === 'any' ? '(beliebig)' : e.ammo} ${e.n[0]}–${e.n[1]}` : `${itemName(e.item)}${e.n ? ` ${e.n[0]}–${e.n[1]}` : ''}`);
TBL(['Tabelle', 'Pool (Chance je Ziehung)'], Object.entries(LOOT).map(([id, t]) => {
  const tot = t.pool.reduce((a, e) => a + e.w, 0);
  return [`\`${id}\``, t.pool.map((e) => `${entry(e)} ${p(e.w / tot, 1)}`).join(', ')];
}));

H(2, 'Läden');
for (const sh of Object.values(SHOPS)) {
  H(3, `${de(sh.name)} (\`${sh.id}\`)`);
  P(`Preisfaktor ×${n(sh.buy)}, Ankauf ${p(sh.sell)}${sh.craft ? ', stellt Pfeile her' : ''}.`);
  TBL(['Ware', 'ab Kapitel', 'Seltenheit', 'Preis'], shopList(sh.id, 99).map((l) => [l.ammo ? `${l.n}× ${ammoName(l.ammo, 'de')}` : de(l.base?.name), String(l.entry.ch ?? 1), l.ammo ? '' : de(RARITIES[l.entry.rarity ?? 0].name), String(l.price)]), 'lrlr');
}

H(2, 'Schmied');
P(`Aufwerten bis +${MAX_PLUS}, jede Stufe +${p(PLUS_MUL)} Schaden/Rüstung und +1 % Block (Faktor auf den Block). Gold = (20 + 6 · Gegenstandsstufe) · Schritt^1,45, Artefakte ×1,5. Gelingt immer.`);
{
  const levels = [1, 10, 20, 30, 40];
  const w = ITEMS.blade_sword_1;
  TBL(['Schritt', ...levels.map((l) => `Stufe ${l}`), 'Materialien (Waffe/Schild/schwer)'], Array.from({ length: MAX_PLUS }, (_, i) => [`+${i} → +${i + 1}`, ...levels.map((l) => String(upgradeCost(w, i, l).gold)), upgradeCost(w, i, 1).mats.map(([m, k]) => `${k}× ${itemName(m)}`).join(', ')]), 'lrrrrrl');
  const sums = levels.map((l) => Array.from({ length: MAX_PLUS }, (_, i) => upgradeCost(w, i, l).gold).reduce((a, b) => a + b, 0));
  P(`Summe +0 → +${MAX_PLUS}: ${levels.map((l, i) => `Stufe ${l}: ${sums[i]} Gold`).join(', ')}. Mittlere Rüstung braucht ${itemName('hide')}, leichte ${itemName('ashsilk')} statt ${itemName('iron')}.`);
  TBL(['Gegenstandsstufe', ...levels.map(String)], [
    ['Verzaubern (Gold)', ...levels.map((l) => String(enchantCost(l).gold))],
    ['Verzaubern (Material)', ...levels.map((l) => String(enchantCost(l).n))],
    ['Rune einsetzen (Gold)', ...levels.map((l) => String(socketCost(l)))],
  ], 'lrrrrr');
  TBL(['Element', 'Material zum Verzaubern'], Object.entries(ENCHANT_MAT).map(([e, m]) => [elemName(e as never, 'de'), itemName(m)]));
  P('Zerlegen (Beispiele):');
  const samples: [string, number, number][] = [['blade_sword_1', 0, 0], ['blade_sword_1', 2, 3], ['body_heavy_2', 1, 0], ['body_medium_2', 3, 6], ['body_light_3', 3, 9], ['ring_1', 2, 0]];
  TBL(['Gegenstand', 'Seltenheit', 'Aufwertung', 'Ertrag'], samples.filter(([id]) => ITEMS[id]).map(([id, r, pl]) => [itemName(id), de(RARITIES[r].name), `+${pl}`, salvageYield(ITEMS[id], r, pl).map(([m, k]) => `${k}× ${itemName(m)}`).join(', ')]), 'llrl');
}

// ================================================================================================
H(2, 'Mond');
P(`Ein Tag dauert ${DAY_LEN} s; jede Nacht rückt der Mond eine Phase weiter (${PHASES} Phasen, 0 = Neumond, 4 = Vollmond). Die Faktoren gelten nur nachts (Tageslicht unter 35 %). Element-Faktor = Neumond + (Vollmond − Neumond) · Mondlicht. Gegner mit Mondbindung: bis +35 %.`);
const els = Object.values(ELEMENTS);
TBL(['Phase', 'Mondlicht', ...els.map((e) => elemName(e.id, 'de')), 'Vollmond-Gegner', 'Neumond-Gegner'], Array.from({ length: PHASES }, (_, ph) => {
  const f = moonFull(ph);
  return [String(ph), p(f), ...els.map((e) => n(e.nw + (e.full - e.nw) * f)), n(1 + f * 0.35), n(1 + (1 - f) * 0.35)];
}), 'r'.repeat(els.length + 4));
TBL(['Gegner', 'Bindung'], enemies.filter((d) => d.moon).map((d) => [foeName(d.id), d.moon === 'full' ? 'Vollmond' : 'Neumond']));

const file = join(root, 'docs/DESIGN.md');
mkdirSync(dirname(file), { recursive: true });
writeFileSync(file, out.join('\n').replace(/[ \t]+$/gm, '').replace(/\n{3,}/g, '\n\n').trim() + '\n');
console.log(`docs/DESIGN.md geschrieben (${out.length} Zeilen).`);
